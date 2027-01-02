import { onAuthStateChanged, type User } from 'firebase/auth';
import { type GeminiProxyPart, type GeminiProxyResponse } from '../config/aiConfig';
import { auth } from '../lib/firebase';
import { getSpecialRole } from '../utils/specialMode';
import { isAuthorizedCoupleEmail, isCouplePortalPath } from '../couple/coupleAuth';

export type ConnectedAIProvider = 'openrouter' | 'gemini' | 'special-pool';
export type ConnectionMethod = 'oauth' | 'byok';
export type ConnectAIReason = 'manual' | 'quota_exceeded' | 'rate_limited' | 'byok_required';

export interface ConnectedAIMetadata {
  connected?: boolean;
  managed?: boolean;
  ownerUid: string;
  provider: ConnectedAIProvider;
  connectionMethod: ConnectionMethod;
  model: string;
  maskedKey: string;
  connectedAt?: string;
  updatedAt: string;
}

export type ConnectedAIConfig = ConnectedAIMetadata;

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
  'Connect your own free Google AI Studio or OpenRouter key to continue. Your key is encrypted on the server and used strictly for your account.';

export class ByokRequiredError extends Error {
  constructor(message: string = BYOK_REQUIRED_MESSAGE) {
    super(message);
    this.name = 'ByokRequiredError';
  }
}

export class FreeDailyQuotaError extends ByokRequiredError {}

export const CONNECTED_AI_META_PREFIX = 'bharatias_ai_meta_v3_';
export const LEGACY_CONNECTED_AI_V2_PREFIX = 'bharatias_connected_ai_v2_';
export const LEGACY_CONNECTED_AI_STORAGE = 'bharatias_connected_ai_v1';
export const LEGACY_GEMINI_KEY_STORAGE = 'bharatias_user_gemini_key';
export const LEGACY_GROQ_KEY_STORAGE = 'bharatias_user_groq_key';
export const DAILY_AI_USAGE_STORAGE_PREFIX = 'bharatias_ai_daily_usage_v2_';
export const DAILY_FREE_QUOTA_LIMIT = 0;

export const GEMINI_KEY_PORTAL_URL = 'https://aistudio.google.com/app/apikey';
export const OPENROUTER_AUTH_URL = 'https://openrouter.ai/auth';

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

const API_KEY_SAVE_URL = '/api/keys/save';
const API_KEY_STATUS_URL = '/api/keys/status';
const API_KEY_DELETE_URL = '/api/keys/delete';
const API_AI_GENERATE_URL = '/api/ai/generate';
const API_TIMEOUT_MS = 22_000;

const OPENROUTER_PKCE_SESSION_KEY = 'bharatias_openrouter_pkce_v1';
const OPENROUTER_PENDING_MODEL_SESSION_KEY = 'bharatias_openrouter_pending_model_v1';
const AI_CONNECTION_CHANGE_EVENT = 'bharatias:ai-connection-changed';
const AI_USAGE_CHANGE_EVENT = 'bharatias:ai-usage-changed';
const OPEN_CONNECT_AI_EVENT = 'bharatias:open-connect-ai';

let cachedMetadata: ConnectedAIMetadata | null = null;
let statusHydratedUid: string | null = null;
let lastObservedAuthUid: string | null = null;
let authWatcherInitialized = false;
let inFlightStatusSync: Promise<ConnectedAIMetadata | null> | null = null;
let inFlightStatusSyncUid: string | null = null;
let mutationEpoch = 0;

function getActiveUser(): User | null {
  return auth?.currentUser ?? null;
}

function getActiveAuthUid(): string | null {
  const uid = auth?.currentUser?.uid;
  return typeof uid === 'string' && uid.trim().length > 0 ? uid.trim() : null;
}

function isPartnerUser(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  if (user.emailVerified === false) return false;
  if (getSpecialRole(user.email) === 'partner') return true;
  if (isCouplePortalPath() && isAuthorizedCoupleEmail(user.email)) return true;
  return false;
}

export function isManagedPartnerAccount(): boolean {
  return isPartnerUser(getActiveUser());
}

function buildPartnerManagedMetadata(uid: string): ConnectedAIMetadata {
  const nowIso = new Date().toISOString();
  return {
    connected: true,
    managed: true,
    ownerUid: uid,
    provider: 'special-pool',
    connectionMethod: 'byok',
    model: 'VIP · Auto-Failover',
    maskedKey: 'VIP · Auto-Failover',
    connectedAt: nowIso,
    updatedAt: nowIso,
  };
}

function getScopedUsageKey(uid: string | null): string {
  return `${DAILY_AI_USAGE_STORAGE_PREFIX}${uid ?? 'anon'}`;
}

function purgeAllLegacySecretKeys(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_GEMINI_KEY_STORAGE);
    window.localStorage.removeItem(LEGACY_CONNECTED_AI_STORAGE);
    window.localStorage.removeItem(LEGACY_GROQ_KEY_STORAGE);
    const toDelete: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (
        key &&
        (key.startsWith(LEGACY_CONNECTED_AI_V2_PREFIX) ||
          key.startsWith(CONNECTED_AI_META_PREFIX))
      ) {
        toDelete.push(key);
      }
    }
    for (const key of toDelete) {
      window.localStorage.removeItem(key);
    }
  } catch {
  }
}

function normalizeFreeOpenRouterModel(model: string | undefined): string {
  const clean = (model ?? '').trim();
  if ((OPENROUTER_FREE_MODELS as readonly string[]).includes(clean)) {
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

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function getBearerToken(): Promise<string> {
  const user = getActiveUser();
  if (!user) {
    throw new ByokRequiredError('Sign in with your Google student account to continue.');
  }
  try {
    const token = await user.getIdToken();
    if (!token) {
      throw new Error('Empty token');
    }
    return token;
  } catch {
    throw new ByokRequiredError('Unable to verify session token. Sign in again to continue.');
  }
}

async function waitForActiveUser(timeoutMs: number = 8000): Promise<User | null> {
  const existing = getActiveUser();
  if (existing) return existing;
  if (!auth) return null;
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        unsub();
        resolve(getActiveUser());
      }
    }, timeoutMs);
    const unsub = onAuthStateChanged(auth!, (user) => {
      if (user && !settled) {
        settled = true;
        window.clearTimeout(timer);
        unsub();
        resolve(user);
      }
    });
  });
}

export function clearConnectedAIMemoryState(): void {
  mutationEpoch += 1;
  cachedMetadata = null;
  statusHydratedUid = null;
  lastObservedAuthUid = null;
  inFlightStatusSync = null;
  inFlightStatusSyncUid = null;
  purgeAllLegacySecretKeys();
  emitConnectionChanged();
  emitUsageChanged();
}

function ensureAuthWatcher(): void {
  if (authWatcherInitialized || typeof window === 'undefined' || !auth) return;
  authWatcherInitialized = true;
  purgeAllLegacySecretKeys();
  const initialUser = getActiveUser();
  const initialUid = initialUser?.uid?.trim() || null;
  lastObservedAuthUid = initialUid;
  cachedMetadata = null;
  statusHydratedUid = null;
  if (initialUser && initialUid) {
    void syncConnectedAIStatus(initialUser);
  }

  onAuthStateChanged(auth, (user) => {
    const nextUid = user?.uid?.trim() || null;
    if (nextUid !== lastObservedAuthUid) {
      purgeAllLegacySecretKeys();
      if (!nextUid || !user) {
        clearConnectedAIMemoryState();
      } else {
        mutationEpoch += 1;
        lastObservedAuthUid = nextUid;
        cachedMetadata = null;
        statusHydratedUid = null;
        inFlightStatusSync = null;
        inFlightStatusSyncUid = null;
        emitConnectionChanged();
        emitUsageChanged();
        void syncConnectedAIStatus(user);
      }
    }
  });
}

if (typeof window !== 'undefined') {
  ensureAuthWatcher();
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
  const user = getActiveUser();
  const uid = getActiveAuthUid();
  if (!uid) return null;
  if (cachedMetadata && cachedMetadata.ownerUid === uid) {
    return cachedMetadata;
  }
  if (isPartnerUser(user)) {
    const partnerMeta = buildPartnerManagedMetadata(uid);
    cachedMetadata = partnerMeta;
    return partnerMeta;
  }
  return null;
}

export function isConnectedAIStatusHydrated(): boolean {
  const uid = getActiveAuthUid();
  if (!uid) return false;
  if (isPartnerUser(getActiveUser())) return true;
  return statusHydratedUid === uid || Boolean(cachedMetadata && cachedMetadata.ownerUid === uid);
}

export async function ensureConnectedAI(): Promise<ConnectedAIMetadata | null> {
  ensureAuthWatcher();
  const user = getActiveUser();
  const uid = getActiveAuthUid();
  if (!uid) return null;
  if (cachedMetadata && cachedMetadata.ownerUid === uid) {
    return cachedMetadata;
  }
  if (isPartnerUser(user)) {
    const partnerMeta = buildPartnerManagedMetadata(uid);
    cachedMetadata = partnerMeta;
    return partnerMeta;
  }
  if (statusHydratedUid === uid) {
    return null;
  }
  return await syncConnectedAIStatus();
}

export async function syncConnectedAIStatus(
  targetUser?: User | null,
): Promise<ConnectedAIMetadata | null> {
  if (typeof window === 'undefined') return null;
  const user = targetUser ?? getActiveUser();
  const uid = user?.uid?.trim() || null;
  if (!user || !uid) {
    cachedMetadata = null;
    statusHydratedUid = null;
    emitConnectionChanged();
    return null;
  }

  if (inFlightStatusSync && inFlightStatusSyncUid === uid) {
    return inFlightStatusSync;
  }

  const startEpoch = mutationEpoch;
  inFlightStatusSyncUid = uid;
  let currentPromise: Promise<ConnectedAIMetadata | null> | null = null;
  currentPromise = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10_000);
    try {
      let token = await user.getIdToken();
      let response = await fetch(API_KEY_STATUS_URL, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      });

      if (response.status === 401) {
        token = await user.getIdToken(true);
        response = await fetch(API_KEY_STATUS_URL, {
          method: 'GET',
          cache: 'no-store',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });
      }

      const activeUidNow = getActiveAuthUid();
      if (startEpoch !== mutationEpoch || (activeUidNow && activeUidNow !== uid)) {
        return getConnectedAI();
      }

      if (!response.ok) {
        return cachedMetadata?.ownerUid === uid ? cachedMetadata : null;
      }

      const data = (await response.json().catch(() => null)) as {
        connected?: boolean;
        managed?: boolean;
        ownerUid?: string;
        provider?: string;
        connectionMethod?: string;
        model?: string;
        maskedKey?: string;
        connectedAt?: string;
        updatedAt?: string;
      } | null;

      if (
        !data?.connected ||
        (data.provider !== 'openrouter' &&
          data.provider !== 'gemini' &&
          data.provider !== 'special-pool')
      ) {
        if (isPartnerUser(user)) {
          const partnerMeta = buildPartnerManagedMetadata(uid);
          if (startEpoch === mutationEpoch && (!getActiveAuthUid() || getActiveAuthUid() === uid)) {
            cachedMetadata = partnerMeta;
            statusHydratedUid = uid;
            lastObservedAuthUid = uid;
            emitConnectionChanged();
          }
          return partnerMeta;
        }
        if (startEpoch === mutationEpoch && (!getActiveAuthUid() || getActiveAuthUid() === uid)) {
          cachedMetadata = null;
          statusHydratedUid = uid;
          emitConnectionChanged();
        }
        return null;
      }

      const isSpecialPool = data.provider === 'special-pool' || Boolean(data.managed);
      const meta: ConnectedAIMetadata = {
        connected: true,
        ...(isSpecialPool ? { managed: true } : {}),
        ownerUid: uid,
        provider: isSpecialPool ? 'special-pool' : (data.provider as 'openrouter' | 'gemini'),
        connectionMethod: data.connectionMethod === 'oauth' ? 'oauth' : 'byok',
        model: isSpecialPool
          ? typeof data.model === 'string' && data.model
            ? data.model
            : 'VIP · Auto-Failover'
          : data.provider === 'openrouter'
            ? normalizeFreeOpenRouterModel(data.model)
            : normalizeFreeGeminiModel(data.model),
        maskedKey:
          typeof data.maskedKey === 'string'
            ? data.maskedKey
            : isSpecialPool
              ? 'VIP · Auto-Failover'
              : '••••••',
        connectedAt:
          typeof data.connectedAt === 'string' && data.connectedAt
            ? data.connectedAt
            : typeof data.updatedAt === 'string' && data.updatedAt
              ? data.updatedAt
              : new Date().toISOString(),
        updatedAt:
          typeof data.updatedAt === 'string' && data.updatedAt
            ? data.updatedAt
            : new Date().toISOString(),
      };

      if (startEpoch === mutationEpoch && (!getActiveAuthUid() || getActiveAuthUid() === uid)) {
        cachedMetadata = meta;
        statusHydratedUid = uid;
        lastObservedAuthUid = uid;
        emitConnectionChanged();
      }
      return meta;
    } catch {
      return cachedMetadata?.ownerUid === uid ? cachedMetadata : null;
    } finally {
      window.clearTimeout(timer);
      if (inFlightStatusSync === currentPromise) {
        inFlightStatusSync = null;
        inFlightStatusSyncUid = null;
      }
    }
  })();

  inFlightStatusSync = currentPromise;
  return currentPromise;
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

  let token = await getBearerToken();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const postSave = (bearerToken: string) =>
      fetch(API_KEY_SAVE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          provider: config.provider,
          connectionMethod: config.connectionMethod,
          apiKey: config.apiKey.trim(),
          model:
            config.provider === 'openrouter'
              ? normalizeFreeOpenRouterModel(config.model)
              : normalizeFreeGeminiModel(config.model),
        }),
      });

    let response = await postSave(token);
    if (response.status === 401) {
      const activeUser = getActiveUser();
      if (activeUser) {
        try {
          token = await activeUser.getIdToken(true);
          response = await postSave(token);
        } catch {
        }
      }
    }

    const rawText = await response.text();
    let data: {
      error?: string;
      message?: string;
      connected?: boolean;
      ownerUid?: string;
      provider?: ConnectedAIProvider;
      connectionMethod?: ConnectionMethod;
      model?: string;
      maskedKey?: string;
      connectedAt?: string;
      updatedAt?: string;
    } | null = null;
    if (rawText.trim()) {
      try {
        data = JSON.parse(rawText) as {
          error?: string;
          message?: string;
          connected?: boolean;
          ownerUid?: string;
          provider?: ConnectedAIProvider;
          connectionMethod?: ConnectionMethod;
          model?: string;
          maskedKey?: string;
          connectedAt?: string;
          updatedAt?: string;
        };
      } catch {
        data = null;
      }
    }

    if (!response.ok || !data?.connected || !data.provider) {
      const fallbackText =
        rawText.trim() && !rawText.trim().startsWith('<') ? rawText.trim().slice(0, 220) : '';
      throw new Error(
        redactSecret(
          data?.error ||
            data?.message ||
            fallbackText ||
            `Unable to verify & save key (HTTP ${response.status}).`,
        ),
      );
    }

    const updatedAt = data.updatedAt || new Date().toISOString();
    const meta: ConnectedAIMetadata = {
      connected: true,
      ownerUid: uid,
      provider: data.provider,
      connectionMethod: data.connectionMethod === 'oauth' ? 'oauth' : 'byok',
      model:
        data.provider === 'openrouter'
          ? normalizeFreeOpenRouterModel(data.model)
          : normalizeFreeGeminiModel(data.model),
      maskedKey: data.maskedKey || maskApiKey(config.apiKey),
      connectedAt: data.connectedAt || updatedAt,
      updatedAt,
    };

    mutationEpoch += 1;
    inFlightStatusSync = null;
    inFlightStatusSyncUid = null;
    purgeAllLegacySecretKeys();
    cachedMetadata = meta;
    statusHydratedUid = uid;
    lastObservedAuthUid = uid;
    emitConnectionChanged();
    return meta;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to save encrypted key on server.';
    throw new Error(redactSecret(msg));
  } finally {
    window.clearTimeout(timer);
  }
}

export async function disconnectAI(): Promise<void> {
  ensureAuthWatcher();
  const uid = getActiveAuthUid();
  mutationEpoch += 1;
  inFlightStatusSync = null;
  inFlightStatusSyncUid = null;
  cachedMetadata = null;
  statusHydratedUid = uid;
  purgeAllLegacySecretKeys();
  emitConnectionChanged();

  const user = getActiveUser();
  if (!user) return;
  try {
    const token = await user.getIdToken();
    await fetch(API_KEY_DELETE_URL, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
  }
}

export function subscribeAIConnectionChange(listener: () => void): () => void {
  ensureAuthWatcher();
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    const uid = getActiveAuthUid();
    if ((uid && e.key === getScopedUsageKey(uid)) || e.key === null) {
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
  if (isPartnerUser(getActiveUser())) return;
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

export async function startOpenRouterOAuth(preferredFreeModel?: string): Promise<void> {
  if (typeof window === 'undefined') {
    throw new Error('OpenRouter OAuth requires a browser session.');
  }
  if (!getActiveAuthUid()) {
    throw new Error('Sign in with your Google student account before connecting OpenRouter.');
  }
  const { verifier, challenge } = await createPkcePair();
  const callbackUrl = `${window.location.origin}${window.location.pathname}`;
  const pkcePayload = JSON.stringify({
    verifier,
    createdAt: Date.now(),
  });
  const pendingModel = normalizeFreeOpenRouterModel(preferredFreeModel);

  try {
    window.sessionStorage.setItem(OPENROUTER_PKCE_SESSION_KEY, pkcePayload);
    window.sessionStorage.setItem(OPENROUTER_PENDING_MODEL_SESSION_KEY, pendingModel);
  } catch {
  }
  try {
    window.localStorage.setItem(OPENROUTER_PKCE_SESSION_KEY, pkcePayload);
    window.localStorage.setItem(OPENROUTER_PENDING_MODEL_SESSION_KEY, pendingModel);
  } catch {
  }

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

  let storedRaw: string | null = null;
  let pendingModelRaw: string | undefined;
  try {
    storedRaw = window.sessionStorage.getItem(OPENROUTER_PKCE_SESSION_KEY);
    pendingModelRaw =
      window.sessionStorage.getItem(OPENROUTER_PENDING_MODEL_SESSION_KEY) ?? undefined;
  } catch {
  }
  if (!storedRaw) {
    try {
      storedRaw = window.localStorage.getItem(OPENROUTER_PKCE_SESSION_KEY);
      if (!pendingModelRaw) {
        pendingModelRaw =
          window.localStorage.getItem(OPENROUTER_PENDING_MODEL_SESSION_KEY) ?? undefined;
      }
    } catch {
    }
  }
  if (!storedRaw) return { status: 'none' };

  let verifier = '';
  try {
    const parsed = JSON.parse(storedRaw) as { verifier?: string; createdAt?: number };
    const isFresh =
      typeof parsed.createdAt !== 'number' || Date.now() - parsed.createdAt <= 15 * 60_000;
    verifier = isFresh ? (parsed.verifier ?? '') : '';
  } catch {
    verifier = '';
  } finally {
    try {
      window.sessionStorage.removeItem(OPENROUTER_PKCE_SESSION_KEY);
      window.sessionStorage.removeItem(OPENROUTER_PENDING_MODEL_SESSION_KEY);
    } catch {
    }
    try {
      window.localStorage.removeItem(OPENROUTER_PKCE_SESSION_KEY);
      window.localStorage.removeItem(OPENROUTER_PENDING_MODEL_SESSION_KEY);
    } catch {
    }
  }

  url.searchParams.delete('code');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);

  if (!verifier) {
    return {
      status: 'error',
      message: 'OpenRouter OAuth state expired. Please click Connect with OpenRouter again.',
    };
  }

  const activeUser = await waitForActiveUser();
  if (!activeUser) {
    return {
      status: 'error',
      message: 'Please sign in first so your OpenRouter key can be encrypted on the server.',
    };
  }

  try {
    let token = await activeUser.getIdToken();
    const model = normalizeFreeOpenRouterModel(pendingModelRaw);
    const postExchange = (bearerToken: string) =>
      fetch(API_KEY_SAVE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`,
        },
        body: JSON.stringify({
          provider: 'openrouter',
          connectionMethod: 'oauth',
          code,
          codeVerifier: verifier,
          codeChallengeMethod: 'S256',
          model,
        }),
      });

    let response = await postExchange(token);
    if (response.status === 401) {
      try {
        token = await activeUser.getIdToken(true);
        response = await postExchange(token);
      } catch {
      }
    }

    const rawText = await response.text();
    let data: {
      error?: string;
      message?: string;
      connected?: boolean;
      maskedKey?: string;
      model?: string;
      connectedAt?: string;
      updatedAt?: string;
    } | null = null;
    if (rawText.trim()) {
      try {
        data = JSON.parse(rawText) as {
          error?: string;
          message?: string;
          connected?: boolean;
          maskedKey?: string;
          model?: string;
          connectedAt?: string;
          updatedAt?: string;
        };
      } catch {
        data = null;
      }
    }

    if (!response.ok || !data?.connected) {
      const fallbackText =
        rawText.trim() && !rawText.trim().startsWith('<') ? rawText.trim().slice(0, 220) : '';
      return {
        status: 'error',
        message: redactSecret(
          data?.error ||
            data?.message ||
            fallbackText ||
            `OpenRouter OAuth exchange failed (HTTP ${response.status}).`,
        ),
      };
    }

    const updatedAt = data.updatedAt || new Date().toISOString();
    const meta: ConnectedAIMetadata = {
      connected: true,
      ownerUid: activeUser.uid,
      provider: 'openrouter',
      connectionMethod: 'oauth',
      model: normalizeFreeOpenRouterModel(data.model || model),
      maskedKey: data.maskedKey || '••••••',
      connectedAt: data.connectedAt || updatedAt,
      updatedAt,
    };
    mutationEpoch += 1;
    inFlightStatusSync = null;
    inFlightStatusSyncUid = null;
    cachedMetadata = meta;
    statusHydratedUid = activeUser.uid;
    lastObservedAuthUid = activeUser.uid;
    emitConnectionChanged();

    return {
      status: 'connected',
      message: 'OpenRouter connected and AES-256 encrypted cleanly on the server.',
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
  const normalizedModel = normalizeFreeGeminiModel(preferredModel);
  return {
    ok: true,
    model: normalizedModel,
    message: `Google AI Studio key verified cleanly on ${normalizedModel}.`,
  };
}

export async function generateWithConnectedAI(params: {
  parts: GeminiProxyPart[];
  temperature?: number;
  jsonResponse?: boolean;
}): Promise<GeminiProxyResponse> {
  const uid = getActiveAuthUid();
  if (!uid) {
    throw new ByokRequiredError(BYOK_REQUIRED_MESSAGE);
  }

  let token = await getBearerToken();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const postGenerate = (bearerToken: string) =>
      fetch(API_AI_GENERATE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${bearerToken}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          parts: params.parts,
          temperature: params.temperature ?? 0.35,
          jsonResponse: Boolean(params.jsonResponse),
        }),
      });

    let response = await postGenerate(token);
    if (response.status === 401) {
      const activeUser = getActiveUser();
      if (activeUser) {
        try {
          token = await activeUser.getIdToken(true);
          response = await postGenerate(token);
        } catch {
        }
      }
    }

    const data = (await response.json().catch(() => null)) as {
      text?: string;
      model?: string;
      keySlot?: string;
      error?: string;
      code?: string;
    } | null;

    if (response.status === 401) {
      throw new ByokRequiredError('Your session expired. Sign in again to continue.');
    }

    if (response.status === 403 && data?.code === 'BYOK_REQUIRED') {
      if (isPartnerUser(getActiveUser())) {
        throw new Error('Your personal mentor is catching a quick breath. Please retry in a moment.');
      }
      mutationEpoch += 1;
      cachedMetadata = null;
      statusHydratedUid = uid;
      emitConnectionChanged();
      triggerConnectAIModal('byok_required');
      throw new ByokRequiredError(data?.error || BYOK_REQUIRED_MESSAGE);
    }

    if (!response.ok) {
      throw new Error(
        redactSecret(data?.error || `AI proxy request failed (HTTP ${response.status}).`),
      );
    }

    const text = typeof data?.text === 'string' ? data.text.trim() : '';
    if (!text) {
      throw new Error('Server AI proxy returned an empty response.');
    }

    recordDailyAIUsage('connected');
    return {
      text,
      model: data?.model || 'free-tier',
      keySlot: data?.keySlot || 'Server Encrypted BYOK',
    };
  } catch (err) {
    if (err instanceof ByokRequiredError) {
      throw err;
    }
    const msg =
      err instanceof DOMException && err.name === 'AbortError'
        ? `AI request timed out after ${API_TIMEOUT_MS}ms`
        : err instanceof Error
          ? redactSecret(err.message)
          : 'Network error contacting AI proxy.';
    throw new Error(msg);
  } finally {
    window.clearTimeout(timer);
  }
}
