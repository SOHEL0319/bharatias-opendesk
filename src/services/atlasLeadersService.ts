import { collection, getDocs } from 'firebase/firestore';
import { ATLAS_LEADERS_LAST_UPDATED, IndiaStateInfo } from '../data/indiaStatesData';
import { WorldCountryProfile } from '../data/mapsLayersData';
import { auth, db } from '../lib/firebase';

export const ATLAS_LEADERS_COLLECTION = 'atlas_leaders';
const ATLAS_LEADERS_CACHE_KEY = 'bharatias_atlas_leaders_cache_v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export interface AtlasLeaderOverride {
  entityId: string;
  kind?: 'india_state' | 'world_country';
  chiefMinisterOrAdmin?: string;
  governorOrLg?: string;
  rulingParty?: string;
  headOfStateOrPM?: string;
  lastUpdated?: string;
  source?: string;
}

interface AtlasLeadersCacheEnvelope {
  fetchedAt: number;
  overrides: Record<string, AtlasLeaderOverride>;
}

function normalizeOverrideEntry(
  docId: string,
  raw: Record<string, unknown>,
): AtlasLeaderOverride | null {
  const entityId = (typeof raw.entityId === 'string' && raw.entityId.trim()) || docId;
  if (!entityId) return null;

  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  return {
    entityId,
    kind:
      raw.kind === 'india_state' || raw.kind === 'world_country'
        ? raw.kind
        : undefined,
    chiefMinisterOrAdmin: str(raw.chiefMinisterOrAdmin),
    governorOrLg: str(raw.governorOrLg),
    rulingParty: str(raw.rulingParty),
    headOfStateOrPM: str(raw.headOfStateOrPM),
    lastUpdated: str(raw.lastUpdated),
    source: str(raw.source),
  };
}

function readCacheEnvelope(): AtlasLeadersCacheEnvelope | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ATLAS_LEADERS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AtlasLeadersCacheEnvelope>;
    if (
      typeof parsed.fetchedAt === 'number' &&
      parsed.overrides &&
      typeof parsed.overrides === 'object'
    ) {
      return {
        fetchedAt: parsed.fetchedAt,
        overrides: parsed.overrides,
      };
    }
  } catch {
    // Ignore invalid cache JSON cleanly
  }
  return null;
}

function writeCacheEnvelope(overrides: Record<string, AtlasLeaderOverride>): void {
  if (typeof window === 'undefined') return;
  try {
    const envelope: AtlasLeadersCacheEnvelope = {
      fetchedAt: Date.now(),
      overrides,
    };
    window.localStorage.setItem(ATLAS_LEADERS_CACHE_KEY, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota errors in restricted/private mode
  }
}

export function readCachedAtlasLeaders(): Record<string, AtlasLeaderOverride> {
  return readCacheEnvelope()?.overrides ?? {};
}

export async function fetchAtlasLeaderOverrides(
  forceRefresh = false,
): Promise<Record<string, AtlasLeaderOverride>> {
  const cached = readCacheEnvelope();
  if (
    !forceRefresh &&
    cached &&
    Date.now() - cached.fetchedAt < CACHE_TTL_MS
  ) {
    return cached.overrides;
  }

  if (!db || !auth?.currentUser) {
    return cached?.overrides ?? {};
  }

  try {
    const snaps = await getDocs(collection(db, ATLAS_LEADERS_COLLECTION));
    const nextOverrides: Record<string, AtlasLeaderOverride> = {};
    snaps.forEach((docSnap) => {
      const normalized = normalizeOverrideEntry(
        docSnap.id,
        docSnap.data() as Record<string, unknown>,
      );
      if (normalized) {
        nextOverrides[docSnap.id] = normalized;
        if (normalized.entityId && normalized.entityId !== docSnap.id) {
          nextOverrides[normalized.entityId] = normalized;
        }
      }
    });
    writeCacheEnvelope(nextOverrides);
    return nextOverrides;
  } catch {
    // Non-breaking fallback: silently keep cached or bundled fallback data
    return cached?.overrides ?? {};
  }
}

function findStateOverride(
  stateId: string,
  overrides: Record<string, AtlasLeaderOverride>,
): AtlasLeaderOverride | undefined {
  return overrides[`india_${stateId}`] ?? overrides[stateId];
}

function findCountryOverride(
  countryId: string,
  overrides: Record<string, AtlasLeaderOverride>,
): AtlasLeaderOverride | undefined {
  const bareId = countryId.startsWith('geo-') ? countryId.slice(4) : countryId;
  return (
    overrides[`world_${countryId}`] ??
    overrides[countryId] ??
    overrides[`world_${bareId}`] ??
    overrides[bareId]
  );
}

export function mergeIndiaStateWithOverride(
  state: IndiaStateInfo,
  overrides: Record<string, AtlasLeaderOverride>,
): IndiaStateInfo {
  const ov = findStateOverride(state.id, overrides);
  if (!ov) {
    return state.lastUpdated
      ? state
      : { ...state, lastUpdated: ATLAS_LEADERS_LAST_UPDATED };
  }
  return {
    ...state,
    chiefMinisterOrAdmin: ov.chiefMinisterOrAdmin ?? state.chiefMinisterOrAdmin,
    governorOrLg: ov.governorOrLg ?? state.governorOrLg,
    rulingParty: ov.rulingParty ?? state.rulingParty,
    lastUpdated: ov.lastUpdated ?? state.lastUpdated ?? ATLAS_LEADERS_LAST_UPDATED,
  };
}

export function mergeWorldCountryWithOverride(
  country: WorldCountryProfile,
  overrides: Record<string, AtlasLeaderOverride>,
): WorldCountryProfile {
  const ov = findCountryOverride(country.id, overrides);
  if (!ov) {
    return country.lastUpdated
      ? country
      : { ...country, lastUpdated: ATLAS_LEADERS_LAST_UPDATED };
  }
  return {
    ...country,
    headOfStateOrPM: ov.headOfStateOrPM ?? country.headOfStateOrPM,
    lastUpdated: ov.lastUpdated ?? country.lastUpdated ?? ATLAS_LEADERS_LAST_UPDATED,
  };
}

export function hasLiveOverrideForState(
  stateId: string,
  overrides: Record<string, AtlasLeaderOverride>,
): boolean {
  return Boolean(findStateOverride(stateId, overrides));
}

export function hasLiveOverrideForCountry(
  countryId: string,
  overrides: Record<string, AtlasLeaderOverride>,
): boolean {
  return Boolean(findCountryOverride(countryId, overrides));
}
