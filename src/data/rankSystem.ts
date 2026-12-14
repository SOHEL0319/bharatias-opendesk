export type RankTierId = 'gold' | 'platinum' | 'diamond' | 'heroic' | 'master';

export type LevelExamKind =
  | 'DAILY_30Q'
  | 'RECAP_10_50Q'
  | 'RECAP_50_100Q'
  | 'TIER_PRELIMS_250Q'
  | 'MASTER_EXAM';

export interface RankTierMeta {
  id: RankTierId;
  name: string;
  shortLabel: string;
  levelRangeLabel: string;
  minLevel: number;
  maxLevel: number;
  graduationLevel: number;
  accentHex: string;
  badgeClass: string;
  darkBadgeClass: string;
  panelBorderClass: string;
  description: string;
}

export interface MasterLevelSpec {
  masterLevel: 1 | 2 | 3 | 4 | 5;
  title: string;
  complexityLabel: string;
  questionCount: number;
  durationSeconds: number;
  description: string;
}

export interface LevelExamSpec {
  kind: LevelExamKind;
  badgeLabel: string;
  examTypeLabel: string;
  title: string;
  questionCount: number;
  durationSeconds: number;
  passThresholdPercent: number;
  scopeStartLevel: number;
  scopeEndLevel: number;
  topicScopeSummary: string;
  negativeMarking: boolean;
  rankTier: RankTierMeta;
  masterLevel?: 1 | 2 | 3 | 4 | 5;
}

export const RANK_TIERS: RankTierMeta[] = [
  {
    id: 'gold',
    name: 'Gold Tier',
    shortLabel: 'GOLD',
    levelRangeLabel: 'Levels 1–180',
    minLevel: 1,
    maxLevel: 180,
    graduationLevel: 180,
    accentHex: '#B45309',
    badgeClass:
      'border-amber-400 bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 text-amber-950 shadow-xs',
    darkBadgeClass:
      'border-amber-500/70 bg-gradient-to-r from-amber-900/70 via-amber-800/60 to-amber-900/70 text-amber-200',
    panelBorderClass: 'border-l-[#B45309]',
    description: 'Phase I NCERT & Visual Core Foundations across Polity, History, Geography & Economy.',
  },
  {
    id: 'platinum',
    name: 'Platinum Tier',
    shortLabel: 'PLATINUM',
    levelRangeLabel: 'Levels 181–420',
    minLevel: 181,
    maxLevel: 420,
    graduationLevel: 420,
    accentHex: '#475569',
    badgeClass:
      'border-slate-400 bg-gradient-to-r from-slate-200 via-white to-slate-200 text-slate-900 shadow-xs',
    darkBadgeClass:
      'border-slate-400/70 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 text-slate-100',
    panelBorderClass: 'border-l-slate-600',
    description: 'Phase II Standard Reference Books, Parliamentary Procedure, Environment & Optional Depth.',
  },
  {
    id: 'diamond',
    name: 'Diamond Tier',
    shortLabel: 'DIAMOND',
    levelRangeLabel: 'Levels 421–570',
    minLevel: 421,
    maxLevel: 570,
    graduationLevel: 570,
    accentHex: '#0369A1',
    badgeClass:
      'border-sky-400 bg-gradient-to-r from-sky-100 via-cyan-50 to-indigo-100 text-sky-950 shadow-xs',
    darkBadgeClass:
      'border-sky-400/70 bg-gradient-to-r from-sky-950/80 via-cyan-900/60 to-indigo-950/80 text-sky-200',
    panelBorderClass: 'border-l-sky-600',
    description: 'Phase III Administrative Ethics, Internal Security, IR & Government Policy Reports.',
  },
  {
    id: 'heroic',
    name: 'Heroic Tier',
    shortLabel: 'HEROIC',
    levelRangeLabel: 'Levels 571–730',
    minLevel: 571,
    maxLevel: 730,
    graduationLevel: 730,
    accentHex: '#9F1239',
    badgeClass:
      'border-rose-400 bg-gradient-to-r from-rose-100 via-amber-50 to-rose-100 text-rose-950 shadow-xs',
    darkBadgeClass:
      'border-rose-500/70 bg-gradient-to-r from-rose-950/80 via-amber-950/50 to-rose-950/80 text-rose-200',
    panelBorderClass: 'border-l-rose-700',
    description: 'Phase IV Prelims Intensive Simulations, CSAT Analytical Reasoning & 3x Rapid Revision.',
  },
];

export const MASTER_RANK_META: RankTierMeta = {
  id: 'master',
  name: 'Master Rank (Apex)',
  shortLabel: 'MASTER',
  levelRangeLabel: 'Master 1–5',
  minLevel: 731,
  maxLevel: 735,
  graduationLevel: 735,
  accentHex: '#7C2D12',
  badgeClass:
    'border-amber-500 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] text-amber-300 shadow-sm',
  darkBadgeClass:
    'border-amber-400 bg-gradient-to-r from-[#0F172A] via-[#451A03] to-[#0F172A] text-amber-200',
  panelBorderClass: 'border-l-[#0F172A]',
  description:
    'Unlocked strictly after Level 730 (Heroic). 5 progressive full-syllabus IAS Ranker simulations.',
};

export const MASTER_LEVEL_SPECS: MasterLevelSpec[] = [
  {
    masterLevel: 1,
    title: 'Master Level 1 — Moderate & Conceptual Synthesis',
    complexityLabel: 'Complexity I • Moderate / Conceptual',
    questionCount: 100,
    durationSeconds: 120 * 60,
    description:
      'Mixed full-syllabus examination testing conceptual clarity across Polity, Economy, History, Geography, Environment, and Science.',
  },
  {
    masterLevel: 2,
    title: 'Master Level 2 — Analytical & Constitutional Reasoning',
    complexityLabel: 'Complexity II • Analytical',
    questionCount: 100,
    durationSeconds: 120 * 60,
    description:
      'Analytical full-syllabus assessment probing statutory exceptions, economic transmission mechanisms, and Supreme Court doctrines.',
  },
  {
    masterLevel: 3,
    title: 'Master Level 3 — Multi-Statement UPSC Pattern',
    complexityLabel: 'Complexity III • Multi-Statement Pattern',
    questionCount: 100,
    durationSeconds: 120 * 60,
    description:
      'Official UPSC CSE multi-statement elimination traps ("How many of the statements/pairs given above are correct?").',
  },
  {
    masterLevel: 4,
    title: 'Master Level 4 — High-Difficulty Cross-Subject Integration',
    complexityLabel: 'Complexity IV • High-Difficulty Cross-Subject',
    questionCount: 100,
    durationSeconds: 120 * 60,
    description:
      'Cross-disciplinary Prelims simulation integrating fiscal policy, ecological treaties, constitutional benches, and geospatial mapping.',
  },
  {
    masterLevel: 5,
    title: 'Master Level 5 — Apex IAS Ranker Difficulty',
    complexityLabel: 'Complexity V • Apex IAS Ranker Calibre',
    questionCount: 100,
    durationSeconds: 120 * 60,
    description:
      'Final selection-grade examination calibrated to the hardest UPSC CSE Prelims discrimination threshold.',
  },
];

export function getRankForLevel(levelNumber: number): RankTierMeta {
  if (levelNumber > 730) return MASTER_RANK_META;
  const clamped = Math.max(1, Math.min(730, levelNumber));
  return (
    RANK_TIERS.find((t) => clamped >= t.minLevel && clamped <= t.maxLevel) ?? RANK_TIERS[0]
  );
}

export function getMasterLevelSpec(masterLevel: number): MasterLevelSpec {
  const clamped = Math.max(1, Math.min(5, Math.floor(masterLevel))) as 1 | 2 | 3 | 4 | 5;
  return MASTER_LEVEL_SPECS[clamped - 1];
}

export function isTierGraduationLevel(levelNumber: number): boolean {
  return levelNumber === 180 || levelNumber === 420 || levelNumber === 570 || levelNumber === 730;
}

export function getLevelExamSpec(
  levelNumber: number,
  masterLevel?: number | null
): LevelExamSpec {
  if (masterLevel && masterLevel >= 1 && masterLevel <= 5) {
    const mSpec = getMasterLevelSpec(masterLevel);
    return {
      kind: 'MASTER_EXAM',
      badgeLabel: `MASTER ${mSpec.masterLevel} • ${mSpec.complexityLabel.toUpperCase()}`,
      examTypeLabel: `Master Level ${mSpec.masterLevel}`,
      title: mSpec.title,
      questionCount: mSpec.questionCount,
      durationSeconds: mSpec.durationSeconds,
      passThresholdPercent: 65,
      scopeStartLevel: 1,
      scopeEndLevel: 730,
      topicScopeSummary: `Mixed full-syllabus UPSC Paper-I (${mSpec.complexityLabel}) across all Gold, Platinum, Diamond & Heroic units (Levels 1–730).`,
      negativeMarking: true,
      rankTier: MASTER_RANK_META,
      masterLevel: mSpec.masterLevel,
    };
  }

  const lvl = Math.max(1, Math.min(730, Math.floor(levelNumber)));
  const rankTier = getRankForLevel(lvl);

  if (isTierGraduationLevel(lvl)) {
    return {
      kind: 'TIER_PRELIMS_250Q',
      badgeLabel: `${rankTier.shortLabel} GRADUATION • 250Q TIER PRELIMS MOCK`,
      examTypeLabel: '250Q Tier Prelims Mock',
      title: `Level ${lvl} — ${rankTier.name} Graduation Prelims Grand Mock (250 MCQs)`,
      questionCount: 250,
      durationSeconds: 120 * 60,
      passThresholdPercent: 65,
      scopeStartLevel: rankTier.minLevel,
      scopeEndLevel: rankTier.maxLevel,
      topicScopeSummary: `Exclusively covers all topics studied across ${rankTier.name} (${rankTier.levelRangeLabel}). Marking: +1.0 / −0.33 UPSC Negative Marking.`,
      negativeMarking: true,
      rankTier,
    };
  }

  if (lvl % 50 === 0) {
    const startLvl = Math.max(1, lvl - 49);
    return {
      kind: 'RECAP_50_100Q',
      badgeLabel: `50-LEVEL GRAND RECAP • 100 MCQS`,
      examTypeLabel: '50-Level Recap',
      title: `Level ${lvl} — 50-Level Grand Recap Exam (100 MCQs)`,
      questionCount: 100,
      durationSeconds: 90 * 60,
      passThresholdPercent: 65,
      scopeStartLevel: startLvl,
      scopeEndLevel: lvl,
      topicScopeSummary: `Drawn exclusively from the past 50 Levels (Levels ${startLvl}–${lvl}) across Polity, History, Geography, Economy, Ecology & Science/Ethics.`,
      negativeMarking: false,
      rankTier,
    };
  }

  if (lvl % 10 === 0) {
    const startLvl = Math.max(1, lvl - 9);
    return {
      kind: 'RECAP_10_50Q',
      badgeLabel: `10-LEVEL CUMULATIVE RECAP • 50 MCQS`,
      examTypeLabel: '10-Level Recap',
      title: `Level ${lvl} — 10-Level Cumulative Recap Quiz (50 MCQs)`,
      questionCount: 50,
      durationSeconds: 45 * 60,
      passThresholdPercent: 65,
      scopeStartLevel: startLvl,
      scopeEndLevel: lvl,
      topicScopeSummary: `Drawn exclusively from the past 10 Levels (Levels ${startLvl}–${lvl}) — multi-unit cumulative consolidation.`,
      negativeMarking: false,
      rankTier,
    };
  }

  return {
    kind: 'DAILY_30Q',
    badgeLabel: `${rankTier.shortLabel} TIER • LEVEL 30Q GATE`,
    examTypeLabel: 'Level 30Q',
    title: `Level ${lvl} Subject-Balanced Prelims Gate (30 MCQs)`,
    questionCount: 30,
    durationSeconds: 30 * 60,
    passThresholdPercent: 65,
    scopeStartLevel: lvl,
    scopeEndLevel: lvl,
    topicScopeSummary: `Strictly locked to Level ${lvl}'s exact 3 micro-reading units (10 + 10 + 10 MCQs • levelNumber === ${lvl}).`,
    negativeMarking: false,
    rankTier,
  };
}
