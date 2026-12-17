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

export function buildDeepUpscNotes(unit: RotationSubjectUnit): DeepUpscNotesPack {
  const sn = unit.shortNotes;
  const subheadings = unit.subheadings.length > 0 ? unit.subheadings : [unit.topicFocus];
  const overviewParas = sn.detailedStudyNote?.overviewParagraphs ?? [];
  const rawBullets = sn.crispRevisionBullets ?? [];
  const rawAnchors = sn.detailedStudyNote?.statutoryOrEmpiricalAnchors ?? [];
  const mainsDims = sn.mainsDimensions ?? [];
  const citation =
    sn.detailedStudyNote?.authoritativeCitation ??
    `${unit.freeBookChapter} (${unit.pageRange})`;

  // 01 · Big Picture & Core Concept
  const whyItExists = `${unit.topicFocus} sits inside ${unit.subject} (${unit.gsPaper}) and builds core conceptual clarity from ${unit.freeBookChapter} (${unit.pageRange}) so aspirants connect syllabus theory directly to UPSC Prelims elimination and Mains governance reasoning.`;

  // 03 · Deep Conceptual Breakdown (Sub-Topic Wise)
  const chunkSize = Math.max(1, Math.ceil(rawBullets.length / subheadings.length));
  const part03ConceptualBreakdown: DeepConceptualSubtopic[] = subheadings.map((sub, idx) => {
    const sliceStart = idx * chunkSize;
    const sliceBullets = rawBullets.slice(sliceStart, sliceStart + chunkSize);
    const fallbackPoints =
      sliceBullets.length > 0
        ? sliceBullets.map(splitLeadDetail)
        : [
            {
              lead: 'Core Principle',
              detail: `${sub} explains the institutional mechanism and factual boundaries within ${unit.topicFocus}.`,
            },
          ];

    return {
      heading: sub,
      overview:
        overviewParas[idx] ??
        (idx === 0 ? sn.plainEnglishSummary : sn.crispRevisionBullets[idx] ?? sn.plainEnglishSummary),
      keyPoints: fallbackPoints,
    };
  });

  // 04 · Constitutional / Statutory / Historical Anchor
  const matchedAnchors = dedupeStrings([
    ...rawAnchors,
    ...rawBullets.filter((b) => ANCHOR_PATTERN.test(b)),
  ]).slice(0, 6);

  const part04ConstitutionalHistoricalAnchors = {
    anchors:
      matchedAnchors.length > 0
        ? matchedAnchors
        : [
            `Primary Syllabus Anchor: ${unit.freeBookChapter} (${unit.chapterProgressNote})`,
            `Assigned Topic Scope: ${unit.topicFocus}`,
          ],
    citation,
  };

  // 05 · Real-World Indian Examples, Data & Case Studies
  const caseCandidates = dedupeStrings([
    ...rawBullets.filter(
      (b) =>
        /\b(india|indian|states?|union|parliament|niti|rbi|sebi|sc|supreme court|scheme|mission|index|census|gdp|fy|budget|commission|committee|kerala|maharashtra|odisha|gujarat|karnataka|tamil nadu)\b/i.test(
          b,
        ),
    ),
    ...mainsDims.map((m) => `${m.dimension}: ${m.point}`),
    ...rawAnchors,
  ]).slice(0, 5);

  const part05IndianExamplesAndCases =
    caseCandidates.length > 0
      ? caseCandidates
      : [
          `Official Textbook Case Focus: Cite institutional examples directly from ${unit.freeBookChapter} (${unit.chapterProgressNote}) when illustrating ${unit.topicFocus}.`,
          `Contemporary Governance Link (${unit.gsPaper}): Connect core mechanics of ${subheadings[0]} with recent Union/State institutional outcomes in India.`,
        ];

  // 06 · Mains Analytical Framework (GS Answer Ready)
  const argumentsFor = dedupeStrings([
    ...mainsDims
      .filter((d) => !/(challenge|limit|criticism|gap|risk|concern|reform|way forward|solution)/i.test(d.dimension))
      .map((d) => `${d.dimension}: ${d.point}`),
    ...rawBullets.slice(0, 2),
  ]).slice(0, 3);

  const challenges = dedupeStrings([
    ...mainsDims
      .filter((d) => /(challenge|limit|criticism|gap|risk|concern|constraint)/i.test(d.dimension))
      .map((d) => `${d.dimension}: ${d.point}`),
    `Implementation & Conceptual Pitfall: ${sn.prelimsTrapNote}`,
  ]).slice(0, 3);

  const wayForward = dedupeStrings([
    ...mainsDims
      .filter((d) => /(reform|way forward|solution|measure|recommendation|future)/i.test(d.dimension))
      .map((d) => `${d.dimension}: ${d.point}`),
    `Institutional Strengthening: Anchor ${unit.topicFocus} reforms in transparent statutory rules, measurable citizen outcomes, and cooperative capacity-building (${citation}).`,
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

  // 07 · Prelims High-Yield Pointers & Traps
  const verificationChecks = dedupeStrings([
    ...rawBullets.slice(0, 3),
    ...sn.keyTermsGlossary
      .slice(0, 2)
      .map((g) => `Term Distinction — ${g.term}: ${g.meaning}`),
  ]).slice(0, 4);

  // 08 · Rapid Revision Summary & Glossary
  const recallBullets = dedupeStrings(rawBullets).slice(0, 6);

  return {
    part01BigPicture: {
      summary: sn.plainEnglishSummary,
      whyItExists,
    },
    part02Analogy: sn.everydayAnalogy,
    part03ConceptualBreakdown,
    part04ConstitutionalHistoricalAnchors,
    part05IndianExamplesAndCases,
    part06MainsFramework: {
      argumentsFor,
      challenges,
      wayForward,
      practiceQuestion,
    },
    part07PrelimsPointersAndTraps: {
      primaryTrap: sn.prelimsTrapNote,
      verificationChecks,
    },
    part08RapidRevision: {
      recallBullets,
      glossary: sn.keyTermsGlossary,
    },
  };
}
