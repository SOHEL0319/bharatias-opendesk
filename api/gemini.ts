import crypto from 'node:crypto';

interface ProxyRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ProxyResponse {
  status: (code: number) => ProxyResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
}

interface JwkKey {
  kid?: string;
  kty: string;
  n?: string;
  e?: string;
  alg?: string;
  use?: string;
}

const UNIFIED_GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.5-flash-lite',
] as const;

const ALLOWED_MODEL_SET = new Set<string>(UNIFIED_GEMINI_MODELS);
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const JWK_ENDPOINT =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const SHORT_WINDOW_MS = 60_000;
const SHORT_WINDOW_LIMIT = 20;
const HOUR_WINDOW_MS = 3_600_000;
const HOUR_WINDOW_LIMIT = 120;
const UPSTREAM_TIMEOUT_MS = 14_000;
const MAX_ATTEMPTS = 6;
const MAX_BODY_BYTES = 14 * 1024 * 1024;

let cachedJwks: { keys: JwkKey[]; expiresAt: number } | null = null;
const uidRateLog = new Map<string, number[]>();

function isValidServerKey(raw: string): boolean {
  const clean = raw.trim();
  if (!clean || clean.length < 16) return false;
  if (clean.startsWith('key_project_') || /^your_/i.test(clean)) return false;
  return true;
}

function getServerGeminiKeys(): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  const poolRaw = process.env.GEMINI_API_KEYS ?? '';
  for (const part of poolRaw.split(',')) {
    const trimmed = part.trim();
    if (isValidServerKey(trimmed) && !seen.has(trimmed)) {
      seen.add(trimmed);
      keys.push(trimmed);
    }
  }
  const single = (process.env.GEMINI_API_KEY ?? '').trim();
  if (isValidServerKey(single) && !seen.has(single)) {
    keys.push(single);
  }
  return keys;
}

function sanitizeKeyFromText(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z\-_]{16,}/g, '[REDACTED_KEY]')
    .replace(/\?key=[^&\s"']+/gi, '?key=[REDACTED]');
}

function parseBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/') +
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

async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string }> {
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
    auth_time?: number;
  }>(payloadSeg);

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid Firebase token algorithm or key ID');
  }

  const projectId =
    (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'bharatias-opendesk').trim();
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

  return { uid: claims.sub };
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

export default async function handler(req: ProxyRequest, res: ProxyResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawAuth = req.headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth ?? '';
  const tokenMatch = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!tokenMatch) {
    res.status(401).json({ error: 'Missing Bearer Firebase ID token', code: 'AUTH_REQUIRED' });
    return;
  }

  let uid = '';
  try {
    const verified = await verifyFirebaseIdToken(tokenMatch[1].trim());
    uid = verified.uid;
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : 'Invalid Firebase token',
      code: 'INVALID_TOKEN',
    });
    return;
  }

  const limitCheck = checkRateLimit(uid);
  if (!limitCheck.allowed) {
    res.setHeader('Retry-After', String(limitCheck.retryAfterSec ?? 60));
    res.status(429).json({
      error: 'Rate limit exceeded. Please wait briefly before sending another AI request.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const serverKeys = getServerGeminiKeys();
  if (serverKeys.length === 0) {
    res.status(503).json({
      error: 'Server Gemini keys are not configured (set GEMINI_API_KEYS in Vercel env).',
      code: 'NO_SERVER_KEY',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    if (typeof req.body === 'string' && Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
      res.status(413).json({ error: 'Payload exceeds server proxy size cap' });
      return;
    }
    const rawBody = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      res.status(400).json({ error: 'Invalid JSON request body' });
      return;
    }
    if (typeof req.body !== 'string' && Buffer.byteLength(JSON.stringify(rawBody), 'utf8') > MAX_BODY_BYTES) {
      res.status(413).json({ error: 'Payload exceeds server proxy size cap' });
      return;
    }
    body = rawBody as Record<string, unknown>;
  } catch {
    res.status(400).json({ error: 'Malformed JSON body' });
    return;
  }

  const rawParts = Array.isArray(body.parts) ? body.parts : [];
  if (rawParts.length === 0 || rawParts.length > 6) {
    res.status(400).json({ error: 'Request must include 1 to 6 content parts' });
    return;
  }

  const sanitizedParts: Array<Record<string, unknown>> = [];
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
    res.status(400).json({ error: 'No valid text or image/PDF parts provided' });
    return;
  }

  const requestedModels = Array.isArray(body.models)
    ? body.models.filter((m): m is string => typeof m === 'string' && ALLOWED_MODEL_SET.has(m))
    : [];
  const modelsToTry =
    requestedModels.length > 0 ? requestedModels : [...UNIFIED_GEMINI_MODELS];

  const rawTemp = typeof body.temperature === 'number' ? body.temperature : 0.3;
  const temperature = Math.max(0, Math.min(1, rawTemp));
  const jsonResponse = Boolean(body.jsonResponse);

  const attemptPlan: Array<{ model: string; key: string; slotLabel: string }> = [];
  // Interleave keys/models round-robin per model so MAX_ATTEMPTS tries all models even with >=6 keys
  for (let keyIdx = 0; keyIdx < serverKeys.length; keyIdx++) {
    for (const model of modelsToTry) {
      attemptPlan.push({
        model,
        key: serverKeys[keyIdx],
        slotLabel: `Server Key #${keyIdx + 1}`,
      });
    }
  }
  // Keep primary model first per key while guaranteeing every fallback model appears within MAX_ATTEMPTS
  const balancedPlan: Array<{ model: string; key: string; slotLabel: string }> = [];
  for (const model of modelsToTry) {
    if (serverKeys[0]) balancedPlan.push({ model, key: serverKeys[0], slotLabel: 'Server Key #1' });
  }
  for (const item of attemptPlan) {
    if (!balancedPlan.some((b) => b.model === item.model && b.key === item.key)) {
      balancedPlan.push(item);
    }
  }

  const boundedPlan = balancedPlan.slice(0, MAX_ATTEMPTS);
  const failures: string[] = [];

  for (const { model, key, slotLabel } of boundedPlan) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

    try {
      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model,
        )}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: 'user', parts: sanitizedParts }],
            generationConfig: {
              temperature,
              ...(jsonResponse ? { responseMimeType: 'application/json' } : {}),
            },
          }),
        },
      );

      if (upstream.ok) {
        const data = (await upstream.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? '')
          .join('\n')
          .trim();
        if (text) {
          res.status(200).json({ text, model, keySlot: slotLabel });
          return;
        }
        failures.push(`${model}/${slotLabel}: empty output`);
        continue;
      }

      failures.push(`${model}/${slotLabel}: HTTP ${upstream.status}`);
      if (upstream.status === 400 || upstream.status === 404) {
        break;
      }
    } catch (err) {
      const msg =
        err instanceof Error ? sanitizeKeyFromText(err.message) : 'upstream error';
      failures.push(`${model}/${slotLabel}: ${msg}`);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  res.status(502).json({
    error: `All ${boundedPlan.length} server Gemini attempts failed (${failures.slice(0, 2).join(' | ')})`,
    code: 'UPSTREAM_EXHAUSTED',
  });
}
