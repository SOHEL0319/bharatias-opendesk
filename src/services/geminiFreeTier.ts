import {
  callGeminiProxy,
  GEMINI_UNIFIED_MODELS,
  GeminiProxyError,
} from '../config/aiConfig';
import {
  FreeDailyQuotaError,
  generateWithConnectedAI,
  getConnectedAI,
  hasReachedFreeDailyQuota,
  recordDailyAIUsage,
  triggerConnectAIModal,
} from './aiConnectionService';
import { getConfiguredApiKeyPool } from './mainsExaminerAgent';

export const GEMINI_TEXT_MODELS = GEMINI_UNIFIED_MODELS;

const REQUEST_TIMEOUT_MS = 12_000;
const MAX_ATTEMPTS = 6;

export interface GeminiTextResult {
  text: string;
  model: string;
  keySlot: string;
}

export async function generateGeminiText(
  prompt: string,
  options: { jsonResponse?: boolean; sourceModule?: string } = {},
): Promise<GeminiTextResult> {
  const notes: string[] = [];
  const connected = getConnectedAI();

  if (connected) {
    try {
      return await generateWithConnectedAI({
        parts: [{ text: prompt }],
        temperature: 0.35,
        jsonResponse: Boolean(options.jsonResponse),
      });
    } catch (connectedErr) {
      const msg =
        connectedErr instanceof Error ? connectedErr.message : 'Connected AI unavailable';
      notes.push(`Connected AI: ${msg}`);
    }
  } else if (hasReachedFreeDailyQuota()) {
    triggerConnectAIModal('quota_exceeded', options.sourceModule);
    throw new FreeDailyQuotaError(
      'OpenDesk free daily AI quota reached. Connect OpenRouter or a free Gemini key to continue.',
    );
  }

  try {
    const proxied = await callGeminiProxy({
      parts: [{ text: prompt }],
      temperature: 0.35,
      jsonResponse: Boolean(options.jsonResponse),
      models: GEMINI_TEXT_MODELS,
    });
    if (!connected) {
      recordDailyAIUsage('free');
    }
    return proxied;
  } catch (proxyErr) {
    if (proxyErr instanceof GeminiProxyError && proxyErr.status === 429) {
      notes.push(`Proxy rate-limited (${proxyErr.message})`);
      if (!connected) {
        triggerConnectAIModal('rate_limited', options.sourceModule);
      }
    } else {
      const msg = proxyErr instanceof Error ? proxyErr.message : 'Proxy unavailable';
      notes.push(`Proxy: ${msg}`);
    }
  }

  // 2. Fallback path: student-saved BYOK key (or local dev key pool)
  const keys = getConfiguredApiKeyPool();
  if (keys.length === 0) {
    throw new Error(
      `No server AI proxy or browser Gemini key active (${notes.join(' | ')}).`,
    );
  }

  const attemptsPlan: Array<{ keyEntry: (typeof keys)[number]; model: string }> = [];
  for (const model of GEMINI_TEXT_MODELS) {
    for (const keyEntry of keys) {
      attemptsPlan.push({ keyEntry, model });
    }
  }

  const boundedPlan = attemptsPlan.slice(0, MAX_ATTEMPTS);

  for (const { keyEntry, model } of boundedPlan) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keyEntry.key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.35,
              ...(options.jsonResponse ? { responseMimeType: 'application/json' } : {}),
            },
          }),
        },
      );

      if (response.ok) {
        const payload = (await response.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = payload.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? '')
          .join('\n')
          .trim();
        if (text) return { text, model, keySlot: keyEntry.slotLabel };
        notes.push(`${model}/${keyEntry.slotLabel}: empty response`);
        continue;
      }

      notes.push(`${model}/${keyEntry.slotLabel}: HTTP ${response.status}`);
    } catch (error) {
      const message =
        error instanceof DOMException && error.name === 'AbortError'
          ? `timed out after ${REQUEST_TIMEOUT_MS}ms`
          : error instanceof Error
            ? error.message
            : 'network error';
      notes.push(`${model}/${keyEntry.slotLabel}: ${message}`);
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  throw new Error(
    `Gemini request failed after ${boundedPlan.length} fallback attempt(s). ${notes.join(' | ')}`,
  );
}
