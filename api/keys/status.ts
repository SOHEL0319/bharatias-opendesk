import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
}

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

    let app: App;
    try {
      app = getFirebaseAdminApp();
    } catch (err) {
      res.status(500).json({
        error: sanitizeErrorText(
          err instanceof Error
            ? err.message
            : 'Server configuration missing: FIREBASE_SERVICE_ACCOUNT_JSON',
        ),
        code: 'SERVER_CONFIG_ERROR',
      });
      return;
    }

    let uid = '';
    let isPartnerAccount = false;
    try {
      const decoded = await getAuth(app).verifyIdToken(match[1].trim());
      uid = decoded.uid;
      const privilegedEmails = [
        process.env.SPECIAL_PARTNER_EMAIL,
        process.env.VITE_SPECIAL_PARTNER_EMAIL,
        process.env.COUPLE_ADMIN_EMAIL,
        process.env.VITE_COUPLE_ADMIN_EMAIL,
        process.env.COUPLE_PARTNER_EMAIL,
        process.env.VITE_COUPLE_PARTNER_EMAIL,
      ]
        .map((val) => unwrapQuotedValue(val ?? '').toLowerCase())
        .filter(Boolean);
      const decodedEmail =
        typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '';
      isPartnerAccount = Boolean(
        decodedEmail && decoded.email_verified === true && privilegedEmails.includes(decodedEmail),
      );
    } catch {
      res.status(401).json({ error: 'Unauthorized: Invalid or expired Firebase ID token.' });
      return;
    }

    if (isPartnerAccount) {
      const nowIso = new Date().toISOString();
      res.status(200).json({
        connected: true,
        managed: true,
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
