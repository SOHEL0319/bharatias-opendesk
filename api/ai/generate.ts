import crypto from 'node:crypto';
import type { App } from 'firebase-admin/app';

interface ApiRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
  end?: () => void;
}

interface JwkKey {
  kid?: string;
  kty: string;
  n?: string;
  e?: string;
  alg?: string;
  use?: string;
}

interface SanitizedPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

const GEMINI_FREE_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.6-flash',
] as const;

const OPENROUTER_FREE_MODELS = [
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'nvidia/nemotron-3.5-lightning:free',
  'openrouter/free',
] as const;

const GEMINI_MODEL_SET = new Set<string>(GEMINI_FREE_MODELS);
const OPENROUTER_MODEL_SET = new Set<string>(OPENROUTER_FREE_MODELS);
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

interface ServiceAccountCreds {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const JWK_ENDPOINT =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const PARTNER_GEMINI_FALLBACK_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.5-flash-lite',
  ...GEMINI_FREE_MODELS,
] as const;
const GROQ_FREE_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
] as const;
const SHORT_WINDOW_MS = 60_000;
const SHORT_WINDOW_LIMIT = 20;
const HOUR_WINDOW_MS = 3_600_000;
const HOUR_WINDOW_LIMIT = 120;
const UPSTREAM_TIMEOUT_MS = 16_000;
const PARTNER_ATTEMPT_TIMEOUT_MS = 8_500;
const MAX_BODY_BYTES = 14 * 1024 * 1024;
const BYOK_REQUIRED_MESSAGE =
  'Connect your own free Google AI Studio or OpenRouter key to continue. Your key is encrypted on the server and used strictly for your account.';
const PARTNER_LOVE_SYSTEM_PROMPT =
  'You are assisting Mrs Naziya (Wife of NS SOHEL), a deeply loved UPSC Civil Services aspirant aiming to become an IAS Officer in English medium. Maintain 100% strict UPSC factual accuracy (constitutional Articles, Acts, economics data, and Prelims traps) at all times. Use a warm, deeply affectionate, playful, and deeply encouraging tone: greet her warmly ("Hey Mrs Naziya, welcome back love", "So proud of you for showing up today"), celebrate her progress, turn tricky concepts into joyful memorable explanations, gently reassure her with kindness if anything is wrong without ever sounding harsh, and close open-ended answers with a brief sweet note of encouragement. When JSON output is explicitly requested by the user prompt, output strictly valid JSON matching the exact requested keys and embed the affectionate, encouraging warmth inside the natural-language string fields.';

const uidRateLog = new Map<string, number[]>();
let cachedJwks: { keys: JwkKey[]; expiresAt: number } | null = null;
let cachedGoogleAccessToken: { token: string; expiresAt: number } | null = null;
let partnerPoolCursor = 0;

function sanitizeErrorText(raw: string): string {
  return raw
    .replace(/-----BEGIN[^-]+PRIVATE KEY-----[\s\S]*?-----END[^-]+PRIVATE KEY-----/g, '[REDACTED_PRIVATE_KEY]')
    .replace(/AIza[0-9A-Za-z\-_]{16,}/g, '[REDACTED]')
    .replace(/sk-[0-9A-Za-z\-_]{12,}/g, '[REDACTED]')
    .replace(/gsk_[0-9A-Za-z\-_]{12,}/g, '[REDACTED]')
    .replace(/Bearer\s+[^\s]+/gi, 'Bearer [REDACTED]')
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .trim();
}

function sendError(
  res: ApiResponse,
  statusCode: number,
  error: string,
  code: string,
): void {
  res.status(statusCode).json({ ok: false, error: sanitizeErrorText(error), code });
}

function encodeBase64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function parseBase64UrlJson<T>(segment: string): T {
  const padded =
    segment.replace(/-/g, '+').replace(/_/g, '/') +
    '='.repeat((4 - (segment.length % 4)) % 4);
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

async function fetchSecureTokenJwks(): Promise<JwkKey[]> {
  const now = Date.now();
  if (cachedJwks && cachedJwks.expiresAt > now) {
    return cachedJwks.keys;
  }
  const res = await fetch(JWK_ENDPOINT);
  if (!res.ok) {
    throw new Error(`Unable to fetch Google JWKs (${res.status})`);
  }
  const payload = (await res.json()) as { keys?: JwkKey[] };
  const keys = Array.isArray(payload.keys) ? payload.keys : [];
  if (keys.length === 0) {
    throw new Error('Google JWKs response contained zero keys');
  }
  const cacheHeader = res.headers.get('cache-control') ?? '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheHeader);
  const ttlMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3_600_000;
  cachedJwks = { keys, expiresAt: now + ttlMs };
  return keys;
}

async function verifyFirebaseTokenViaJwk(idToken: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
}> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token');
  }
  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = parseBase64UrlJson<{ alg?: string; kid?: string }>(headerSeg);
  const claims = parseBase64UrlJson<{
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadSeg);

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid Firebase token algorithm or key ID');
  }

  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    'bharatias-opendesk'
  ).trim();
  const nowSec = Math.floor(Date.now() / 1000);

  if (claims.aud !== projectId) {
    throw new Error('Token audience mismatch');
  }
  if (claims.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Token issuer mismatch');
  }
  if (typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 128) {
    throw new Error('Missing token subject');
  }
  if (typeof claims.exp !== 'number' || claims.exp <= nowSec) {
    throw new Error('Firebase ID token expired');
  }
  if (typeof claims.iat !== 'number' || claims.iat > nowSec + 300) {
    throw new Error('Invalid token issued-at timestamp');
  }

  const jwks = await fetchSecureTokenJwks();
  const matchingKey = jwks.find((k) => k.kid === header.kid);
  if (!matchingKey) {
    throw new Error('Matching Google public key not found');
  }

  const publicKey = crypto.createPublicKey({
    key: matchingKey as unknown as JsonWebKey,
    format: 'jwk',
  });
  const signatureBytes = Buffer.from(
    sigSeg.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (sigSeg.length % 4)) % 4),
    'base64',
  );
  const verified = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${headerSeg}.${payloadSeg}`, 'utf8'),
    publicKey,
    signatureBytes,
  );
  if (!verified) {
    throw new Error('Invalid Firebase ID token signature');
  }

  return {
    uid: claims.sub,
    email: typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : '',
    emailVerified: claims.email_verified === true,
  };
}

function unwrapQuotedValue(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseServiceAccountCredentials(): ServiceAccountCreds {
  const rawJson = unwrapQuotedValue(process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '');
  if (rawJson) {
    let parsedRaw: unknown;
    try {
      const jsonText = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf8');
      parsedRaw = JSON.parse(jsonText);
    } catch {
      throw new Error('Server configuration invalid: FIREBASE_SERVICE_ACCOUNT_JSON is malformed JSON.');
    }

    if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
      throw new Error('Server configuration invalid: FIREBASE_SERVICE_ACCOUNT_JSON must be a JSON object.');
    }

    const sa = parsedRaw as Record<string, unknown>;
    const projectId = (
      (typeof sa.project_id === 'string' && sa.project_id.trim()) ||
      process.env.FIREBASE_PROJECT_ID ||
      process.env.VITE_FIREBASE_PROJECT_ID ||
      'bharatias-opendesk'
    ).trim();
    const clientEmail = typeof sa.client_email === 'string' ? sa.client_email.trim() : '';
    const privateKeyRaw = typeof sa.private_key === 'string' ? sa.private_key : '';
    const privateKey = privateKeyRaw.replace(/\\n/g, '\n').trim();

    if (!clientEmail || !privateKey) {
      throw new Error('Server configuration invalid: FIREBASE_SERVICE_ACCOUNT_JSON is missing client_email or private_key.');
    }

    return { projectId, clientEmail, privateKey };
  }

  const clientEmail = unwrapQuotedValue(process.env.FIREBASE_CLIENT_EMAIL ?? '');
  const privateKeyRaw = unwrapQuotedValue(process.env.FIREBASE_PRIVATE_KEY ?? '');
  if (clientEmail && privateKeyRaw) {
    const projectId = (
      process.env.FIREBASE_PROJECT_ID ||
      process.env.VITE_FIREBASE_PROJECT_ID ||
      'bharatias-opendesk'
    ).trim();
    return {
      projectId,
      clientEmail,
      privateKey: privateKeyRaw.replace(/\\n/g, '\n'),
    };
  }

  throw new Error('Server configuration missing: FIREBASE_SERVICE_ACCOUNT_JSON');
}

async function getFirebaseAdminContext(creds: ServiceAccountCreds): Promise<{
  app: App;
  verifyIdToken: (token: string) => Promise<{ uid: string; email: string; emailVerified: boolean }>;
  getFirestore: () => Promise<typeof import('firebase-admin/firestore').getFirestore>;
}> {
  const { cert, getApp, getApps, initializeApp } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');
  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          credential: cert({
            projectId: creds.projectId,
            clientEmail: creds.clientEmail,
            privateKey: creds.privateKey,
          }),
          projectId: creds.projectId,
        });

  return {
    app,
    verifyIdToken: async (token: string) => {
      const decoded = await getAuth(app).verifyIdToken(token);
      return {
        uid: decoded.uid,
        email: typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '',
        emailVerified: decoded.email_verified === true,
      };
    },
    getFirestore: async () => {
      const mod = await import('firebase-admin/firestore');
      return mod.getFirestore;
    },
  };
}

async function getSecretViaFirestoreRest(
  creds: ServiceAccountCreds,
  uid: string,
): Promise<Record<string, unknown> | null> {
  const nowMs = Date.now();
  let accessToken = '';
  if (cachedGoogleAccessToken && cachedGoogleAccessToken.expiresAt > nowMs + 60_000) {
    accessToken = cachedGoogleAccessToken.token;
  } else {
    const iat = Math.floor(nowMs / 1000);
    const headerB64 = encodeBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claimB64 = encodeBase64Url(
      JSON.stringify({
        iss: creds.clientEmail,
        scope: 'https://www.googleapis.com/auth/datastore',
        aud: OAUTH_TOKEN_URL,
        iat,
        exp: iat + 3600,
      }),
    );
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(`${headerB64}.${claimB64}`);
    const assertion = `${headerB64}.${claimB64}.${encodeBase64Url(signer.sign(creds.privateKey))}`;

    const tokenRes = await fetch(OAUTH_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${encodeURIComponent(assertion)}`,
    });
    const tokenJson = (await tokenRes.json().catch(() => null)) as {
      access_token?: string;
      expires_in?: number;
    } | null;
    if (!tokenRes.ok || !tokenJson?.access_token) {
      throw new Error(`Service account OAuth failed (${tokenRes.status})`);
    }
    accessToken = tokenJson.access_token;
    cachedGoogleAccessToken = {
      token: accessToken,
      expiresAt: nowMs + (tokenJson.expires_in ?? 3600) * 1000,
    };
  }

  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    creds.projectId,
  )}/databases/(default)/documents/user_secrets/${encodeURIComponent(uid)}`;
  const res = await fetch(docUrl, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore REST GET failed (${res.status})`);
  const payload = (await res.json().catch(() => null)) as {
    fields?: Record<string, { stringValue?: string }>;
  } | null;
  if (!payload?.fields) return null;
  const result: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(payload.fields)) {
    if (typeof field?.stringValue === 'string') {
      result[key] = field.stringValue;
    }
  }
  return result;
}

function getMasterEncryptionKey(): Buffer {
  const raw = unwrapQuotedValue(process.env.KEY_ENCRYPTION_SECRET ?? '');
  if (!raw) {
    throw new Error('Server configuration missing: KEY_ENCRYPTION_SECRET');
  }
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  const maybeBase64 = Buffer.from(raw, 'base64');
  if (maybeBase64.length === 32 && raw.length >= 43) {
    return maybeBase64;
  }
  if (raw.length < 32) {
    throw new Error('Server configuration invalid: KEY_ENCRYPTION_SECRET must be at least 32 characters.');
  }
  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

function decryptApiKey(
  record: { ciphertext: string; iv: string; authTag: string },
  masterKey: Buffer,
): string {
  const iv = Buffer.from(record.iv, 'base64');
  const authTag = Buffer.from(record.authTag, 'base64');
  const ciphertext = Buffer.from(record.ciphertext, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', masterKey, iv);
  decipher.setAuthTag(authTag);
  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8').trim();
  if (!plain) {
    throw new Error('Empty decrypted key.');
  }
  return plain;
}

function checkRateLimit(uid: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const prev = (uidRateLog.get(uid) ?? []).filter((ts) => now - ts < HOUR_WINDOW_MS);

  if (uidRateLog.size > 2000) {
    for (const [key, list] of uidRateLog.entries()) {
      const fresh = list.filter((ts) => now - ts < HOUR_WINDOW_MS);
      if (fresh.length === 0) uidRateLog.delete(key);
      else uidRateLog.set(key, fresh);
    }
  }

  const recentShort = prev.filter((ts) => now - ts < SHORT_WINDOW_MS);
  if (recentShort.length >= SHORT_WINDOW_LIMIT) {
    const waitMs = SHORT_WINDOW_MS - (now - recentShort[0]);
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(waitMs / 1000)) };
  }
  if (prev.length >= HOUR_WINDOW_LIMIT) {
    const waitMs = HOUR_WINDOW_MS - (now - prev[0]);
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(waitMs / 1000)) };
  }

  prev.push(now);
  uidRateLog.set(uid, prev);
  return { allowed: true };
}

async function callGeminiWithKey(
  apiKey: string,
  orderedModels: string[],
  parts: SanitizedPart[],
  temperature: number,
  jsonResponse: boolean,
  systemInstruction?: string,
  timeoutMs: number = UPSTREAM_TIMEOUT_MS,
  failFastOnRateLimit = false,
): Promise<{ text: string; model: string }> {
  let lastError = 'Gemini upstream failed.';
  for (const model of orderedModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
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
            ...(systemInstruction
              ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
              : {}),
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
          return { text, model };
        }
        lastError = `${model}: empty response`;
      } else {
        lastError = sanitizeErrorText(
          payload?.error?.message || `HTTP ${response.status} on ${model}`,
        );
        if (
          failFastOnRateLimit &&
          (response.status === 429 || response.status === 401 || response.status === 403 || response.status >= 500)
        ) {
          throw new Error(lastError);
        }
      }
    } catch (err) {
      lastError = sanitizeErrorText(err instanceof Error ? err.message : 'Network error');
      if (failFastOnRateLimit && /abort|timeout|network|429|401|403|HTTP 5/i.test(lastError)) {
        throw new Error(lastError);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(lastError);
}

async function callOpenRouterWithKey(
  apiKey: string,
  orderedModels: string[],
  parts: SanitizedPart[],
  temperature: number,
  jsonResponse: boolean,
  systemInstruction?: string,
  timeoutMs: number = UPSTREAM_TIMEOUT_MS,
  failFastOnRateLimit = false,
): Promise<{ text: string; model: string }> {
  const hasMedia = parts.some((p) => Boolean(p.inlineData));
  const contentPayload = hasMedia
    ? parts
        .map((p) => {
          if (p.text) return { type: 'text', text: p.text };
          if (p.inlineData) {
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

  const messages = systemInstruction
    ? [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: contentPayload },
      ]
    : [{ role: 'user', content: contentPayload }];

  let lastError = 'OpenRouter free-model request failed.';
  for (const model of orderedModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(OPENROUTER_CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://bharatias-opendesk.vercel.app',
          'X-Title': 'BharatIAS OpenDesk',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature,
          ...(jsonResponse ? { response_format: { type: 'json_object' } } : {}),
          messages,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
        model?: string;
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        lastError = sanitizeErrorText(
          data?.error?.message || `OpenRouter HTTP ${response.status} on ${model}`,
        );
        if (response.status === 400 && systemInstruction && !hasMedia) {
          const mergedPrompt = `${systemInstruction}\n\n${parts.map((p) => p.text ?? '').join('\n').trim()}`;
          const retryRes = await fetch(OPENROUTER_CHAT_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
              'HTTP-Referer': 'https://bharatias-opendesk.vercel.app',
              'X-Title': 'BharatIAS OpenDesk',
            },
            signal: controller.signal,
            body: JSON.stringify({
              model,
              temperature,
              messages: [{ role: 'user', content: mergedPrompt }],
            }),
          });
          const retryData = (await retryRes.json().catch(() => null)) as {
            choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
            model?: string;
          } | null;
          if (retryRes.ok) {
            const retryRaw = retryData?.choices?.[0]?.message?.content;
            const retryText = Array.isArray(retryRaw)
              ? retryRaw.map((c) => c.text ?? '').join('\n').trim()
              : typeof retryRaw === 'string'
                ? retryRaw.trim()
                : '';
            if (retryText) {
              return { text: retryText, model: retryData?.model || model };
            }
          }
        }
        if (
          failFastOnRateLimit &&
          (response.status === 429 || response.status === 401 || response.status === 403 || response.status >= 500)
        ) {
          throw new Error(lastError);
        }
        continue;
      }

      const rawContent = data?.choices?.[0]?.message?.content;
      const text = Array.isArray(rawContent)
        ? rawContent.map((c) => c.text ?? '').join('\n').trim()
        : typeof rawContent === 'string'
          ? rawContent.trim()
          : '';
      if (!text) {
        lastError = `${model}: empty response`;
        continue;
      }

      return { text, model: data?.model || model };
    } catch (err) {
      lastError = sanitizeErrorText(err instanceof Error ? err.message : 'Network error');
      if (failFastOnRateLimit && /abort|timeout|network|429|401|403|HTTP 5/i.test(lastError)) {
        throw new Error(lastError);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(lastError);
}

interface PartnerKeyEntry {
  provider: 'gemini' | 'openrouter' | 'groq';
  key: string;
}

function isUsableApiKey(raw: string): boolean {
  const clean = unwrapQuotedValue(raw);
  if (clean.length < 16) return false;
  if (/^(key_project_|your_|placeholder|changeme|example)/i.test(clean)) return false;
  return true;
}

async function callGroqWithKey(
  apiKey: string,
  orderedModels: string[],
  parts: SanitizedPart[],
  temperature: number,
  jsonResponse: boolean,
  systemInstruction?: string,
  timeoutMs: number = PARTNER_ATTEMPT_TIMEOUT_MS,
): Promise<{ text: string; model: string }> {
  const userText = parts.map((p) => p.text ?? '').join('\n').trim();
  if (!userText) {
    throw new Error('Groq text prompt is empty.');
  }
  const messages = systemInstruction
    ? [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userText },
      ]
    : [{ role: 'user', content: userText }];

  let lastError = 'Groq upstream failed.';
  for (const model of orderedModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(GROQ_CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature,
          ...(jsonResponse ? { response_format: { type: 'json_object' } } : {}),
          messages,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: string } }>;
        model?: string;
        error?: { message?: string };
      } | null;
      if (!response.ok) {
        lastError = sanitizeErrorText(
          data?.error?.message || `Groq HTTP ${response.status} on ${model}`,
        );
        if (response.status === 429 || response.status === 401 || response.status === 403 || response.status >= 500) {
          throw new Error(lastError);
        }
        continue;
      }
      const text = typeof data?.choices?.[0]?.message?.content === 'string'
        ? data.choices[0].message.content.trim()
        : '';
      if (text) {
        return { text, model: data?.model || model };
      }
      lastError = `${model}: empty response`;
    } catch (err) {
      lastError = sanitizeErrorText(err instanceof Error ? err.message : 'Network error');
      if (/abort|timeout|network|429|401|403|HTTP 5/i.test(lastError)) {
        throw new Error(lastError);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(lastError);
}

function getSpecialPartnerKeyPool(): PartnerKeyEntry[] {
  const candidates: string[] = [];
  const rawPool = unwrapQuotedValue(process.env.SPECIAL_PARTNER_FREE_KEYS ?? '');
  if (rawPool) {
    if (rawPool.startsWith('[')) {
      try {
        const parsed = JSON.parse(rawPool);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (typeof item === 'string') candidates.push(item);
          }
        }
      } catch {
        candidates.push(...rawPool.split(/[\s,;]+/));
      }
    } else {
      candidates.push(...rawPool.split(/[,\n;]+/));
    }
  }

  const slotEnvNames = [
    'SPECIAL_KEY_1',
    'SPECIAL_KEY_2',
    'SPECIAL_KEY_3',
    'SPECIAL_KEY_4',
    'SPECIAL_KEY_5',
    'SPECIAL_KEY_6',
  ];
  for (const envName of slotEnvNames) {
    const val = unwrapQuotedValue(process.env[envName] ?? '');
    if (val) candidates.push(val);
  }

  const fallbackPoolEnvs = [
    process.env.GEMINI_API_KEYS,
    process.env.GEMINI_API_KEY,
    process.env.OPENROUTER_API_KEY,
    process.env.GROQ_API_KEY,
    process.env.VITE_GEMINI_API_KEYS,
    process.env.VITE_GEMINI_API_KEY,
  ];
  for (const rawFallback of fallbackPoolEnvs) {
    const val = unwrapQuotedValue(rawFallback ?? '');
    if (val) {
      candidates.push(...val.split(/[,\n;]+/));
    }
  }

  const seen = new Set<string>();
  const pool: PartnerKeyEntry[] = [];
  for (const rawItem of candidates) {
    const clean = unwrapQuotedValue(rawItem);
    if (!isUsableApiKey(clean) || seen.has(clean)) continue;
    seen.add(clean);
    const provider: PartnerKeyEntry['provider'] = clean.startsWith('AIza')
      ? 'gemini'
      : clean.startsWith('gsk_')
        ? 'groq'
        : 'openrouter';
    pool.push({
      provider,
      key: clean,
    });
  }
  return pool;
}

async function callPartnerFailoverPool(
  pool: PartnerKeyEntry[],
  parts: SanitizedPart[],
  temperature: number,
  jsonResponse: boolean,
): Promise<{ text: string; model: string }> {
  const hasMedia = parts.some((part) => Boolean(part.inlineData));
  const hasPdf = parts.some((part) => part.inlineData?.mimeType === 'application/pdf');
  const eligible = pool.filter((entry) => {
    if (hasPdf) return entry.provider === 'gemini';
    if (hasMedia && entry.provider === 'groq') return false;
    return true;
  });
  if (eligible.length === 0) {
    throw new Error(
      hasPdf
        ? 'Please upload JPEG or PNG photos of your handwritten sheets for vision evaluation.'
        : 'Partner AI key pool is not configured.',
    );
  }

  const startIdx = partnerPoolCursor % eligible.length;
  partnerPoolCursor = (partnerPoolCursor + 1) % 1_000_000;
  const rotated = [...eligible.slice(startIdx), ...eligible.slice(0, startIdx)];

  let lastError = 'All failover keys are temporarily busy.';
  for (let i = 0; i < rotated.length; i += 1) {
    const entry = rotated[i];
    try {
      if (entry.provider === 'gemini') {
        return await callGeminiWithKey(
          entry.key,
          [...PARTNER_GEMINI_FALLBACK_MODELS],
          parts,
          temperature,
          jsonResponse,
          PARTNER_LOVE_SYSTEM_PROMPT,
          PARTNER_ATTEMPT_TIMEOUT_MS,
          true,
        );
      }
      if (entry.provider === 'groq') {
        return await callGroqWithKey(
          entry.key,
          [...GROQ_FREE_MODELS],
          parts,
          temperature,
          jsonResponse,
          PARTNER_LOVE_SYSTEM_PROMPT,
          PARTNER_ATTEMPT_TIMEOUT_MS,
        );
      }
      return await callOpenRouterWithKey(
        entry.key,
        [...OPENROUTER_FREE_MODELS],
        parts,
        temperature,
        jsonResponse,
        PARTNER_LOVE_SYSTEM_PROMPT,
        PARTNER_ATTEMPT_TIMEOUT_MS,
        true,
      );
    } catch (err) {
      lastError = sanitizeErrorText(err instanceof Error ? err.message : 'Failover retry');
      console.error(
        `[api/ai/generate] Partner key slot ${i + 1}/${rotated.length} (${entry.provider}) failed:`,
        lastError,
      );
    }
  }
  console.error('[api/ai/generate] Partner pool exhausted:', lastError);
  throw new Error(lastError);
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, no-cache, private');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  try {
    if (req.method === 'OPTIONS') {
      const preflightRes = res.status(204);
      if (typeof preflightRes.end === 'function') {
        preflightRes.end();
      } else {
        preflightRes.json({ ok: true });
      }
      return;
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST, OPTIONS');
      sendError(res, 405, 'Method not allowed', 'METHOD_NOT_ALLOWED');
      return;
    }

    const rawAuth = req.headers?.authorization;
    const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) {
      sendError(res, 401, 'Unauthorized: Missing Bearer Firebase ID token.', 'AUTH_REQUIRED');
      return;
    }

    let serviceCreds: ServiceAccountCreds | null = null;
    let adminConfigError: string | null = null;
    try {
      serviceCreds = parseServiceAccountCredentials();
    } catch (err) {
      adminConfigError = sanitizeErrorText(
        err instanceof Error
          ? err.message
          : 'Server configuration missing: FIREBASE_SERVICE_ACCOUNT_JSON',
      );
      console.error('[api/ai/generate] Service account parse skipped:', adminConfigError);
    }

    let adminCtx: Awaited<ReturnType<typeof getFirebaseAdminContext>> | null = null;
    if (serviceCreds) {
      try {
        adminCtx = await getFirebaseAdminContext(serviceCreds);
      } catch (err) {
        console.error(
          '[api/ai/generate] Firebase Admin lazy load fallback to REST:',
          sanitizeErrorText(err instanceof Error ? err.message : 'Admin SDK unavailable'),
        );
      }
    }

    let uid = '';
    let isPartnerAccount = false;
    const privilegedEmails = [
      process.env.SPECIAL_PARTNER_EMAIL,
      process.env.VITE_SPECIAL_PARTNER_EMAIL,
      process.env.COUPLE_ADMIN_EMAIL,
      process.env.VITE_COUPLE_ADMIN_EMAIL,
      process.env.COUPLE_PARTNER_EMAIL,
      process.env.VITE_COUPLE_PARTNER_EMAIL,
    ]
      .map((val) => unwrapQuotedValue(val ?? '').trim().toLowerCase())
      .filter(Boolean);

    try {
      if (adminCtx) {
        const decoded = await adminCtx.verifyIdToken(match[1].trim());
        uid = decoded.uid;
        isPartnerAccount = Boolean(
          decoded.email && decoded.emailVerified && privilegedEmails.includes(decoded.email),
        );
      } else {
        const verified = await verifyFirebaseTokenViaJwk(match[1].trim());
        uid = verified.uid;
        isPartnerAccount = Boolean(
          verified.email && verified.emailVerified && privilegedEmails.includes(verified.email),
        );
      }
    } catch (authErr) {
      console.error(
        '[api/ai/generate] Auth check failed:',
        sanitizeErrorText(authErr instanceof Error ? authErr.message : 'Invalid token'),
      );
      sendError(res, 401, 'Unauthorized: Invalid or expired Firebase ID token.', 'INVALID_TOKEN');
      return;
    }

    const partnerPool = isPartnerAccount ? getSpecialPartnerKeyPool() : [];
    const usesManagedPartnerPool = isPartnerAccount && partnerPool.length > 0;
    if (isPartnerAccount && partnerPool.length === 0) {
      console.error('[api/ai/generate] Partner authenticated cleanly but key pool is empty.');
    }

    let masterKey: Buffer | null = null;
    if (!usesManagedPartnerPool) {
      if (!serviceCreds) {
        if (isPartnerAccount) {
          sendError(
            res,
            503,
            'Your mentor is taking a brief pause. Please check your server AI keys.',
            'PARTNER_POOL_UNAVAILABLE',
          );
          return;
        }
        sendError(
          res,
          503,
          adminConfigError || 'Server configuration missing: FIREBASE_SERVICE_ACCOUNT_JSON',
          'SERVER_CONFIG_ERROR',
        );
        return;
      }

      try {
        masterKey = getMasterEncryptionKey();
      } catch (err) {
        if (isPartnerAccount) {
          sendError(
            res,
            503,
            'Your mentor is taking a brief pause. Please try again in a moment.',
            'PARTNER_POOL_UNAVAILABLE',
          );
          return;
        }
        const cfgErr =
          err instanceof Error ? err.message : 'Server configuration missing: KEY_ENCRYPTION_SECRET';
        console.error('[api/ai/generate] Master encryption key error:', sanitizeErrorText(cfgErr));
        sendError(res, 503, cfgErr, 'SERVER_CONFIG_ERROR');
        return;
      }
    }

    const limitCheck = checkRateLimit(uid);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec ?? 60));
      sendError(
        res,
        429,
        'Rate limit exceeded. Please wait briefly before sending another AI request.',
        'RATE_LIMITED',
      );
      return;
    }

    let body: Record<string, unknown>;
    try {
      if (req.body === undefined || req.body === null || req.body === '') {
        sendError(res, 400, 'Request body is required.', 'INVALID_BODY');
        return;
      }
      const rawSource = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.body;
      if (typeof rawSource === 'string' && Buffer.byteLength(rawSource, 'utf8') > MAX_BODY_BYTES) {
        sendError(res, 413, 'Payload exceeds server size cap.', 'PAYLOAD_TOO_LARGE');
        return;
      }
      const rawBody = typeof rawSource === 'string' ? JSON.parse(rawSource) : rawSource;
      if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
        sendError(res, 400, 'Invalid JSON request body.', 'INVALID_BODY');
        return;
      }
      if (
        typeof rawSource !== 'string' &&
        Buffer.byteLength(JSON.stringify(rawBody), 'utf8') > MAX_BODY_BYTES
      ) {
        sendError(res, 413, 'Payload exceeds server size cap.', 'PAYLOAD_TOO_LARGE');
        return;
      }
      body = rawBody as Record<string, unknown>;
    } catch {
      sendError(res, 400, 'Malformed JSON body.', 'INVALID_BODY');
      return;
    }

    const rawParts = Array.isArray(body.parts) ? body.parts : [];
    if (rawParts.length === 0 || rawParts.length > 6) {
      sendError(res, 400, 'Request must include 1 to 6 content parts.', 'INVALID_PARTS');
      return;
    }

    const sanitizedParts: SanitizedPart[] = [];
    for (const part of rawParts) {
      if (!part || typeof part !== 'object') continue;
      const p = part as Record<string, unknown>;
      if (typeof p.text === 'string' && p.text.trim()) {
        sanitizedParts.push({ text: p.text.slice(0, 28_000) });
      } else if (p.inlineData && typeof p.inlineData === 'object') {
        const inline = p.inlineData as Record<string, unknown>;
        const mimeType = typeof inline.mimeType === 'string' ? inline.mimeType : '';
        const data = typeof inline.data === 'string' ? inline.data : '';
        if (ALLOWED_MIME_TYPES.has(mimeType) && data.length > 0) {
          sanitizedParts.push({ inlineData: { mimeType, data } });
        }
      }
    }

    if (sanitizedParts.length === 0) {
      sendError(res, 400, 'No valid text or media parts provided.', 'INVALID_PARTS');
      return;
    }

    const rawTemp = typeof body.temperature === 'number' ? body.temperature : 0.35;
    const temperature = Math.max(0, Math.min(1, rawTemp));
    const jsonResponse = Boolean(body.jsonResponse);

    const requestedModels: string[] = [];
    if (typeof body.model === 'string' && body.model.trim()) {
      requestedModels.push(body.model.trim());
    }
    if (Array.isArray(body.models)) {
      for (const item of body.models) {
        if (typeof item === 'string' && item.trim()) {
          requestedModels.push(item.trim());
        }
      }
    }

    try {
      if (usesManagedPartnerPool) {
        const result = await callPartnerFailoverPool(
          partnerPool,
          sanitizedParts,
          temperature,
          jsonResponse,
        );
        res.status(200).json({
          ok: true,
          text: result.text,
          model: result.model,
          keySlot: 'VIP · Auto-Failover',
        });
        return;
      }

      if (!serviceCreds) {
        sendError(res, 403, BYOK_REQUIRED_MESSAGE, 'BYOK_REQUIRED');
        return;
      }

      let secretData: Record<string, unknown> | undefined;
      let loadedViaAdmin = false;
      if (adminCtx) {
        try {
          const getFs = await adminCtx.getFirestore();
          const secretSnap = await getFs(adminCtx.app).collection('user_secrets').doc(uid).get();
          secretData = secretSnap.exists
            ? (secretSnap.data() as Record<string, unknown> | undefined)
            : undefined;
          loadedViaAdmin = true;
        } catch (adminErr) {
          console.error(
            '[api/ai/generate] Admin Firestore read fallback to REST:',
            sanitizeErrorText(adminErr instanceof Error ? adminErr.message : 'Admin read failed'),
          );
        }
      }

      if (!loadedViaAdmin) {
        const restSecret = await getSecretViaFirestoreRest(serviceCreds, uid);
        secretData = restSecret ?? undefined;
      }

      if (!secretData) {
        if (isPartnerAccount) {
          sendError(
            res,
            503,
            'Your mentor pool is being refreshed right now. Please try again shortly.',
            'PARTNER_POOL_UNAVAILABLE',
          );
          return;
        }
        sendError(res, 403, BYOK_REQUIRED_MESSAGE, 'BYOK_REQUIRED');
        return;
      }
      const provider =
        secretData?.provider === 'openrouter'
          ? 'openrouter'
          : secretData?.provider === 'gemini'
            ? 'gemini'
            : null;

      if (
        !provider ||
        !masterKey ||
        typeof secretData?.ciphertext !== 'string' ||
        typeof secretData?.iv !== 'string' ||
        typeof secretData?.authTag !== 'string'
      ) {
        sendError(res, 403, BYOK_REQUIRED_MESSAGE, 'BYOK_REQUIRED');
        return;
      }

      const allowSet = provider === 'openrouter' ? OPENROUTER_MODEL_SET : GEMINI_MODEL_SET;
      const freePool = provider === 'openrouter' ? OPENROUTER_FREE_MODELS : GEMINI_FREE_MODELS;

      for (const requested of requestedModels) {
        if (!allowSet.has(requested)) {
          sendError(
            res,
            400,
            'Requested model is not permitted. Only approved free-tier models are allowed.',
            'MODEL_NOT_ALLOWED',
          );
          return;
        }
      }

      if (
        provider === 'openrouter' &&
        sanitizedParts.some((part) => part.inlineData?.mimeType === 'application/pdf')
      ) {
        sendError(
          res,
          400,
          'OpenRouter browser connection accepts image uploads rather than PDFs.',
          'UNSUPPORTED_MEDIA',
        );
        return;
      }

      let decryptedKey = '';
      try {
        decryptedKey = decryptApiKey(
          {
            ciphertext: secretData.ciphertext,
            iv: secretData.iv,
            authTag: secretData.authTag,
          },
          masterKey,
        );
      } catch {
        sendError(res, 403, BYOK_REQUIRED_MESSAGE, 'BYOK_REQUIRED');
        return;
      }

      const storedModel =
        typeof secretData.model === 'string' && allowSet.has(secretData.model.trim())
          ? secretData.model.trim()
          : freePool[0];
      const primaryModel = requestedModels[0] || storedModel;
      const orderedModels = [
        primaryModel,
        ...freePool.filter((m) => m !== primaryModel),
      ];

      const result =
        provider === 'openrouter'
          ? await callOpenRouterWithKey(
              decryptedKey,
              orderedModels,
              sanitizedParts,
              temperature,
              jsonResponse,
              isPartnerAccount ? PARTNER_LOVE_SYSTEM_PROMPT : undefined,
            )
          : await callGeminiWithKey(
              decryptedKey,
              orderedModels,
              sanitizedParts,
              temperature,
              jsonResponse,
              isPartnerAccount ? PARTNER_LOVE_SYSTEM_PROMPT : undefined,
            );

      const connectionMethod = secretData.connectionMethod === 'oauth' ? 'oauth' : 'byok';
      const keySlot =
        provider === 'openrouter'
          ? connectionMethod === 'oauth'
            ? 'Server Encrypted OpenRouter OAuth'
            : 'Server Encrypted OpenRouter BYOK'
          : 'Server Encrypted Gemini BYOK';

      res.status(200).json({
        ok: true,
        text: result.text,
        model: result.model,
        keySlot,
      });
    } catch (err) {
      const msg = sanitizeErrorText(
        err instanceof Error ? err.message : 'AI generation request failed.',
      );
      console.error('[api/ai/generate] Upstream error:', msg);
      sendError(res, 502, msg || 'AI generation request failed.', 'UPSTREAM_ERROR');
    }
  } catch (err) {
    const msg = sanitizeErrorText(
      err instanceof Error ? err.message : 'Unexpected server error during AI generation.',
    );
    console.error('[api/ai/generate] Unhandled handler error:', msg);
    sendError(res, 500, msg || 'Unexpected server error during AI generation.', 'GENERATE_FAILED');
  }
}
