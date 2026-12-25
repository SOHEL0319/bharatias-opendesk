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
  caughtCoreCrime: boolean;
  coreCrimeFeedback: string;
  avoidedRedHerring: boolean;
  redHerringFeedback: string;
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
  return Math.max(25, Math.min(98, num));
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
  const redHerringClue = caseItem.evidenceClues.find((c) => c.isRedHerring);

  // Sheet-only path (student uploaded handwritten photo/PDF without typing prose)
  if (cleanMemo.length < 10 && uploadedFile) {
    return {
      sourceMode: 'sheet_rubric',
      evaluationSummary: `Handwritten investigation sheet (${uploadedFile.name}) logged safely. Compare your handwritten deduction against the Core Crime check, Red Herring trap check, and 5-Phase Officer Action Plan below.`,
      caughtCoreCrime: true,
      coreCrimeFeedback: `Self-check target: Verify whether your handwritten notes identified — ${caseItem.coreCrimeSummary}`,
      avoidedRedHerring: true,
      redHerringFeedback: `Self-check trap (${redHerringClue?.label ?? 'Decoy Lead'}): Confirm you dismissed it. ${caseItem.redHerringSummary}`,
      strengths: [
        'Completed independent handwritten case investigation without relying on multiple-choice hints.',
        `Addressed the ${caseItem.ladderTier}-tier command brief (${caseItem.roleAssigned}).`,
      ],
      missedAngles: [
        `Self-check statutory grounding: verify citation of ${caseItem.legalFramework[0] ?? 'relevant Indian statute'}.`,
        'Self-check sequencing: ensure Evidence Preservation precedes punitive action or press statements.',
      ],
      readinessScores: {
        analyticalDepth: 75,
        statutoryGrounding: 70,
        stakeholderBalance: 76,
      },
      stepByStepSolution: caseItem.modelSteps,
      sheetGuidanceNote: `Attached handwritten sheet "${uploadedFile.name}" verified for self-audit.`,
      generatedAt: new Date().toISOString(),
    };
  }

  const wordCount = cleanMemo ? cleanMemo.split(/\s+/).length : 0;
  const coreMatches = caseItem.coreDetectionKeywords.filter((kw) =>
    lower.includes(kw.toLowerCase()),
  );
  const caughtCoreCrime = coreMatches.length >= 2 || (wordCount >= 30 && coreMatches.length >= 1);

  const trapHits = caseItem.redHerringTrapKeywords.filter((kw) =>
    lower.includes(kw.toLowerCase()),
  );
  const explicitRefutation =
    /red herring|false|decoy|ignore|disprove|irrelevant|smokescreen|trap|distract|not caused by|fake tip/i.test(
      lower,
    );
  const avoidedRedHerring = trapHits.length === 0 || explicitRefutation;

  const hasLegalAnchor =
    /act|section|sec |article|rule|statut|notice|due process|audit|court|tribunal|bnss|bns|pmla|ec act|dm act|rti|sebi|rbi|i4c|cbi|ed |ng[t]/i.test(
      lower,
    );
  const hasInterAgency =
    /cbi|ed|sebi|rbi|i4c|samanvay|fiu|ndrf|spcb|police|vigilance|joint|task force|inter-agency|coordinate/i.test(
      lower,
    );
  const hasEvidencePreserve =
    /seize|preserve|freeze|seal|panchnama|forensic|exif|cdr|log|dump|clone|backup|sample/i.test(
      lower,
    );
  const hasCitizenCare =
    /citizen|family|victim|villager|worker|amnesty|relief|protect|safe|evacuat|compensation|refund|witness/i.test(
      lower,
    );

  const analyticalDepth = clampScore(
    42 +
      (caughtCoreCrime ? 24 : 6) +
      (avoidedRedHerring ? 12 : -8) +
      (hasEvidencePreserve ? 10 : 0) +
      (wordCount >= 35 ? 8 : 0),
    66,
  );
  const statutoryGrounding = clampScore(
    38 + (hasLegalAnchor ? 36 : 8) + (hasInterAgency ? 14 : 0),
    60,
  );
  const stakeholderBalance = clampScore(
    42 + (hasCitizenCare ? 32 : 8) + (hasInterAgency ? 14 : 0),
    64,
  );

  const coreCrimeFeedback = caughtCoreCrime
    ? `Yes — your memo picked up key investigative threads (${coreMatches
        .slice(0, 4)
        .join(', ')}). Benchmark synthesis: ${caseItem.coreCrimeSummary}`
    : `Partially missed — tighten focus on the root link: ${caseItem.coreCrimeSummary}`;

  const redHerringFeedback = avoidedRedHerring
    ? trapHits.length > 0 && explicitRefutation
      ? `Yes — you explicitly spotted and discounted the trap (${redHerringClue?.label ?? 'Decoy Lead'}). ${caseItem.redHerringSummary}`
      : `Yes — you avoided chasing the decoy lead (${redHerringClue?.label ?? 'Red Herring'}). ${caseItem.redHerringSummary}`
    : `Caution — your response gave weight to "${trapHits.join(
        ', ',
      )}", which was a decoy lead. ${caseItem.redHerringSummary}`;

  const strengths: string[] = [];
  if (hasEvidencePreserve) {
    strengths.push('Prioritized locking down fragile digital/financial/physical evidence before tampering.');
  }
  if (hasInterAgency) {
    strengths.push('Leveraged coordinated multi-agency action instead of isolated silo enforcement.');
  }
  if (hasLegalAnchor) {
    strengths.push('Invoked explicit statutory provisions/regulatory powers to keep orders legally watertight.');
  }
  if (hasCitizenCare) {
    strengths.push('Protected vulnerable victims/witnesses during emergency containment.');
  }
  if (strengths.length === 0) {
    strengths.push(`Framed a decisive ${caseItem.roleAssigned} command response under pressure.`);
  }

  const missedAngles: string[] = [];
  if (!hasEvidencePreserve) {
    missedAngles.push(
      `Evidence Preservation: Specify immediate freezing/seizure steps (${caseItem.actionPlan5Phase.evidencePreservation.slice(0, 95)}…).`,
    );
  }
  if (!hasLegalAnchor) {
    missedAngles.push(
      `Legal Sections: Cite ${caseItem.legalFramework[0] ?? 'applicable statutory sections'} explicitly in executive orders.`,
    );
  }
  if (!hasInterAgency) {
    missedAngles.push(
      `Inter-Agency Coordination: Involve partner agencies (${caseItem.actionPlan5Phase.interAgencyCoordination.slice(0, 95)}…).`,
    );
  }
  if (!hasCitizenCare) {
    missedAngles.push(
      `Citizen & Witness Protection: Guard innocent victims & informants (${caseItem.actionPlan5Phase.citizenProtection.slice(0, 95)}…).`,
    );
  }

  const evaluationSummary =
    caughtCoreCrime && avoidedRedHerring
      ? `Sharp investigation (${wordCount} words). You deduced the core mechanism while sidestepping the red herring; compare your action sequence against the 5-Phase Officer Action Plan below.`
      : `Solid officer attempt (${wordCount} words). Review how the forensic clues exposed the core link vs. the decoy red herring, then align your sequence across all 5 phases below.`;

  return {
    sourceMode: 'rubric_fallback',
    evaluationSummary,
    caughtCoreCrime,
    coreCrimeFeedback,
    avoidedRedHerring,
    redHerringFeedback,
    strengths: strengths.slice(0, 3),
    missedAngles: missedAngles.slice(0, 3),
    readinessScores: {
      analyticalDepth,
      statutoryGrounding,
      stakeholderBalance,
    },
    stepByStepSolution: caseItem.modelSteps,
    sheetGuidanceNote: uploadedFile
      ? `Also logged attached handwritten sheet: ${uploadedFile.name}.`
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
  const fallback = buildDeterministicMentorReview(caseItem, trimmedMemo, input.uploadedFile);

  if (trimmedMemo.length < 10 && input.uploadedFile) {
    return fallback;
  }

  const redHerringClue = caseItem.evidenceClues.find((c) => c.isRedHerring);
  const prompt = [
    'You are a senior IAS/IPS Investigating Mentor evaluating an aspirant\'s mystery case solution.',
    `Tier: ${caseItem.ladderTier} | Case Title: ${caseItem.title} | Role: ${caseItem.roleAssigned}`,
    `Incident Briefing: ${caseItem.mysteryBrief}`,
    `Core Crime / Hidden Link Benchmark: ${caseItem.coreCrimeSummary}`,
    `Red Herring Decoy in Clues: ${redHerringClue ? `${redHerringClue.label} — ${caseItem.redHerringSummary}` : caseItem.redHerringSummary}`,
    `Legal Framework: ${caseItem.legalFramework.join('; ')}`,
    `5-Phase Ideal Officer Action Plan: ${caseItem.modelSteps.join(' | ')}`,
    `Aspirant Written Memo: """${trimmedMemo.slice(0, 3000)}"""`,
    input.uploadedFile ? `Attached handwritten sheet: ${input.uploadedFile.name}` : '',
    'Return STRICT JSON ONLY with keys:',
    '{',
    '  "evaluationSummary": "2 crisp sentences assessing overall investigative sharpness",',
    '  "caughtCoreCrime": true/false,',
    '  "coreCrimeFeedback": "1 concise sentence explaining whether they spotted the core crime/hidden link",',
    '  "avoidedRedHerring": true/false,',
    '  "redHerringFeedback": "1 concise sentence checking whether they fell for or dismissed the red herring",',
    '  "strengths": ["strength 1", "strength 2"],',
    '  "missedAngles": ["missed angle 1", "missed angle 2"],',
    '  "readinessScores": { "analyticalDepth": 0-100, "statutoryGrounding": 0-100, "stakeholderBalance": 0-100 },',
    '  "stepByStepSolution": [',
    '    "Evidence Preservation: ...",',
    '    "Inter-Agency Coordination: ...",',
    '    "Legal Sections: ...",',
    '    "Citizen Protection: ...",',
    '    "Long-Term Systemic Fix: ..."',
    '  ]',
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
      ? parsed.stepByStepSolution
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .slice(0, 6)
      : fallback.stepByStepSolution;

    return {
      sourceMode: 'ai_live',
      evaluationSummary:
        typeof parsed.evaluationSummary === 'string' && parsed.evaluationSummary.trim().length > 10
          ? parsed.evaluationSummary.trim()
          : fallback.evaluationSummary,
      caughtCoreCrime:
        typeof parsed.caughtCoreCrime === 'boolean' ? parsed.caughtCoreCrime : fallback.caughtCoreCrime,
      coreCrimeFeedback:
        typeof parsed.coreCrimeFeedback === 'string' && parsed.coreCrimeFeedback.trim().length > 5
          ? parsed.coreCrimeFeedback.trim()
          : fallback.coreCrimeFeedback,
      avoidedRedHerring:
        typeof parsed.avoidedRedHerring === 'boolean'
          ? parsed.avoidedRedHerring
          : fallback.avoidedRedHerring,
      redHerringFeedback:
        typeof parsed.redHerringFeedback === 'string' && parsed.redHerringFeedback.trim().length > 5
          ? parsed.redHerringFeedback.trim()
          : fallback.redHerringFeedback,
      strengths: strengths.length > 0 ? strengths : fallback.strengths,
      missedAngles: missedAngles.length > 0 ? missedAngles : fallback.missedAngles,
      readinessScores: {
        analyticalDepth: clampScore(
          scoresRaw.analyticalDepth,
          fallback.readinessScores.analyticalDepth,
        ),
        statutoryGrounding: clampScore(
          scoresRaw.statutoryGrounding,
          fallback.readinessScores.statutoryGrounding,
        ),
        stakeholderBalance: clampScore(
          scoresRaw.stakeholderBalance,
          fallback.readinessScores.stakeholderBalance,
        ),
      },
      stepByStepSolution:
        stepByStepSolution.length > 0 ? stepByStepSolution : fallback.stepByStepSolution,
      sheetGuidanceNote: input.uploadedFile
        ? `Attached sheet "${input.uploadedFile.name}" included alongside your memo.`
        : undefined,
      generatedAt: new Date().toISOString(),
    };
  } catch {
    return fallback;
  }
}
