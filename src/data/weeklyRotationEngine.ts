import { DayCurriculum, RotationSubjectUnit, WeeklySubjectCategory } from '../types/curriculum';
import { DIAMOND_UNIT_SEEDS } from './tiers/diamondUnits';
import { GOLD_UNIT_SEEDS } from './tiers/goldUnits';
import { HEROIC_UNIT_SEEDS } from './tiers/heroicUnits';
import { PLATINUM_UNIT_SEEDS } from './tiers/platinumUnits';
import { CurriculumTierId, materializeTierUnit, TierSliceSeed } from './tiers/tierTypes';

/**
 * PHASE C (P1 TIER-DEPTH EXPANSION) — 248 Distinct, Non-Overlapping Units
 * - Gold (Levels 1–180): 60 NCERT Foundational Units (0 statutory/Ethics premature leaks)
 * - Platinum (Levels 181–420): 80 Standard Reference Book Units (Laxmikanth, Spectrum, G.C. Leong, Vivek Singh, Shankar IAS)
 * - Diamond (Levels 421–570): 54 Mains, Governance (2nd ARC), Ethics (GS-IV), Security & Policy Report Units
 * - Heroic (Levels 571–730): 54 Rapid Revision Matrices + 9 Dedicated CSAT (Prelims Paper II) Modules
 */
export const ALL_TIER_UNIT_SEEDS: TierSliceSeed[] = [
  ...GOLD_UNIT_SEEDS,
  ...PLATINUM_UNIT_SEEDS,
  ...DIAMOND_UNIT_SEEDS,
  ...HEROIC_UNIT_SEEDS,
];

export const ALL_TIER_UNITS: RotationSubjectUnit[] = ALL_TIER_UNIT_SEEDS.map(materializeTierUnit);

type TierSubjectBuckets = Record<WeeklySubjectCategory, RotationSubjectUnit[]>;

const EMPTY_BUCKETS = (): TierSubjectBuckets => ({
  'Indian Polity': [],
  'History & Culture': [],
  Geography: [],
  'Indian Economy': [],
  'Environment & Ecology': [],
  'Science, IR & Ethics': [],
});

const TIER_SUBJECT_INDEX: Record<CurriculumTierId, TierSubjectBuckets> = {
  gold: EMPTY_BUCKETS(),
  platinum: EMPTY_BUCKETS(),
  diamond: EMPTY_BUCKETS(),
  heroic: EMPTY_BUCKETS(),
};

for (const unit of ALL_TIER_UNITS) {
  const tierId: CurriculumTierId = unit.tier ?? 'gold';
  TIER_SUBJECT_INDEX[tierId][unit.subject].push(unit);
}

export function getCurriculumTierForDay(dayNumber: number): {
  tierId: CurriculumTierId;
  tierStartDay: number;
} {
  if (dayNumber <= 180) return { tierId: 'gold', tierStartDay: 1 };
  if (dayNumber <= 420) return { tierId: 'platinum', tierStartDay: 181 };
  if (dayNumber <= 570) return { tierId: 'diamond', tierStartDay: 421 };
  return { tierId: 'heroic', tierStartDay: 571 };
}

function pickTierUnit(
  tierId: CurriculumTierId,
  subject: WeeklySubjectCategory,
  appearanceIdx: number,
): RotationSubjectUnit {
  const bucket = TIER_SUBJECT_INDEX[tierId][subject];
  return bucket[appearanceIdx % bucket.length];
}

export function getWeeklyRotationForDay(dayNumber: number): {
  weekNumber: number;
  rotationGroup: DayCurriculum['rotationGroup'];
  rotationSubjects: RotationSubjectUnit[];
  totalDailyPages: number;
} {
  const clampedDay = Math.max(1, Math.min(730, Math.floor(dayNumber)));
  const weekNumber = Math.ceil(clampedDay / 7);
  const { tierId, tierStartDay } = getCurriculumTierForDay(clampedDay);
  const tierOffset = clampedDay - tierStartDay;
  const appearanceIdx = Math.floor(tierOffset / 2);

  if (clampedDay % 2 === 1) {
    const rotationSubjects: RotationSubjectUnit[] = [
      pickTierUnit(tierId, 'Indian Polity', appearanceIdx),
      pickTierUnit(tierId, 'History & Culture', appearanceIdx),
      pickTierUnit(tierId, 'Geography', appearanceIdx),
    ];
    const totalDailyPages = rotationSubjects.reduce((sum, u) => sum + u.pageCount, 0);

    return {
      weekNumber,
      rotationGroup: 'Group A (Mon/Wed/Fri)',
      rotationSubjects,
      totalDailyPages,
    };
  }

  const rotationSubjects: RotationSubjectUnit[] = [
    pickTierUnit(tierId, 'Indian Economy', appearanceIdx),
    pickTierUnit(tierId, 'Environment & Ecology', appearanceIdx),
    pickTierUnit(tierId, 'Science, IR & Ethics', appearanceIdx),
  ];
  const totalDailyPages = rotationSubjects.reduce((sum, u) => sum + u.pageCount, 0);

  return {
    weekNumber,
    rotationGroup: 'Group B (Tue/Thu/Sat)',
    rotationSubjects,
    totalDailyPages,
  };
}
