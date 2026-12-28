import crypto from 'node:crypto';
import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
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
const MAX_BODY_BYTES = 32 * 1024;
const VALIDATION_TIMEOUT_MS = 10_000;

function sanitizeErrorText(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z\-_]{16,}/g, '[REDACTED]')
    .replace(/sk-[0-9A-Za-z\-_]{12,}/g, '[REDACTED]')
    .replace(/Bearer\s+[^\s]+/gi, 'Bearer [REDACTED]')
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .trim();
}

function getFirebaseAdminApp(): App {
  const existing = getApps();
  if (existing.length > 0) {
    return existing[0];
  }

  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    'bharatias-opendesk'
  ).trim();

  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '').trim();
  if (rawJson) {
    const jsonText = rawJson.startsWith('{')
      ? rawJson
      : Buffer.from(rawJson, 'base64').toString('utf8');
    const parsed = JSON.parse(jsonText) as ServiceAccount;
    return initializeApp({
      credential: cert(parsed),
      projectId,
    });
  }

  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL ?? '').trim();
  const privateKeyRaw = (process.env.FIREBASE_PRIVATE_KEY ?? '').trim();
  if (clientEmail && privateKeyRaw) {
    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey: privateKeyRaw.replace(/\\n/g, '\n'),
      }),
      projectId,
    });
  }

  return initializeApp({ projectId });
}

function getMasterEncryptionKey(): Buffer {
  const raw = (process.env.KEY_ENCRYPTION_SECRET ?? '').trim();
  if (!raw) {
    throw new Error('Server encryption secret (KEY_ENCRYPTION_SECRET) is not configured.');
  }
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }
  const maybeBase64 = Buffer.from(raw, 'base64');
  if (maybeBase64.length === 32 && raw.length >= 43) {
    return maybeBase64;
  }
  if (raw.length < 32) {
    throw new Error('KEY_ENCRYPTION_SECRET must be at least 32 characters.');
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

      const payload = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      const errText = sanitizeErrorText(
        payload?.error?.message || `HTTP ${response.status} on ${model}`,
      );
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
): Promise<{ ok: boolean; key?: string; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), VALIDATION_TIMEOUT_MS);
  try {
    const response = await fetch(OPENROUTER_KEY_EXCHANGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        code,
        code_verifier: codeVerifier,
        code_challenge_method: 'S256',
      }),
    });
    const data = (await response.json().catch(() => null)) as {
      key?: string;
      error?: string;
    } | null;
    if (!response.ok || typeof data?.key !== 'string' || data.key.trim().length < 16) {
      return {
        ok: false,
        error: sanitizeErrorText(
          data?.error || `OpenRouter OAuth exchange failed (HTTP ${response.status}).`,
        ),
      };
    }
    return { ok: true, key: data.key.trim() };
  } catch (err) {
    return {
      ok: false,
      error: sanitizeErrorText(
        err instanceof Error ? err.message : 'OpenRouter OAuth exchange failed.',
      ),
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawAuth = req.headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match) {
    res.status(401).json({ error: 'Unauthorized: Missing Bearer Firebase ID token.' });
    return;
  }

  let app: App;
  try {
    app = getFirebaseAdminApp();
  } catch {
    res.status(503).json({ error: 'Server Firebase Admin configuration is unavailable.' });
    return;
  }

  let uid = '';
  try {
    const decoded = await getAuth(app).verifyIdToken(match[1].trim(), true);
    uid = decoded.uid;
  } catch {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired Firebase ID token.' });
    return;
  }

  let masterKey: Buffer;
  try {
    masterKey = getMasterEncryptionKey();
  } catch (err) {
    res.status(503).json({
      error: err instanceof Error ? err.message : 'Server encryption configuration error.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    if (typeof req.body === 'string' && Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
      res.status(413).json({ error: 'Request payload exceeds size limit.' });
      return;
    }
    const rawBody = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    if (
      typeof req.body !== 'string' &&
      Buffer.byteLength(JSON.stringify(rawBody), 'utf8') > MAX_BODY_BYTES
    ) {
      res.status(413).json({ error: 'Request payload exceeds size limit.' });
      return;
    }
    body = rawBody as Record<string, unknown>;
  } catch {
    res.status(400).json({ error: 'Malformed JSON body.' });
    return;
  }

  const provider = body.provider === 'openrouter' || body.provider === 'gemini' ? body.provider : null;
  if (!provider) {
    res.status(400).json({ error: 'Unsupported AI provider.' });
    return;
  }

  const connectionMethod = body.connectionMethod === 'oauth' ? 'oauth' : 'byok';
  let plainKey = typeof body.apiKey === 'string' ? body.apiKey.trim() : '';

  if (provider === 'openrouter' && connectionMethod === 'oauth') {
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const codeVerifier = typeof body.codeVerifier === 'string' ? body.codeVerifier.trim() : '';
    if (!code || !codeVerifier) {
      res.status(400).json({ error: 'Missing OpenRouter OAuth authorization code or verifier.' });
      return;
    }
    const exchanged = await exchangeOpenRouterPkce(code, codeVerifier);
    if (!exchanged.ok || !exchanged.key) {
      res.status(400).json({ error: exchanged.error || 'OpenRouter OAuth failed.' });
      return;
    }
    plainKey = exchanged.key;
  }

  if (plainKey.length < 16 || plainKey.length > 512) {
    res.status(400).json({ error: 'Invalid API key length.' });
    return;
  }

  let validatedModel =
    provider === 'openrouter'
      ? normalizeOpenRouterModel(body.model)
      : normalizeGeminiModel(body.model);

  if (provider === 'gemini') {
    if (!/^AIza[0-9A-Za-z\-_]{20,}$/.test(plainKey)) {
      res.status(400).json({
        error: 'Google AI Studio API keys start with "AIza..." and must be complete.',
      });
      return;
    }
    const check = await verifyGeminiKeyUpstream(plainKey, validatedModel);
    if (!check.ok) {
      res.status(400).json({ error: check.message });
      return;
    }
    validatedModel = check.model;
  }

  try {
    const encrypted = encryptApiKey(plainKey, masterKey);
    const maskedKey = maskApiKey(plainKey);
    const updatedAt = new Date().toISOString();

    await getFirestore(app)
      .collection('user_secrets')
      .doc(uid)
      .set({
        ciphertext: encrypted.ciphertext,
        iv: encrypted.iv,
        authTag: encrypted.authTag,
        provider,
        connectionMethod,
        model: validatedModel,
        maskedKey,
        updatedAt,
      });

    res.status(200).json({
      connected: true,
      ownerUid: uid,
      provider,
      connectionMethod,
      model: validatedModel,
      maskedKey,
      updatedAt,
    });
  } catch (err) {
    const msg = sanitizeErrorText(
      err instanceof Error ? err.message : 'Unable to save encrypted key.',
    );
    res.status(500).json({ error: msg || 'Unable to save encrypted key.' });
  }
}
