import { auth } from '../lib/firebase';

export const GEMINI_UNIFIED_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.5-flash-lite',
] as const;

export const GEMINI_PROXY_ENDPOINT = '/api/gemini';
export const GEMINI_PROXY_TIMEOUT_MS = 18_000;

export interface GeminiProxyPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

export interface GeminiProxyResponse {
  text: string;
  model: string;
  keySlot: string;
}

export class GeminiProxyError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'GeminiProxyError';
    this.status = status;
    this.code = code;
  }
}

export async function callGeminiProxy(params: {
  parts: GeminiProxyPart[];
  temperature?: number;
  jsonResponse?: boolean;
  models?: readonly string[];
}): Promise<GeminiProxyResponse> {
  if (typeof window === 'undefined') {
    throw new GeminiProxyError('Serverless proxy requires browser environment', 400);
  }
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new GeminiProxyError('Sign in required for server AI proxy', 401, 'AUTH_REQUIRED');
  }

  let idToken = '';
  try {
    idToken = await currentUser.getIdToken();
  } catch {
    throw new GeminiProxyError('Unable to obtain Firebase ID token', 401, 'TOKEN_ERROR');
  }

  if (!idToken) {
    throw new GeminiProxyError('Empty Firebase ID token', 401, 'TOKEN_EMPTY');
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), GEMINI_PROXY_TIMEOUT_MS);

  try {
    const response = await fetch(GEMINI_PROXY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        parts: params.parts,
        temperature: params.temperature,
        jsonResponse: Boolean(params.jsonResponse),
        models: params.models ?? GEMINI_UNIFIED_MODELS,
      }),
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const payload = isJson
      ? ((await response.json().catch(() => null)) as Record<string, unknown> | null)
      : null;

    if (!response.ok) {
      const errMsg =
        typeof payload?.error === 'string' && payload.error.trim()
          ? payload.error.trim()
          : `Proxy returned HTTP ${response.status}`;
      const errCode = typeof payload?.code === 'string' ? payload.code : undefined;
      throw new GeminiProxyError(errMsg, response.status, errCode);
    }

    const text = typeof payload?.text === 'string' ? payload.text.trim() : '';
    if (!text) {
      throw new GeminiProxyError('Empty text from Gemini proxy', 502, 'EMPTY_RESPONSE');
    }

    return {
      text,
      model: typeof payload?.model === 'string' ? payload.model : GEMINI_UNIFIED_MODELS[0],
      keySlot: typeof payload?.keySlot === 'string' ? payload.keySlot : 'Server Proxy',
    };
  } catch (error) {
    if (error instanceof GeminiProxyError) throw error;
    const msg =
      error instanceof DOMException && error.name === 'AbortError'
        ? `Proxy timed out after ${GEMINI_PROXY_TIMEOUT_MS}ms`
        : error instanceof Error
          ? error.message
          : 'Network error contacting /api/gemini';
    throw new GeminiProxyError(msg, 0, 'NETWORK_ERROR');
  } finally {
    window.clearTimeout(timeoutId);
  }
}
