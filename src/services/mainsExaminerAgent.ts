import { callGeminiProxy, GEMINI_UNIFIED_MODELS, GeminiProxyError } from '../config/aiConfig';
import { DailyMainsQuestionSpec } from '../data/mainsQuestionsGenerator';
import { auth } from '../lib/firebase';
import {
  generateWithConnectedAI,
  getConnectedAI,
  hasReachedFreeDailyQuota,
  recordDailyAIUsage,
  triggerConnectAIModal,
} from './aiConnectionService';
import { recordMainsFeedbackMistakes } from './mistakeVaultService';
import { sanitizeAssetUrl } from '../utils/security';

export const USER_GEMINI_KEY_STORAGE = 'bharatias_user_gemini_key';

export const GEMINI_FREE_VISION_MODELS = GEMINI_UNIFIED_MODELS;

const MAX_FALLBACK_ATTEMPTS = 12;
const REQUEST_TIMEOUT_MS = 15_000;

export const AI_STUDIO_SETUP_URL = 'https://aistudio.google.com/apikey';

export const AI_STUDIO_SETUP_STEPS: string[] = [
  'Signed-in students automatically use the platform /api/gemini serverless AI proxy when configured.',
  'For personal backup quota, visit aistudio.google.com/apikey and sign in with any free Google account.',
  'Click "Create API key" and paste it below (saved strictly in your browser localStorage under bharatias_user_gemini_key).',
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

interface EnvAccessShape {
  VITE_GEMINI_API_KEYS?: string;
  VITE_GEMINI_API_KEY?: string;
}

const PLACEHOLDER_TOKENS = new Set([
  'key_project_1',
  'key_project_2',
  'key_project_3',
  'your_gemini_api_key',
  'your_api_key',
  '',
]);

function isValidCandidateKey(raw: string): boolean {
  const clean = raw.trim();
  if (!clean || clean.length < 16) return false;
  if (PLACEHOLDER_TOKENS.has(clean.toLowerCase())) return false;
  if (clean.startsWith('key_project_')) return false;
  return true;
}

export function getSavedUserGeminiKey(): string {
  try {
    return (localStorage.getItem(USER_GEMINI_KEY_STORAGE) ?? '').trim();
  } catch {
    return '';
  }
}

export function saveUserGeminiKey(rawKey: string): void {
  const clean = rawKey.trim();
  try {
    if (!clean) {
      localStorage.removeItem(USER_GEMINI_KEY_STORAGE);
    } else {
      localStorage.setItem(USER_GEMINI_KEY_STORAGE, clean);
    }
  } catch {
    // ignore storage failures in private browsing
  }
}

export function clearUserGeminiKey(): void {
  try {
    localStorage.removeItem(USER_GEMINI_KEY_STORAGE);
  } catch {
    // ignore
  }
}

export function getConfiguredApiKeyPool(): ConfiguredApiKeyEntry[] {
  const entries: ConfiguredApiKeyEntry[] = [];
  const seen = new Set<string>();

  const studentKey = getSavedUserGeminiKey();
  if (isValidCandidateKey(studentKey)) {
    seen.add(studentKey);
    entries.push({
      slotLabel: 'Student Browser Key',
      source: 'student_local',
      key: studentKey,
    });
  }

  const env = (import.meta.env ?? {}) as EnvAccessShape;
  const poolRaw = typeof env.VITE_GEMINI_API_KEYS === 'string' ? env.VITE_GEMINI_API_KEYS : '';
  if (poolRaw.trim()) {
    const parts = poolRaw.split(',').map((s) => s.trim());
    let idx = 1;
    for (const part of parts) {
      if (isValidCandidateKey(part) && !seen.has(part)) {
        seen.add(part);
        entries.push({
          slotLabel: `Project Key #${idx}`,
          source: 'env_pool',
          key: part,
        });
        idx++;
      }
    }
  }

  const singleRaw = typeof env.VITE_GEMINI_API_KEY === 'string' ? env.VITE_GEMINI_API_KEY.trim() : '';
  if (isValidCandidateKey(singleRaw) && !seen.has(singleRaw)) {
    seen.add(singleRaw);
    entries.push({
      slotLabel: 'Project Fallback Key',
      source: 'env_single',
      key: singleRaw,
    });
  }

  return entries;
}

export function isLiveGeminiAvailable(): boolean {
  return (
    Boolean(auth?.currentUser) ||
    getConfiguredApiKeyPool().length > 0 ||
    Boolean(getConnectedAI())
  );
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

  return `You are a senior UPSC Civil Services Examination (CSE) Mains Evaluator auditing a student's answer strictly on the UPSC Mains rubric.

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
    .replace(/([?&]key=)[^&\s]+/gi, '$1[redacted]')
    .trim();
}

function formatSanitizedHttpFailure(status: number): string {
  if (status === 400) return 'HTTP 400 (Invalid API key)';
  if (status === 401) return 'HTTP 401 (Unauthorized API key)';
  if (status === 403) return 'HTTP 403 (API key referrer restriction)';
  if (status === 404) return 'HTTP 404 (Model unavailable)';
  if (status === 429) return 'HTTP 429 (Quota/rate limit)';
  if (status >= 500) return `HTTP ${status} (Gemini service error)`;
  return `HTTP ${status}`;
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

function buildDeterministicOfflineMainsEvaluation(
  spec: DailyMainsQuestionSpec,
  sheets: PreparedAnswerSheet[],
  typedAnswerText: string,
  submittedWithinGrace: boolean,
  reason: string,
): MainsExaminerEvaluation {
  const cleanText = typedAnswerText.trim();
  const wordCount = cleanText ? cleanText.split(/\s+/).length : 0;
  const textLower = cleanText.toLowerCase();

  const matchedKeywords = spec.mandatoryRubricKeywords.filter((kw) =>
    kw
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .some((tok) => tok.length >= 4 && textLower.includes(tok)),
  );
  const missingKeywords = spec.mandatoryRubricKeywords.filter(
    (kw) => !matchedKeywords.includes(kw),
  );

  const maxIntro = spec.maxMarks === 10 ? 2 : 3;
  const maxBody = spec.maxMarks === 10 ? 4 : 6;
  const maxPres = spec.maxMarks === 10 ? 2 : 3;
  const maxWay = spec.maxMarks === 10 ? 2 : 3;

  const hasSheets = sheets.length > 0;
  const isEmptyOrMinimal = !hasSheets && (wordCount < 5 || cleanText.length < 15);
  const ratio = isEmptyOrMinimal
    ? 0
    : hasSheets
      ? 0.35
      : Math.min(0.7, 0.25 + (wordCount / spec.wordLimit) * 0.35 + matchedKeywords.length * 0.05);

  const roundHalf = (val: number, cap: number) =>
    isEmptyOrMinimal ? 0 : Math.min(cap, Math.max(0.5, Math.round(val * 2) / 2));

  const introScore = roundHalf(maxIntro * ratio, maxIntro);
  const bodyScore = roundHalf(maxBody * ratio, maxBody);
  const presScore = isEmptyOrMinimal
    ? 0
    : roundHalf(maxPres * (hasSheets ? 0.45 : wordCount >= 35 ? 0.45 : 0.25), maxPres);
  const wayScore = roundHalf(maxWay * ratio, maxWay);
  const total = isEmptyOrMinimal
    ? 0
    : Math.min(
        spec.maxMarks,
        Math.round((introScore + bodyScore + presScore + wayScore) * 2) / 2,
      );

  const ocrSummary = hasSheets
    ? `Offline Rubric Mode recorded ${sheets.length} handwritten sheet(s) (${sheets
        .map((s) => s.fileName)
        .join(', ')}) within ${submittedWithinGrace ? 'the official timer window' : 'post-timer submission'}. Live OCR transcription requires a valid Gemini Vision key; compare your pages against the Model Topper Framework below.`
    : `Evaluated ${wordCount}-word typed response in Offline Rubric Mode (${matchedKeywords.length}/${spec.mandatoryRubricKeywords.length} key domain terms detected).`;

  const evaluation: MainsExaminerEvaluation = {
    marksAwarded: total,
    maxMarks: spec.maxMarks,
    rubricScores: {
      introduction: {
        score: introScore,
        maxScore: maxIntro,
        remark: `Verify that your opening defines "${spec.anchorTopicFocus}" or cites its primary constitutional/empirical anchor cleanly.`,
      },
      directiveAndContent: {
        score: bodyScore,
        maxScore: maxBody,
        remark: `Ensure direct execution of the directive "${spec.directiveWord}" covering multi-dimensional GS linkages.`,
      },
      presentationAndDiagrams: {
        score: presScore,
        maxScore: maxPres,
        remark: `Use underlined subheadings and the suggested flowchart: ${spec.modelTopperFramework.diagramsOrFlowcharts}`,
      },
      wayForwardAndConclusion: {
        score: wayScore,
        maxScore: maxWay,
        remark: `Conclude cleanly with actionable governance reforms: ${spec.modelTopperFramework.wayForward}`,
      },
    },
    ocrTranscriptionSummary: ocrSummary,
    whatWentWell: [
      hasSheets
        ? `Completed ${sheets.length} handwritten answer page(s) targeting ${spec.anchorTopicFocus}.`
        : `Submitted ${wordCount}-word structured attempt on ${spec.anchorTopicFocus}.`,
      matchedKeywords.length > 0
        ? `Included key domain concepts: ${matchedKeywords.slice(0, 3).join(', ')}.`
        : `Addressed ${spec.gsPaper} (${spec.subject}) question prompt within practice flow.`,
    ],
    missingPointsArticlesData:
      missingKeywords.length > 0
        ? missingKeywords.slice(0, 4)
        : [spec.prelimsToMainsTrap, ...spec.modelTopperFramework.bodyPillars.slice(0, 2)],
    modelTopperFramework: {
      intro: spec.modelTopperFramework.intro,
      bodyPoints: spec.modelTopperFramework.bodyPillars,
      diagramIdea: spec.modelTopperFramework.diagramsOrFlowcharts,
      wayForward: spec.modelTopperFramework.wayForward,
    },
    examinerVerdict: `Offline Rubric Score: ${total}/${spec.maxMarks}. Self-audit handwritten pages against missing keywords & Prelims-to-Mains trap: ${spec.prelimsToMainsTrap}`,
    evaluatedByModel: 'Offline UPSC Rubric Engine',
    keySlotUsed: 'Local Deterministic Fallback',
    evaluationMode: 'offline_rubric',
    fallbackReason: reason,
    evaluatedAt: new Date().toISOString(),
  };

  recordMainsFeedbackMistakes({
    levelNumber: spec.dayNumber,
    gsPaper: spec.gsPaper,
    topic: spec.anchorTopicFocus,
    missingPoints: evaluation.missingPointsArticlesData,
  });

  return evaluation;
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

  const promptText = buildExaminerSystemPrompt(
    questionSpec,
    sheets.length > 0,
    typedAnswerText,
    submittedWithinGrace,
  );

  const proxyParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
    { text: promptText },
  ];
  const parts: Array<Record<string, unknown>> = [{ text: promptText }];
  for (const sheet of sheets) {
    const cleanData = stripBase64DataUrlPrefix(sheet.base64Data);
    proxyParts.push({
      inlineData: {
        mimeType: sheet.mimeType,
        data: cleanData,
      },
    });
    parts.push({
      inlineData: {
        mimeType: sheet.mimeType,
        data: cleanData,
      },
    });
  }

  const failureCategories: string[] = [];
  const connected = getConnectedAI();
  const hasPdfUpload = sheets.some((s) => s.isPdf);
  const canUseConnectedForUpload =
    Boolean(connected) && (!hasPdfUpload || connected?.provider === 'gemini');

  if (canUseConnectedForUpload && connected) {
    onStatusUpdate?.(
      `Evaluating via ${connected.provider === 'openrouter' ? 'OpenRouter' : 'Gemini BYOK'} (${connected.model})...`,
    );
    try {
      const customRes = await generateWithConnectedAI({
        parts: proxyParts,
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
    } catch (customErr) {
      const rawMsg =
        customErr instanceof Error ? sanitizeDiagnosticText(customErr.message) : 'Connected AI unavailable';
      failureCategories.push(rawMsg || 'Connected AI unavailable');
    }
  } else if (!connected && hasReachedFreeDailyQuota()) {
    triggerConnectAIModal('quota_exceeded', 'Mains Pad');
    failureCategories.push('Free daily AI quota reached — connect OpenRouter or a free Gemini key to continue.');
  }

  if (auth?.currentUser && (connected || !hasReachedFreeDailyQuota())) {
    onStatusUpdate?.('Evaluating via BharatIAS Serverless AI Mentor (/api/gemini)...');
    try {
      const proxied = await callGeminiProxy({
        parts: proxyParts,
        temperature: 0.25,
        jsonResponse: true,
        models: GEMINI_FREE_VISION_MODELS,
      });
      if (!connected) {
        recordDailyAIUsage('free');
      }
      const evaluation = normalizeExaminerResponse(
        proxied.text,
        questionSpec,
        proxied.model,
        proxied.keySlot,
      );
      recordMainsFeedbackMistakes({
        levelNumber: questionSpec.dayNumber,
        gsPaper: questionSpec.gsPaper,
        topic: questionSpec.anchorTopicFocus,
        missingPoints: evaluation.missingPointsArticlesData,
      });
      return evaluation;
    } catch (proxyErr) {
      if (proxyErr instanceof GeminiProxyError && proxyErr.status === 429 && !connected) {
        triggerConnectAIModal('rate_limited', 'Mains Pad');
      }
      const rawMsg =
        proxyErr instanceof Error ? sanitizeDiagnosticText(proxyErr.message) : 'Proxy unavailable';
      failureCategories.push(rawMsg || 'Proxy unavailable');
    }
  }

  const keyPool = getConfiguredApiKeyPool();
  if (keyPool.length === 0) {
    onStatusUpdate?.('Live AI proxy unavailable — generating deterministic Offline Rubric scorecard...');
    return buildDeterministicOfflineMainsEvaluation(
      questionSpec,
      sheets,
      typedAnswerText,
      submittedWithinGrace,
      failureCategories.length > 0
        ? `${failureCategories[0]} · Configure server GEMINI_API_KEYS or add a free personal key at ${AI_STUDIO_SETUP_URL}.`
        : `No free Gemini API key configured. Generate a free key at ${AI_STUDIO_SETUP_URL} for live Vision OCR.`,
    );
  }

  const attemptPlan: Array<{ keyEntry: ConfiguredApiKeyEntry; modelName: string }> = [];
  for (const modelName of GEMINI_FREE_VISION_MODELS) {
    for (const keyEntry of keyPool) {
      attemptPlan.push({ keyEntry, modelName });
    }
  }
  const boundedPlan = attemptPlan.slice(
    0,
    Math.min(MAX_FALLBACK_ATTEMPTS, keyPool.length * GEMINI_FREE_VISION_MODELS.length),
  );

  for (const { keyEntry, modelName } of boundedPlan) {
    onStatusUpdate?.(`Evaluating via ${modelName} (${keyEntry.slotLabel})...`);

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelName,
    )}:generateContent?key=${encodeURIComponent(keyEntry.key)}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.25,
          },
        }),
      });

      if (res.ok) {
        const payload = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const textOut =
          payload.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? '')
            .join('\n')
            .trim() ?? '';
        if (!textOut) {
          failureCategories.push('Empty response from Gemini');
          continue;
        }
        const evaluation = normalizeExaminerResponse(
          textOut,
          questionSpec,
          modelName,
          keyEntry.slotLabel,
        );
        recordMainsFeedbackMistakes({
          levelNumber: questionSpec.dayNumber,
          gsPaper: questionSpec.gsPaper,
          topic: questionSpec.anchorTopicFocus,
          missingPoints: evaluation.missingPointsArticlesData,
        });
        return evaluation;
      }

      // Log HTTP 429/403/400/404/5xx cleanly (never expose keys) and rotate to the next key/model slot
      failureCategories.push(formatSanitizedHttpFailure(res.status));
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'Network timeout'
          : err instanceof Error
            ? sanitizeDiagnosticText(err.message) || 'Network error'
            : 'Network error';
      failureCategories.push(msg.includes('JSON') ? 'JSON parse error' : msg);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  const uniqueReasons = Array.from(new Set(failureCategories));
  const summaryReason =
    uniqueReasons.length > 0
      ? `${uniqueReasons.slice(0, 2).join(' · ')} (${boundedPlan.length} attempts)`
      : `All ${boundedPlan.length} Gemini attempts failed`;

  onStatusUpdate?.('Live Gemini unavailable — falling back to Offline Rubric Mode...');
  return buildDeterministicOfflineMainsEvaluation(
    questionSpec,
    sheets,
    typedAnswerText,
    submittedWithinGrace,
    summaryReason,
  );
}
