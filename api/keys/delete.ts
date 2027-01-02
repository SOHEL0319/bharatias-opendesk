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

async function verifyFirebaseTokenViaJwk(idToken: string): Promise<{ uid: string }> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed Firebase ID token');
  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = parseBase64UrlJson<{ alg?: string; kid?: string }>(headerSeg);
  const claims = parseBase64UrlJson<{ iss?: string; aud?: string; sub?: string; exp?: number }>(
    payloadSeg,
  );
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
    if (jwks.length === 0) throw new Error('Zero Google JWKs returned');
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
  return { uid: claims.sub };
}

async function deleteSecretViaFirestoreRest(creds: ServiceAccountCreds, uid: string): Promise<void> {
  const iat = Math.floor(Date.now() / 1000);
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
  const tokenJson = (await tokenRes.json().catch(() => null)) as { access_token?: string } | null;
  if (!tokenRes.ok || !tokenJson?.access_token) {
    throw new Error(`Service account OAuth failed (${tokenRes.status})`);
  }

  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    creds.projectId,
  )}/databases/(default)/documents/user_secrets/${encodeURIComponent(uid)}`;
  const delRes = await fetch(docUrl, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (!delRes.ok && delRes.status !== 404) {
    throw new Error(`Firestore REST DELETE failed (${delRes.status})`);
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, no-cache, private');
  res.setHeader('Access-Control-Allow-Methods', 'DELETE, POST, OPTIONS');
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

    if (req.method !== 'DELETE' && req.method !== 'POST') {
      res.setHeader('Allow', 'DELETE, POST, OPTIONS');
      res.status(405).json({ ok: false, error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
      return;
    }

    const rawAuth = req.headers?.authorization;
    const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) {
      res.status(401).json({ ok: false, error: 'Unauthorized: Missing Bearer Firebase ID token.', code: 'AUTH_REQUIRED' });
      return;
    }

    let serviceCreds: ServiceAccountCreds | null = null;
    let credsError: string | null = null;
    try {
      serviceCreds = parseServiceAccountCredentials();
    } catch (err) {
      credsError = sanitizeErrorText(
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
          '[api/keys/delete] Firebase Admin lazy load fallback to REST:',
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
    } catch {
      res.status(401).json({ ok: false, error: 'Unauthorized: Invalid or expired Firebase ID token.', code: 'INVALID_TOKEN' });
      return;
    }

    if (!serviceCreds) {
      res.status(503).json({
        ok: false,
        error: credsError || 'Server configuration missing: FIREBASE_SERVICE_ACCOUNT_JSON',
        code: 'SERVER_CONFIG_ERROR',
      });
      return;
    }

    let deletedViaAdmin = false;
    if (adminCtx) {
      try {
        const getFs = await adminCtx.getFirestore();
        await getFs(adminCtx.app).collection('user_secrets').doc(uid).delete();
        deletedViaAdmin = true;
      } catch (adminErr) {
        console.error(
          '[api/keys/delete] Admin Firestore delete fallback to REST:',
          sanitizeErrorText(adminErr instanceof Error ? adminErr.message : 'Admin delete failed'),
        );
      }
    }

    if (!deletedViaAdmin) {
      await deleteSecretViaFirestoreRest(serviceCreds, uid);
    }

    res.status(200).json({ ok: true, connected: false, deleted: true });
  } catch (err) {
    const msg = sanitizeErrorText(
      err instanceof Error ? err.message : 'Unable to delete encrypted key.',
    );
    console.error('[api/keys/delete] Error:', msg);
    res.status(500).json({
      ok: false,
      error: msg || 'Unable to delete encrypted key.',
      code: 'DELETE_KEY_FAILED',
    });
  }
}
