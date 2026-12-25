import {
  buildCollectionCounts,
  buildEditionNumber,
  classifyArticleDate,
  detectTimestampConflict,
  isDirectEnglishArticleUrl,
  isStrictEnglishArticle,
  type CurrentAffairsSyncReport,
  type VerifiedCurrentAffairsArticle,
} from '../utils/currentAffairsEngine';

const CA_LOCAL_CACHE_KEY = 'bharatias_verified_ca_cache_v3_en';
const AUTO_REFRESH_INTERVAL_MS = 15 * 60 * 1000;
const MANUAL_REFRESH_COOLDOWN_MS = 15 * 1000;

export interface CachedCurrentAffairsPayload {
  items: VerifiedCurrentAffairsArticle[];
  syncReport: CurrentAffairsSyncReport;
  lastManualRefreshAtMs: number;
}

export interface LiveFetchResult {
  items: VerifiedCurrentAffairsArticle[];
  syncReport: CurrentAffairsSyncReport;
  isOfflineFallback: boolean;
  fromCache?: boolean;
  cooldownRemainingSec?: number;
}

let memoryLastManualRefreshMs = 0;

function loadCachedPayload(): CachedCurrentAffairsPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CA_LOCAL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedCurrentAffairsPayload>;
    if (
      !Array.isArray(parsed.items) ||
      parsed.items.length === 0 ||
      !parsed.syncReport ||
      parsed.syncReport.syncStatus === 'OFFLINE_FALLBACK'
    ) {
      return null;
    }
    return {
      items: parsed.items,
      syncReport: parsed.syncReport,
      lastManualRefreshAtMs:
        typeof parsed.lastManualRefreshAtMs === 'number' ? parsed.lastManualRefreshAtMs : 0,
    };
  } catch {
    return null;
  }
}

function saveCachedPayload(payload: CachedCurrentAffairsPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CA_LOCAL_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota limits
  }
}

/**
 * Always re-evaluates date classification against current IST clock so cached items
 * from yesterday cleanly shift from "Today's News" to "Previous Day's News" after midnight IST!
 */
export function reclassifyArticlesForNow(
  items: VerifiedCurrentAffairsArticle[],
  referenceNow: Date = new Date(),
): VerifiedCurrentAffairsArticle[] {
  return items
    .filter((item) =>
      isStrictEnglishArticle(item.headline, item.summary, item.articleUrl ?? item.canonicalUrl),
    )
    .map((item) => {
      const rawDirect = item.articleUrl || item.canonicalUrl;
      const verifiedDirectUrl = rawDirect && isDirectEnglishArticleUrl(rawDirect) ? rawDirect : null;
      return {
        ...item,
        articleUrl: verifiedDirectUrl,
        dateClassification: classifyArticleDate({
          originalPublishedAt: item.originalPublishedAt,
          lastUpdatedAt: item.lastUpdatedAt,
          collectionTimestamp: item.collectionTimestamp,
          referenceNow,
          timestampConflictReason: item.sourceMetadata?.timestampConflictReason ?? null,
        }),
      };
    });
}

export function getManualRefreshCooldownRemainingSec(nowMs: number = Date.now()): number {
  const cached = loadCachedPayload();
  const lastMs = Math.max(memoryLastManualRefreshMs, cached?.lastManualRefreshAtMs ?? 0);
  const diff = MANUAL_REFRESH_COOLDOWN_MS - (nowMs - lastMs);
  return diff > 0 ? Math.ceil(diff / 1000) : 0;
}

export async function fetchVerifiedCurrentAffairs(options: {
  manualRefresh?: boolean;
  bypassClientCache?: boolean;
} = {}): Promise<LiveFetchResult> {
  const nowMs = Date.now();
  const cached = loadCachedPayload();

  if (options.manualRefresh) {
    const cooldownSec = getManualRefreshCooldownRemainingSec(nowMs);
    if (
      cooldownSec > 0 &&
      cached &&
      cached.items.length > 0 &&
      cached.syncReport.syncStatus !== 'OFFLINE_FALLBACK'
    ) {
      const reclassified = reclassifyArticlesForNow(cached.items);
      return {
        items: reclassified,
        syncReport: cached.syncReport,
        isOfflineFallback: false,
        fromCache: true,
        cooldownRemainingSec: cooldownSec,
      };
    }
    memoryLastManualRefreshMs = nowMs;
  } else if (
    !options.bypassClientCache &&
    cached &&
    cached.items.length > 0 &&
    cached.syncReport.syncStatus !== 'OFFLINE_FALLBACK'
  ) {
    const lastSyncMs = Date.parse(cached.syncReport.collectionTimestamp);
    if (Number.isFinite(lastSyncMs) && nowMs - lastSyncMs < AUTO_REFRESH_INTERVAL_MS) {
      const reclassified = reclassifyArticlesForNow(cached.items);
      return {
        items: reclassified,
        syncReport: cached.syncReport,
        isOfflineFallback: false,
        fromCache: true,
      };
    }
  }

  const controller = new AbortController();
  const timeout =
    typeof window !== 'undefined' ? window.setTimeout(() => controller.abort(), 10500) : null;

  try {
    const endpoint = options.manualRefresh
      ? `/api/current-affairs?refresh=1&_ts=${nowMs}`
      : '/api/current-affairs';
    const res = await fetch(endpoint, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('Current affairs proxy unavailable in this environment');
    }

    const data = (await res.json()) as {
      items?: VerifiedCurrentAffairsArticle[];
      fallback?: boolean;
      fetchedAt?: string;
      syncReport?: CurrentAffairsSyncReport;
    };

    const collectionTs = data.fetchedAt ?? new Date().toISOString();
    const validItems = Array.isArray(data.items)
      ? reclassifyArticlesForNow(data.items)
      : [];

    if (!res.ok || data.fallback || validItems.length === 0) {
      const fallbackReport: CurrentAffairsSyncReport = data.syncReport ?? {
        editionNumber: buildEditionNumber(),
        collectionTimestamp: collectionTs,
        lastSuccessfulCollectionAt: cached?.syncReport.lastSuccessfulCollectionAt ?? null,
        syncStatus: 'OFFLINE_FALLBACK',
        successfulSources: [],
        failedSources: [
          {
            sourceName: 'Live RSS Collector',
            publisher: 'Aggregator API',
            ok: false,
            itemsParsed: 0,
            latencyMs: 0,
            httpStatus: res.status,
            error: `HTTP ${res.status} / empty feed`,
          },
        ],
        counts: buildCollectionCounts([], {
          collectedRaw: 0,
          rejectedDuplicates: 0,
          rejectedInvalid: 0,
          independentEventClusters: 0,
        }),
      };

      // If we have previously collected cached items on disk, return them cleanly labeled with sync telemetry
      if (cached && cached.items.length > 0) {
        const reclassifiedCached = reclassifyArticlesForNow(cached.items);
        return {
          items: reclassifiedCached,
          syncReport: {
            ...fallbackReport,
            lastSuccessfulCollectionAt: cached.syncReport.lastSuccessfulCollectionAt,
            counts: buildCollectionCounts(reclassifiedCached, {
              collectedRaw: reclassifiedCached.length,
              rejectedDuplicates: 0,
              rejectedInvalid: 0,
              independentEventClusters: cached.syncReport.counts.independentEventClusters,
            }),
          },
          isOfflineFallback: true,
        };
      }

      return {
        items: [],
        syncReport: fallbackReport,
        isOfflineFallback: true,
      };
    }

    const report: CurrentAffairsSyncReport = data.syncReport ?? {
      editionNumber: buildEditionNumber(),
      collectionTimestamp: collectionTs,
      lastSuccessfulCollectionAt: collectionTs,
      syncStatus: 'LIVE',
      successfulSources: [],
      failedSources: [],
      counts: buildCollectionCounts(validItems, {
        collectedRaw: validItems.length,
        rejectedDuplicates: 0,
        rejectedInvalid: 0,
        independentEventClusters: 0,
      }),
    };

    saveCachedPayload({
      items: validItems,
      syncReport: report,
      lastManualRefreshAtMs: options.manualRefresh
        ? nowMs
        : (cached?.lastManualRefreshAtMs ?? 0),
    });

    return {
      items: validItems,
      syncReport: report,
      isOfflineFallback: false,
    };
  } catch (err) {
    const nowIso = new Date().toISOString();
    const errMsg = err instanceof Error ? err.message : 'Network error';
    if (cached && cached.items.length > 0) {
      const reclassifiedCached = reclassifyArticlesForNow(cached.items);
      return {
        items: reclassifiedCached,
        syncReport: {
          editionNumber: buildEditionNumber(),
          collectionTimestamp: nowIso,
          lastSuccessfulCollectionAt: cached.syncReport.lastSuccessfulCollectionAt,
          syncStatus: 'OFFLINE_FALLBACK',
          successfulSources: [],
          failedSources: [
            {
              sourceName: 'Network / Proxy',
              publisher: '/api/current-affairs',
              ok: false,
              itemsParsed: 0,
              latencyMs: 0,
              error: errMsg,
            },
          ],
          counts: buildCollectionCounts(reclassifiedCached, {
            collectedRaw: reclassifiedCached.length,
            rejectedDuplicates: 0,
            rejectedInvalid: 0,
            independentEventClusters: cached.syncReport.counts.independentEventClusters,
          }),
        },
        isOfflineFallback: true,
      };
    }

    return {
      items: [],
      syncReport: {
        editionNumber: buildEditionNumber(),
        collectionTimestamp: nowIso,
        lastSuccessfulCollectionAt: null,
        syncStatus: 'OFFLINE_FALLBACK',
        successfulSources: [],
        failedSources: [
          {
            sourceName: 'Live RSS Proxy',
            publisher: '/api/current-affairs',
            ok: false,
            itemsParsed: 0,
            latencyMs: 0,
            error: errMsg,
          },
        ],
        counts: buildCollectionCounts([], {
          collectedRaw: 0,
          rejectedDuplicates: 0,
          rejectedInvalid: 0,
          independentEventClusters: 0,
        }),
      },
      isOfflineFallback: true,
    };
  } finally {
    if (timeout !== null && typeof window !== 'undefined') {
      window.clearTimeout(timeout);
    }
  }
}

export async function verifySingleArticleSource(
  article: VerifiedCurrentAffairsArticle,
): Promise<VerifiedCurrentAffairsArticle> {
  const controller = new AbortController();
  const timeout =
    typeof window !== 'undefined' ? window.setTimeout(() => controller.abort(), 5000) : null;

  try {
    const res = await fetch(
      `/api/current-affairs?action=verify&url=${encodeURIComponent(article.canonicalUrl)}`,
      {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      },
    );

    if (!res.ok) {
      throw new Error(`Verification HTTP ${res.status}`);
    }

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error('Verification endpoint returned non-JSON response.');
    }

    const probe = (await res.json()) as {
      verified?: boolean;
      checkedAt?: string;
      httpStatus?: number;
      canonicalUrl?: string | null;
      pagePublishedAt?: string | null;
      pagePublishedTz?: string | null;
      pageUpdatedAt?: string | null;
      timestampSource?: VerifiedCurrentAffairsArticle['sourceMetadata']['timestampSource'];
    };

    const conflict = detectTimestampConflict({
      rssPublishedAt: article.originalPublishedAt,
      pagePublishedAt: probe.pagePublishedAt ?? null,
      collectionTimestamp: article.collectionTimestamp,
    });

    const nextPub = article.originalPublishedAt ?? probe.pagePublishedAt ?? null;
    const nextTz = article.originalTimezone ?? probe.pagePublishedTz ?? null;
    let nextUpd = article.lastUpdatedAt;
    if (!nextUpd && probe.pageUpdatedAt && nextPub) {
      const pubMs = Date.parse(nextPub);
      const updMs = Date.parse(probe.pageUpdatedAt);
      if (Number.isFinite(pubMs) && Number.isFinite(updMs) && updMs - pubMs >= 15 * 60 * 1000) {
        nextUpd = probe.pageUpdatedAt;
      }
    }

    const updated: VerifiedCurrentAffairsArticle = {
      ...article,
      canonicalUrl: probe.canonicalUrl || article.canonicalUrl,
      link: probe.canonicalUrl || article.link,
      originalPublishedAt: nextPub,
      publishedAt: nextPub,
      originalTimezone: nextTz,
      lastUpdatedAt: nextUpd,
      dateClassification: classifyArticleDate({
        originalPublishedAt: nextPub,
        lastUpdatedAt: nextUpd,
        collectionTimestamp: article.collectionTimestamp,
        timestampConflictReason: conflict,
      }),
      verificationStatus: conflict
        ? 'CONFLICTING_TIMESTAMPS'
        : nextPub
          ? 'VERIFIED_METADATA'
          : 'PARTIAL_UNVERIFIED_DATE',
      sourceMetadata: {
        ...article.sourceMetadata,
        httpStatus: probe.httpStatus,
        timestampSource:
          article.originalPublishedAt
            ? article.sourceMetadata.timestampSource
            : (probe.timestampSource ?? 'missing'),
        pagePublishedAt: probe.pagePublishedAt ?? null,
        pageUpdatedAt: probe.pageUpdatedAt ?? null,
        timestampConflictReason: conflict,
        checkedAt: probe.checkedAt ?? new Date().toISOString(),
      },
    };

    // Update persisted cache entry if present
    const cached = loadCachedPayload();
    if (cached) {
      const nextItems = cached.items.map((x) => (x.id === updated.id ? updated : x));
      saveCachedPayload({ ...cached, items: nextItems });
    }

    return updated;
  } finally {
    if (timeout !== null && typeof window !== 'undefined') {
      window.clearTimeout(timeout);
    }
  }
}
