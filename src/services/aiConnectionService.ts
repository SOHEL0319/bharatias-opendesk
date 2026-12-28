import { onAuthStateChanged } from 'firebase/auth';
import { type GeminiProxyPart, type GeminiProxyResponse } from '../config/aiConfig';
import { auth } from '../lib/firebase';

export type ConnectedAIProvider = 'openrouter' | 'gemini';
export type ConnectionMethod = 'oauth' | 'byok';
export type ConnectAIReason = 'manual' | 'quota_exceeded' | 'rate_limited' | 'byok_required';

export interface ConnectedAIMetadata {
  ownerUid: string;
  provider: ConnectedAIProvider;
  connectionMethod: ConnectionMethod;
  model: string;
  maskedKey: string;
  updatedAt: string;
}

export type ConnectedAIConfig = ConnectedAIMetadata;

interface StoredEncryptedAIRecord extends ConnectedAIMetadata {
  iv: string;
  ciphertext: string;
  salt: string;
}

export interface DailyAIUsageSnapshot {
  date: string;
  freeUsed: number;
  freeLimit: number;
  freeRemaining: number;
  connectedUsed: number;
}

export interface ConnectAITriggerDetail {
  reason: ConnectAIReason;
  sourceModule?: string;
}

export const BYOK_REQUIRED_MESSAGE =
  'Connect your own free Google AI Studio or OpenRouter key to continue. Your key stays encrypted locally in this browser and is used only for your account.';

export class ByokRequiredError extends Error {
  constructor(message: string = BYOK_REQUIRED_MESSAGE) {
    super(message);
    this.name = 'ByokRequiredError';
  }
}

export class FreeDailyQuotaError extends ByokRequiredError {}

export const CONNECTED_AI_STORAGE_PREFIX = 'bharatias_connected_ai_v2_';
export const LEGACY_CONNECTED_AI_STORAGE = 'bharatias_connected_ai_v1';
export const LEGACY_GEMINI_KEY_STORAGE = 'bharatias_user_gemini_key';
export const LEGACY_GROQ_KEY_STORAGE = 'bharatias_user_groq_key';
export const DAILY_AI_USAGE_STORAGE_PREFIX = 'bharatias_ai_daily_usage_v2_';
export const DAILY_FREE_QUOTA_LIMIT = 0;

export const GEMINI_KEY_PORTAL_URL = 'https://aistudio.google.com/app/apikey';
export const OPENROUTER_AUTH_URL = 'https://openrouter.ai/auth';
export const OPENROUTER_KEY_EXCHANGE_URL = 'https://openrouter.ai/api/v1/auth/keys';
export const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';

export const OPENROUTER_FREE_MODELS = [
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'nvidia/nemotron-3.5-lightning:free',
  'openrouter/free',
] as const;

export const GEMINI_FREE_BYOK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.6-flash',
] as const;

export const OPENROUTER_DEFAULT_MODEL = OPENROUTER_FREE_MODELS[0];
export const GEMINI_DEFAULT_MODEL = GEMINI_FREE_BYOK_MODELS[0];
export const GEMINI_VALIDATION_MODELS = GEMINI_FREE_BYOK_MODELS;

const APP_ENCRYPTION_PEPPER = 'bharatias-opendesk-byok-aesgcm-256-v2';
const PBKDF2_ITERATIONS = 100_000;
const OPENROUTER_PKCE_SESSION_KEY = 'bharatias_openrouter_pkce_v1';
const OPENROUTER_PENDING_MODEL_SESSION_KEY = 'bharatias_openrouter_pending_model_v1';
const AI_CONNECTION_CHANGE_EVENT = 'bharatias:ai-connection-changed';
const AI_USAGE_CHANGE_EVENT = 'bharatias:ai-usage-changed';
const OPEN_CONNECT_AI_EVENT = 'bharatias:open-connect-ai';

let inMemoryKeySession: { uid: string; apiKey: string } | null = null;
let lastObservedAuthUid: string | null = null;
let authWatcherInitialized = false;

function getActiveAuthUid(): string | null {
  const uid = auth?.currentUser?.uid;
  return typeof uid === 'string' && uid.trim().length > 0 ? uid.trim() : null;
}

function getScopedStorageKey(uid: string): string {
  return `${CONNECTED_AI_STORAGE_PREFIX}${uid}`;
}

function getScopedUsageKey(uid: string | null): string {
  return `${DAILY_AI_USAGE_STORAGE_PREFIX}${uid ?? 'anon'}`;
}

function clearLegacyUnscopedKeys(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_GEMINI_KEY_STORAGE);
    window.localStorage.removeItem(LEGACY_CONNECTED_AI_STORAGE);
    window.localStorage.removeItem(LEGACY_GROQ_KEY_STORAGE);
  } catch {
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function deriveAesGcmKey(uid: string, saltBytes: Uint8Array): Promise<CryptoKey> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Browser Web Crypto API is required for encrypted key storage.');
  }
  const secretMaterial = new TextEncoder().encode(`${uid}::${APP_ENCRYPTION_PEPPER}`);
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    secretMaterial,
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  const saltBuffer = new Uint8Array(saltBytes).buffer;
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function encryptApiKeyForUid(
  uid: string,
  plainKey: string,
): Promise<{ iv: string; ciphertext: string; salt: string }> {
  if (typeof window === 'undefined' || !window.crypto?.subtle || !window.crypto?.getRandomValues) {
    throw new Error('Web Crypto encryption is unavailable in this browser.');
  }
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  window.crypto.getRandomValues(salt);
  window.crypto.getRandomValues(iv);
  const aesKey = await deriveAesGcmKey(uid, salt);
  const encryptedBuf = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv).buffer },
    aesKey,
    new TextEncoder().encode(plainKey),
  );
  return {
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuf)),
    salt: bytesToBase64(salt),
  };
}

async function decryptApiKeyForUid(
  uid: string,
  record: StoredEncryptedAIRecord,
): Promise<string> {
  if (record.ownerUid !== uid) {
    wipeScopedRecord(uid);
    throw new ByokRequiredError(BYOK_REQUIRED_MESSAGE);
  }
  const salt = base64ToBytes(record.salt);
  const iv = base64ToBytes(record.iv);
  const cipher = base64ToBytes(record.ciphertext);
  const aesKey = await deriveAesGcmKey(uid, salt);
  const decryptedBuf = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv).buffer },
    aesKey,
    new Uint8Array(cipher).buffer,
  );
  const plainKey = new TextDecoder().decode(decryptedBuf).trim();
  if (!plainKey) {
    throw new ByokRequiredError(BYOK_REQUIRED_MESSAGE);
  }
  return plainKey;
}

function wipeScopedRecord(uid: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getScopedStorageKey(uid));
  } catch {
  }
  if (inMemoryKeySession?.uid === uid) {
    inMemoryKeySession = null;
  }
}

function readStoredEncryptedRecord(uid: string): StoredEncryptedAIRecord | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(getScopedStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredEncryptedAIRecord>;
    if (parsed.ownerUid !== uid) {
      wipeScopedRecord(uid);
      return null;
    }
    if (
      (parsed.provider !== 'openrouter' && parsed.provider !== 'gemini') ||
      typeof parsed.iv !== 'string' ||
      !parsed.iv ||
      typeof parsed.ciphertext !== 'string' ||
      !parsed.ciphertext ||
      typeof parsed.salt !== 'string' ||
      !parsed.salt
    ) {
      wipeScopedRecord(uid);
      return null;
    }
    return {
      ownerUid: uid,
      provider: parsed.provider,
      connectionMethod: parsed.connectionMethod === 'oauth' ? 'oauth' : 'byok',
      model:
        parsed.provider === 'openrouter'
          ? normalizeFreeOpenRouterModel(parsed.model)
          : normalizeFreeGeminiModel(parsed.model),
      maskedKey: typeof parsed.maskedKey === 'string' ? parsed.maskedKey : '••••••',
      updatedAt:
        typeof parsed.updatedAt === 'string' && parsed.updatedAt
          ? parsed.updatedAt
          : new Date().toISOString(),
      iv: parsed.iv,
      ciphertext: parsed.ciphertext,
      salt: parsed.salt,
    };
  } catch {
    return null;
  }
}

function normalizeFreeOpenRouterModel(model: string | undefined): string {
  const clean = (model ?? '').trim();
  if (clean === 'openrouter/free' || clean.endsWith(':free')) {
    return clean;
  }
  return OPENROUTER_DEFAULT_MODEL;
}

function normalizeFreeGeminiModel(model: string | undefined): string {
  const clean = (model ?? '').trim();
  if ((GEMINI_FREE_BYOK_MODELS as readonly string[]).includes(clean)) {
    return clean;
  }
  return GEMINI_DEFAULT_MODEL;
}

async function migrateLegacyUnscopedStorageForUid(uid: string): Promise<void> {
  if (typeof window === 'undefined' || !uid) return;
  const existing = readStoredEncryptedRecord(uid);
  if (existing) {
    clearLegacyUnscopedKeys();
    return;
  }
  let candidateProvider: ConnectedAIProvider | null = null;
  let candidateMethod: ConnectionMethod = 'byok';
  let candidateKey = '';
  let candidateModel = '';

  try {
    const legacyV1Raw = window.localStorage.getItem(LEGACY_CONNECTED_AI_STORAGE);
    if (legacyV1Raw) {
      const parsed = JSON.parse(legacyV1Raw) as {
        provider?: string;
        connectionMethod?: string;
        apiKey?: string;
        model?: string;
      };
      if (
        (parsed.provider === 'openrouter' || parsed.provider === 'gemini') &&
        typeof parsed.apiKey === 'string' &&
        parsed.apiKey.trim().length >= 16
      ) {
        candidateProvider = parsed.provider;
        candidateMethod = parsed.connectionMethod === 'oauth' ? 'oauth' : 'byok';
        candidateKey = parsed.apiKey.trim();
        candidateModel = parsed.model ?? '';
      }
    }
    if (!candidateKey) {
      const legacyGemini = (window.localStorage.getItem(LEGACY_GEMINI_KEY_STORAGE) ?? '').trim();
      if (legacyGemini.length >= 16 && legacyGemini.startsWith('AIza')) {
        candidateProvider = 'gemini';
        candidateMethod = 'byok';
        candidateKey = legacyGemini;
        candidateModel = GEMINI_DEFAULT_MODEL;
      }
    }
  } catch {
  }

  clearLegacyUnscopedKeys();

  if (candidateProvider && candidateKey) {
    await saveConnectedAIForUid(uid, {
      provider: candidateProvider,
      connectionMethod: candidateMethod,
      apiKey: candidateKey,
      model: candidateModel,
    });
  }
}

function ensureAuthWatcher(): void {
  if (authWatcherInitialized || typeof window === 'undefined' || !auth) return;
  authWatcherInitialized = true;
  lastObservedAuthUid = getActiveAuthUid();
  onAuthStateChanged(auth, (user) => {
    const nextUid = user?.uid?.trim() || null;
    if (nextUid !== lastObservedAuthUid) {
      inMemoryKeySession = null;
      lastObservedAuthUid = nextUid;
      if (!nextUid) {
        clearLegacyUnscopedKeys();
      } else {
        void migrateLegacyUnscopedStorageForUid(nextUid);
      }
      emitConnectionChanged();
      emitUsageChanged();
    }
  });
}

if (typeof window !== 'undefined') {
  ensureAuthWatcher();
}

function getTodayDateStamp(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function redactSecret(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z\-_]{16,}/g, '[REDACTED_KEY]')
    .replace(/sk-[0-9A-Za-z\-_]{12,}/g, '[REDACTED_KEY]');
}

function emitConnectionChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AI_CONNECTION_CHANGE_EVENT));
  }
}

function emitUsageChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AI_USAGE_CHANGE_EVENT));
  }
}

export function isGoogleAiStudioKeyFormat(rawKey: string): boolean {
  return /^AIza[0-9A-Za-z\-_]{20,}$/.test(rawKey.trim());
}

export function maskApiKey(rawKey: string): string {
  const clean = rawKey.trim();
  if (!clean) return 'Not Connected';
  if (clean.length <= 10) return '••••••';
  return `${clean.slice(0, 6)}••••${clean.slice(-4)}`;
}

export function getConnectedAI(): ConnectedAIMetadata | null {
  ensureAuthWatcher();
  const uid = getActiveAuthUid();
  if (!uid) return null;
  const rec = readStoredEncryptedRecord(uid);
  if (!rec) return null;
  return {
    ownerUid: rec.ownerUid,
    provider: rec.provider,
    connectionMethod: rec.connectionMethod,
    model: rec.model,
    maskedKey: rec.maskedKey,
    updatedAt: rec.updatedAt,
  };
}

async function saveConnectedAIForUid(
  uid: string,
  config: {
    provider: ConnectedAIProvider;
    connectionMethod: ConnectionMethod;
    apiKey: string;
    model: string;
  },
): Promise<ConnectedAIMetadata> {
  const cleanKey = config.apiKey.trim();
  if (cleanKey.length < 16) {
    throw new Error('Invalid API key length.');
  }
  const normalizedModel =
    config.provider === 'openrouter'
      ? normalizeFreeOpenRouterModel(config.model)
      : normalizeFreeGeminiModel(config.model);
  const encrypted = await encryptApiKeyForUid(uid, cleanKey);
  const record: StoredEncryptedAIRecord = {
    ownerUid: uid,
    provider: config.provider,
    connectionMethod: config.connectionMethod,
    model: normalizedModel,
    maskedKey: maskApiKey(cleanKey),
    updatedAt: new Date().toISOString(),
    iv: encrypted.iv,
    ciphertext: encrypted.ciphertext,
    salt: encrypted.salt,
  };
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(getScopedStorageKey(uid), JSON.stringify(record));
  }
  clearLegacyUnscopedKeys();
  inMemoryKeySession = { uid, apiKey: cleanKey };
  emitConnectionChanged();
  return {
    ownerUid: record.ownerUid,
    provider: record.provider,
    connectionMethod: record.connectionMethod,
    model: record.model,
    maskedKey: record.maskedKey,
    updatedAt: record.updatedAt,
  };
}

export async function saveConnectedAI(config: {
  provider: ConnectedAIProvider;
  connectionMethod: ConnectionMethod;
  apiKey: string;
  model: string;
}): Promise<ConnectedAIMetadata> {
  ensureAuthWatcher();
  const uid = getActiveAuthUid();
  if (!uid) {
    throw new Error('Sign in with your Google student account before saving an AI key.');
  }
  return saveConnectedAIForUid(uid, config);
}

export function disconnectAI(): void {
  ensureAuthWatcher();
  const uid = getActiveAuthUid();
  if (uid) {
    wipeScopedRecord(uid);
  }
  inMemoryKeySession = null;
  clearLegacyUnscopedKeys();
  emitConnectionChanged();
}

export function subscribeAIConnectionChange(listener: () => void): () => void {
  ensureAuthWatcher();
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    const uid = getActiveAuthUid();
    if (
      (uid && e.key === getScopedStorageKey(uid)) ||
      (uid && e.key === getScopedUsageKey(uid)) ||
      e.key === null
    ) {
      inMemoryKeySession = null;
      listener();
    }
  };
  window.addEventListener(AI_CONNECTION_CHANGE_EVENT, listener);
  window.addEventListener(AI_USAGE_CHANGE_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(AI_CONNECTION_CHANGE_EVENT, listener);
    window.removeEventListener(AI_USAGE_CHANGE_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function getDailyAIUsage(): DailyAIUsageSnapshot {
  const today = getTodayDateStamp();
  const uid = getActiveAuthUid();
  let connectedUsed = 0;

  if (typeof window !== 'undefined' && uid) {
    try {
      const raw = window.localStorage.getItem(getScopedUsageKey(uid));
      if (raw) {
        const parsed = JSON.parse(raw) as { date?: string; connectedUsed?: number };
        if (parsed.date === today) {
          connectedUsed =
            typeof parsed.connectedUsed === 'number' && Number.isFinite(parsed.connectedUsed)
              ? Math.max(0, Math.floor(parsed.connectedUsed))
              : 0;
        }
      }
    } catch {
    }
  }

  return {
    date: today,
    freeUsed: 0,
    freeLimit: DAILY_FREE_QUOTA_LIMIT,
    freeRemaining: 0,
    connectedUsed,
  };
}

export function recordDailyAIUsage(channel: 'free' | 'connected'): DailyAIUsageSnapshot {
  const current = getDailyAIUsage();
  const uid = getActiveAuthUid();
  const nextConnected =
    channel === 'connected' ? current.connectedUsed + 1 : current.connectedUsed;

  if (typeof window !== 'undefined' && uid) {
    try {
      window.localStorage.setItem(
        getScopedUsageKey(uid),
        JSON.stringify({ date: current.date, connectedUsed: nextConnected }),
      );
    } catch {
    }
  }

  emitUsageChanged();
  return {
    date: current.date,
    freeUsed: 0,
    freeLimit: DAILY_FREE_QUOTA_LIMIT,
    freeRemaining: 0,
    connectedUsed: nextConnected,
  };
}

export function hasReachedFreeDailyQuota(): boolean {
  return !getConnectedAI();
}

export function triggerConnectAIModal(
  reason: ConnectAIReason = 'byok_required',
  sourceModule?: string,
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<ConnectAITriggerDetail>(OPEN_CONNECT_AI_EVENT, {
      detail: { reason, sourceModule },
    }),
  );
}

export function subscribeConnectAIModalTrigger(
  handler: (detail: ConnectAITriggerDetail) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const custom = event as CustomEvent<ConnectAITriggerDetail>;
    handler(custom.detail ?? { reason: 'byok_required' });
  };
  window.addEventListener(OPEN_CONNECT_AI_EVENT, listener);
  return () => window.removeEventListener(OPEN_CONNECT_AI_EVENT, listener);
}

async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  if (typeof window === 'undefined' || !window.crypto?.getRandomValues || !window.crypto?.subtle) {
    throw new Error('Browser Web Crypto API is required for OpenRouter OAuth PKCE.');
  }
  const randomBytes = new Uint8Array(32);
  window.crypto.getRandomValues(randomBytes);
  const verifier = bytesToBase64Url(randomBytes);
  const digest = await window.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier),
  );
  const challenge = bytesToBase64Url(new Uint8Array(digest));
  return { verifier, challenge };
}

async function waitForActiveAuthUid(timeoutMs: number = 4000): Promise<string | null> {
  const existing = getActiveAuthUid();
  if (existing) return existing;
  if (!auth) return null;
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        unsub();
        resolve(getActiveAuthUid());
      }
    }, timeoutMs);
    const unsub = onAuthStateChanged(auth!, (user) => {
      const uid = user?.uid?.trim() || null;
      if (uid && !settled) {
        settled = true;
        window.clearTimeout(timer);
        unsub();
        resolve(uid);
      }
    });
  });
}

export async function startOpenRouterOAuth(preferredFreeModel?: string): Promise<void> {
  if (typeof window === 'undefined') {
    throw new Error('OpenRouter OAuth requires a browser session.');
  }
  if (!getActiveAuthUid()) {
    throw new Error('Sign in with your Google student account before connecting OpenRouter.');
  }
  const { verifier, challenge } = await createPkcePair();
  const callbackUrl = `${window.location.origin}${window.location.pathname}`;

  window.sessionStorage.setItem(
    OPENROUTER_PKCE_SESSION_KEY,
    JSON.stringify({
      verifier,
      createdAt: Date.now(),
    }),
  );
  window.sessionStorage.setItem(
    OPENROUTER_PENDING_MODEL_SESSION_KEY,
    normalizeFreeOpenRouterModel(preferredFreeModel),
  );

  const authUrl = `${OPENROUTER_AUTH_URL}?callback_url=${encodeURIComponent(
    callbackUrl,
  )}&code_challenge=${encodeURIComponent(challenge)}&code_challenge_method=S256`;
  window.location.assign(authUrl);
}

export async function completeOpenRouterOAuthCallbackIfPresent(): Promise<{
  status: 'none' | 'connected' | 'error';
  message?: string;
}> {
  if (typeof window === 'undefined') return { status: 'none' };
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  if (!code) return { status: 'none' };

  const storedRaw = window.sessionStorage.getItem(OPENROUTER_PKCE_SESSION_KEY);
  if (!storedRaw) return { status: 'none' };

  let verifier = '';
  try {
    const parsed = JSON.parse(storedRaw) as { verifier?: string };
    verifier = parsed.verifier ?? '';
  } catch {
    verifier = '';
  } finally {
    window.sessionStorage.removeItem(OPENROUTER_PKCE_SESSION_KEY);
  }

  const pendingModelRaw =
    window.sessionStorage.getItem(OPENROUTER_PENDING_MODEL_SESSION_KEY) ?? undefined;
  window.sessionStorage.removeItem(OPENROUTER_PENDING_MODEL_SESSION_KEY);

  url.searchParams.delete('code');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);

  if (!verifier) {
    return {
      status: 'error',
      message: 'OpenRouter OAuth state expired. Please click Connect with OpenRouter again.',
    };
  }

  const activeUid = await waitForActiveAuthUid();
  if (!activeUid) {
    return {
      status: 'error',
      message: 'Please sign in first so your OpenRouter key can be encrypted for your account.',
    };
  }

  try {
    const response = await fetch(OPENROUTER_KEY_EXCHANGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        code_verifier: verifier,
        code_challenge_method: 'S256',
      }),
    });

    const data = (await response.json().catch(() => null)) as { key?: string; error?: string } | null;
    if (!response.ok || !data?.key) {
      return {
        status: 'error',
        message: data?.error || `OpenRouter OAuth exchange failed (HTTP ${response.status}).`,
      };
    }

    await saveConnectedAIForUid(activeUid, {
      provider: 'openrouter',
      connectionMethod: 'oauth',
      apiKey: data.key.trim(),
      model: normalizeFreeOpenRouterModel(pendingModelRaw),
    });

    return {
      status: 'connected',
      message: 'OpenRouter connected and encrypted locally for your account.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error during OpenRouter OAuth.';
    return { status: 'error', message: redactSecret(msg) };
  }
}

export async function validateGeminiApiKey(
  rawKey: string,
  preferredModel?: string,
): Promise<{ ok: boolean; model?: string; message: string }> {
  const cleanKey = rawKey.trim();
  if (!cleanKey) {
    return { ok: false, message: 'Please paste your Google AI Studio API key.' };
  }
  if (!cleanKey.startsWith('AIza')) {
    return {
      ok: false,
      message:
        'Invalid Google key format. Google AI Studio API keys start with "AIza..." (non-Google keys are not accepted here).',
    };
  }
  if (!isGoogleAiStudioKeyFormat(cleanKey)) {
    return {
      ok: false,
      message: 'Google AI Studio API key appears incomplete. Copy the full "AIza..." key and try again.',
    };
  }

  const orderedModels = preferredModel
    ? [
        normalizeFreeGeminiModel(preferredModel),
        ...GEMINI_FREE_BYOK_MODELS.filter((m) => m !== normalizeFreeGeminiModel(preferredModel)),
      ]
    : [...GEMINI_FREE_BYOK_MODELS];

  let lastError = 'Unable to validate key against Google AI Studio.';
  for (const model of orderedModels) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model,
        )}:generateContent?key=${encodeURIComponent(cleanKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
            generationConfig: { temperature: 0, maxOutputTokens: 8 },
          }),
        },
      );

      if (response.ok) {
        return {
          ok: true,
          model,
          message: `Google AI Studio key verified cleanly on ${model}.`,
        };
      }

      const payload = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      const errText = redactSecret(
        payload?.error?.message || `HTTP ${response.status} on ${model}`,
      );
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        if (/api key not valid|invalid api key|permission denied/i.test(errText)) {
          return {
            ok: false,
            message: 'Google rejected this API key. Check the key in AI Studio and retry.',
          };
        }
      }
      lastError = errText;
    } catch (err) {
      lastError = redactSecret(err instanceof Error ? err.message : 'Network error');
    } finally {
      window.clearTimeout(timer);
    }
  }

  return { ok: false, message: lastError };
}

async function resolveDecryptedSessionForActiveUser(): Promise<{
  record: StoredEncryptedAIRecord;
  apiKey: string;
}> {
  ensureAuthWatcher();
  const uid = getActiveAuthUid();
  if (!uid) {
    inMemoryKeySession = null;
    throw new ByokRequiredError(BYOK_REQUIRED_MESSAGE);
  }
  const record = readStoredEncryptedRecord(uid);
  if (!record || record.ownerUid !== uid) {
    if (record) wipeScopedRecord(uid);
    throw new ByokRequiredError(BYOK_REQUIRED_MESSAGE);
  }
  if (inMemoryKeySession && inMemoryKeySession.uid === uid && inMemoryKeySession.apiKey) {
    return { record, apiKey: inMemoryKeySession.apiKey };
  }
  try {
    const apiKey = await decryptApiKeyForUid(uid, record);
    inMemoryKeySession = { uid, apiKey };
    return { record, apiKey };
  } catch {
    wipeScopedRecord(uid);
    emitConnectionChanged();
    throw new ByokRequiredError(BYOK_REQUIRED_MESSAGE);
  }
}

async function callGeminiDirectWithKey(
  modelPreference: string,
  apiKey: string,
  parts: GeminiProxyPart[],
  temperature: number,
  jsonResponse: boolean,
): Promise<GeminiProxyResponse> {
  const primaryModel = normalizeFreeGeminiModel(modelPreference);
  const modelsToTry = [
    primaryModel,
    ...GEMINI_FREE_BYOK_MODELS.filter((m) => m !== primaryModel),
  ];
  let lastError = 'Gemini BYOK request failed.';

  for (const model of modelsToTry) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model,
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature,
              ...(jsonResponse ? { responseMimeType: 'application/json' } : {}),
            },
          }),
        },
      );

      const payload = (await response.json().catch(() => null)) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        error?: { message?: string };
      } | null;

      if (response.ok) {
        const text = payload?.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? '')
          .join('\n')
          .trim();
        if (text) {
          recordDailyAIUsage('connected');
          return { text, model, keySlot: 'Encrypted Gemini BYOK' };
        }
        lastError = `${model}: empty response`;
      } else {
        lastError = redactSecret(payload?.error?.message || `HTTP ${response.status} on ${model}`);
      }
    } catch (err) {
      lastError = redactSecret(err instanceof Error ? err.message : 'Network error');
    } finally {
      window.clearTimeout(timer);
    }
  }

  throw new Error(lastError);
}

async function callOpenRouterWithKey(
  record: StoredEncryptedAIRecord,
  apiKey: string,
  parts: GeminiProxyPart[],
  temperature: number,
  jsonResponse: boolean,
): Promise<GeminiProxyResponse> {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://bharatias-opendesk.vercel.app';

  const hasMedia = parts.some((p) => Boolean(p.inlineData));
  const contentPayload = hasMedia
    ? parts
        .map((p) => {
          if (p.text) return { type: 'text', text: p.text };
          if (p.inlineData) {
            if (p.inlineData.mimeType === 'application/pdf') {
              throw new Error('OpenRouter browser connection accepts image uploads rather than PDFs.');
            }
            return {
              type: 'image_url',
              image_url: {
                url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`,
              },
            };
          }
          return null;
        })
        .filter(Boolean)
    : parts.map((p) => p.text ?? '').join('\n').trim();

  const primaryFreeModel = normalizeFreeOpenRouterModel(record.model);
  const freeModelsToTry = [
    primaryFreeModel,
    ...OPENROUTER_FREE_MODELS.filter((m) => m !== primaryFreeModel),
  ];

  let lastError = 'OpenRouter free-model request failed.';
  for (const freeModel of freeModelsToTry) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 16_000);
    try {
      const response = await fetch(OPENROUTER_CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': origin,
          'X-Title': 'BharatIAS OpenDesk',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: freeModel,
          temperature,
          ...(jsonResponse ? { response_format: { type: 'json_object' } } : {}),
          messages: [{ role: 'user', content: contentPayload }],
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
        model?: string;
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        lastError = redactSecret(
          data?.error?.message || `OpenRouter HTTP ${response.status} on ${freeModel}`,
        );
        continue;
      }

      const rawContent = data?.choices?.[0]?.message?.content;
      const text = Array.isArray(rawContent)
        ? rawContent.map((c) => c.text ?? '').join('\n').trim()
        : typeof rawContent === 'string'
          ? rawContent.trim()
          : '';

      if (!text) {
        lastError = `${freeModel}: empty response`;
        continue;
      }

      recordDailyAIUsage('connected');
      return {
        text,
        model: data?.model || freeModel,
        keySlot:
          record.connectionMethod === 'oauth'
            ? 'Encrypted OpenRouter OAuth'
            : 'Encrypted OpenRouter BYOK',
      };
    } catch (err) {
      lastError = redactSecret(err instanceof Error ? err.message : 'Network error');
    } finally {
      window.clearTimeout(timer);
    }
  }

  throw new Error(lastError);
}

export async function generateWithConnectedAI(params: {
  parts: GeminiProxyPart[];
  temperature?: number;
  jsonResponse?: boolean;
}): Promise<GeminiProxyResponse> {
  const { record, apiKey } = await resolveDecryptedSessionForActiveUser();
  const temperature = params.temperature ?? 0.35;
  const jsonResponse = Boolean(params.jsonResponse);

  if (record.provider === 'openrouter') {
    return callOpenRouterWithKey(record, apiKey, params.parts, temperature, jsonResponse);
  }

  return callGeminiDirectWithKey(record.model, apiKey, params.parts, temperature, jsonResponse);
}
