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

  if (req.method !== 'DELETE' && req.method !== 'POST') {
    res.setHeader('Allow', 'DELETE, POST');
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
    await getFirestore(app).collection('user_secrets').doc(uid).delete();
    res.status(200).json({ connected: false, deleted: true });
  } catch {
    res.status(500).json({ error: 'Unable to delete encrypted key.' });
  }
}
