import { MysteryCaseItem } from '../data/mysteryCases350';
import { generateGeminiText } from '../services/geminiFreeTier';

export interface UploadedSheetSummary {
  name: string;
  sizeBytes: number;
  mimeType: string;
  uploadedAt: string;
}

export interface CaseMentorReview {
  sourceMode: 'ai_live' | 'rubric_fallback' | 'sheet_rubric';
  evaluationSummary: string;
  strengths: string[];
  missedAngles: string[];
  readinessScores: {
    analyticalDepth: number;
    statutoryGrounding: number;
    stakeholderBalance: number;
  };
  stepByStepSolution: string[];
  sheetGuidanceNote?: string;
  generatedAt: string;
}

function clampScore(value: unknown, fallback: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.max(30, Math.min(98, num));
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const stripped = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    const parsed = JSON.parse(stripped);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    const match = stripped.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const parsed = JSON.parse(match[0]);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
}

export function buildDeterministicMentorReview(
  caseItem: MysteryCaseItem,
  writtenMemo: string,
  uploadedFile?: UploadedSheetSummary,
): CaseMentorReview {
  const cleanMemo = writtenMemo.trim();
  const lower = cleanMemo.toLowerCase();

  // Sheet-only path (student uploaded handwritten photo/PDF without typing prose)
  if (cleanMemo.length < 10 && uploadedFile) {
    return {
      sourceMode: 'sheet_rubric',
      evaluationSummary: `Your handwritten solution sheet (${uploadedFile.name}) is attached and logged. Compare your written steps against the UPSC Officer Self-Check Rubric and the step-by-step model sequence below.`,
      strengths: [
        'Formulated an independent handwritten resolution without relying on pre-populated answer hints.',
        `Addressed the ${caseItem.roleAssigned} command mandate under real-world administrative constraints.`,
      ],
      missedAngles: [
        `Self-check statutory grounding: verify whether your sheet cited ${caseItem.legalFramework[0] ?? 'relevant statutory provisions'}.`,
        'Self-check sequencing: confirm you separated immediate 24-hour triage from long-term institutional safeguards.',
      ],
      readinessScores: {
        analyticalDepth: 75,
        statutoryGrounding: 70,
        stakeholderBalance: 76,
      },
      stepByStepSolution: caseItem.modelSteps,
      sheetGuidanceNote: `Attached sheet "${uploadedFile.name}" ready for self-audit against this rubric.`,
      generatedAt: new Date().toISOString(),
    };
  }

  const wordCount = cleanMemo ? cleanMemo.split(/\s+/).length : 0;
  const hasLegalAnchor = /act|section|article|rule|statut|notice|due process|audit|court|tribunal|constitutional|gfr|mmdr|dm act|rti|rpwd|mr[tp]/i.test(lower);
  const hasImmediateAction = /immediate|seal|verify|freeze|evacuat|rescue|inspect|triage|24|48|72|urgent|interim|protect/i.test(lower);
  const hasLongTermFix = /long-term|long term|systemic|committee|transparent|monitor|safeguard|training|digital|continuity|audit/i.test(lower);
  const hasStakeholderCare = /citizen|villager|family|worker|patient|elder|woman|mother|victim|whistleblower|dignity|fair|hearing/i.test(lower);

  const analyticalDepth = clampScore(
    48 + (wordCount >= 35 ? 18 : Math.floor(wordCount / 2)) + (hasImmediateAction ? 12 : 0) + (hasLongTermFix ? 10 : 0),
    68,
  );
  const statutoryGrounding = clampScore(
    42 + (hasLegalAnchor ? 34 : 8) + (wordCount >= 40 ? 10 : 0),
    62,
  );
  const stakeholderBalance = clampScore(
    45 + (hasStakeholderCare ? 30 : 8) + (hasImmediateAction && hasLongTermFix ? 12 : 0),
    65,
  );

  const strengths: string[] = [];
  if (hasImmediateAction) {
    strengths.push('Identified urgent short-term containment / field stabilization steps promptly.');
  }
  if (hasLegalAnchor) {
    strengths.push('Grounded administrative action in legal rules, due process, or statutory audit powers.');
  }
  if (hasStakeholderCare) {
    strengths.push('Protected vulnerable citizens and frontline stakeholders from collateral harm.');
  }
  if (hasLongTermFix) {
    strengths.push('Proposed systemic preventive safeguards beyond temporary firefighting.');
  }
  if (strengths.length === 0) {
    strengths.push('Provided a focused executive response from the assigned officer perspective.');
    strengths.push('Prioritized resolving the core governance deadlock decisively.');
  }

  const missedAngles: string[] = [];
  if (!hasLegalAnchor) {
    missedAngles.push(`Explicit statutory anchor: cite ${caseItem.legalFramework[0] ?? 'applicable Act / Conduct Rules'} to make orders legally watertight.`);
  }
  if (!hasStakeholderCare) {
    missedAngles.push(`Vulnerable stakeholder shield: explicitly protect ${caseItem.stakeholders[0] ?? 'affected citizens'} during enforcement.`);
  }
  if (!hasLongTermFix) {
    missedAngles.push('Long-term institutional reform: pair immediate action with transparent audits, SOPs, or continuity safeguards.');
  }
  if (!hasImmediateAction) {
    missedAngles.push('Time-bound field triage: specify clear 24–72 hour verification and stabilization actions.');
  }

  const evaluationSummary =
    wordCount >= 45 && strengths.length >= 2
      ? `Well-structured officer memo (${wordCount} words). You balanced practical decision-making with the ${caseItem.roleAssigned} mandate; tighten any missing legal citations and time-sequenced steps below.`
      : `Concise initial draft (${wordCount} words). Good core instinct—expand your memo with exact statutory provisions, stakeholder protection, and step-by-step sequencing.`;

  return {
    sourceMode: 'rubric_fallback',
    evaluationSummary,
    strengths: strengths.slice(0, 3),
    missedAngles: missedAngles.slice(0, 3),
    readinessScores: {
      analyticalDepth,
      statutoryGrounding,
      stakeholderBalance,
    },
    stepByStepSolution: caseItem.modelSteps,
    sheetGuidanceNote: uploadedFile
      ? `Also logged attached sheet: ${uploadedFile.name}.`
      : undefined,
    generatedAt: new Date().toISOString(),
  };
}

export async function evaluateCaseResolution(
  caseItem: MysteryCaseItem,
  input: {
    writtenMemo: string;
    uploadedFile?: UploadedSheetSummary;
  },
): Promise<CaseMentorReview> {
  const trimmedMemo = input.writtenMemo.trim();

  // If the student only uploaded a handwritten photo/PDF, avoid throwing an offline AI error
  if (trimmedMemo.length < 10 && input.uploadedFile) {
    return buildDeterministicMentorReview(caseItem, trimmedMemo, input.uploadedFile);
  }

  const fallback = buildDeterministicMentorReview(caseItem, trimmedMemo, input.uploadedFile);
  const prompt = [
    'You are a senior UPSC Civil Services Officer Mentor evaluating an aspirant\'s independent action plan.',
    `Case Title: ${caseItem.title}`,
    `Officer Role: ${caseItem.roleAssigned}`,
    `Incident Briefing: ${caseItem.mysteryBrief}`,
    `Legal Framework: ${caseItem.legalFramework.join('; ')}`,
    `Key Stakeholders: ${caseItem.stakeholders.join('; ')}`,
    `Ideal Action Steps Benchmark: ${caseItem.modelSteps.join(' | ')}`,
    `Aspirant Written Memo: """${trimmedMemo.slice(0, 3000)}"""`,
    input.uploadedFile ? `Also attached handwritten file: ${input.uploadedFile.name}` : '',
    'Return STRICT JSON ONLY with keys:',
    '{',
    '  "evaluationSummary": "2 concise sentences summarizing what they got right and what key administrative angle to sharpen",',
    '  "strengths": ["short strength 1", "short strength 2"],',
    '  "missedAngles": ["missed statutory/stakeholder/sequencing angle 1", "missed angle 2"],',
    '  "readinessScores": { "analyticalDepth": 0-100, "statutoryGrounding": 0-100, "stakeholderBalance": 0-100 },',
    '  "stepByStepSolution": ["Step 1...", "Step 2...", "Step 3...", "Step 4..."]',
    '}',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const result = await generateGeminiText(prompt, { jsonResponse: true });
    const parsed = extractJsonObject(result.text);
    if (!parsed) return fallback;

    const scoresRaw =
      parsed.readinessScores && typeof parsed.readinessScores === 'object'
        ? (parsed.readinessScores as Record<string, unknown>)
        : {};

    const strengths = Array.isArray(parsed.strengths)
      ? parsed.strengths.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 3)
      : fallback.strengths;

    const missedAngles = Array.isArray(parsed.missedAngles)
      ? parsed.missedAngles.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 3)
      : fallback.missedAngles;

    const stepByStepSolution = Array.isArray(parsed.stepByStepSolution)
      ? parsed.stepByStepSolution.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 6)
      : fallback.stepByStepSolution;

    const evaluationSummary =
      typeof parsed.evaluationSummary === 'string' && parsed.evaluationSummary.trim().length > 10
        ? parsed.evaluationSummary.trim()
        : fallback.evaluationSummary;

    return {
      sourceMode: 'ai_live',
      evaluationSummary,
      strengths: strengths.length > 0 ? strengths : fallback.strengths,
      missedAngles: missedAngles.length > 0 ? missedAngles : fallback.missedAngles,
      readinessScores: {
        analyticalDepth: clampScore(scoresRaw.analyticalDepth, fallback.readinessScores.analyticalDepth),
        statutoryGrounding: clampScore(scoresRaw.statutoryGrounding, fallback.readinessScores.statutoryGrounding),
        stakeholderBalance: clampScore(scoresRaw.stakeholderBalance, fallback.readinessScores.stakeholderBalance),
      },
      stepByStepSolution:
        stepByStepSolution.length > 0 ? stepByStepSolution : fallback.stepByStepSolution,
      sheetGuidanceNote: input.uploadedFile
        ? `Attached sheet "${input.uploadedFile.name}" included with your written memo.`
        : undefined,
      generatedAt: new Date().toISOString(),
    };
  } catch {
    return fallback;
  }
}
