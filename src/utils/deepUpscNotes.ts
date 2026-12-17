import { RotationSubjectUnit } from '../types/curriculum';

export interface DeepConceptualSubtopic {
  heading: string;
  overview: string;
  keyPoints: Array<{ lead: string; detail: string }>;
}

export interface DeepMainsFramework {
  argumentsFor: string[];
  challenges: string[];
  wayForward: string[];
  practiceQuestion: {
    marksLabel: '10 Marks · 150 Words' | '15 Marks · 250 Words';
    prompt: string;
    structureHint: {
      intro: string;
      body: string;
      conclusion: string;
    };
  };
}

export interface DeepUpscNotesPack {
  part01BigPicture: {
    summary: string;
    whyItExists: string;
  };
  part02Analogy: string;
  part03ConceptualBreakdown: DeepConceptualSubtopic[];
  part04ConstitutionalHistoricalAnchors: {
    anchors: string[];
    citation: string;
  };
  part05IndianExamplesAndCases: string[];
  part06MainsFramework: DeepMainsFramework;
  part07PrelimsPointersAndTraps: {
    primaryTrap: string;
    verificationChecks: string[];
  };
  part08RapidRevision: {
    recallBullets: string[];
    glossary: Array<{ term: string; meaning: string }>;
  };
  coveragePercent: number;
}

const ANCHOR_PATTERN =
  /\b(article|art\.|amendment|act|section|schedule|supreme court|high court|bench|verdict|committee|commission|treaty|convention|protocol|charter|mission|plan|1[6-9]\d{2}|20[0-2]\d|\d{3,4}\s*(?:bce|ce|ad))\b/i;

function splitLeadDetail(bullet: string): { lead: string; detail: string } {
  const clean = bullet.trim();
  const colonIndex = clean.indexOf(':');
  if (colonIndex > 2 && colonIndex < 56) {
    return {
      lead: clean.slice(0, colonIndex).trim(),
      detail: clean.slice(colonIndex + 1).trim(),
    };
  }
  const dashSplit = clean.split(/\s+[—–-]\s+/);
  if (dashSplit.length >= 2 && dashSplit[0].length <= 54) {
    return {
      lead: dashSplit[0].trim(),
      detail: dashSplit.slice(1).join(' — ').trim(),
    };
  }
  const words = clean.split(/\s+/);
  if (words.length >= 7) {
    return {
      lead: words.slice(0, 3).join(' '),
      detail: words.slice(3).join(' '),
    };
  }
  return {
    lead: 'Key Concept',
    detail: clean,
  };
}

function dedupeStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const norm = trimmed.toLowerCase();
    if (!seen.has(norm)) {
      seen.add(norm);
      out.push(trimmed);
    }
  }
  return out;
}

const SUBJECT_INDIAN_CONTEXT_LENS: Record<string, string> = {
  'Indian Polity':
    'Parliamentary scrutiny, Constitutional bench jurisprudence, and Centre–State cooperative federalism in India',
  'History & Culture':
    'Archaeological, epigraphic, archival, and cultural continuity documented in NCERT & Ministry of Culture records',
  Geography:
    'Monsoon dynamics, physiographic divisions, IMD/GSI mapping, and regional resource planning across Indian States',
  'Indian Economy':
    'Union Budget fiscal metrics, RBI monetary policy tools, and Economic Survey sector-level indicators',
  'Environment & Ecology':
    'MoEFCC statutory notifications, Biodiversity & Wildlife frameworks, and India’s Panchamrit / NDC targets',
  'Science, IR & Ethics':
    'ISRO/DST missions, India’s multilateral diplomatic partnerships, and 2nd ARC foundational civil service ethics',
};

export function buildDeepUpscNotes(unit: RotationSubjectUnit): DeepUpscNotesPack {
  const sn = unit.shortNotes;
  const subheadings = unit.subheadings.length > 0 ? unit.subheadings : [unit.topicFocus];
  const overviewParas = sn.detailedStudyNote?.overviewParagraphs ?? [];
  const rawBullets = dedupeStrings(sn.crispRevisionBullets ?? []);
  const rawAnchors = dedupeStrings(sn.detailedStudyNote?.statutoryOrEmpiricalAnchors ?? []);
  const mainsDims = sn.mainsDimensions ?? [];
  const glossary = sn.keyTermsGlossary ?? [];
  const citation =
    sn.detailedStudyNote?.authoritativeCitation ??
    `${unit.freeBookChapter} (${unit.pageRange})`;

  const subjectLens =
    SUBJECT_INDIAN_CONTEXT_LENS[unit.subject] ??
    `Authoritative ${unit.subject} (${unit.gsPaper}) standards`;

  // 01 · Big Picture & Core Concept
  const summary =
    sn.plainEnglishSummary.trim().length >= 30
      ? sn.plainEnglishSummary.trim()
      : `${unit.topicFocus} is an essential pillar of ${unit.subject} (${unit.gsPaper}) covered in ${unit.freeBookChapter}. ${sn.plainEnglishSummary.trim()}`;

  const whyItExists = `${unit.topicFocus} connects foundational theory in ${unit.subject} (${unit.gsPaper}) directly to UPSC Prelims elimination and Mains governance evaluation, anchored in ${unit.freeBookChapter} (${unit.pageRange}).`;

  // 02 · Everyday Analogy
  const part02Analogy =
    sn.everydayAnalogy.trim().length >= 25
      ? sn.everydayAnalogy.trim()
      : `Think of ${unit.topicFocus} like a clear district standard operating manual: it defines boundaries upfront so decisions remain consistent under pressure.`;

  // 03 · Deep Conceptual Breakdown (Sub-Topic Wise — guaranteed >= 2 crisp points per subheading)
  const chunkSize = Math.max(2, Math.ceil(rawBullets.length / subheadings.length));
  const part03ConceptualBreakdown: DeepConceptualSubtopic[] = subheadings.map((sub, idx) => {
    const sliceStart = idx * chunkSize;
    const sliceBullets = rawBullets.slice(sliceStart, sliceStart + chunkSize);
    const keyPoints = sliceBullets.map(splitLeadDetail);

    const gFallback = glossary[idx % Math.max(1, glossary.length)];
    if (keyPoints.length === 0 && gFallback) {
      keyPoints.push({
        lead: gFallback.term,
        detail: gFallback.meaning,
      });
    }
    if (keyPoints.length < 2) {
      keyPoints.push({
        lead: 'Mechanism & Structural Role',
        detail: `Within "${sub}", trace how rules and institutional roles govern ${unit.topicFocus} in ${unit.freeBookChapter}.`,
      });
    }
    if (keyPoints.length < 2) {
      keyPoints.push({
        lead: 'Exam Boundary Check',
        detail: `Guard against over-generalization: ${sn.prelimsTrapNote}`,
      });
    }

    const overview =
      overviewParas[idx]?.trim() ||
      `${sub} builds directly on ${unit.topicFocus} (${unit.chapterProgressNote}), linking conceptual clarity in ${unit.subject} to verified UPSC examination boundaries.`;

    return {
      heading: sub,
      overview,
      keyPoints,
    };
  });

  // 04 · Constitutional / Statutory / Historical Anchor (guaranteed >= 3 anchors)
  const candidateAnchors = dedupeStrings([
    ...rawAnchors,
    ...rawBullets.filter((b) => ANCHOR_PATTERN.test(b)),
    `Textbook Syllabus Scope: ${unit.freeBookChapter} (${unit.chapterProgressNote}, ${unit.pageRange})`,
    ...glossary
      .slice(0, 2)
      .map((g) => `Core Concept Anchor — ${g.term}: ${g.meaning}`),
  ]);

  const part04ConstitutionalHistoricalAnchors = {
    anchors: candidateAnchors.slice(0, 6),
    citation,
  };

  // 05 · Real-World Indian Examples, Data & Case Studies (guaranteed >= 3 items)
  const candidateCases = dedupeStrings([
    ...rawBullets.filter((b) =>
      /\b(india|indian|states?|union|parliament|niti|rbi|sebi|sc|supreme court|scheme|mission|index|census|gdp|fy|budget|commission|committee|kerala|maharashtra|odisha|gujarat|karnataka|tamil nadu|ashoka|maurya|mughal|gandhi|nehru)\b/i.test(
        b,
      ),
    ),
    ...mainsDims.map((m) => `${m.dimension}: ${m.point}`),
    ...rawBullets.slice(0, 2),
    `Indian Institutional Context (${unit.gsPaper}): Apply "${unit.topicFocus}" through ${subjectLens}.`,
    `Primary Source Reference: Corroborate field and statutory cases with ${unit.freeBookChapter} (${unit.pageRange}).`,
  ]);

  const part05IndianExamplesAndCases = candidateCases.slice(0, 5);

  // 06 · Mains Analytical Framework (GS Answer Ready — guaranteed >= 2 bullets in every column)
  const argsForList = dedupeStrings([
    ...mainsDims
      .filter((d) => !/(challenge|limit|criticism|gap|risk|concern|reform|way forward|solution)/i.test(d.dimension))
      .map((d) => `${d.dimension}: ${d.point}`),
    ...rawBullets.slice(0, 3),
    `Core Syllabus Significance: Establishes foundational analytical clarity for ${unit.topicFocus} across ${unit.gsPaper}.`,
    `Governance & Conceptual Utility: Connects "${subheadings[0]}" directly to practical institutional outcomes in India.`,
  ]).slice(0, 3);

  const challengesList = dedupeStrings([
    ...mainsDims
      .filter((d) => /(challenge|limit|criticism|gap|risk|concern|constraint)/i.test(d.dimension))
      .map((d) => `${d.dimension}: ${d.point}`),
    `Conceptual & Exam Pitfall: ${sn.prelimsTrapNote}`,
    `Implementation Bottleneck: Gaps often arise when "${subheadings[0]}" and "${subheadings[1] ?? unit.topicFocus}" are disconnected from measurable field accountability.`,
  ]).slice(0, 3);

  const wayForwardList = dedupeStrings([
    ...mainsDims
      .filter((d) => /(reform|way forward|solution|measure|recommendation|future)/i.test(d.dimension))
      .map((d) => `${d.dimension}: ${d.point}`),
    `Institutional Strengthening: Align ${unit.topicFocus} with transparent statutory rules, periodic outcome audits, and capacity-building (${citation}).`,
    `Balanced Synthesis (${unit.gsPaper}): Integrate "${subheadings[0]}" with evidence-backed Indian policy design for long-term resilience.`,
  ]).slice(0, 3);

  const isHigherTier = unit.tier === 'platinum' || unit.tier === 'diamond' || unit.tier === 'heroic';
  const marksLabel: '10 Marks · 150 Words' | '15 Marks · 250 Words' = isHigherTier
    ? '15 Marks · 250 Words'
    : '10 Marks · 150 Words';

  const practiceQuestion = {
    marksLabel,
    prompt: isHigherTier
      ? `Critically examine ${unit.topicFocus} in India's ${unit.subject} framework. Suggest balanced institutional reforms to address key structural gaps.`
      : `Explain the core significance and institutional working of ${unit.topicFocus} in the context of ${unit.subject}.`,
    structureHint: {
      intro: `Define ${unit.topicFocus} concisely in 2–3 lines and cite its primary Constitutional, statutory, or empirical anchor (${unit.gsPaper}).`,
      body: `Organize into 2–3 clear subheadings: (1) ${subheadings[0]}, (2) ${subheadings[1] ?? 'Core Mechanisms & Significance'}, and (3) Key challenges backed by Indian examples.`,
      conclusion: `End with a balanced, forward-looking administrative synthesis tied to citizen welfare, accountability, and sustainable governance.`,
    },
  };

  // 07 · Prelims High-Yield Pointers & Traps (guaranteed trap + >= 3 verification checks)
  const verificationChecks = dedupeStrings([
    ...rawBullets.slice(0, 3),
    ...glossary.slice(0, 3).map((g) => `Term Distinction — ${g.term}: ${g.meaning}`),
    `Sub-Topic Boundary — Ensure clear separation between "${subheadings[0]}" and "${subheadings[1] ?? unit.topicFocus}".`,
  ]).slice(0, 4);

  // 08 · Rapid Revision Summary & Glossary (guaranteed >= 5 recall bullets + glossary)
  const recallBullets = dedupeStrings([
    ...rawBullets,
    ...glossary.map((g) => `${g.term}: ${g.meaning}`),
    `Primary Citation Lock: ${unit.freeBookChapter} (${unit.pageRange}).`,
  ]).slice(0, 6);

  const enrichedGlossary =
    glossary.length >= 3
      ? glossary
      : [
          ...glossary,
          {
            term: unit.topicFocus,
            meaning: sn.plainEnglishSummary.split('.')[0]?.trim() || `${unit.subject} topic covered in ${unit.freeBookChapter}.`,
          },
        ].slice(0, 4);

  const pack: DeepUpscNotesPack = {
    part01BigPicture: {
      summary,
      whyItExists,
    },
    part02Analogy,
    part03ConceptualBreakdown,
    part04ConstitutionalHistoricalAnchors,
    part05IndianExamplesAndCases,
    part06MainsFramework: {
      argumentsFor: argsForList,
      challenges: challengesList,
      wayForward: wayForwardList,
      practiceQuestion,
    },
    part07PrelimsPointersAndTraps: {
      primaryTrap: sn.prelimsTrapNote,
      verificationChecks,
    },
    part08RapidRevision: {
      recallBullets,
      glossary: enrichedGlossary,
    },
    coveragePercent: 100,
  };

  pack.coveragePercent = computeDeepNotesCoveragePercent(pack);
  return pack;
}

export function computeDeepNotesCoveragePercent(pack: DeepUpscNotesPack): number {
  let checksPassed = 0;
  const totalChecks = 8;

  if (pack.part01BigPicture.summary.trim().length >= 30 && pack.part01BigPicture.whyItExists.trim().length >= 25) {
    checksPassed += 1;
  }
  if (pack.part02Analogy.trim().length >= 25) {
    checksPassed += 1;
  }
  if (
    pack.part03ConceptualBreakdown.length >= 1 &&
    pack.part03ConceptualBreakdown.every((s) => s.overview.trim().length >= 20 && s.keyPoints.length >= 2)
  ) {
    checksPassed += 1;
  }
  if (pack.part04ConstitutionalHistoricalAnchors.anchors.length >= 3) {
    checksPassed += 1;
  }
  if (pack.part05IndianExamplesAndCases.length >= 3) {
    checksPassed += 1;
  }
  if (
    pack.part06MainsFramework.argumentsFor.length >= 2 &&
    pack.part06MainsFramework.challenges.length >= 2 &&
    pack.part06MainsFramework.wayForward.length >= 2 &&
    pack.part06MainsFramework.practiceQuestion.prompt.trim().length >= 25
  ) {
    checksPassed += 1;
  }
  if (
    pack.part07PrelimsPointersAndTraps.primaryTrap.trim().length >= 25 &&
    pack.part07PrelimsPointersAndTraps.verificationChecks.length >= 3
  ) {
    checksPassed += 1;
  }
  if (
    pack.part08RapidRevision.recallBullets.length >= 5 &&
    pack.part08RapidRevision.glossary.length >= 2
  ) {
    checksPassed += 1;
  }

  return Math.round((checksPassed / totalChecks) * 100);
}
