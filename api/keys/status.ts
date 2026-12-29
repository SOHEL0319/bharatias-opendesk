import crypto from 'node:crypto';
import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

interface ApiRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
}

interface JwkKey {
  kid?: string;
  kty: string;
  n?: string;
  e?: string;
}

const JWK_ENDPOINT =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let cachedJwks: { keys: JwkKey[]; expiresAt: number } | null = null;

function sanitizeErrorText(raw: string): string {
  return raw
    .replace(/-----BEGIN[^-]+PRIVATE KEY-----[\s\S]*?-----END[^-]+PRIVATE KEY-----/g, '[REDACTED_PRIVATE_KEY]')
    .replace(/AIza[0-9A-Za-z\-_]{16,}/g, '[REDACTED]')
    .replace(/sk-[0-9A-Za-z\-_]{12,}/g, '[REDACTED]')
    .replace(/Bearer\s+[^\s]+/gi, 'Bearer [REDACTED]')
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .trim();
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

function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }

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

    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
    });
  }

  const clientEmail = unwrapQuotedValue(process.env.FIREBASE_CLIENT_EMAIL ?? '');
  const privateKeyRaw = unwrapQuotedValue(process.env.FIREBASE_PRIVATE_KEY ?? '');
  if (clientEmail && privateKeyRaw) {
    const projectId = (
      process.env.FIREBASE_PROJECT_ID ||
      process.env.VITE_FIREBASE_PROJECT_ID ||
      'bharatias-opendesk'
    ).trim();
    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey: privateKeyRaw.replace(/\\n/g, '\n'),
      }),
      projectId,
    });
  }

  throw new Error('Server configuration missing: FIREBASE_SERVICE_ACCOUNT_JSON');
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
  cachedJwks = { keys, expiresAt: now + 3_600_000 };
  return keys;
}

async function verifyFirebaseTokenViaJwk(idToken: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
}> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed Firebase ID token');
  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = parseBase64UrlJson<{ alg?: string; kid?: string }>(headerSeg);
  const claims = parseBase64UrlJson<{
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    email?: string;
    email_verified?: boolean;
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
  return {
    uid: claims.sub,
    email: typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : '',
    emailVerified: claims.email_verified === true,
  };
}

function countPartnerPoolKeys(): number {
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
  for (const name of ['SPECIAL_KEY_1', 'SPECIAL_KEY_2', 'SPECIAL_KEY_3', 'SPECIAL_KEY_4', 'SPECIAL_KEY_5', 'SPECIAL_KEY_6', 'GEMINI_API_KEYS', 'GEMINI_API_KEY', 'OPENROUTER_API_KEY', 'GROQ_API_KEY', 'VITE_GEMINI_API_KEYS', 'VITE_GEMINI_API_KEY']) {
    const val = unwrapQuotedValue(process.env[name] ?? '');
    if (val) candidates.push(...val.split(/[,\n;]+/));
  }
  const seen = new Set<string>();
  for (const item of candidates) {
    const clean = unwrapQuotedValue(item);
    if (clean.length >= 16 && !/^(key_project_|your_|placeholder|changeme|example)/i.test(clean)) {
      seen.add(clean);
    }
  }
  return seen.size;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, no-cache, private');

  try {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    const rawAuth = req.headers?.authorization;
    const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) {
      res.status(401).json({ error: 'Unauthorized: Missing Bearer Firebase ID token.' });
      return;
    }

    let app: App | null = null;
    let adminConfigError: string | null = null;
    try {
      app = getFirebaseAdminApp();
    } catch (err) {
      adminConfigError = sanitizeErrorText(
        err instanceof Error
          ? err.message
          : 'Server configuration missing: FIREBASE_SERVICE_ACCOUNT_JSON',
      );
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
      if (app) {
        const decoded = await getAuth(app).verifyIdToken(match[1].trim());
        uid = decoded.uid;
        const decodedEmail =
          typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '';
        isPartnerAccount = Boolean(
          decodedEmail && decoded.email_verified === true && privilegedEmails.includes(decodedEmail),
        );
      } else {
        const verified = await verifyFirebaseTokenViaJwk(match[1].trim());
        uid = verified.uid;
        isPartnerAccount = Boolean(
          verified.email && verified.emailVerified && privilegedEmails.includes(verified.email),
        );
      }
    } catch {
      res.status(401).json({ error: 'Unauthorized: Invalid or expired Firebase ID token.' });
      return;
    }

    if (isPartnerAccount) {
      const poolCount = countPartnerPoolKeys();
      const nowIso = new Date().toISOString();
      res.status(200).json({
        connected: poolCount > 0,
        managed: true,
        online: poolCount > 0,
        poolCount,
        ownerUid: uid,
        provider: 'special-pool',
        connectionMethod: 'byok',
        model: 'VIP · Auto-Failover',
        maskedKey: 'VIP · Auto-Failover',
        connectedAt: nowIso,
        updatedAt: nowIso,
      });
      return;
    }

    if (!app) {
      res.status(200).json({
        connected: false,
        reason: adminConfigError || 'Server configuration missing',
      });
      return;
    }

    const snap = await getFirestore(app).collection('user_secrets').doc(uid).get();
    if (!snap.exists) {
      res.status(200).json({ connected: false });
      return;
    }

    const data = snap.data() as Record<string, unknown> | undefined;
    const provider =
      data?.provider === 'openrouter'
        ? 'openrouter'
        : data?.provider === 'gemini'
          ? 'gemini'
          : null;
    if (
      !provider ||
      typeof data?.ciphertext !== 'string' ||
      typeof data?.iv !== 'string' ||
      typeof data?.authTag !== 'string'
    ) {
      res.status(200).json({ connected: false });
      return;
    }

    const fallbackTimestamp = new Date().toISOString();
    const updatedAt =
      typeof data.updatedAt === 'string' && data.updatedAt ? data.updatedAt : fallbackTimestamp;
    const connectedAt =
      typeof data.connectedAt === 'string' && data.connectedAt ? data.connectedAt : updatedAt;

    res.status(200).json({
      connected: true,
      ownerUid: uid,
      provider,
      connectionMethod: data.connectionMethod === 'oauth' ? 'oauth' : 'byok',
      model: typeof data.model === 'string' ? data.model : '',
      maskedKey: typeof data.maskedKey === 'string' ? data.maskedKey : '••••••',
      connectedAt,
      updatedAt,
    });
  } catch (err) {
    res.status(500).json({
      error: sanitizeErrorText(
        err instanceof Error ? err.message : 'Unable to check key status.',
      ) || 'Unable to check key status.',
      code: 'STATUS_CHECK_FAILED',
    });
  }
}
