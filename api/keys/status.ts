import crypto from 'node:crypto';
import type { App } from 'firebase-admin/app';

interface ApiRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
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

const JWK_ENDPOINT =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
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
  const now = Date.now();
  let jwks: JwkKey[];
  if (cachedJwks && cachedJwks.expiresAt > now) {
    jwks = cachedJwks.keys;
  } else {
    const res = await fetch(JWK_ENDPOINT);
    if (!res.ok) throw new Error(`Unable to fetch Google JWKs (${res.status})`);
    const payload = (await res.json()) as { keys?: JwkKey[] };
    jwks = Array.isArray(payload.keys) ? payload.keys : [];
    if (jwks.length === 0) throw new Error('Google JWKs response contained zero keys');
    cachedJwks = { keys: jwks, expiresAt: now + 3_600_000 };
  }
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
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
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

    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET, OPTIONS');
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }

    const rawAuth = req.headers?.authorization;
    const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) {
      res.status(401).json({ ok: false, error: 'Unauthorized: Missing Bearer Firebase ID token.' });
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
    }

    let adminCtx: Awaited<ReturnType<typeof getFirebaseAdminContext>> | null = null;
    if (serviceCreds) {
      try {
        adminCtx = await getFirebaseAdminContext(serviceCreds);
      } catch (err) {
        console.error(
          '[api/keys/status] Firebase Admin lazy load fallback to REST:',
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
    } catch {
      res.status(401).json({ ok: false, error: 'Unauthorized: Invalid or expired Firebase ID token.' });
      return;
    }

    if (isPartnerAccount) {
      const poolCount = countPartnerPoolKeys();
      const nowIso = new Date().toISOString();
      res.status(200).json({
        ok: true,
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

    if (!serviceCreds) {
      res.status(200).json({
        ok: true,
        connected: false,
        reason: adminConfigError || 'Server configuration missing',
      });
      return;
    }

    let data: Record<string, unknown> | null = null;
    let loadedViaAdmin = false;
    if (adminCtx) {
      try {
        const getFs = await adminCtx.getFirestore();
        const snap = await getFs(adminCtx.app).collection('user_secrets').doc(uid).get();
        data = snap.exists ? ((snap.data() as Record<string, unknown>) ?? null) : null;
        loadedViaAdmin = true;
      } catch (adminErr) {
        console.error(
          '[api/keys/status] Admin Firestore read fallback to REST:',
          sanitizeErrorText(adminErr instanceof Error ? adminErr.message : 'Admin read failed'),
        );
      }
    }

    if (!loadedViaAdmin) {
      data = await getSecretViaFirestoreRest(serviceCreds, uid);
    }

    if (!data) {
      res.status(200).json({ ok: true, connected: false });
      return;
    }

    const provider =
      data.provider === 'openrouter'
        ? 'openrouter'
        : data.provider === 'gemini'
          ? 'gemini'
          : null;
    if (
      !provider ||
      typeof data.ciphertext !== 'string' ||
      typeof data.iv !== 'string' ||
      typeof data.authTag !== 'string'
    ) {
      res.status(200).json({ ok: true, connected: false });
      return;
    }

    const fallbackTimestamp = new Date().toISOString();
    const updatedAt =
      typeof data.updatedAt === 'string' && data.updatedAt ? data.updatedAt : fallbackTimestamp;
    const connectedAt =
      typeof data.connectedAt === 'string' && data.connectedAt ? data.connectedAt : updatedAt;

    res.status(200).json({
      ok: true,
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
      ok: false,
      error: sanitizeErrorText(
        err instanceof Error ? err.message : 'Unable to check key status.',
      ) || 'Unable to check key status.',
      code: 'STATUS_CHECK_FAILED',
    });
  }
}
