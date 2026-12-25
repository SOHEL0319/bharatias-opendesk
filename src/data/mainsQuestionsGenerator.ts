import { CanonicalLevelRecord, RotationSubjectUnit } from '../types/curriculum';

export type MainsQuestionFormat = '10M' | '15M';

export interface MainsTopperFramework {
  intro: string;
  bodyPillars: string[];
  diagramsOrFlowcharts: string;
  wayForward: string;
}

export interface DailyMainsQuestionSpec {
  id: string;
  dayNumber: number;
  format: MainsQuestionFormat;
  maxMarks: 10 | 15;
  wordLimit: 150 | 250;
  writingSeconds: 420 | 660;
  scanUploadGraceSeconds: number;
  directiveWord: string;
  gsPaper: CanonicalLevelRecord['gsPaper'];
  subject: string;
  tierLabel: string;
  anchorUnitId: string;
  anchorTopicFocus: string;
  questionPrompt: string;
  mandatoryRubricKeywords: string[];
  modelTopperFramework: MainsTopperFramework;
  prelimsToMainsTrap: string;
}

const DIRECTIVES_10M = [
  'Elucidate',
  'Examine',
  'Explain',
  'Analyze',
  'Discuss',
] as const;

const DIRECTIVES_15M = [
  'Critically examine',
  'Critically evaluate',
  'Evaluate',
  'Examine in detail',
  'Critically analyze',
] as const;

function getTierBadgeLabel(dayNumber: number): string {
  if (dayNumber <= 180) return 'Gold (NCERT Foundation)';
  if (dayNumber <= 420) return 'Platinum (Standard Reference)';
  if (dayNumber <= 570) return 'Diamond (Mains & Policy Synthesis)';
  return 'Heroic (Rapid Mastery & Application)';
}

function buildKeywordsFromUnit(
  anchor: RotationSubjectUnit,
  companions: RotationSubjectUnit[],
): string[] {
  const sn = anchor.shortNotes;
  const keywords = new Set<string>();

  for (const g of sn.keyTermsGlossary) {
    keywords.add(g.term);
  }
  if (sn.detailedStudyNote?.statutoryOrEmpiricalAnchors) {
    for (const anc of sn.detailedStudyNote.statutoryOrEmpiricalAnchors.slice(0, 3)) {
      keywords.add(anc.length > 68 ? `${anc.slice(0, 65)}...` : anc);
    }
  }
  for (const dim of sn.mainsDimensions ?? []) {
    keywords.add(dim.dimension);
  }
  for (const comp of companions) {
    if (comp.shortNotes.keyTermsGlossary[0]) {
      keywords.add(`${comp.subject}: ${comp.shortNotes.keyTermsGlossary[0].term}`);
    }
  }
  return Array.from(keywords).slice(0, 8);
}

function buildDiagramHint(unit: RotationSubjectUnit): string {
  switch (unit.subject) {
    case 'Indian Polity':
      return `Draw a clean 3-node Constitutional Flowchart linking ${unit.subheadings[0]} → Institutional Safeguards → Citizen Rights/Federal Outcomes.`;
    case 'History & Culture':
      return `Include a compact Chronological Matrix or Regional Hub Map highlighting key features of ${unit.topicFocus}.`;
    case 'Geography':
      return `Draw a crisp schematic cross-section or Indian/World map sketch pinpointing physical zones for ${unit.topicFocus}.`;
    case 'Indian Economy':
      return `Insert a clean Transmission Loop or 2×2 Trade-Off Quadrant contrasting structural bottlenecks vs reform outcomes in ${unit.topicFocus}.`;
    case 'Environment & Ecology':
      return `Sketch an Ecological Cycle / Buffer-Zone schematic linking ${unit.topicFocus} with India’s statutory or treaty targets.`;
    default:
      return `Draw a clean Hub-and-Spoke Stakeholder/Tech Architecture diagram summarizing ${unit.topicFocus}.`;
  }
}

function buildTenMarkerPrompt(
  dayNumber: number,
  anchor: RotationSubjectUnit,
  directive: string,
): string {
  const sh1 = anchor.subheadings[0];
  const sh2 = anchor.subheadings[1] ?? anchor.freeBookChapter;
  const dims = anchor.shortNotes.mainsDimensions ?? [];

  if (anchor.subject === 'Science, IR & Ethics' && anchor.topicFocus.toLowerCase().includes('csat')) {
    const cleanSub1 = sh1.replace(/`/g, '');
    return `${directive} the analytical discipline, negative-marking triage, and time-budgeting required for "${anchor.topicFocus.replace(/`/g, '')}" (${cleanSub1}) so GS-I merit is never jeopardized by Prelims Paper II bottlenecks. (150 words · 10 Marks)`;
  }

  if (dims.length > 0) {
    return `${directive} "${anchor.topicFocus}" with special reference to ${sh1} and ${dims[0].dimension}, citing concrete institutional, statutory, or empirical illustrations. (150 words · 10 Marks)`;
  }

  if (dayNumber <= 180) {
    return `${directive} the foundational significance of "${anchor.topicFocus}", highlighting ${sh1} and ${sh2} with relevant NCERT or constitutional examples. (150 words · 10 Marks)`;
  }

  return `${directive} "${anchor.topicFocus}" across ${sh1} and ${sh2}, linking core mechanisms to contemporary Indian governance outcomes. (150 words · 10 Marks)`;
}

function buildFifteenMarkerPrompt(
  dayNumber: number,
  anchor: RotationSubjectUnit,
  companions: RotationSubjectUnit[],
  directive: string,
): string {
  const dims = anchor.shortNotes.mainsDimensions ?? [];
  const sh1 = anchor.subheadings[0];
  const sh2 = anchor.subheadings[1] ?? anchor.freeBookChapter;
  const companion = companions[0];

  if (anchor.subject === 'Science, IR & Ethics' && anchor.topicFocus.toLowerCase().includes('csat')) {
    return `${directive} the structural design and evolving analytical demands of "${anchor.topicFocus.replace(/`/g, '')}", illustrating how multi-step decision rules (${sh1.replace(/`/g, '')}; ${sh2.replace(/`/g, '')}) and 3-round paper triage ensure high qualifying consistency. (250 words · 15 Marks)`;
  }

  if (dims.length >= 2) {
    return `"${anchor.topicFocus}" sits at a critical institutional crossroads. ${directive} its multi-dimensional imperatives across ${dims[0].dimension} and ${dims[1].dimension}${dims[2] ? ` as well as ${dims[2].dimension}` : ''}, proposing a balanced, actionable Way Forward. (250 words · 15 Marks)`;
  }

  if (companion) {
    return `${directive} how foundational principles of "${anchor.topicFocus}" (${sh1}; ${sh2}) interact with "${companion.topicFocus}" in ${companion.subject} to shape resilient national policy${dayNumber <= 180 ? ' and democratic institutions' : ' in contemporary India'}. (250 words · 15 Marks)`;
  }

  return `${directive} the multi-dimensional challenges and institutional reforms surrounding "${anchor.topicFocus}" (${sh1}; ${sh2}), offering a calibrated Way Forward. (250 words · 15 Marks)`;
}

export function generateDailyMainsQuestions(dayData: CanonicalLevelRecord): {
  tenMarker: DailyMainsQuestionSpec;
  fifteenMarker: DailyMainsQuestionSpec;
} {
  const units = dayData.rotationSubjects;
  const anchor =
    units.find((u) => u.unitId === dayData.anchorUnitId) ??
    units[0];
  const companions = units.filter((u) => u.unitId !== anchor.unitId);
  const sn = anchor.shortNotes;
  const tierLabel = getTierBadgeLabel(dayData.day);

  const dir10 = DIRECTIVES_10M[(dayData.day - 1) % DIRECTIVES_10M.length];
  const dir15 = DIRECTIVES_15M[(dayData.day - 1) % DIRECTIVES_15M.length];
  const keywords = buildKeywordsFromUnit(anchor, companions);
  const diagramHint = buildDiagramHint(anchor);

  const introAnchor =
    sn.keyTermsGlossary[0]
      ? `Define "${sn.keyTermsGlossary[0].term}" (${sn.keyTermsGlossary[0].meaning}) in 2 crisp lines or anchor in ${anchor.freeBookChapter}.`
      : `Anchor the introduction directly in the constitutional, historical, or empirical significance of ${anchor.topicFocus}.`;

  const bodyPillars10 = [
    `Sub-heading 1 (${anchor.subheadings[0]}): ${sn.crispRevisionBullets[0] ?? sn.plainEnglishSummary}`,
    `Sub-heading 2 (${anchor.subheadings[1] ?? anchor.topicFocus}): ${sn.crispRevisionBullets[1] ?? sn.everydayAnalogy}`,
    ...(sn.mainsDimensions?.[0]
      ? [`Analytical Lens (${sn.mainsDimensions[0].dimension}): ${sn.mainsDimensions[0].point}`]
      : [sn.crispRevisionBullets[2] ?? `Contextual Anchor: ${sn.prelimsTrapNote}`]),
  ];

  const bodyPillars15 = [
    ...bodyPillars10,
    ...(sn.mainsDimensions?.slice(1).map((m) => `${m.dimension}: ${m.point}`) ??
      sn.crispRevisionBullets.slice(2, 4)),
    ...(companions[0]
      ? [
          `Cross-Subject Integration (${companions[0].subject}): Connect insights from "${companions[0].topicFocus}" for holistic GS-Mains depth.`,
        ]
      : []),
  ];

  const wayForward10 =
    sn.mainsDimensions?.[0]?.point ??
    `Close with a balanced, constitutionally aligned Way Forward drawn from ${anchor.freeBookChapter}, avoiding extreme one-sided prescriptions.`;

  const wayForward15 =
    sn.mainsDimensions && sn.mainsDimensions.length > 0
      ? `Synthesize reforms across ${sn.mainsDimensions.map((d) => d.dimension).join(' + ')} into short-term administrative fixes and long-term structural capacity.`
      : `Present 3 structured Way Forward pillars (Institutional Capacity, Citizen/Ecological Equity, and Outcome Monitoring) anchored to ${anchor.gsPaper}.`;

  return {
    tenMarker: {
      id: `mains_d${dayData.day}_10m`,
      dayNumber: dayData.day,
      format: '10M',
      maxMarks: 10,
      wordLimit: 150,
      writingSeconds: 420,
      scanUploadGraceSeconds: 120,
      directiveWord: dir10,
      gsPaper: anchor.gsPaper,
      subject: anchor.subject,
      tierLabel,
      anchorUnitId: anchor.unitId,
      anchorTopicFocus: anchor.topicFocus,
      questionPrompt: buildTenMarkerPrompt(dayData.day, anchor, dir10),
      mandatoryRubricKeywords: keywords,
      modelTopperFramework: {
        intro: introAnchor,
        bodyPillars: bodyPillars10,
        diagramsOrFlowcharts: diagramHint,
        wayForward: wayForward10,
      },
      prelimsToMainsTrap: sn.prelimsTrapNote,
    },
    fifteenMarker: {
      id: `mains_d${dayData.day}_15m`,
      dayNumber: dayData.day,
      format: '15M',
      maxMarks: 15,
      wordLimit: 250,
      writingSeconds: 660,
      scanUploadGraceSeconds: 120,
      directiveWord: dir15,
      gsPaper: anchor.gsPaper,
      subject: anchor.subject,
      tierLabel,
      anchorUnitId: anchor.unitId,
      anchorTopicFocus: anchor.topicFocus,
      questionPrompt: buildFifteenMarkerPrompt(dayData.day, anchor, companions, dir15),
      mandatoryRubricKeywords: keywords,
      modelTopperFramework: {
        intro: `${introAnchor} Explicitly address every sub-part of the directive "${dir15}".`,
        bodyPillars: bodyPillars15,
        diagramsOrFlowcharts: diagramHint,
        wayForward: wayForward15,
      },
      prelimsToMainsTrap: sn.prelimsTrapNote,
    },
  };
}
