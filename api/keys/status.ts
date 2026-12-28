import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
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

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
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

  try {
    const snap = await getFirestore(app).collection('user_secrets').doc(uid).get();
    if (!snap.exists) {
      res.status(200).json({ connected: false });
      return;
    }

    const data = snap.data() as Record<string, unknown> | undefined;
    const provider = data?.provider === 'openrouter' ? 'openrouter' : data?.provider === 'gemini' ? 'gemini' : null;
    if (
      !provider ||
      typeof data?.ciphertext !== 'string' ||
      typeof data?.iv !== 'string' ||
      typeof data?.authTag !== 'string'
    ) {
      res.status(200).json({ connected: false });
      return;
    }

    res.status(200).json({
      connected: true,
      ownerUid: uid,
      provider,
      connectionMethod: data.connectionMethod === 'oauth' ? 'oauth' : 'byok',
      model: typeof data.model === 'string' ? data.model : '',
      maskedKey: typeof data.maskedKey === 'string' ? data.maskedKey : '••••••',
      updatedAt:
        typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
    });
  } catch {
    res.status(500).json({ error: 'Unable to check key status.' });
  }
}
