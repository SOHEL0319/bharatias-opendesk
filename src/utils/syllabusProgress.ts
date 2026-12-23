import { DAY_CURRICULUM } from '../data/curriculum730';
import { getRankForLevel } from '../data/rankSystem';
import { AppUserState, RotationSubjectUnit } from '../types/curriculum';

export type CoreSyllabusSubjectKey =
  | 'polity'
  | 'history'
  | 'geography'
  | 'economy'
  | 'environment'
  | 'science'
  | 'ethics';

export interface TierProgressSlice {
  tierId: 'gold' | 'platinum' | 'diamond' | 'heroic';
  tierLabel: string;
  completedUnits: number;
  totalUnits: number;
  percentage: number;
}

export interface SubjectSyllabusMetric {
  key: CoreSyllabusSubjectKey;
  label: string;
  shortTag: string;
  gsFocus: string;
  completedUnits: number;
  totalUnits: number;
  remainingUnits: number;
  exactRatio: number;
  exactPercentage: number;
  displayPercentage: string;
  tierBreakdown: TierProgressSlice[];
  currentTierSummary: string;
  nextRecommendedLevel: number;
  accentHex: string;
}

export interface OverallSyllabusProgress {
  completedLevels: number;
  totalLevels: number;
  completedUnits: number;
  totalUnits: number;
  remainingUnits: number;
  exactRatio: number;
  exactPercentage: number;
  displayPercentage: string;
  currentRankLabel: string;
  subjects: SubjectSyllabusMetric[];
}

interface SubjectConfig {
  key: CoreSyllabusSubjectKey;
  label: string;
  shortTag: string;
  gsFocus: string;
  accentHex: string;
}

const SUBJECT_CONFIGS: SubjectConfig[] = [
  {
    key: 'polity',
    label: 'Polity & Governance',
    shortTag: 'POLITY',
    gsFocus: 'GS-II · Constitution, Parliament, Federalism',
    accentHex: '#C9A962',
  },
  {
    key: 'history',
    label: 'History',
    shortTag: 'HISTORY',
    gsFocus: 'GS-I · Ancient, Medieval, Modern & Art/Culture',
    accentHex: '#D4B46A',
  },
  {
    key: 'geography',
    label: 'Geography',
    shortTag: 'GEOGRAPHY',
    gsFocus: 'GS-I · Physical, Indian & World Resource Atlas',
    accentHex: '#93C5FD',
  },
  {
    key: 'economy',
    label: 'Economy',
    shortTag: 'ECONOMY',
    gsFocus: 'GS-III · Macro, Fiscal, Banking & Agriculture',
    accentHex: '#6EE7B7',
  },
  {
    key: 'environment',
    label: 'Environment & Ecology',
    shortTag: 'ECOLOGY',
    gsFocus: 'GS-III · Biodiversity, Climate & Treaties',
    accentHex: '#5EEAD4',
  },
  {
    key: 'science',
    label: 'Science & Tech',
    shortTag: 'SCI-TECH & IR',
    gsFocus: 'GS-III / II · Space, Bio, Cyber, Defence & IR',
    accentHex: '#A5B4FC',
  },
  {
    key: 'ethics',
    label: 'Ethics & Integrity',
    shortTag: 'ETHICS · GS-IV',
    gsFocus: 'GS-IV · Probity, Thinkers, Case Studies & Aptitude',
    accentHex: '#F3D99B',
  },
];

const TIER_DEFINITIONS: Array<{
  tierId: 'gold' | 'platinum' | 'diamond' | 'heroic';
  tierLabel: string;
}> = [
  { tierId: 'gold', tierLabel: 'Gold (1–180)' },
  { tierId: 'platinum', tierLabel: 'Platinum (181–420)' },
  { tierId: 'diamond', tierLabel: 'Diamond (421–570)' },
  { tierId: 'heroic', tierLabel: 'Heroic (571–730)' },
];

export function classifyCoreSubjectKey(unit: RotationSubjectUnit): CoreSyllabusSubjectKey {
  switch (unit.subject) {
    case 'Indian Polity':
      return 'polity';
    case 'History & Culture':
      return 'history';
    case 'Geography':
      return 'geography';
    case 'Indian Economy':
      return 'economy';
    case 'Environment & Ecology':
      return 'environment';
    case 'Science, IR & Ethics': {
      const isEthicsUnit =
        unit.gsPaper === 'GS-IV' ||
        /\b(ethic|civic ethos|public service leadership|integrity|probity|emotional intelligence|nolan|conflict of interest|attitude)\b/i.test(
          unit.topicFocus,
        );
      return isEthicsUnit ? 'ethics' : 'science';
    }
  }
}

function roundOneDecimal(value: number): number {
  return Number(value.toFixed(1));
}

function resolveTierIdForDay(day: number): 'gold' | 'platinum' | 'diamond' | 'heroic' {
  if (day <= 180) return 'gold';
  if (day <= 420) return 'platinum';
  if (day <= 570) return 'diamond';
  return 'heroic';
}

export function computeSyllabusProgress(userState: AppUserState): OverallSyllabusProgress {
  const buckets = new Map<
    CoreSyllabusSubjectKey,
    {
      completedUnits: number;
      totalUnits: number;
      tierCompleted: Record<'gold' | 'platinum' | 'diamond' | 'heroic', number>;
      tierTotal: Record<'gold' | 'platinum' | 'diamond' | 'heroic', number>;
      firstUnlockedPendingLevel: number | null;
      latestUnlockedLevel: number | null;
    }
  >();

  for (const cfg of SUBJECT_CONFIGS) {
    buckets.set(cfg.key, {
      completedUnits: 0,
      totalUnits: 0,
      tierCompleted: { gold: 0, platinum: 0, diamond: 0, heroic: 0 },
      tierTotal: { gold: 0, platinum: 0, diamond: 0, heroic: 0 },
      firstUnlockedPendingLevel: null,
      latestUnlockedLevel: null,
    });
  }

  let completedLevels = 0;
  let completedUnitsTotal = 0;
  let totalUnitsAll = 0;

  const unlockedCap = Math.max(1, Math.min(730, userState.unlockedUpToDay || 1));

  for (const dayObj of DAY_CURRICULUM) {
    const isLevelCompleted = Boolean(userState.dayProgress[dayObj.day]?.completed);
    const tierId = resolveTierIdForDay(dayObj.day);
    if (isLevelCompleted) {
      completedLevels += 1;
    }

    for (const unit of dayObj.rotationSubjects) {
      const subjectKey = classifyCoreSubjectKey(unit);
      const bucket = buckets.get(subjectKey)!;

      totalUnitsAll += 1;
      bucket.totalUnits += 1;
      bucket.tierTotal[tierId] += 1;

      if (isLevelCompleted) {
        completedUnitsTotal += 1;
        bucket.completedUnits += 1;
        bucket.tierCompleted[tierId] += 1;
      }

      if (dayObj.day <= unlockedCap) {
        bucket.latestUnlockedLevel = dayObj.day;
        if (!isLevelCompleted && bucket.firstUnlockedPendingLevel === null) {
          bucket.firstUnlockedPendingLevel = dayObj.day;
        }
      }
    }
  }

  const overallExactRatio = totalUnitsAll > 0 ? completedUnitsTotal / totalUnitsAll : 0;
  const overallExactPct = overallExactRatio * 100;
  const activeTierId = resolveTierIdForDay(unlockedCap);
  const activeRank = getRankForLevel(unlockedCap);

  const subjects: SubjectSyllabusMetric[] = SUBJECT_CONFIGS.map((cfg) => {
    const b = buckets.get(cfg.key)!;
    const exactRatio = b.totalUnits > 0 ? b.completedUnits / b.totalUnits : 0;
    const exactPercentage = exactRatio * 100;
    const displayPercentage = `${roundOneDecimal(exactPercentage).toFixed(1)}%`;

    const tierBreakdown: TierProgressSlice[] = TIER_DEFINITIONS.map((t) => {
      const tTotal = b.tierTotal[t.tierId];
      const tCompleted = b.tierCompleted[t.tierId];
      const tPct = tTotal > 0 ? roundOneDecimal((tCompleted / tTotal) * 100) : 0;
      return {
        tierId: t.tierId,
        tierLabel: t.tierLabel,
        completedUnits: tCompleted,
        totalUnits: tTotal,
        percentage: tPct,
      };
    });

    const activeTierSlice =
      tierBreakdown.find((t) => t.tierId === activeTierId) ?? tierBreakdown[0];
    const currentTierSummary =
      activeTierSlice.totalUnits > 0
        ? `${activeTierSlice.tierLabel}: ${activeTierSlice.completedUnits}/${activeTierSlice.totalUnits} (${activeTierSlice.percentage.toFixed(1)}%)`
        : `${activeRank.shortLabel}: Active Track`;

    return {
      key: cfg.key,
      label: cfg.label,
      shortTag: cfg.shortTag,
      gsFocus: cfg.gsFocus,
      completedUnits: b.completedUnits,
      totalUnits: b.totalUnits,
      remainingUnits: Math.max(0, b.totalUnits - b.completedUnits),
      exactRatio,
      exactPercentage,
      displayPercentage,
      tierBreakdown,
      currentTierSummary,
      nextRecommendedLevel:
        b.firstUnlockedPendingLevel ?? b.latestUnlockedLevel ?? unlockedCap,
      accentHex: cfg.accentHex,
    };
  });

  return {
    completedLevels,
    totalLevels: DAY_CURRICULUM.length,
    completedUnits: completedUnitsTotal,
    totalUnits: totalUnitsAll,
    remainingUnits: Math.max(0, totalUnitsAll - completedUnitsTotal),
    exactRatio: overallExactRatio,
    exactPercentage: overallExactPct,
    displayPercentage: `${roundOneDecimal(overallExactPct).toFixed(1)}%`,
    currentRankLabel: activeRank.name,
    subjects,
  };
}
