import type {
  CurrentAffairsCategory,
  TargetExamName,
  UpscPaperTag,
  VerifiedCurrentAffairsArticle,
} from './currentAffairsEngine';
import { formatIstDateTime } from './currentAffairsEngine';

export interface StructuredExamAngle {
  whatHappened: string;
  whyImportant: string;
  upscSyllabusMapping: {
    prelimsSubjects: string[];
    gsPapers: UpscPaperTag[];
    essayRelevance: string;
  };
  otherExamRelevance: {
    exams: TargetExamName[];
    specificAngle: string;
  };
  staticSubjectConnection: {
    provisionsAndActs: string[];
    institutions: string[];
    foundationalConcepts: string;
  };
  possibleQuestions: {
    prelimsPossibility: string;
    mainsPossibility: string;
  };
  prelimsTrapAlerts: string[];
  mainsAnswerStarter: {
    intro: string;
    keyPoints: string[];
    wayForward: string;
  };
  administrativePerspective: string;
  confirmedFactsNote: string;
  sourceLabel: string;
  aiGrounded: boolean;
}

function getSyllabusHintForCategory(cat: CurrentAffairsCategory): {
  prelimsSubjects: string[];
  concepts: string;
  institutions: string[];
} {
  switch (cat) {
    case 'Indian Polity and Constitution':
      return {
        prelimsSubjects: ['Indian Polity & Governance', 'Constitutional Framework'],
        concepts: 'Constitutional provisions, Centre-State federal balance, parliamentary procedure.',
        institutions: ['Parliament of India', 'Constitutional Bodies'],
      };
    case 'Judiciary and Legal Affairs':
      return {
        prelimsSubjects: ['Indian Polity', 'Judicial Review & Fundamental Rights'],
        concepts: 'Judicial interpretation, constitutional remedies (Art. 32 / 226), statutory due process.',
        institutions: ['Supreme Court of India', 'High Courts'],
      };
    case 'Economy and Banking':
      return {
        prelimsSubjects: ['Indian Economy', 'Monetary & Fiscal Architecture'],
        concepts: 'Inflation-growth trade-off, fiscal sustainability, banking regulation, external sector.',
        institutions: ['RBI', 'Ministry of Finance', 'SEBI'],
      };
    case 'Environment and Ecology':
      return {
        prelimsSubjects: ['Environment & Ecology', 'Biodiversity & Climate'],
        concepts: 'Habitat conservation, pollution abatement, climate adaptation, statutory environmental clearances.',
        institutions: ['MoEFCC', 'NGT', 'CPCB'],
      };
    case 'Science and Technology':
      return {
        prelimsSubjects: ['Science & Technology', 'Emerging & Space Tech'],
        concepts: 'Indigenous R&D, digital public infrastructure, cybersecurity, strategic autonomy.',
        institutions: ['ISRO', 'MeitY', 'DST'],
      };
    case 'Defence and Internal Security':
      return {
        prelimsSubjects: ['Current Events of National Importance', 'Internal Security Architecture'],
        concepts: 'Border management, forensic policing, counter-terrorism law, defence indigenisation.',
        institutions: ['MHA', 'MoD', 'NIA'],
      };
    case 'International Relations':
      return {
        prelimsSubjects: ['International Organizations & Summits', 'Maps in News'],
        concepts: 'Multilateral diplomacy, strategic autonomy, bilateral treaties, global trade.',
        institutions: ['MEA', 'United Nations Agencies'],
      };
    default:
      return {
        prelimsSubjects: ['Current Events of National & International Importance'],
        concepts: 'Institutional mandate, statutory scheme design, and public delivery capacity.',
        institutions: ['Concerned Union / State Ministry'],
      };
  }
}

export function buildGroundedExamAnglePrompt(article: VerifiedCurrentAffairsArticle): string {
  const pubDisplay = formatIstDateTime(article.originalPublishedAt);
  return [
    'You are a strict UPSC Civil Services & State PSC Examination Content Specialist.',
    'STRICT ANTI-HALLUCINATION MANDATE:',
    '- Rely ONLY on confirmed facts explicitly present in the provided verified metadata below and established static constitutional/institutional knowledge.',
    '- NEVER invent statistics, dates, Article numbers, Act sections, official quotes, or government decisions that are not stated or verified.',
    '- If the verified source metadata omits exact figures or legal sections, write "Not specified in verified source" for that detail rather than guessing.',
    '',
    `PUBLISHER: ${article.publisher}`,
    `ORIGINAL PUBLICATION (IST): ${pubDisplay}`,
    `VERIFICATION STATUS: ${article.verificationStatus}`,
    `PRIMARY CATEGORY: ${article.primaryCategory}`,
    `EXAM PAPERS: ${article.upscPapers.join(', ')}`,
    `TARGET EXAMS: ${article.targetExams.join(', ')}`,
    `HEADLINE: "${article.headline}"`,
    `SOURCE SUMMARY: "${article.summary}"`,
    '',
    'Return STRICTLY valid JSON matching this exact schema (concise English, max 45 words per text field):',
    '{',
    '  "whatHappened": "Factual summary grounded strictly in the source headline and summary.",',
    '  "whyImportant": "Significance for public policy, governance, economy, or India.",',
    '  "prelimsSubjects": ["1-3 UPSC Prelims syllabus subjects"],',
    '  "essayRelevance": "Short note on Essay/GS thematic relevance or Not directly applicable.",',
    '  "otherExamAngle": "How State PSC / SI / DSP / Banking aspirants should note this development.",',
    '  "provisionsAndActs": ["Only verified applicable constitutional articles/acts, or [\'Not specified in verified source\']"],',
    '  "institutions": ["Relevant statutory/executive bodies involved"],',
    '  "foundationalConcepts": "Static textbook topic linked to this news item.",',
    '  "prelimsPossibility": "1 realistic Prelims factual/statement question stem idea grounded in the news.",',
    '  "mainsPossibility": "1 realistic Mains analytical question prompt.",',
    '  "prelimsTrapAlerts": ["1-2 likely tricky UPSC Prelims statement twists on nodal ministry, constitutional/statutory status, or mandatory vs advisory powers"],',
    '  "mainsAnswerStarter": { "intro": "Crisp 2-line Mains intro defining context", "keyPoints": ["Analytical point 1", "Analytical point 2", "Challenge / Safeguard"], "wayForward": "2-line forward-looking governance recommendation" },',
    '  "administrativePerspective": "Practical implementation lesson for civil servants / police / district administration.",',
    '  "confirmedFactsNote": "1-sentence separation of confirmed facts vs exam interpretation."',
    '}',
  ].join('\n');
}

function asStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, 5);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function parseGroundedExamAngleResponse(
  rawText: string,
  article: VerifiedCurrentAffairsArticle,
  modelLabel: string,
): StructuredExamAngle {
  const cleaned = rawText
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned) as Partial<{
    whatHappened: string;
    whyImportant: string;
    prelimsSubjects: string[];
    essayRelevance: string;
    otherExamAngle: string;
    provisionsAndActs: string[];
    institutions: string[];
    foundationalConcepts: string;
    prelimsPossibility: string;
    mainsPossibility: string;
    prelimsTrapAlerts: string[];
    mainsAnswerStarter: {
      intro: string;
      keyPoints: string[];
      wayForward: string;
    };
    administrativePerspective: string;
    confirmedFactsNote: string;
  }>;

  if (!parsed.whatHappened || !parsed.whyImportant) {
    throw new Error('Incomplete grounded Exam Angle fields returned by AI.');
  }

  const hint = getSyllabusHintForCategory(article.primaryCategory);
  const starterRaw =
    parsed.mainsAnswerStarter && typeof parsed.mainsAnswerStarter === 'object'
      ? parsed.mainsAnswerStarter
      : undefined;

  return {
    whatHappened: String(parsed.whatHappened).trim(),
    whyImportant: String(parsed.whyImportant).trim(),
    upscSyllabusMapping: {
      prelimsSubjects: asStringArray(parsed.prelimsSubjects, hint.prelimsSubjects),
      gsPapers: article.upscPapers,
      essayRelevance:
        parsed.essayRelevance?.trim() ||
        `Connects ${article.primaryCategory} themes to broader institutional governance.`,
    },
    otherExamRelevance: {
      exams: article.targetExams,
      specificAngle:
        parsed.otherExamAngle?.trim() ||
        `Useful for ${article.targetExams.join(', ')} static-current linkage.`,
    },
    staticSubjectConnection: {
      provisionsAndActs: asStringArray(parsed.provisionsAndActs, [
        'Not specified in verified source — verify bare Act / official gazette before memorising.',
      ]),
      institutions: asStringArray(parsed.institutions, hint.institutions),
      foundationalConcepts: parsed.foundationalConcepts?.trim() || hint.concepts,
    },
    possibleQuestions: {
      prelimsPossibility:
        parsed.prelimsPossibility?.trim() ||
        `Consider statements on nodal body, statutory mandate, and key scope of "${article.headline.slice(0, 70)}".`,
      mainsPossibility:
        parsed.mainsPossibility?.trim() ||
        `Examine the administrative significance and implementation challenges highlighted by ${article.headline.slice(0, 75)}.`,
    },
    prelimsTrapAlerts: asStringArray(parsed.prelimsTrapAlerts, [
      `Watch for statement swaps between ${hint.institutions[0] ?? 'nodal ministry'} and constitutional vs. statutory authority.`,
      'Check if provisions described as "pan-India mandatory" only apply as pilot, advisory, or state-optional guidelines.',
    ]).slice(0, 2),
    mainsAnswerStarter: {
      intro:
        typeof starterRaw?.intro === 'string' && starterRaw.intro.trim()
          ? starterRaw.intro.trim()
          : `Recent developments in ${article.primaryCategory} (${article.publisher}) highlight structural execution themes relevant to ${article.upscPapers.join(' / ')}.`,
      keyPoints: asStringArray(starterRaw?.keyPoints, [
        `Institutional Context: Align ${hint.institutions.join(' / ')} action with statutory policy objectives.`,
        `Federal & Citizen Impact: Balance administrative efficiency with rights and last-mile delivery safeguards.`,
        `Fiscal / Operational Bottleneck: Track measurable compliance rather than mere procedural notifications.`,
      ]).slice(0, 3),
      wayForward:
        typeof starterRaw?.wayForward === 'string' && starterRaw.wayForward.trim()
          ? starterRaw.wayForward.trim()
          : 'Pair clear statutory oversight with transparent outcome audits and Centre-State operational coordination.',
    },
    administrativePerspective:
      parsed.administrativePerspective?.trim() ||
      'Officers should verify statutory circulars, ensure institutional coordination, and evaluate measurable citizen impact.',
    confirmedFactsNote:
      parsed.confirmedFactsNote?.trim() ||
      `Confirmed facts are limited to ${article.publisher} summary (${formatIstDateTime(article.originalPublishedAt)}); syllabus links reflect editorial guidance.`,
    sourceLabel: `Grounded AI Exam Angle (${modelLabel})`,
    aiGrounded: true,
  };
}

/**
 * Deterministic zero-hallucination fallback when AI proxy / keys are offline
 * or when source text has sparse details. Never fabricates unverified provisions or numbers.
 */
export function buildDeterministicExamAngle(
  article: VerifiedCurrentAffairsArticle,
): StructuredExamAngle {
  const hint = getSyllabusHintForCategory(article.primaryCategory);
  const pubText = article.originalPublishedAt
    ? formatIstDateTime(article.originalPublishedAt)
    : 'Unverified original timestamp';
  const summaryAvailable =
    article.summary && article.summary.length > 25
      ? article.summary
      : 'Detailed article body is not archived locally to respect publisher copyright. Refer to Read Source.';

  return {
    whatHappened: `${article.publisher} (${pubText}) reported: ${article.headline}. ${summaryAvailable}`,
    whyImportant: `Relevant to ${article.primaryCategory} — tracks institutional policy, statutory execution, or public-interest developments relevant for ${article.upscPapers.join(' / ')}.`,
    upscSyllabusMapping: {
      prelimsSubjects: hint.prelimsSubjects,
      gsPapers: article.upscPapers,
      essayRelevance:
        article.upscPapers.includes('GS IV') || article.upscPapers.includes('GS II')
          ? `Supports analytical arguments on governance accountability and national policy in ${article.primaryCategory}.`
          : 'Secondary illustrative example; prioritise Prelims & GS factual accuracy.',
    },
    otherExamRelevance: {
      exams: article.targetExams,
      specificAngle: `Focus on nodal agency, factual highlights, and state-level administration takeaways for ${article.targetExams.join(', ')}.`,
    },
    staticSubjectConnection: {
      provisionsAndActs: ['Not specified in verified source RSS snippet — open Read Source for exact section/notification numbers.'],
      institutions: hint.institutions,
      foundationalConcepts: hint.concepts,
    },
    possibleQuestions: {
      prelimsPossibility: `Verify which institution or policy framework governs "${article.headline.slice(0, 72)}" directly from the primary source link.`,
      mainsPossibility: `Discuss the policy objectives and ground-level execution bottlenecks around ${article.primaryCategory} issues highlighted in "${article.headline.slice(0, 68)}".`,
    },
    prelimsTrapAlerts: [
      `Ministry / Statutory Trap: Verify exact nodal body (${hint.institutions.join(' vs ')})—UPSC frequently swaps supervisory ministries or calls a statutory body "constitutional".`,
      'Scope Extreme Trap: Watch for absolute qualifiers like "only", "exclusively", or "all states mandatory" not confirmed in official circulars.',
    ],
    mainsAnswerStarter: {
      intro: `${article.headline} reflects key policy/governance developments under ${article.primaryCategory} relevant to ${article.upscPapers.join(' and ')}.`,
      keyPoints: [
        `Policy & Institutional Rationale: Evaluates how ${hint.institutions[0] ?? 'concerned institutions'} advance constitutional and developmental goals.`,
        `Ground Reality & Constraints: Address Centre-State coordination, capacity gaps, and equitable last-mile delivery.`,
        `Accountability Metrics: Emphasize verifiable public outcomes over fragmented procedural announcements.`,
      ],
      wayForward:
        'Strengthen statutory coordination across departments, institutionalize real-time audit transparency, and safeguard vulnerable citizen entitlements.',
    },
    administrativePerspective:
      'For District Collectors, SPs, and line officers: separate verified official notifications from media commentary, check statutory compliance, and track outcome metrics.',
    confirmedFactsNote:
      'Strict Deterministic Mode: Only verified publisher headline/excerpt shown as fact. No unverified dates, figures, or legal sections fabricated.',
    sourceLabel: 'Deterministic Exam Framework (Offline / Zero-Fabrication Guardrail)',
    aiGrounded: false,
  };
}
