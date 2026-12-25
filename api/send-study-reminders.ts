import crypto from 'node:crypto';

interface CronRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface CronResponse {
  status: (code: number) => CronResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
}

interface ServiceAccountCreds {
  client_email: string;
  private_key: string;
  project_id?: string;
}

interface WebPushSubscriptionRecord {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

interface ReminderDocRecord {
  uid: string;
  reminderEnabled: boolean;
  reminderTime: string;
  timezone: string;
  fcmToken: string | null;
  subscription: WebPushSubscriptionRecord | null;
}

const VALID_SLOTS = ['06:00', '08:00', '19:00', '21:00'] as const;
const SLOT_LABELS: Record<string, string> = {
  '06:00': '06:00 AM IST',
  '08:00': '08:00 AM IST',
  '19:00': '07:00 PM IST',
  '21:00': '09:00 PM IST',
};

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(input: string): Buffer {
  const clean = input.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

function getHeader(req: CronRequest, name: string): string {
  const raw = req.headers[name.toLowerCase()] ?? req.headers[name];
  if (Array.isArray(raw)) return (raw[0] ?? '').trim();
  return typeof raw === 'string' ? raw.trim() : '';
}

function getCurrentIstMinutesAndSlot(): {
  hhmm: string;
  minutesOfDay: number;
  matchedSlots: string[];
} {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date());
  const hh = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const mm = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const nowMinutes = hh * 60 + mm;
  const hhmm = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  // Allow a +/- 10 minute window to tolerate serverless cron jitter cleanly
  const matchedSlots = VALID_SLOTS.filter((slot) => {
    const [sh, sm] = slot.split(':').map(Number);
    const slotMinutes = sh * 60 + sm;
    const directDiff = Math.abs(nowMinutes - slotMinutes);
    const wrapDiff = Math.min(directDiff, 1440 - directDiff);
    return wrapDiff <= 10;
  });

  return { hhmm, minutesOfDay: nowMinutes, matchedSlots };
}

async function getGoogleAccessToken(sa: ServiceAccountCreds): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: [
        'https://www.googleapis.com/auth/datastore',
        'https://www.googleapis.com/auth/firebase.messaging',
      ].join(' '),
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  );

  const unsigned = `${header}.${claims}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const signature = base64UrlEncode(signer.sign(sa.private_key));
  const assertion = `${unsigned}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token exchange failed (${tokenRes.status})`);
  }
  const json = (await tokenRes.json()) as { access_token: string };
  return json.access_token;
}

function parseFirestoreString(field: unknown): string | null {
  if (!field || typeof field !== 'object') return null;
  const val = (field as { stringValue?: unknown }).stringValue;
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function parseFirestoreBool(field: unknown): boolean {
  if (!field || typeof field !== 'object') return false;
  return Boolean((field as { booleanValue?: unknown }).booleanValue);
}

function parseSubscriptionField(field: unknown): WebPushSubscriptionRecord | null {
  if (!field || typeof field !== 'object') return null;
  const mapFields = (field as { mapValue?: { fields?: Record<string, unknown> } }).mapValue?.fields;
  if (!mapFields) return null;
  const endpoint = parseFirestoreString(mapFields.endpoint);
  const keysMap = (mapFields.keys as { mapValue?: { fields?: Record<string, unknown> } } | undefined)
    ?.mapValue?.fields;
  const p256dh = keysMap ? parseFirestoreString(keysMap.p256dh) : null;
  const auth = keysMap ? parseFirestoreString(keysMap.auth) : null;
  if (!endpoint || !p256dh || !auth) return null;
  return { endpoint, keys: { p256dh, auth } };
}

async function fetchEnabledReminders(
  projectId: string,
  accessToken: string,
): Promise<ReminderDocRecord[]> {
  const results: ReminderDocRecord[] = [];
  let pageToken = '';

  do {
    const url = new URL(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/studyReminders`,
    );
    url.searchParams.set('pageSize', '250');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      throw new Error(`Firestore read studyReminders failed (${res.status})`);
    }
    const payload = (await res.json()) as {
      documents?: Array<{ name?: string; fields?: Record<string, unknown> }>;
      nextPageToken?: string;
    };

    for (const doc of payload.documents ?? []) {
      const f = doc.fields ?? {};
      const uid = parseFirestoreString(f.uid) ?? doc.name?.split('/').pop() ?? '';
      const reminderEnabled = parseFirestoreBool(f.reminderEnabled);
      const reminderTime = parseFirestoreString(f.reminderTime) ?? '';
      const timezone = parseFirestoreString(f.timezone) ?? 'Asia/Kolkata';
      if (!uid || !reminderEnabled || !reminderTime) continue;

      results.push({
        uid,
        reminderEnabled,
        reminderTime,
        timezone,
        fcmToken: parseFirestoreString(f.fcmToken),
        subscription: parseSubscriptionField(f.subscription),
      });
    }
    pageToken = payload.nextPageToken ?? '';
  } while (pageToken);

  return results;
}

async function sendFcmV1Push(
  projectId: string,
  accessToken: string,
  fcmToken: string,
  title: string,
  body: string,
): Promise<{ ok: boolean; status: number }> {
  const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: {
        token: fcmToken,
        notification: { title, body },
        data: { url: '/', tag: 'bharatias-study-reminder' },
        webpush: {
          notification: {
            title,
            body,
            icon: '/icon-192.png',
            badge: '/mrs-logo.png',
            tag: 'bharatias-study-reminder',
            renotify: true,
          },
          fcm_options: { link: '/' },
        },
      },
    }),
  });
  return { ok: res.ok, status: res.status };
}

function buildVapidAuthorizationHeader(
  endpointUrl: string,
  vapidPublicKeyB64Url: string,
  vapidPrivateKeyB64Url: string,
  subject: string,
): string {
  const parsedUrl = new URL(endpointUrl);
  const pubRaw = base64UrlDecode(vapidPublicKeyB64Url);
  if (pubRaw.length !== 65 || pubRaw[0] !== 0x04) {
    throw new Error('Invalid VAPID_PUBLIC_KEY format (expected 65-byte uncompressed P-256 point).');
  }
  const x = base64UrlEncode(pubRaw.subarray(1, 33));
  const y = base64UrlEncode(pubRaw.subarray(33, 65));
  const privateKeyObj = crypto.createPrivateKey({
    key: {
      kty: 'EC',
      crv: 'P-256',
      x,
      y,
      d: vapidPrivateKeyB64Url.trim(),
    },
    format: 'jwk',
  });

  const jwtHeader = base64UrlEncode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const jwtClaims = base64UrlEncode(
    JSON.stringify({
      aud: parsedUrl.origin,
      exp: Math.floor(Date.now() / 1000) + 12 * 3600,
      sub: subject,
    }),
  );
  const signingInput = `${jwtHeader}.${jwtClaims}`;
  const sig = crypto.sign('sha256', Buffer.from(signingInput, 'utf8'), {
    key: privateKeyObj,
    dsaEncoding: 'ieee-p1363',
  });

  return `vapid t=${signingInput}.${base64UrlEncode(sig)}, k=${vapidPublicKeyB64Url.trim()}`;
}

function encryptRfc8291WebPush(
  payloadText: string,
  sub: WebPushSubscriptionRecord,
): Buffer {
  const uaPublic = base64UrlDecode(sub.keys.p256dh);
  const authSecret = base64UrlDecode(sub.keys.auth);

  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const sharedSecret = ecdh.computeSecret(uaPublic);
  const salt = crypto.randomBytes(16);

  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0', 'utf8'), uaPublic, asPublic]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', sharedSecret, authSecret, keyInfo, 32));
  const cek = Buffer.from(
    crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0', 'utf8'), 16),
  );
  const nonce = Buffer.from(
    crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0', 'utf8'), 12),
  );

  const paddedPlaintext = Buffer.concat([Buffer.from(payloadText, 'utf8'), Buffer.from([0x02])]);
  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const encrypted = Buffer.concat([cipher.update(paddedPlaintext), cipher.final(), cipher.getAuthTag()]);

  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096, 0);
  const idlen = Buffer.from([asPublic.length]);
  return Buffer.concat([salt, rs, idlen, asPublic, encrypted]);
}

async function sendStandardWebPush(
  sub: WebPushSubscriptionRecord,
  payloadJson: string,
  vapidPublicKey: string,
  vapidPrivateKey: string,
  subject: string,
): Promise<{ ok: boolean; status: number }> {
  const authorization = buildVapidAuthorizationHeader(
    sub.endpoint,
    vapidPublicKey,
    vapidPrivateKey,
    subject,
  );
  const encryptedBody = encryptRfc8291WebPush(payloadJson, sub);

  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      'Content-Type': 'application/octet-stream',
      'Content-Encoding': 'aes128gcm',
      TTL: '3600',
      Urgency: 'high',
    },
    body: new Uint8Array(encryptedBody),
  });
  return { ok: res.ok, status: res.status };
}

export default async function handler(req: CronRequest, res: CronResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const cronSecret = (process.env.CRON_SECRET ?? '').trim();
  const authHeader = getHeader(req, 'authorization');
  const isVercelCron = getHeader(req, 'x-vercel-cron') === '1';

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    res.status(401).json({ error: 'Unauthorized cron invocation.' });
    return;
  }
  if (!cronSecret && !isVercelCron && process.env.VERCEL === '1') {
    // When running in Vercel without CRON_SECRET set, require Vercel's cron header
    res.status(401).json({ error: 'Configure CRON_SECRET or invoke via Vercel Cron.' });
    return;
  }

  const rawServiceAccount = (
    process.env.FIREBASE_SERVICE_ACCOUNT ||
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
    ''
  ).trim();
  if (!rawServiceAccount) {
    res.status(503).json({
      error: 'FIREBASE_SERVICE_ACCOUNT is not configured in server environment variables.',
    });
    return;
  }

  let parsedSa: ServiceAccountCreds;
  try {
    parsedSa = JSON.parse(rawServiceAccount) as ServiceAccountCreds;
  } catch {
    res.status(500).json({ error: 'Invalid FIREBASE_SERVICE_ACCOUNT JSON.' });
    return;
  }

  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    parsedSa.project_id ||
    ''
  ).trim();
  if (!projectId) {
    res.status(500).json({ error: 'FIREBASE_PROJECT_ID could not be resolved.' });
    return;
  }

  const reqUrl = new URL(req.url || '/api/send-study-reminders', 'https://bharatias-opendesk.vercel.app');
  const slotOverride = reqUrl.searchParams.get('slot')?.trim() || '';
  const istNow = getCurrentIstMinutesAndSlot();
  const targetSlots =
    slotOverride && VALID_SLOTS.includes(slotOverride as (typeof VALID_SLOTS)[number])
      ? [slotOverride]
      : istNow.matchedSlots;

  if (targetSlots.length === 0) {
    res.status(200).json({
      ok: true,
      istTime: istNow.hhmm,
      matchedSlots: [],
      dispatched: 0,
      note: 'No study reminder slot matched the current IST window.',
    });
    return;
  }

  const vapidPublicKey = (process.env.VAPID_PUBLIC_KEY || process.env.VITE_FIREBASE_VAPID_KEY || '').trim();
  const vapidPrivateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const vapidSubject = (process.env.VAPID_SUBJECT || 'mailto:support@bharatias-opendesk.vercel.app').trim();

  try {
    const accessToken = await getGoogleAccessToken(parsedSa);
    const docs = await fetchEnabledReminders(projectId, accessToken);
    const dueDocs = docs.filter((d) => targetSlots.includes(d.reminderTime));

    let sent = 0;
    let failed = 0;
    let skippedNoChannel = 0;

    for (const item of dueDocs) {
      const slotLabel = SLOT_LABELS[item.reminderTime] ?? `${item.reminderTime} IST`;
      const title = 'BharatIAS OpenDesk — Daily Study Reminder';
      const body = `Your ${slotLabel} UPSC study session is ready. Complete your 3 units & keep your streak going.`;

      if (item.fcmToken) {
        const fcmRes = await sendFcmV1Push(projectId, accessToken, item.fcmToken, title, body);
        if (fcmRes.ok) sent += 1;
        else failed += 1;
      } else if (item.subscription && vapidPublicKey && vapidPrivateKey) {
        const payloadJson = JSON.stringify({
          title,
          body,
          url: '/',
          tag: 'bharatias-study-reminder',
        });
        const pushRes = await sendStandardWebPush(
          item.subscription,
          payloadJson,
          vapidPublicKey,
          vapidPrivateKey,
          vapidSubject,
        );
        if (pushRes.ok) sent += 1;
        else failed += 1;
      } else {
        skippedNoChannel += 1;
      }
    }

    res.status(200).json({
      ok: true,
      istTime: istNow.hhmm,
      targetSlots,
      totalEnabled: docs.length,
      dueCount: dueDocs.length,
      sent,
      failed,
      skippedNoChannel,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to process scheduled study reminders.',
    });
  }
}
