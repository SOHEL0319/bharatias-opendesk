import type { GeminiProxyPart, GeminiProxyResponse } from '../config/aiConfig';

export type ConnectedAIProvider = 'openrouter' | 'gemini';
export type ConnectionMethod = 'oauth' | 'byok';
export type ConnectAIReason = 'manual' | 'quota_exceeded' | 'rate_limited';

export interface ConnectedAIConfig {
  provider: ConnectedAIProvider;
  connectionMethod: ConnectionMethod;
  apiKey: string;
  model: string;
  connectedAt: string;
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

export class FreeDailyQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FreeDailyQuotaError';
  }
}

export const CONNECTED_AI_STORAGE_KEY = 'bharatias_connected_ai_v1';
export const LEGACY_GEMINI_KEY_STORAGE = 'bharatias_user_gemini_key';
export const DAILY_AI_USAGE_STORAGE_KEY = 'bharatias_ai_daily_usage_v1';
export const DAILY_FREE_QUOTA_LIMIT = 15;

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

const OPENROUTER_PENDING_MODEL_SESSION_KEY = 'bharatias_openrouter_pending_model_v1';

const OPENROUTER_PKCE_SESSION_KEY = 'bharatias_openrouter_pkce_v1';
const AI_CONNECTION_CHANGE_EVENT = 'bharatias:ai-connection-changed';
const AI_USAGE_CHANGE_EVENT = 'bharatias:ai-usage-changed';
const OPEN_CONNECT_AI_EVENT = 'bharatias:open-connect-ai';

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

function readLegacyGeminiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return (window.localStorage.getItem(LEGACY_GEMINI_KEY_STORAGE) ?? '').trim();
  } catch {
    return '';
  }
}

function syncLegacyGeminiKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = key.trim();
    if (!clean) {
      window.localStorage.removeItem(LEGACY_GEMINI_KEY_STORAGE);
    } else {
      window.localStorage.setItem(LEGACY_GEMINI_KEY_STORAGE, clean);
    }
  } catch {
  }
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

export function isGoogleAiStudioKeyFormat(rawKey: string): boolean {
  return /^AIza[0-9A-Za-z\-_]{20,}$/.test(rawKey.trim());
}

export function maskApiKey(rawKey: string): string {
  const clean = rawKey.trim();
  if (!clean) return 'Not Connected';
  if (clean.length <= 10) return '••••••';
  return `${clean.slice(0, 6)}••••${clean.slice(-4)}`;
}

export function getConnectedAI(): ConnectedAIConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONNECTED_AI_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ConnectedAIConfig>;
      if (
        (parsed.provider === 'openrouter' || parsed.provider === 'gemini') &&
        typeof parsed.apiKey === 'string' &&
        parsed.apiKey.trim().length >= 16
      ) {
        return {
          provider: parsed.provider,
          connectionMethod: parsed.connectionMethod === 'oauth' ? 'oauth' : 'byok',
          apiKey: parsed.apiKey.trim(),
          model:
            parsed.provider === 'openrouter'
              ? normalizeFreeOpenRouterModel(parsed.model)
              : normalizeFreeGeminiModel(parsed.model),
          connectedAt:
            typeof parsed.connectedAt === 'string' && parsed.connectedAt
              ? parsed.connectedAt
              : new Date().toISOString(),
        };
      }
    }
  } catch {
  }

  const legacyGemini = readLegacyGeminiKey();
  if (legacyGemini.length >= 16) {
    return {
      provider: 'gemini',
      connectionMethod: 'byok',
      apiKey: legacyGemini,
      model: GEMINI_DEFAULT_MODEL,
      connectedAt: new Date().toISOString(),
    };
  }

  return null;
}

export function saveConnectedAI(
  config: Omit<ConnectedAIConfig, 'connectedAt'> & { connectedAt?: string },
): ConnectedAIConfig {
  const normalized: ConnectedAIConfig = {
    provider: config.provider,
    connectionMethod: config.connectionMethod,
    apiKey: config.apiKey.trim(),
    model:
      config.provider === 'openrouter'
        ? normalizeFreeOpenRouterModel(config.model)
        : normalizeFreeGeminiModel(config.model),
    connectedAt: config.connectedAt || new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONNECTED_AI_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
    }
  }

  if (normalized.provider === 'gemini') {
    syncLegacyGeminiKey(normalized.apiKey);
  } else {
    syncLegacyGeminiKey('');
  }

  emitConnectionChanged();
  return normalized;
}

export function disconnectAI(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CONNECTED_AI_STORAGE_KEY);
    } catch {
    }
  }
  syncLegacyGeminiKey('');
  emitConnectionChanged();
}

export function subscribeAIConnectionChange(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (e: StorageEvent) => {
    if (
      e.key === CONNECTED_AI_STORAGE_KEY ||
      e.key === LEGACY_GEMINI_KEY_STORAGE ||
      e.key === DAILY_AI_USAGE_STORAGE_KEY
    ) {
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
  let freeUsed = 0;
  let connectedUsed = 0;

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(DAILY_AI_USAGE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          date?: string;
          freeUsed?: number;
          connectedUsed?: number;
        };
        if (parsed.date === today) {
          freeUsed =
            typeof parsed.freeUsed === 'number' && Number.isFinite(parsed.freeUsed)
              ? Math.max(0, Math.floor(parsed.freeUsed))
              : 0;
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
    freeUsed,
    freeLimit: DAILY_FREE_QUOTA_LIMIT,
    freeRemaining: Math.max(0, DAILY_FREE_QUOTA_LIMIT - freeUsed),
    connectedUsed,
  };
}

export function recordDailyAIUsage(channel: 'free' | 'connected'): DailyAIUsageSnapshot {
  const current = getDailyAIUsage();
  const next = {
    date: current.date,
    freeUsed: channel === 'free' ? current.freeUsed + 1 : current.freeUsed,
    connectedUsed: channel === 'connected' ? current.connectedUsed + 1 : current.connectedUsed,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DAILY_AI_USAGE_STORAGE_KEY, JSON.stringify(next));
    } catch {
    }
  }

  emitUsageChanged();
  return {
    date: next.date,
    freeUsed: next.freeUsed,
    freeLimit: DAILY_FREE_QUOTA_LIMIT,
    freeRemaining: Math.max(0, DAILY_FREE_QUOTA_LIMIT - next.freeUsed),
    connectedUsed: next.connectedUsed,
  };
}

export function hasReachedFreeDailyQuota(): boolean {
  if (getConnectedAI()) return false;
  return getDailyAIUsage().freeUsed >= DAILY_FREE_QUOTA_LIMIT;
}

export function triggerConnectAIModal(
  reason: ConnectAIReason = 'manual',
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
    handler(custom.detail ?? { reason: 'manual' });
  };
  window.addEventListener(OPEN_CONNECT_AI_EVENT, listener);
  return () => window.removeEventListener(OPEN_CONNECT_AI_EVENT, listener);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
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

  const pendingModelRaw = window.sessionStorage.getItem(OPENROUTER_PENDING_MODEL_SESSION_KEY) ?? undefined;
  window.sessionStorage.removeItem(OPENROUTER_PENDING_MODEL_SESSION_KEY);

  url.searchParams.delete('code');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);

  if (!verifier) {
    return {
      status: 'error',
      message: 'OpenRouter OAuth state expired. Please click Connect with OpenRouter again.',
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

    saveConnectedAI({
      provider: 'openrouter',
      connectionMethod: 'oauth',
      apiKey: data.key.trim(),
      model: normalizeFreeOpenRouterModel(pendingModelRaw),
    });

    return {
      status: 'connected',
      message: 'OpenRouter connected via OAuth PKCE (free models only).',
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
          return { ok: false, message: 'Google rejected this API key. Check the key in AI Studio and retry.' };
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

async function callGeminiDirectWithConfig(
  config: ConnectedAIConfig,
  parts: GeminiProxyPart[],
  temperature: number,
  jsonResponse: boolean,
): Promise<GeminiProxyResponse> {
  const primaryModel = normalizeFreeGeminiModel(config.model);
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
        )}:generateContent?key=${encodeURIComponent(config.apiKey)}`,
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
          return { text, model, keySlot: 'Connected Gemini BYOK' };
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

async function callOpenRouterWithConfig(
  config: ConnectedAIConfig,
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

  const primaryFreeModel = normalizeFreeOpenRouterModel(config.model);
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
          Authorization: `Bearer ${config.apiKey}`,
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
        keySlot: config.connectionMethod === 'oauth' ? 'OpenRouter OAuth (Free)' : 'OpenRouter Free',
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
  const connected = getConnectedAI();
  if (!connected) {
    throw new Error('No personal AI connection active.');
  }

  const temperature = params.temperature ?? 0.35;
  const jsonResponse = Boolean(params.jsonResponse);

  if (connected.provider === 'openrouter') {
    return callOpenRouterWithConfig(connected, params.parts, temperature, jsonResponse);
  }

  return callGeminiDirectWithConfig(connected, params.parts, temperature, jsonResponse);
}
