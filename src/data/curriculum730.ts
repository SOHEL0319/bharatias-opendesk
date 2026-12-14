import { DayCurriculum } from '../types/curriculum';
import { buildCanonicalDayCurriculum } from './canonicalLevelProjector';
import { DAYS_1_TO_30 } from './days1to30';

/**
 * Single Source of Truth 730-Level Curriculum:
 * Levels 1–30 resolve from DAYS_1_TO_30 and Levels 31–730 resolve from
 * buildCanonicalDayCurriculum(dayNumber), ensuring 100% concordance across
 * Level headers, GS Paper tags, Slots 1–4, 3 reading cards, and 30/50/100/250Q exams.
 */
export const DAY_CURRICULUM: DayCurriculum[] = Array.from({ length: 730 }, (_, index) => {
  const dayNumber = index + 1;
  if (dayNumber <= 30) {
    return DAYS_1_TO_30[dayNumber - 1];
  }
  return buildCanonicalDayCurriculum(dayNumber);
});

export function getDayCurriculum(dayNumber: number): DayCurriculum {
  const clamped = Math.max(1, Math.min(730, Math.floor(dayNumber)));
  return DAY_CURRICULUM[clamped - 1];
}
