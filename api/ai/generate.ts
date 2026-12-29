import crypto from 'node:crypto';
import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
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

interface SanitizedPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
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

const GEMINI_MODEL_SET = new Set<string>(GEMINI_FREE_MODELS);
const OPENROUTER_MODEL_SET = new Set<string>(OPENROUTER_FREE_MODELS);
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const SHORT_WINDOW_MS = 60_000;
const SHORT_WINDOW_LIMIT = 20;
const HOUR_WINDOW_MS = 3_600_000;
const HOUR_WINDOW_LIMIT = 120;
const UPSTREAM_TIMEOUT_MS = 16_000;
const PARTNER_ATTEMPT_TIMEOUT_MS = 8_500;
const MAX_BODY_BYTES = 14 * 1024 * 1024;
const BYOK_REQUIRED_MESSAGE =
  'Connect your own free Google AI Studio or OpenRouter key to continue. Your key is encrypted on the server and used strictly for your account.';
const PARTNER_LOVE_SYSTEM_PROMPT =
  'You are assisting Mrs Naziya (Wife of NS SOHEL), a deeply loved UPSC Civil Services aspirant aiming to become an IAS Officer in English medium. Maintain 100% strict UPSC factual accuracy (constitutional Articles, Acts, economics data, and Prelims traps) at all times. Use a warm, deeply affectionate, playful, and deeply encouraging tone: greet her warmly ("Hey Mrs Naziya, welcome back love", "So proud of you for showing up today"), celebrate her progress, turn tricky concepts into joyful memorable explanations, gently reassure her with kindness if anything is wrong without ever sounding harsh, and close open-ended answers with a brief sweet note of encouragement. When JSON output is explicitly requested by the user prompt, output strictly valid JSON matching the exact requested keys and embed the affectionate, encouraging warmth inside the natural-language string fields.';

const uidRateLog = new Map<string, number[]>();
let partnerPoolCursor = 0;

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

function decryptApiKey(
  record: { ciphertext: string; iv: string; authTag: string },
  masterKey: Buffer,
): string {
  const iv = Buffer.from(record.iv, 'base64');
  const authTag = Buffer.from(record.authTag, 'base64');
  const ciphertext = Buffer.from(record.ciphertext, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', masterKey, iv);
  decipher.setAuthTag(authTag);
  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8').trim();
  if (!plain) {
    throw new Error('Empty decrypted key.');
  }
  return plain;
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

async function callGeminiWithKey(
  apiKey: string,
  orderedModels: string[],
  parts: SanitizedPart[],
  temperature: number,
  jsonResponse: boolean,
  systemInstruction?: string,
  timeoutMs: number = UPSTREAM_TIMEOUT_MS,
  failFastOnRateLimit = false,
): Promise<{ text: string; model: string }> {
  let lastError = 'Gemini upstream failed.';
  for (const model of orderedModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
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
            ...(systemInstruction
              ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
              : {}),
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature,
              ...(jsonResponse ? { responseMimeType: 'application/json' } : {}),
            },
          }),
        },
      );

      const payload = (await response.json().catch(() => null)) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        error?: { message?: string };
      } | null;

      if (response.ok) {
        const text = payload?.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? '')
          .join('\n')
          .trim();
        if (text) {
          return { text, model };
        }
        lastError = `${model}: empty response`;
      } else {
        lastError = sanitizeErrorText(
          payload?.error?.message || `HTTP ${response.status} on ${model}`,
        );
        if (
          failFastOnRateLimit &&
          (response.status === 429 || response.status === 401 || response.status === 403 || response.status >= 500)
        ) {
          throw new Error(lastError);
        }
      }
    } catch (err) {
      lastError = sanitizeErrorText(err instanceof Error ? err.message : 'Network error');
      if (failFastOnRateLimit && /abort|timeout|network|429|401|403|HTTP 5/i.test(lastError)) {
        throw new Error(lastError);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(lastError);
}

async function callOpenRouterWithKey(
  apiKey: string,
  orderedModels: string[],
  parts: SanitizedPart[],
  temperature: number,
  jsonResponse: boolean,
  systemInstruction?: string,
  timeoutMs: number = UPSTREAM_TIMEOUT_MS,
  failFastOnRateLimit = false,
): Promise<{ text: string; model: string }> {
  const hasMedia = parts.some((p) => Boolean(p.inlineData));
  const contentPayload = hasMedia
    ? parts
        .map((p) => {
          if (p.text) return { type: 'text', text: p.text };
          if (p.inlineData) {
            return {
              type: 'image_url',
              image_url: {
                url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`,
              },
            };
          }
          return null;
        })
        .filter(Boolean)
    : parts.map((p) => p.text ?? '').join('\n').trim();

  const messages = systemInstruction
    ? [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: contentPayload },
      ]
    : [{ role: 'user', content: contentPayload }];

  let lastError = 'OpenRouter free-model request failed.';
  for (const model of orderedModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(OPENROUTER_CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://bharatias-opendesk.vercel.app',
          'X-Title': 'BharatIAS OpenDesk',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature,
          ...(jsonResponse ? { response_format: { type: 'json_object' } } : {}),
          messages,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
        model?: string;
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        lastError = sanitizeErrorText(
          data?.error?.message || `OpenRouter HTTP ${response.status} on ${model}`,
        );
        if (
          failFastOnRateLimit &&
          (response.status === 429 || response.status === 401 || response.status === 403 || response.status >= 500)
        ) {
          throw new Error(lastError);
        }
        continue;
      }

      const rawContent = data?.choices?.[0]?.message?.content;
      const text = Array.isArray(rawContent)
        ? rawContent.map((c) => c.text ?? '').join('\n').trim()
        : typeof rawContent === 'string'
          ? rawContent.trim()
          : '';
      if (!text) {
        lastError = `${model}: empty response`;
        continue;
      }

      return { text, model: data?.model || model };
    } catch (err) {
      lastError = sanitizeErrorText(err instanceof Error ? err.message : 'Network error');
      if (failFastOnRateLimit && /abort|timeout|network|429|401|403|HTTP 5/i.test(lastError)) {
        throw new Error(lastError);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(lastError);
}

interface PartnerKeyEntry {
  provider: 'gemini' | 'openrouter';
  key: string;
}

function getSpecialPartnerKeyPool(): PartnerKeyEntry[] {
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

  const slotEnvNames = [
    'SPECIAL_KEY_1',
    'SPECIAL_KEY_2',
    'SPECIAL_KEY_3',
    'SPECIAL_KEY_4',
    'SPECIAL_KEY_5',
    'SPECIAL_KEY_6',
  ];
  for (const envName of slotEnvNames) {
    const val = unwrapQuotedValue(process.env[envName] ?? '');
    if (val) candidates.push(val);
  }

  const seen = new Set<string>();
  const pool: PartnerKeyEntry[] = [];
  for (const rawItem of candidates) {
    const clean = unwrapQuotedValue(rawItem);
    if (clean.length < 16 || seen.has(clean)) continue;
    seen.add(clean);
    pool.push({
      provider: clean.startsWith('AIza') ? 'gemini' : 'openrouter',
      key: clean,
    });
  }
  return pool;
}

async function callPartnerFailoverPool(
  pool: PartnerKeyEntry[],
  parts: SanitizedPart[],
  temperature: number,
  jsonResponse: boolean,
): Promise<{ text: string; model: string }> {
  const hasPdf = parts.some((part) => part.inlineData?.mimeType === 'application/pdf');
  const eligible = hasPdf ? pool.filter((entry) => entry.provider === 'gemini') : pool;
  if (eligible.length === 0) {
    throw new Error(
      hasPdf
        ? 'Please upload JPEG or PNG photos of your handwritten sheets for vision evaluation.'
        : 'Partner AI key pool is not configured.',
    );
  }

  const startIdx = partnerPoolCursor % eligible.length;
  partnerPoolCursor = (partnerPoolCursor + 1) % 1_000_000;
  const rotated = [...eligible.slice(startIdx), ...eligible.slice(0, startIdx)];

  let lastError = 'All failover keys are temporarily busy.';
  for (const entry of rotated) {
    try {
      if (entry.provider === 'gemini') {
        return await callGeminiWithKey(
          entry.key,
          [...GEMINI_FREE_MODELS],
          parts,
          temperature,
          jsonResponse,
          PARTNER_LOVE_SYSTEM_PROMPT,
          PARTNER_ATTEMPT_TIMEOUT_MS,
          true,
        );
      }
      return await callOpenRouterWithKey(
        entry.key,
        [...OPENROUTER_FREE_MODELS],
        parts,
        temperature,
        jsonResponse,
        PARTNER_LOVE_SYSTEM_PROMPT,
        PARTNER_ATTEMPT_TIMEOUT_MS,
        true,
      );
    } catch (err) {
      lastError = sanitizeErrorText(err instanceof Error ? err.message : 'Failover retry');
    }
  }
  throw new Error(lastError);
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader('Cache-Control', 'no-store, no-cache, private');

  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    const rawAuth = req.headers?.authorization;
    const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) {
      res.status(401).json({ error: 'Unauthorized: Missing Bearer Firebase ID token.', code: 'AUTH_REQUIRED' });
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
      res.status(401).json({ error: 'Unauthorized: Invalid or expired Firebase ID token.', code: 'INVALID_TOKEN' });
      return;
    }

    const partnerPool = isPartnerAccount ? getSpecialPartnerKeyPool() : [];
    const usesManagedPartnerPool = isPartnerAccount && partnerPool.length > 0;

    let masterKey: Buffer | null = null;
    if (!usesManagedPartnerPool) {
      try {
        masterKey = getMasterEncryptionKey();
      } catch (err) {
        if (isPartnerAccount) {
          res.status(503).json({
            error: 'Your mentor is taking a brief pause. Please try again in a moment.',
            code: 'PARTNER_POOL_UNAVAILABLE',
          });
          return;
        }
        res.status(500).json({
          error: sanitizeErrorText(
            err instanceof Error ? err.message : 'Server configuration missing: KEY_ENCRYPTION_SECRET',
          ),
          code: 'SERVER_CONFIG_ERROR',
        });
        return;
      }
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

    let body: Record<string, unknown>;
    try {
      if (typeof req.body === 'string' && Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        res.status(413).json({ error: 'Payload exceeds server size cap.' });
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
        res.status(413).json({ error: 'Payload exceeds server size cap.' });
        return;
      }
      body = rawBody as Record<string, unknown>;
    } catch {
      res.status(400).json({ error: 'Malformed JSON body.' });
      return;
    }

    const rawParts = Array.isArray(body.parts) ? body.parts : [];
    if (rawParts.length === 0 || rawParts.length > 6) {
      res.status(400).json({ error: 'Request must include 1 to 6 content parts.' });
      return;
    }

    const sanitizedParts: SanitizedPart[] = [];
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
      res.status(400).json({ error: 'No valid text or media parts provided.' });
      return;
    }

    const rawTemp = typeof body.temperature === 'number' ? body.temperature : 0.35;
    const temperature = Math.max(0, Math.min(1, rawTemp));
    const jsonResponse = Boolean(body.jsonResponse);

    const requestedModels: string[] = [];
    if (typeof body.model === 'string' && body.model.trim()) {
      requestedModels.push(body.model.trim());
    }
    if (Array.isArray(body.models)) {
      for (const item of body.models) {
        if (typeof item === 'string' && item.trim()) {
          requestedModels.push(item.trim());
        }
      }
    }

    try {
      if (usesManagedPartnerPool) {
        const result = await callPartnerFailoverPool(
          partnerPool,
          sanitizedParts,
          temperature,
          jsonResponse,
        );
        res.status(200).json({
          text: result.text,
          model: result.model,
          keySlot: 'VIP · Auto-Failover',
        });
        return;
      }

      const secretSnap = await getFirestore(app).collection('user_secrets').doc(uid).get();
      if (!secretSnap.exists) {
        if (isPartnerAccount) {
          res.status(503).json({
            error: 'Your mentor pool is being refreshed right now. Please try again shortly.',
            code: 'PARTNER_POOL_UNAVAILABLE',
          });
          return;
        }
        res.status(403).json({ error: BYOK_REQUIRED_MESSAGE, code: 'BYOK_REQUIRED' });
        return;
      }

      const secretData = secretSnap.data() as Record<string, unknown> | undefined;
      const provider =
        secretData?.provider === 'openrouter'
          ? 'openrouter'
          : secretData?.provider === 'gemini'
            ? 'gemini'
            : null;

      if (
        !provider ||
        !masterKey ||
        typeof secretData?.ciphertext !== 'string' ||
        typeof secretData?.iv !== 'string' ||
        typeof secretData?.authTag !== 'string'
      ) {
        res.status(403).json({ error: BYOK_REQUIRED_MESSAGE, code: 'BYOK_REQUIRED' });
        return;
      }

      const allowSet = provider === 'openrouter' ? OPENROUTER_MODEL_SET : GEMINI_MODEL_SET;
      const freePool = provider === 'openrouter' ? OPENROUTER_FREE_MODELS : GEMINI_FREE_MODELS;

      for (const requested of requestedModels) {
        if (!allowSet.has(requested)) {
          res.status(400).json({
            error: 'Requested model is not permitted. Only approved free-tier models are allowed.',
            code: 'MODEL_NOT_ALLOWED',
          });
          return;
        }
      }

      if (
        provider === 'openrouter' &&
        sanitizedParts.some((part) => part.inlineData?.mimeType === 'application/pdf')
      ) {
        res.status(400).json({
          error: 'OpenRouter browser connection accepts image uploads rather than PDFs.',
        });
        return;
      }

      let decryptedKey = '';
      try {
        decryptedKey = decryptApiKey(
          {
            ciphertext: secretData.ciphertext,
            iv: secretData.iv,
            authTag: secretData.authTag,
          },
          masterKey,
        );
      } catch {
        res.status(403).json({ error: BYOK_REQUIRED_MESSAGE, code: 'BYOK_REQUIRED' });
        return;
      }

      const storedModel =
        typeof secretData.model === 'string' && allowSet.has(secretData.model.trim())
          ? secretData.model.trim()
          : freePool[0];
      const primaryModel = requestedModels[0] || storedModel;
      const orderedModels = [
        primaryModel,
        ...freePool.filter((m) => m !== primaryModel),
      ];

      const result =
        provider === 'openrouter'
          ? await callOpenRouterWithKey(
              decryptedKey,
              orderedModels,
              sanitizedParts,
              temperature,
              jsonResponse,
              isPartnerAccount ? PARTNER_LOVE_SYSTEM_PROMPT : undefined,
            )
          : await callGeminiWithKey(
              decryptedKey,
              orderedModels,
              sanitizedParts,
              temperature,
              jsonResponse,
              isPartnerAccount ? PARTNER_LOVE_SYSTEM_PROMPT : undefined,
            );

      const connectionMethod = secretData.connectionMethod === 'oauth' ? 'oauth' : 'byok';
      const keySlot =
        provider === 'openrouter'
          ? connectionMethod === 'oauth'
            ? 'Server Encrypted OpenRouter OAuth'
            : 'Server Encrypted OpenRouter BYOK'
          : 'Server Encrypted Gemini BYOK';

      res.status(200).json({
        text: result.text,
        model: result.model,
        keySlot,
      });
    } catch (err) {
      const msg = sanitizeErrorText(
        err instanceof Error ? err.message : 'AI generation request failed.',
      );
      res.status(502).json({
        error: msg || 'AI generation request failed.',
        code: 'UPSTREAM_ERROR',
      });
    }
  } catch (err) {
    const msg = sanitizeErrorText(
      err instanceof Error ? err.message : 'Unexpected server error during AI generation.',
    );
    res.status(500).json({
      error: msg || 'Unexpected server error during AI generation.',
      code: 'GENERATE_FAILED',
    });
  }
}
