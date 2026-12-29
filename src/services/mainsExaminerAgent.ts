import { GEMINI_UNIFIED_MODELS } from '../config/aiConfig';
import { DailyMainsQuestionSpec } from '../data/mainsQuestionsGenerator';
import {
  BYOK_REQUIRED_MESSAGE,
  ByokRequiredError,
  ensureConnectedAI,
  generateWithConnectedAI,
  getConnectedAI,
  isManagedPartnerAccount,
  triggerConnectAIModal,
} from './aiConnectionService';
import { recordMainsFeedbackMistakes } from './mistakeVaultService';
import { sanitizeAssetUrl } from '../utils/security';

export const USER_GEMINI_KEY_STORAGE = 'bharatias_user_gemini_key';

export const GEMINI_FREE_VISION_MODELS = GEMINI_UNIFIED_MODELS;

export const AI_STUDIO_SETUP_URL = 'https://aistudio.google.com/apikey';

export const AI_STUDIO_SETUP_STEPS: string[] = [
  'BharatIAS OpenDesk uses strict BYOK (Bring Your Own Key) mode so each student evaluates securely on their own free quota.',
  'Visit aistudio.google.com/apikey or connect OpenRouter free tier in Connect AI.',
  'Your key stays AES-GCM encrypted in your browser under your active account and is never uploaded to any server.',
];

export interface ConfiguredApiKeyEntry {
  slotLabel: string;
  source: 'student_local' | 'env_pool' | 'env_single';
  key: string;
}

export interface PreparedAnswerSheet {
  id: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
  isPdf: boolean;
  base64Data: string;
  previewUrl: string | null;
  originalBytes: number;
  optimizedBytes: number;
  width?: number;
  height?: number;
}

export interface RubricCriterionScore {
  score: number;
  maxScore: number;
  remark: string;
}

export interface MainsExaminerEvaluation {
  marksAwarded: number;
  maxMarks: 10 | 15;
  rubricScores: {
    introduction: RubricCriterionScore;
    directiveAndContent: RubricCriterionScore;
    presentationAndDiagrams: RubricCriterionScore;
    wayForwardAndConclusion: RubricCriterionScore;
  };
  ocrTranscriptionSummary: string;
  whatWentWell: string[];
  missingPointsArticlesData: string[];
  modelTopperFramework: {
    intro: string;
    bodyPoints: string[];
    diagramIdea: string;
    wayForward: string;
  };
  examinerVerdict: string;
  evaluatedByModel: string;
  keySlotUsed: string;
  evaluationMode?: 'live_vision' | 'live_ai' | 'offline_rubric';
  fallbackReason?: string;
  evaluatedAt: string;
}

export type MainsEvaluationResult = MainsExaminerEvaluation;

export interface EvaluateMainsAnswerParams {
  questionSpec: DailyMainsQuestionSpec;
  sheets: PreparedAnswerSheet[];
  typedAnswerText?: string;
  timeTakenSec: number;
  submittedWithinGrace: boolean;
  onStatusUpdate?: (status: string) => void;
}

export function getSavedUserGeminiKey(): string {
  return getConnectedAI()?.maskedKey ?? '';
}

export function saveUserGeminiKey(_rawKey: string): void {
  triggerConnectAIModal('manual', 'Mains Pad');
}

export function clearUserGeminiKey(): void {
  try {
    localStorage.removeItem(USER_GEMINI_KEY_STORAGE);
  } catch {
  }
}

export function getConfiguredApiKeyPool(): ConfiguredApiKeyEntry[] {
  return [];
}

export function isLiveGeminiAvailable(): boolean {
  return Boolean(getConnectedAI());
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const safeUrl = sanitizeAssetUrl(objectUrl);
    if (!safeUrl) {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Selected image URL failed safety validation.'));
      return;
    }
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unsupported or corrupt image file.'));
    };
    img.src = safeUrl;
  });
}

export async function prepareHandwrittenSheetFile(
  file: File,
  indexSeed: number,
): Promise<PreparedAnswerSheet> {
  const id = `sheet_${Date.now()}_${indexSeed}_${Math.random().toString(36).slice(2, 7)}`;

  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    if (file.size > 3.2 * 1024 * 1024) {
      throw new Error(`PDF "${file.name}" exceeds 3.2 MB serverless upload limit. Please compress the PDF or upload clear mobile photos.`);
    }
    const dataUrl = await readBlobAsDataUrl(file);
    const commaIdx = dataUrl.indexOf(',');
    const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    return {
      id,
      fileName: file.name,
      mimeType: 'application/pdf',
      isPdf: true,
      base64Data,
      previewUrl: null,
      originalBytes: file.size,
      optimizedBytes: file.size,
    };
  }

  const img = await loadImageElement(file);

  const MAX_EDGE = 1600;
  let targetW = img.naturalWidth || img.width;
  let targetH = img.naturalHeight || img.height;

  if (targetW > MAX_EDGE || targetH > MAX_EDGE) {
    const scale = MAX_EDGE / Math.max(targetW, targetH);
    targetW = Math.max(1, Math.round(targetW * scale));
    targetH = Math.max(1, Math.round(targetH * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas unavailable for image optimization.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
  const commaIdx = optimizedDataUrl.indexOf(',');
  const base64Data = commaIdx >= 0 ? optimizedDataUrl.slice(commaIdx + 1) : optimizedDataUrl;
  const optimizedBytes = Math.round((base64Data.length * 3) / 4);
  const previewBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Unable to prepare a safe image preview.'))),
      'image/jpeg',
      0.82,
    );
  });

  return {
    id,
    fileName: file.name || `Page_${indexSeed + 1}.jpg`,
    mimeType: 'image/jpeg',
    isPdf: false,
    base64Data,
    previewUrl: URL.createObjectURL(previewBlob),
    originalBytes: file.size,
    optimizedBytes,
    width: targetW,
    height: targetH,
  };
}

function buildExaminerSystemPrompt(
  spec: DailyMainsQuestionSpec,
  hasUploadedSheets: boolean,
  typedAnswerText: string,
  submittedWithinGrace: boolean,
): string {
  const maxIntro = spec.maxMarks === 10 ? 2 : 3;
  const maxBody = spec.maxMarks === 10 ? 4 : 6;
  const maxPres = spec.maxMarks === 10 ? 2 : 3;
  const maxWay = spec.maxMarks === 10 ? 2 : 3;
  const partnerWarmthDirective = isManagedPartnerAccount()
    ? '\nTONE DIRECTIVE FOR MENTOR COMMENTS: Keep UPSC scoring honest and accurate, while addressing Mrs Naziya with genuine warmth, love, and encouragement in your overallVerdict and feedback comments ("Hey Mrs Naziya, welcome back love", celebrate what she did well, gently cushion weak points without harshness, and add an uplifting closing sentence).\n'
    : '';

  return `You are a senior UPSC Civil Services Examination (CSE) Mains Evaluator auditing a student's answer strictly on the UPSC Mains rubric.${partnerWarmthDirective}

ACTIVE LEVEL & QUESTION CONTEXT:
- Level: ${spec.dayNumber} (${spec.tierLabel}) | Paper: ${spec.gsPaper} | Subject: ${spec.subject}
- Topic Focus: ${spec.anchorTopicFocus}
- Directive Word: "${spec.directiveWord}" | Max Marks: ${spec.maxMarks} | Word Limit: ${spec.wordLimit} words
- Question Prompt: ${spec.questionPrompt}
- Expected Key Anchors / Terms for this Level: ${spec.mandatoryRubricKeywords.join('; ')}
- Critical Conceptual Trap to Check: ${spec.prelimsToMainsTrap}
- Submission Timing: ${submittedWithinGrace ? 'Submitted within Mains timer + 2:00 scan window' : 'Submitted after grace window'}
${!hasUploadedSheets ? '- NOTE: No handwritten sheets attached; evaluate the typed answer text cleanly.' : '- Evaluate carefully using OCR directly from ALL attached handwritten sheet pages/PDF.'}
${typedAnswerText.trim() ? `\nSTUDENT SUPPLEMENTAL TYPED DRAFT:\n"""\n${typedAnswerText.trim()}\n"""\n` : ''}

STRICT EVALUATION RULES:
1. Award realistic UPSC CSE Mains marks out of ${spec.maxMarks} (e.g., an average response scores ${spec.maxMarks === 10 ? '3.5 to 5.5' : '5.5 to 8.5'}; top UPSC ranker quality earns ${spec.maxMarks === 10 ? '6.0 to 7.5' : '9.0 to 11.5'}; never inflate scores for off-topic fluff or illegible blank sheets).
2. Read the handwritten pages cleanly via OCR and write an accurate "ocrTranscriptionSummary" summarizing verbatim what the aspirant actually wrote on the sheet(s) (or note cleanly if unreadable/blank).
3. Parameter Rubric Maxima MUST equal:
   - introduction maxScore: ${maxIntro}
   - directiveAndContent maxScore: ${maxBody}
   - presentationAndDiagrams maxScore: ${maxPres}
   - wayForwardAndConclusion maxScore: ${maxWay}
   Ensure marksAwarded equals the rounded half-point sum of the 4 parameter scores (clamped 0 to ${spec.maxMarks}).
4. Explicitly identify missing Articles, constitutional amendments, committees, statistics, diagrams, or failures to satisfy the directive "${spec.directiveWord}".

RETURN ONLY VALID RAW JSON (no markdown fences) matching this exact schema:
{
  "marksAwarded": number,
  "rubricScores": {
    "introduction": { "score": number, "maxScore": ${maxIntro}, "remark": "string" },
    "directiveAndContent": { "score": number, "maxScore": ${maxBody}, "remark": "string" },
    "presentationAndDiagrams": { "score": number, "maxScore": ${maxPres}, "remark": "string" },
    "wayForwardAndConclusion": { "score": number, "maxScore": ${maxWay}, "remark": "string" }
  },
  "ocrTranscriptionSummary": "string",
  "whatWentWell": ["string", "string"],
  "missingPointsArticlesData": ["string", "string", "string"],
  "modelTopperFramework": {
    "intro": "string",
    "bodyPoints": ["string", "string", "string"],
    "diagramIdea": "string",
    "wayForward": "string"
  },
  "examinerVerdict": "string"
}`;
}

function clampHalf(value: unknown, max: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  const clamped = Math.max(0, Math.min(max, num));
  return Math.round(clamped * 2) / 2;
}

function cleanStringArray(arr: unknown, fallback: string[]): string[] {
  if (!Array.isArray(arr)) return fallback;
  const cleaned = arr
    .map((x) => (typeof x === 'string' ? x.trim() : ''))
    .filter((x) => x.length > 0);
  return cleaned.length > 0 ? cleaned : fallback;
}

function stripBase64DataUrlPrefix(rawData: string): string {
  const trimmed = rawData.trim();
  const match = /^data:[^;]+;base64,/i.exec(trimmed);
  return match ? trimmed.slice(match[0].length).trim() : trimmed;
}

function sanitizeDiagnosticText(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z_-]+/g, '[redacted]')
    .replace(/sk-or-v1-[0-9A-Za-z_-]+/g, '[redacted]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[redacted]')
    .trim();
}

export function parseExaminerJson(rawText: string): Record<string, unknown> {
  let candidate = rawText.trim();
  const fencedMatch = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(candidate);
  if (fencedMatch && fencedMatch[1]) {
    candidate = fencedMatch[1].trim();
  }

  const removeTrailingCommas = (jsonStr: string) =>
    jsonStr.replace(/,\s*([}\]])/g, '$1');

  try {
    return JSON.parse(removeTrailingCommas(candidate)) as Record<string, unknown>;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      const slice = candidate.slice(start, end + 1);
      return JSON.parse(removeTrailingCommas(slice)) as Record<string, unknown>;
    }
    throw new Error('Model returned non-JSON examiner feedback.');
  }
}

function normalizeExaminerResponse(
  rawText: string,
  spec: DailyMainsQuestionSpec,
  modelUsed: string,
  keySlotUsed: string,
): MainsExaminerEvaluation {
  const parsed = parseExaminerJson(rawText);

  const maxIntro = spec.maxMarks === 10 ? 2 : 3;
  const maxBody = spec.maxMarks === 10 ? 4 : 6;
  const maxPres = spec.maxMarks === 10 ? 2 : 3;
  const maxWay = spec.maxMarks === 10 ? 2 : 3;

  const rRaw = (parsed.rubricScores ?? {}) as Record<string, Record<string, unknown>>;
  const introScore = clampHalf(rRaw.introduction?.score, maxIntro);
  const bodyScore = clampHalf(rRaw.directiveAndContent?.score, maxBody);
  const presScore = clampHalf(rRaw.presentationAndDiagrams?.score, maxPres);
  const wayScore = clampHalf(rRaw.wayForwardAndConclusion?.score, maxWay);

  const computedTotal = Math.min(
    spec.maxMarks,
    Math.round((introScore + bodyScore + presScore + wayScore) * 2) / 2,
  );
  const marksAwarded = computedTotal;

  const modelFrameworkRaw = (parsed.modelTopperFramework ?? {}) as Record<string, unknown>;

  const ocrSummaryCandidate =
    typeof parsed.ocrTranscriptionSummary === 'string' && parsed.ocrTranscriptionSummary.trim()
      ? parsed.ocrTranscriptionSummary.trim()
      : typeof parsed.ocrTranscription === 'string' && parsed.ocrTranscription.trim()
        ? parsed.ocrTranscription.trim()
        : '';

  return {
    marksAwarded,
    maxMarks: spec.maxMarks,
    rubricScores: {
      introduction: {
        score: introScore,
        maxScore: maxIntro,
        remark:
          typeof rRaw.introduction?.remark === 'string' && rRaw.introduction.remark.trim()
            ? rRaw.introduction.remark.trim()
            : 'Check crispness of definition or contemporary hook in the opening 2 lines.',
      },
      directiveAndContent: {
        score: bodyScore,
        maxScore: maxBody,
        remark:
          typeof rRaw.directiveAndContent?.remark === 'string' && rRaw.directiveAndContent.remark.trim()
            ? rRaw.directiveAndContent.remark.trim()
            : `Ensure direct adherence to "${spec.directiveWord}" with specific constitutional/empirical anchors.`,
      },
      presentationAndDiagrams: {
        score: presScore,
        maxScore: maxPres,
        remark:
          typeof rRaw.presentationAndDiagrams?.remark === 'string' &&
          rRaw.presentationAndDiagrams.remark.trim()
            ? rRaw.presentationAndDiagrams.remark.trim()
            : 'Use underlined subheadings and a clean 3-node schematic box to lift examiner readability.',
      },
      wayForwardAndConclusion: {
        score: wayScore,
        maxScore: maxWay,
        remark:
          typeof rRaw.wayForwardAndConclusion?.remark === 'string' &&
          rRaw.wayForwardAndConclusion.remark.trim()
            ? rRaw.wayForwardAndConclusion.remark.trim()
            : 'Link concluding recommendations to institutional feasibility or Preamble/SDG ideals.',
      },
    },
    ocrTranscriptionSummary:
      ocrSummaryCandidate || 'OCR summary processed from submitted sheet.',
    whatWentWell: cleanStringArray(parsed.whatWentWell, [
      `Attempted structured response targeting ${spec.anchorTopicFocus}.`,
    ]),
    missingPointsArticlesData: cleanStringArray(
      parsed.missingPointsArticlesData ?? parsed.missingKeywords,
      spec.mandatoryRubricKeywords.slice(0, 3),
    ),
    modelTopperFramework: {
      intro:
        typeof modelFrameworkRaw.intro === 'string' && modelFrameworkRaw.intro.trim()
          ? modelFrameworkRaw.intro.trim()
          : spec.modelTopperFramework.intro,
      bodyPoints: cleanStringArray(modelFrameworkRaw.bodyPoints, spec.modelTopperFramework.bodyPillars),
      diagramIdea:
        typeof modelFrameworkRaw.diagramIdea === 'string' && modelFrameworkRaw.diagramIdea.trim()
          ? modelFrameworkRaw.diagramIdea.trim()
          : spec.modelTopperFramework.diagramsOrFlowcharts,
      wayForward:
        typeof modelFrameworkRaw.wayForward === 'string' && modelFrameworkRaw.wayForward.trim()
          ? modelFrameworkRaw.wayForward.trim()
          : spec.modelTopperFramework.wayForward,
    },
    examinerVerdict:
      typeof parsed.examinerVerdict === 'string' && parsed.examinerVerdict.trim()
        ? parsed.examinerVerdict.trim()
        : `Scored ${marksAwarded}/${spec.maxMarks}. Sharpen institutional depth and diagrammatic clarity on ${spec.anchorTopicFocus}.`,
    evaluatedByModel: modelUsed,
    keySlotUsed,
    evaluationMode: 'live_vision',
    evaluatedAt: new Date().toISOString(),
  };
}

export async function evaluateMainsAnswerWithAgent({
  questionSpec,
  sheets,
  typedAnswerText = '',
  submittedWithinGrace,
  onStatusUpdate,
}: EvaluateMainsAnswerParams): Promise<MainsExaminerEvaluation> {
  if (sheets.length === 0 && typedAnswerText.trim().length < 25) {
    throw new Error(
      'Please capture/upload at least 1 handwritten page (or write >= 25 characters in the typed fallback) before evaluation.',
    );
  }

  const connected = await ensureConnectedAI();
  if (!connected) {
    triggerConnectAIModal('byok_required', 'Mains Pad');
    throw new ByokRequiredError(BYOK_REQUIRED_MESSAGE);
  }

  const hasPdfUpload = sheets.some((s) => s.isPdf);
  if (
    hasPdfUpload &&
    connected.provider !== 'gemini' &&
    connected.provider !== 'special-pool'
  ) {
    throw new Error(
      'PDF handwritten sheet evaluation requires a connected Google AI Studio (Gemini) key. Upload JPEG/PNG photos or connect a free Gemini key in Connect AI.',
    );
  }

  const promptText = buildExaminerSystemPrompt(
    questionSpec,
    sheets.length > 0,
    typedAnswerText,
    submittedWithinGrace,
  );

  const requestParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
    { text: promptText },
  ];
  for (const sheet of sheets) {
    const cleanData = stripBase64DataUrlPrefix(sheet.base64Data);
    requestParts.push({
      inlineData: {
        mimeType: sheet.mimeType,
        data: cleanData,
      },
    });
  }

  onStatusUpdate?.(
    connected.provider === 'special-pool'
      ? 'Evaluating via VIP Auto-Failover...'
      : `Evaluating via ${connected.provider === 'openrouter' ? 'OpenRouter' : 'Gemini BYOK'} (${connected.model})...`,
  );

  try {
    const customRes = await generateWithConnectedAI({
      parts: requestParts,
      temperature: 0.25,
      jsonResponse: true,
    });
    const evaluation = normalizeExaminerResponse(
      customRes.text,
      questionSpec,
      customRes.model,
      customRes.keySlot,
    );
    recordMainsFeedbackMistakes({
      levelNumber: questionSpec.dayNumber,
      gsPaper: questionSpec.gsPaper,
      topic: questionSpec.anchorTopicFocus,
      missingPoints: evaluation.missingPointsArticlesData,
    });
    return evaluation;
  } catch (err) {
    if (err instanceof ByokRequiredError && !isManagedPartnerAccount()) {
      triggerConnectAIModal('byok_required', 'Mains Pad');
      throw err;
    }
    const rawMsg =
      err instanceof Error ? sanitizeDiagnosticText(err.message) : 'Connected AI unavailable';
    throw new Error(
      rawMsg || 'Your connected AI key could not complete this evaluation right now.',
    );
  }
}
