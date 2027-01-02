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
}

interface ServiceAccountCreds {
  projectId: string;
  clientEmail: string;
  privateKey: string;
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

const OPENROUTER_KEY_EXCHANGE_URL = 'https://openrouter.ai/api/v1/auth/keys';
const JWK_ENDPOINT =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const MAX_BODY_BYTES = 32 * 1024;
const VALIDATION_TIMEOUT_MS = 10_000;
let cachedJwks: { keys: JwkKey[]; expiresAt: number } | null = null;
let cachedGoogleAccessToken: { token: string; expiresAt: number } | null = null;

function sanitizeErrorText(raw: string): string {
  return raw
    .replace(/-----BEGIN[^-]+PRIVATE KEY-----[\s\S]*?-----END[^-]+PRIVATE KEY-----/g, '[REDACTED_PRIVATE_KEY]')
    .replace(/AIza[0-9A-Za-z\-_]{16,}/g, '[REDACTED]')
    .replace(/sk-[0-9A-Za-z\-_]{12,}/g, '[REDACTED]')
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
  res.status(statusCode).json({
    ok: false,
    error: sanitizeErrorText(error),
    code,
  });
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
  verifyIdToken: (token: string) => Promise<{ uid: string }>;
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
      return { uid: decoded.uid };
    },
    getFirestore: async () => {
      const mod = await import('firebase-admin/firestore');
      return mod.getFirestore;
    },
  };
}

function parseBase64UrlJson<T>(segment: string): T {
  const padded =
    segment.replace(/-/g, '+').replace(/_/g, '/') +
    '='.repeat((4 - (segment.length % 4)) % 4);
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

function encodeBase64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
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
  cachedJwks = { keys, expiresAt: now + 3_600_000 };
  return keys;
}

async function verifyFirebaseTokenViaJwk(idToken: string): Promise<{ uid: string }> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed Firebase ID token');
  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = parseBase64UrlJson<{ alg?: string; kid?: string }>(headerSeg);
  const claims = parseBase64UrlJson<{
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
  }>(payloadSeg);
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Invalid token algorithm');
  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    'bharatias-opendesk'
  ).trim();
  const nowSec = Math.floor(Date.now() / 1000);
  if (claims.aud !== projectId || claims.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Token project mismatch');
  }
  if (typeof claims.sub !== 'string' || !claims.sub || typeof claims.exp !== 'number' || claims.exp <= nowSec) {
    throw new Error('Token expired or missing subject');
  }
  const jwks = await fetchSecureTokenJwks();
  const matchingKey = jwks.find((k) => k.kid === header.kid);
  if (!matchingKey) throw new Error('Matching public key not found');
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
  if (!verified) throw new Error('Invalid token signature');
  return { uid: claims.sub };
}

async function getGoogleDatastoreToken(creds: ServiceAccountCreds): Promise<string> {
  const nowMs = Date.now();
  if (cachedGoogleAccessToken && cachedGoogleAccessToken.expiresAt > nowMs + 60_000) {
    return cachedGoogleAccessToken.token;
  }
  const iat = Math.floor(nowMs / 1000);
  const exp = iat + 3600;
  const headerB64 = encodeBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimB64 = encodeBase64Url(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: OAUTH_TOKEN_URL,
      iat,
      exp,
    }),
  );
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${headerB64}.${claimB64}`);
  const sigB64 = encodeBase64Url(signer.sign(creds.privateKey));
  const assertion = `${headerB64}.${claimB64}.${sigB64}`;

  const tokenRes = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${encodeURIComponent(assertion)}`,
  });
  const tokenJson = (await tokenRes.json().catch(() => null)) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
  } | null;
  if (!tokenRes.ok || !tokenJson?.access_token) {
    throw new Error(tokenJson?.error_description || `OAuth service-account token failed (${tokenRes.status})`);
  }
  cachedGoogleAccessToken = {
    token: tokenJson.access_token,
    expiresAt: nowMs + (tokenJson.expires_in ?? 3600) * 1000,
  };
  return tokenJson.access_token;
}

async function saveSecretViaFirestoreRest(
  creds: ServiceAccountCreds,
  uid: string,
  fields: Record<string, string>,
  fallbackUpdatedAt: string,
): Promise<{ connectedAt: string }> {
  const accessToken = await getGoogleDatastoreToken(creds);
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    creds.projectId,
  )}/databases/(default)/documents/user_secrets/${encodeURIComponent(uid)}`;

  let connectedAt = fallbackUpdatedAt;
  const existingRes = await fetch(docUrl, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (existingRes.ok) {
    const existingDoc = (await existingRes.json().catch(() => null)) as {
      fields?: Record<string, { stringValue?: string }>;
    } | null;
    const prevConnectedAt = existingDoc?.fields?.connectedAt?.stringValue?.trim();
    if (prevConnectedAt) {
      connectedAt = prevConnectedAt;
    }
  }

  const allStringFields: Record<string, { stringValue: string }> = {
    connectedAt: { stringValue: connectedAt },
  };
  for (const [k, v] of Object.entries(fields)) {
    allStringFields[k] = { stringValue: v };
  }

  const patchRes = await fetch(docUrl, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ fields: allStringFields }),
  });
  if (!patchRes.ok) {
    const errBody = (await patchRes.text().catch(() => '')).trim();
    throw new Error(`Firestore REST PATCH failed (${patchRes.status}): ${errBody.slice(0, 180)}`);
  }
  return { connectedAt };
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

function encryptApiKey(plainKey: string, masterKey: Buffer): {
  ciphertext: string;
  iv: string;
  authTag: string;
} {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', masterKey, iv);
  const encrypted = Buffer.concat([cipher.update(plainKey, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

function maskApiKey(rawKey: string): string {
  const clean = rawKey.trim();
  if (clean.length <= 10) return '••••••';
  return `${clean.slice(0, 6)}••••${clean.slice(-4)}`;
}

function normalizeGeminiModel(raw: unknown): string {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  return (GEMINI_FREE_MODELS as readonly string[]).includes(clean)
    ? clean
    : GEMINI_FREE_MODELS[0];
}

function normalizeOpenRouterModel(raw: unknown): string {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  return (OPENROUTER_FREE_MODELS as readonly string[]).includes(clean)
    ? clean
    : OPENROUTER_FREE_MODELS[0];
}

function extractUpstreamErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return sanitizeErrorText(obj.error);
    }
    if (obj.error && typeof obj.error === 'object' && !Array.isArray(obj.error)) {
      const nested = obj.error as Record<string, unknown>;
      if (typeof nested.message === 'string' && nested.message.trim()) {
        return sanitizeErrorText(nested.message);
      }
    }
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return sanitizeErrorText(obj.message);
    }
  }
  return sanitizeErrorText(fallback);
}

async function verifyGeminiKeyUpstream(
  apiKey: string,
  preferredModel: string,
): Promise<{ ok: boolean; model: string; message: string }> {
  const ordered = [
    preferredModel,
    ...GEMINI_FREE_MODELS.filter((m) => m !== preferredModel),
  ];

  let lastError = 'Google AI Studio rejected this API key.';
  for (const model of ordered) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), VALIDATION_TIMEOUT_MS);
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

      const rawText = await response.text();
      let payload: unknown = null;
      if (rawText.trim()) {
        try {
          payload = JSON.parse(rawText);
        } catch {
          payload = null;
        }
      }
      const errText = extractUpstreamErrorMessage(payload, `HTTP ${response.status} on ${model}`);
      if (
        (response.status === 400 || response.status === 401 || response.status === 403) &&
        /api key not valid|invalid api key|permission denied/i.test(errText)
      ) {
        return {
          ok: false,
          model: preferredModel,
          message: 'Google rejected this API key. Check the key in AI Studio and retry.',
        };
      }
      lastError = errText;
    } catch (err) {
      lastError = sanitizeErrorText(err instanceof Error ? err.message : 'Network error');
    } finally {
      clearTimeout(timer);
    }
  }

  return { ok: false, model: preferredModel, message: lastError };
}

async function exchangeOpenRouterPkce(
  code: string,
  codeVerifier: string,
  challengeMethod: 'S256' | 'plain' = 'S256',
): Promise<{ ok: boolean; statusCode: number; key?: string; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), VALIDATION_TIMEOUT_MS);
  try {
    const response = await fetch(OPENROUTER_KEY_EXCHANGE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        code,
        code_verifier: codeVerifier,
        code_challenge_method: challengeMethod,
      }),
    });

    const rawText = await response.text();
    let parsed: Record<string, unknown> | null = null;
    if (rawText.trim()) {
      try {
        const candidate = JSON.parse(rawText);
        if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
          parsed = candidate as Record<string, unknown>;
        }
      } catch {
        parsed = null;
      }
    }

    const key = typeof parsed?.key === 'string' ? parsed.key.trim() : '';
    if (!response.ok || key.length < 16) {
      const mappedStatus =
        response.status === 401 || response.status === 403
          ? 401
          : response.status >= 500
            ? 502
            : 400;
      const errMsg = extractUpstreamErrorMessage(
        parsed,
        rawText.trim() || `OpenRouter OAuth exchange rejected (HTTP ${response.status || 400}).`,
      );
      console.error(
        `[api/keys/save] OpenRouter PKCE exchange failed (HTTP ${response.status}):`,
        errMsg,
      );
      return {
        ok: false,
        statusCode: mappedStatus,
        error: errMsg || 'OpenRouter OAuth exchange failed.',
      };
    }

    return { ok: true, statusCode: 200, key };
  } catch (err) {
    const errMsg = sanitizeErrorText(
      err instanceof Error ? err.message : 'Unable to reach OpenRouter OAuth exchange.',
    );
    console.error('[api/keys/save] OpenRouter PKCE network error:', errMsg);
    return {
      ok: false,
      statusCode: 502,
      error: errMsg,
    };
  } finally {
    clearTimeout(timer);
  }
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
    let serviceCredsError: string | null = null;
    try {
      serviceCreds = parseServiceAccountCredentials();
    } catch (err) {
      serviceCredsError = sanitizeErrorText(
        err instanceof Error
          ? err.message
          : 'Server configuration missing: FIREBASE_SERVICE_ACCOUNT_JSON',
      );
      console.error('[api/keys/save] Service account parse error:', serviceCredsError);
    }

    let adminCtx: Awaited<ReturnType<typeof getFirebaseAdminContext>> | null = null;
    if (serviceCreds) {
      try {
        adminCtx = await getFirebaseAdminContext(serviceCreds);
      } catch (err) {
        console.error(
          '[api/keys/save] Firebase Admin lazy load fallback to REST:',
          sanitizeErrorText(err instanceof Error ? err.message : 'Admin SDK unavailable'),
        );
      }
    }

    let uid = '';
    try {
      if (adminCtx) {
        const decoded = await adminCtx.verifyIdToken(match[1].trim());
        uid = decoded.uid;
      } else {
        const verified = await verifyFirebaseTokenViaJwk(match[1].trim());
        uid = verified.uid;
      }
    } catch (authErr) {
      console.error(
        '[api/keys/save] Auth verification failed:',
        sanitizeErrorText(authErr instanceof Error ? authErr.message : 'Invalid token'),
      );
      sendError(res, 401, 'Unauthorized: Invalid or expired Firebase ID token.', 'INVALID_TOKEN');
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
        sendError(res, 413, 'Request payload exceeds size limit.', 'PAYLOAD_TOO_LARGE');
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
        sendError(res, 413, 'Request payload exceeds size limit.', 'PAYLOAD_TOO_LARGE');
        return;
      }
      body = rawBody as Record<string, unknown>;
    } catch {
      sendError(res, 400, 'Malformed JSON body.', 'INVALID_BODY');
      return;
    }

    const provider = body.provider === 'openrouter' || body.provider === 'gemini' ? body.provider : null;
    if (!provider) {
      sendError(res, 400, 'Unsupported AI provider.', 'INVALID_BODY');
      return;
    }

    const connectionMethod = body.connectionMethod === 'oauth' ? 'oauth' : 'byok';
    let plainKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';

    if (provider === 'openrouter' && connectionMethod === 'oauth') {
      const code = typeof body.code === 'string' ? body.code.trim() : '';
      const rawVerifier =
        typeof body.codeVerifier === 'string'
          ? body.codeVerifier
          : typeof body.code_verifier === 'string'
            ? body.code_verifier
            : '';
      const codeVerifier = rawVerifier.trim();
      const rawMethod =
        typeof body.codeChallengeMethod === 'string'
          ? body.codeChallengeMethod
          : typeof body.code_challenge_method === 'string'
            ? body.code_challenge_method
            : 'S256';
      const challengeMethod = rawMethod.trim() === 'plain' ? 'plain' : 'S256';
      if (!code || !codeVerifier) {
        sendError(
          res,
          400,
          'Missing OpenRouter OAuth authorization code or PKCE verifier.',
          'INVALID_BODY',
        );
        return;
      }
      if (!serviceCreds || !process.env.KEY_ENCRYPTION_SECRET?.trim()) {
        const missingName = !serviceCreds
          ? serviceCredsError || 'FIREBASE_SERVICE_ACCOUNT_JSON'
          : 'KEY_ENCRYPTION_SECRET';
        console.error('[api/keys/save] Encrypted storage unavailable before exchange:', missingName);
        sendError(
          res,
          503,
          `Server encrypted key storage is not configured on Vercel (${missingName}). Please set FIREBASE_SERVICE_ACCOUNT_JSON and KEY_ENCRYPTION_SECRET in Vercel Project Settings.`,
          'SERVER_CONFIG_ERROR',
        );
        return;
      }
      const exchanged = await exchangeOpenRouterPkce(code, codeVerifier, challengeMethod);
      if (!exchanged.ok || !exchanged.key) {
        sendError(
          res,
          exchanged.statusCode,
          exchanged.error || 'OpenRouter OAuth exchange failed.',
          'OPENROUTER_OAUTH_ERROR',
        );
        return;
      }
      plainKey = exchanged.key;
    }

    if (!serviceCreds) {
      sendError(
        res,
        503,
        serviceCredsError ||
          'Server configuration missing: FIREBASE_SERVICE_ACCOUNT_JSON. Add it in Vercel Settings -> Environment Variables.',
        'SERVER_CONFIG_ERROR',
      );
      return;
    }

    let masterKey: Buffer;
    try {
      masterKey = getMasterEncryptionKey();
    } catch (err) {
      const cfgErr =
        err instanceof Error ? err.message : 'Server configuration missing: KEY_ENCRYPTION_SECRET';
      console.error('[api/keys/save] Master encryption key error:', sanitizeErrorText(cfgErr));
      sendError(res, 503, cfgErr, 'SERVER_CONFIG_ERROR');
      return;
    }

    if (plainKey.length < 16 || plainKey.length > 512) {
      sendError(res, 400, 'Invalid API key length.', 'INVALID_KEY');
      return;
    }

    let validatedModel =
      provider === 'openrouter'
        ? normalizeOpenRouterModel(body.model)
        : normalizeGeminiModel(body.model);

    if (provider === 'gemini') {
      if (!/^AIza[0-9A-Za-z\-_]{20,}$/.test(plainKey)) {
        sendError(
          res,
          400,
          'Google AI Studio API keys start with "AIza..." and must be complete.',
          'INVALID_KEY',
        );
        return;
      }
      const check = await verifyGeminiKeyUpstream(plainKey, validatedModel);
      if (!check.ok) {
        sendError(res, 400, check.message, 'KEY_VALIDATION_FAILED');
        return;
      }
      validatedModel = check.model;
    }

    const encrypted = encryptApiKey(plainKey, masterKey);
    const maskedKey = maskApiKey(plainKey);
    const updatedAt = new Date().toISOString();

    try {
      let connectedAt = updatedAt;
      let storedViaAdmin = false;
      if (adminCtx) {
        try {
          const getFs = await adminCtx.getFirestore();
          const secretDocRef = getFs(adminCtx.app).collection('user_secrets').doc(uid);
          const existingSnap = await secretDocRef.get();
          const existingData = existingSnap.exists
            ? (existingSnap.data() as Record<string, unknown> | undefined)
            : undefined;
          connectedAt =
            typeof existingData?.connectedAt === 'string' && existingData.connectedAt.trim()
              ? existingData.connectedAt.trim()
              : updatedAt;

          await secretDocRef.set({
            ciphertext: encrypted.ciphertext,
            iv: encrypted.iv,
            authTag: encrypted.authTag,
            provider,
            connectionMethod,
            model: validatedModel,
            maskedKey,
            connectedAt,
            updatedAt,
          });
          storedViaAdmin = true;
        } catch (adminFsErr) {
          console.error(
            '[api/keys/save] Admin Firestore write fallback to REST:',
            sanitizeErrorText(adminFsErr instanceof Error ? adminFsErr.message : 'Admin Firestore error'),
          );
        }
      }

      if (!storedViaAdmin) {
        const restRes = await saveSecretViaFirestoreRest(
          serviceCreds,
          uid,
          {
            ciphertext: encrypted.ciphertext,
            iv: encrypted.iv,
            authTag: encrypted.authTag,
            provider,
            connectionMethod,
            model: validatedModel,
            maskedKey,
            updatedAt,
          },
          updatedAt,
        );
        connectedAt = restRes.connectedAt;
      }

      res.status(200).json({
        ok: true,
        connected: true,
        ownerUid: uid,
        provider,
        connectionMethod,
        model: validatedModel,
        maskedKey,
        connectedAt,
        updatedAt,
      });
    } catch (fsErr) {
      const fsMsg = sanitizeErrorText(
        fsErr instanceof Error ? fsErr.message : 'Unable to save encrypted key to Firestore.',
      );
      console.error('[api/keys/save] Firestore write failed:', fsMsg);
      sendError(
        res,
        503,
        `Encrypted key store failed (${fsMsg}). Verify FIREBASE_SERVICE_ACCOUNT_JSON permissions.`,
        'FIRESTORE_WRITE_FAILED',
      );
    }
  } catch (err) {
    const msg = sanitizeErrorText(
      err instanceof Error ? err.message : 'Unable to save encrypted key.',
    );
    console.error('[api/keys/save] Unhandled handler error:', msg);
    sendError(res, 500, msg || 'Unable to save encrypted key.', 'SAVE_KEY_FAILED');
  }
}
