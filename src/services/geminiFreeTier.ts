import { GEMINI_UNIFIED_MODELS } from '../config/aiConfig';
import {
  BYOK_REQUIRED_MESSAGE,
  ByokRequiredError,
  ensureConnectedAI,
  generateWithConnectedAI,
  triggerConnectAIModal,
} from './aiConnectionService';

export const GEMINI_TEXT_MODELS = GEMINI_UNIFIED_MODELS;

export interface GeminiTextResult {
  text: string;
  model: string;
  keySlot: string;
}

export async function generateGeminiText(
  prompt: string,
  options: { jsonResponse?: boolean; sourceModule?: string } = {},
): Promise<GeminiTextResult> {
  const connected = await ensureConnectedAI();
  if (!connected) {
    triggerConnectAIModal('byok_required', options.sourceModule);
    throw new ByokRequiredError(BYOK_REQUIRED_MESSAGE);
  }

  return await generateWithConnectedAI({
    parts: [{ text: prompt }],
    temperature: 0.35,
    jsonResponse: Boolean(options.jsonResponse),
  });
}
