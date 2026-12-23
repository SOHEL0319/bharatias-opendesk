import { AcademyUnitEnrichment } from '../types/curriculum';

const ENRICHMENT_CACHE: Record<string, AcademyUnitEnrichment> = {};
let groupALoadPromise: Promise<void> | null = null;
let groupBLoadPromise: Promise<void> | null = null;
let groupCLoadPromise: Promise<void> | null = null;

/**
 * Lazily loads flagship Level 1–20 enrichments strictly on demand
 * so initial entry JS bundles stay compact and free of bulk textbook prose.
 */
export function getCachedAcademyEnrichment(unitId: string): AcademyUnitEnrichment | undefined {
  return ENRICHMENT_CACHE[unitId];
}

export async function loadAcademyEnrichmentForUnit(
  unitId: string,
): Promise<AcademyUnitEnrichment | undefined> {
  if (ENRICHMENT_CACHE[unitId]) {
    return ENRICHMENT_CACHE[unitId];
  }

  const isGroupA = /^gold_(pol|his|geo)_0[1-5]$/.test(unitId);
  const isGroupB = /^gold_(eco|env|sci)_0[1-5]$/.test(unitId);
  const isGroupC = /^gold_(pol|his|geo|eco|env|sci)_(0[6-9]|10)$/.test(unitId);

  if (isGroupA) {
    if (!groupALoadPromise) {
      groupALoadPromise = import('../data/academyEnrichments/groupAEnrichments').then((mod) => {
        Object.assign(ENRICHMENT_CACHE, mod.GROUP_A_ENRICHMENTS);
      });
    }
    await groupALoadPromise;
    return ENRICHMENT_CACHE[unitId];
  }

  if (isGroupB) {
    if (!groupBLoadPromise) {
      groupBLoadPromise = import('../data/academyEnrichments/groupBEnrichments').then((mod) => {
        Object.assign(ENRICHMENT_CACHE, mod.GROUP_B_ENRICHMENTS);
      });
    }
    await groupBLoadPromise;
    return ENRICHMENT_CACHE[unitId];
  }

  if (isGroupC) {
    if (!groupCLoadPromise) {
      groupCLoadPromise = import('../data/academyEnrichments/groupCEnrichments').then((mod) => {
        Object.assign(ENRICHMENT_CACHE, mod.GROUP_C_ENRICHMENTS);
      });
    }
    await groupCLoadPromise;
    return ENRICHMENT_CACHE[unitId];
  }

  return undefined;
}
