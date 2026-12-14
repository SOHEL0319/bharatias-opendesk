import { getConfiguredApiKeyPool } from './mainsExaminerAgent';

export const GEMINI_TEXT_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
] as const;

const REQUEST_TIMEOUT_MS = 12_000;
const MAX_ATTEMPTS = 6;

export interface GeminiTextResult {
  text: string;
  model: string;
  keySlot: string;
}

export async function generateGeminiText(
  prompt: string,
  options: { jsonResponse?: boolean } = {},
): Promise<GeminiTextResult> {
  const keys = getConfiguredApiKeyPool();
  if (keys.length === 0) {
    throw new Error('No Gemini API key configured. Add keys to VITE_GEMINI_API_KEYS or save a student key.');
  }

  // Build unique (key, model) pairs so a single key still tries both 2.5-flash and 2.0-flash on 404/429
  const attemptsPlan: Array<{ keyEntry: (typeof keys)[number]; model: string }> = [];
  for (const model of GEMINI_TEXT_MODELS) {
    for (const keyEntry of keys) {
      attemptsPlan.push({ keyEntry, model });
    }
  }

  const boundedPlan = attemptsPlan.slice(0, MAX_ATTEMPTS);
  const notes: string[] = [];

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

      // On 429/403/401/404/5xx, log status cleanly and rotate to the next key/model slot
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
    `Gemini request failed after ${boundedPlan.length} attempt(s). ${notes.join(' | ')}`,
  );
}

