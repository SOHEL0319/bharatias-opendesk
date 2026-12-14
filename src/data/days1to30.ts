import { DayCurriculum } from '../types/curriculum';
import { buildCanonicalDayCurriculum } from './canonicalLevelProjector';

/**
 * Canonical Levels 1–30 projected deterministically from each Level's
 * 3 assigned subject units (zero split-brain metadata or obsolete labels).
 */
export const DAYS_1_TO_30: DayCurriculum[] = Array.from({ length: 30 }, (_, index) =>
  buildCanonicalDayCurriculum(index + 1)
);
