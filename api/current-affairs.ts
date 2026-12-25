import {
  buildCollectionCounts,
  buildEditionNumber,
  canonicalizeArticleUrl,
  classifyArticleDate,
  classifyCategories,
  classifyExamRelevance,
  createDeterministicArticleId,
  deduplicateAndClusterArticles,
  detectSyndicationHint,
  detectTimestampConflict,
  isTrustedPublisherDomain,
  parsePublisherTimestamp,
  type CurrentAffairsSyncReport,
  type SourceCollectionTelemetry,
  type TimestampSourceKind,
  type VerifiedCurrentAffairsArticle,
} from '../src/utils/currentAffairsEngine';

interface ProxyRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  url?: string;
}

interface ProxyResponse {
  status: (code: number) => ProxyResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
}

export interface RssFeedSource {
  sourceName: string;
  publisher: string;
  url: string;
  defaultInternational?: boolean;
}

const RSS_FEEDS: RssFeedSource[] = [
  {
    sourceName: 'PIB Press Releases',
    publisher: 'Press Information Bureau (GoI)',
    url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3',
  },
  {
    sourceName: 'The Hindu · National',
    publisher: 'The Hindu',
    url: 'https://www.thehindu.com/news/national/feeder/default.rss',
  },
  {
    sourceName: 'Indian Express · Explained',
    publisher: 'The Indian Express',
    url: 'https://indianexpress.com/section/explained/feed/',
  },
  {
    sourceName: 'Indian Express · India',
    publisher: 'The Indian Express',
    url: 'https://indianexpress.com/section/india/feed/',
  },
  {
    sourceName: 'The Hindu · Economy',
    publisher: 'The Hindu',
    url: 'https://www.thehindu.com/business/Economy/feeder/default.rss',
  },
  {
    sourceName: 'RBI Press Releases',
    publisher: 'Reserve Bank of India',
    url: 'https://www.rbi.org.in/pressreleases_rss.xml',
  },
  {
    sourceName: 'Down To Earth · Environment',
    publisher: 'Down To Earth',
    url: 'https://www.downtoearth.org.in/rss/all',
  },
  {
    sourceName: 'The Hindu · International',
    publisher: 'The Hindu',
    url: 'https://www.thehindu.com/news/international/feeder/default.rss',
    defaultInternational: true,
  },
  {
    sourceName: 'Indian Express · World',
    publisher: 'The Indian Express',
    url: 'https://indianexpress.com/section/world/feed/',
    defaultInternational: true,
  },
  {
    sourceName: 'BBC World News',
    publisher: 'BBC News',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    defaultInternational: true,
  },
];

const FEED_TIMEOUT_MS = 4500;
const METADATA_PROBE_TIMEOUT_MS = 2400;
const MAX_RETURNED_ARTICLES = 36;
const MAX_AUTO_METADATA_PROBES = 4;

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: "'",
  lsquo: "'",
  ldquo: '"',
  rdquo: '"',
  ndash: '–',
  mdash: '—',
  hellip: '...',
};

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#([0-9]+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&([a-zA-Z]+);/g, (full, name: string) => ENTITIES[name.toLowerCase()] ?? full);
}

function cleanXmlText(raw: string, maxLength = 280): string {
  const decoded = decodeXmlEntities(raw);
  const stripped = decoded
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (stripped.length <= maxLength) return stripped;
  const sliced = stripped.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function extractXmlTag(block: string, tagNames: string[]): { value: string; matchedTag: string | null } {
  for (const tag of tagNames) {
    const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Require '>' immediately on non-self-closing start tag (avoid matching <tag ... />)
    const regex = new RegExp(`<${escaped}(?:\\s+[^>]*(?<!/))?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
    const match = block.match(regex);
    if (match?.[1]) {
      return { value: match[1].trim(), matchedTag: tag };
    }
  }
  return { value: '', matchedTag: null };
}

function extractAtomHref(block: string): string {
  const alternate = block.match(/<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (alternate?.[1]) return alternate[1].trim();
  const m = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  return m?.[1]?.trim() ?? '';
}

function extractGuidPermalink(block: string): string {
  const guidMatch = block.match(/<guid\b([^>]*)>([\s\S]*?)<\/guid>/i);
  if (!guidMatch) return '';
  const attrs = guidMatch[1] ?? '';
  const val = cleanXmlText(guidMatch[2] ?? '', 500);
  if (/isPermaLink\s*=\s*["']false["']/i.test(attrs)) return '';
  return val;
}

export interface ParsedFeedBatch {
  articles: VerifiedCurrentAffairsArticle[];
  rejectedInvalid: number;
}

export function parseFeedXmlToArticles(
  xml: string,
  feed: RssFeedSource,
  collectionTimestamp: string,
  referenceNow: Date = new Date(),
): ParsedFeedBatch {
  const articles: VerifiedCurrentAffairsArticle[] = [];
  let rejectedInvalid = 0;

  const itemMatches = xml.match(/<(item|entry)\b[^>]*>[\s\S]*?<\/\1>/gi) ?? [];

  for (const block of itemMatches.slice(0, 14)) {
    const { value: rawTitle } = extractXmlTag(block, ['title']);
    const headline = cleanXmlText(rawTitle, 200);
    if (!headline || headline.length < 10) {
      rejectedInvalid += 1;
      continue;
    }

    const { value: rawLinkTag } = extractXmlTag(block, ['link']);
    const rawLink = rawLinkTag || extractAtomHref(block) || extractGuidPermalink(block);
    const canonicalUrl = canonicalizeArticleUrl(decodeXmlEntities(rawLink));
    if (!canonicalUrl) {
      rejectedInvalid += 1;
      continue;
    }

    const { value: rawDesc } = extractXmlTag(block, ['description', 'summary', 'content:encoded', 'content']);
    const summary =
      cleanXmlText(rawDesc, 280) ||
      `Summary unavailable in ${feed.publisher} feed. Open Read Source to inspect the original report.`;

    // Strictly separate original publication tags from modification/update tags
    const pubTag = extractXmlTag(block, ['pubDate', 'published', 'dc:date']);
    const updTag = extractXmlTag(block, ['atom:updated', 'updated', 'dcterms:modified']);

    const parsedPub = parsePublisherTimestamp(cleanXmlText(pubTag.value, 90));
    const parsedUpd = parsePublisherTimestamp(cleanXmlText(updTag.value, 90));

    // If an Atom entry has only <updated> and zero <published>/<pubDate>, treat <updated> cautiously
    // as originalPublishedAt only if valid, otherwise null (never fabricate!)
    let originalPublishedAt = parsedPub.utcIso;
    let originalTimezone = parsedPub.originalTimezone;
    let lastUpdatedAt: string | null = null;
    let timestampSource: TimestampSourceKind = 'missing';

    if (originalPublishedAt) {
      timestampSource = pubTag.matchedTag === 'published' ? 'atom_published' : 'rss_pubdate';
      if (parsedUpd.utcIso) {
        const pubMs = Date.parse(originalPublishedAt);
        const updMs = Date.parse(parsedUpd.utcIso);
        if (Number.isFinite(pubMs) && Number.isFinite(updMs) && updMs - pubMs >= 15 * 60 * 1000) {
          lastUpdatedAt = parsedUpd.utcIso;
        }
      }
    } else if (parsedUpd.utcIso && updTag.matchedTag === 'updated') {
      originalPublishedAt = parsedUpd.utcIso;
      originalTimezone = parsedUpd.originalTimezone;
      timestampSource = 'atom_published';
    }

    const { value: creatorRaw } = extractXmlTag(block, ['dc:creator', 'author', 'source']);
    const syndication = detectSyndicationHint(
      headline,
      summary,
      cleanXmlText(creatorRaw, 100),
    );

    const conflictReason = detectTimestampConflict({
      rssPublishedAt: originalPublishedAt,
      collectionTimestamp,
    });

    const dateClassification = classifyArticleDate({
      originalPublishedAt,
      lastUpdatedAt,
      collectionTimestamp,
      referenceNow,
      timestampConflictReason: conflictReason,
    });

    const { primaryCategory, categories, isInternational } = classifyCategories(
      headline,
      summary,
      Boolean(feed.defaultInternational),
    );

    const examRel = classifyExamRelevance(headline, summary, categories);

    const id = createDeterministicArticleId(feed.publisher, canonicalUrl, headline);

    const verificationStatus = conflictReason
      ? 'CONFLICTING_TIMESTAMPS'
      : originalPublishedAt
        ? 'RSS_VERIFIED'
        : 'PARTIAL_UNVERIFIED_DATE';

    articles.push({
      id,
      headline,
      title: headline,
      canonicalUrl,
      link: canonicalUrl,
      publisher: feed.publisher,
      source: feed.sourceName,
      originalPublishedAt,
      publishedAt: originalPublishedAt,
      originalTimezone,
      lastUpdatedAt,
      collectionTimestamp,
      dateClassification,
      verificationStatus,
      sourceMetadata: {
        publisherVerified: true,
        canonicalUrlValid: Boolean(canonicalUrl),
        timestampSource,
        contentAvailable: Boolean(summary && !summary.startsWith('Summary unavailable')),
        isSyndicated: syndication.isSyndicated,
        syndicationAgency: syndication.syndicationAgency,
        timestampConflictReason: conflictReason,
        checkedAt: collectionTimestamp,
      },
      primaryCategory,
      categories,
      targetExams: examRel.targetExams,
      upscPapers: examRel.upscPapers,
      tag: examRel.legacyTag,
      isInternational,
      summary,
    });
  }

  return { articles, rejectedInvalid };
}

interface PageMetadataProbeResult {
  reachable: boolean;
  httpStatus?: number;
  canonicalUrl?: string | null;
  pagePublishedAt?: string | null;
  pagePublishedTz?: string | null;
  pageUpdatedAt?: string | null;
  timestampSource?: TimestampSourceKind;
  error?: string;
}

function isSafeVerificationUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    // Reject localhost, IPs, internal hostnames
    if (
      host === 'localhost' ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
      host.includes(':') ||
      !isTrustedPublisherDomain(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractHeadMetadata(html: string): {
  canonicalUrl: string | null;
  rawPublished: string | null;
  rawUpdated: string | null;
  sourceKind: TimestampSourceKind | null;
} {
  const headChunk = html.slice(0, 65_536);

  const canonicalMatch =
    headChunk.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i) ||
    headChunk.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*\/?>/i);
  const canonicalUrl = canonicalMatch?.[1] ? canonicalizeArticleUrl(decodeXmlEntities(canonicalMatch[1])) : null;

  // 1. Inspect JSON-LD datePublished / dateModified first
  let jsonLdPub: string | null = null;
  let jsonLdMod: string | null = null;
  const jsonLdScripts = headChunk.match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) ?? [];
  for (const scriptTag of jsonLdScripts.slice(0, 5)) {
    const pubMatch = scriptTag.match(/"datePublished"\s*:\s*"([^"]+)"/i);
    if (pubMatch?.[1] && !jsonLdPub) jsonLdPub = pubMatch[1].trim();
    const modMatch = scriptTag.match(/"dateModified"\s*:\s*"([^"]+)"/i);
    if (modMatch?.[1] && !jsonLdMod) jsonLdMod = modMatch[1].trim();
  }

  if (jsonLdPub) {
    return {
      canonicalUrl,
      rawPublished: jsonLdPub,
      rawUpdated: jsonLdMod,
      sourceKind: 'json_ld',
    };
  }

  // 2. OpenGraph / article meta properties
  const metaPub =
    headChunk.match(/<meta\b[^>]*property=["']article:published_time["'][^>]*content=["']([^"']+)["']/i)?.[1] ||
    headChunk.match(/<meta\b[^>]*name=["'](?:publishdate|pubdate|DC\.date\.issued|date)["'][^>]*content=["']([^"']+)["']/i)?.[1] ||
    null;

  const metaMod =
    headChunk.match(/<meta\b[^>]*property=["'](?:article:modified_time|og:updated_time)["'][^>]*content=["']([^"']+)["']/i)?.[1] ||
    null;

  return {
    canonicalUrl,
    rawPublished: metaPub ? metaPub.trim() : null,
    rawUpdated: metaMod ? metaMod.trim() : null,
    sourceKind: metaPub ? 'meta_tag' : null,
  };
}

const caIpRateLog = new Map<string, number[]>();
const CA_LIMIT_WINDOW_MS = 60_000;
const CA_REFRESH_VERIFY_LIMIT = 15;

function checkCaRateLimit(req: ProxyRequest): boolean {
  const fwd = req.headers?.['x-forwarded-for'];
  const rawIp = Array.isArray(fwd) ? fwd[0] : typeof fwd === 'string' ? fwd.split(',')[0] : '';
  const key = (rawIp || 'global').trim();
  const now = Date.now();
  const recent = (caIpRateLog.get(key) ?? []).filter((ts) => now - ts < CA_LIMIT_WINDOW_MS);
  if (caIpRateLog.size > 1000) {
    for (const [k, list] of caIpRateLog.entries()) {
      if (list.every((ts) => now - ts >= CA_LIMIT_WINDOW_MS)) caIpRateLog.delete(k);
    }
  }
  if (recent.length >= CA_REFRESH_VERIFY_LIMIT) {
    caIpRateLog.set(key, recent);
    return false;
  }
  recent.push(now);
  caIpRateLog.set(key, recent);
  return true;
}

async function verifyPublisherPageMetadata(rawUrl: string): Promise<PageMetadataProbeResult> {
  const safeUrl = isSafeVerificationUrl(rawUrl);
  if (!safeUrl) {
    return {
      reachable: false,
      error: 'URL rejected by trusted publisher & HTTPS verification allowlist.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), METADATA_PROBE_TIMEOUT_MS);

  try {
    let targetUrl = safeUrl;
    let res: Response | null = null;
    for (let hop = 0; hop < 3; hop += 1) {
      res = await fetch(targetUrl.toString(), {
        method: 'GET',
        signal: controller.signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'BharatIAS-OpenDesk-Verifier/1.0 (+https://bharatias-opendesk.vercel.app)',
          Accept: 'text/html,application/xhtml+xml;q=0.9',
          Range: 'bytes=0-65535',
        },
      });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) break;
        const resolvedRedirect = new URL(loc, targetUrl).toString();
        const safeNext = isSafeVerificationUrl(resolvedRedirect);
        if (!safeNext) {
          return {
            reachable: false,
            error: 'Redirect target rejected by trusted publisher allowlist.',
          };
        }
        targetUrl = safeNext;
        continue;
      }
      break;
    }

    if (!res) {
      return { reachable: false, error: 'Empty response from publisher.' };
    }

    if (!res.ok) {
      return {
        reachable: false,
        httpStatus: res.status,
        error: `HTTP ${res.status} returned by publisher`,
      };
    }

    const html = (await res.text()).slice(0, 65_536);
    const extracted = extractHeadMetadata(html);
    const pubParsed = parsePublisherTimestamp(extracted.rawPublished);
    const updParsed = parsePublisherTimestamp(extracted.rawUpdated);

    return {
      reachable: true,
      httpStatus: res.status,
      canonicalUrl: extracted.canonicalUrl || canonicalizeArticleUrl(res.url || safeUrl.toString()),
      pagePublishedAt: pubParsed.utcIso,
      pagePublishedTz: pubParsed.originalTimezone,
      pageUpdatedAt: updParsed.utcIso,
      timestampSource: extracted.sourceKind ?? undefined,
    };
  } catch (err) {
    return {
      reachable: false,
      error: err instanceof Error ? err.message : 'Metadata probe failed',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSingleFeedWithRetry(
  feed: RssFeedSource,
  collectionTimestamp: string,
): Promise<{
  telemetry: SourceCollectionTelemetry;
  batch: ParsedFeedBatch;
}> {
  const startedAt = Date.now();
  let lastError = 'Unknown feed error';
  let lastStatus: number | undefined;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);
    try {
      const response = await fetch(feed.url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent': 'BharatIAS-OpenDesk/2.0 (Educational News Aggregator)',
          Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        },
      });
      lastStatus = response.status;
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const xml = await response.text();
      const batch = parseFeedXmlToArticles(xml, feed, collectionTimestamp);
      return {
        telemetry: {
          sourceName: feed.sourceName,
          publisher: feed.publisher,
          ok: batch.articles.length > 0,
          itemsParsed: batch.articles.length,
          latencyMs: Date.now() - startedAt,
          httpStatus: response.status,
          ...(batch.articles.length === 0 ? { error: '0 valid items in XML feed' } : {}),
        },
        batch,
      };
    } catch (err) {
      lastError =
        err instanceof Error && err.name === 'AbortError'
          ? `Timeout after ${FEED_TIMEOUT_MS}ms`
          : err instanceof Error
            ? err.message
            : 'Feed fetch error';
      // Small pause before retry
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 250));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    telemetry: {
      sourceName: feed.sourceName,
      publisher: feed.publisher,
      ok: false,
      itemsParsed: 0,
      latencyMs: Date.now() - startedAt,
      httpStatus: lastStatus,
      error: lastError,
    },
    batch: { articles: [], rejectedInvalid: 0 },
  };
}

function getQueryParam(req: ProxyRequest, name: string): string {
  const fromQuery = req.query?.[name];
  if (typeof fromQuery === 'string') return fromQuery;
  if (Array.isArray(fromQuery) && fromQuery[0]) return fromQuery[0];
  if (req.url) {
    try {
      const parsed = new URL(req.url, 'https://bharatias.invalid');
      return parsed.searchParams.get(name) ?? '';
    } catch {
      return '';
    }
  }
  return '';
}

export default async function handler(req: ProxyRequest, res: ProxyResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const action = getQueryParam(req, 'action');
  if (action === 'verify') {
    if (!checkCaRateLimit(req)) {
      res.status(429).json({ verified: false, error: 'Rate limit exceeded. Try again shortly.' });
      return;
    }
    const targetUrl = getQueryParam(req, 'url');
    res.setHeader('Cache-Control', 'no-store');
    const probe = await verifyPublisherPageMetadata(targetUrl);
    res.status(probe.reachable ? 200 : 422).json({
      verified: probe.reachable,
      checkedAt: new Date().toISOString(),
      ...probe,
    });
    return;
  }

  const isManualRefresh = getQueryParam(req, 'refresh') === '1';
  if (isManualRefresh && !checkCaRateLimit(req)) {
    res.status(429).json({
      items: [],
      fallback: true,
      error: 'Refresh rate limit exceeded. Wait 60 seconds before refreshing live feeds.',
    });
    return;
  }
  res.setHeader(
    'Cache-Control',
    isManualRefresh ? 'no-store' : 's-maxage=900, stale-while-revalidate=1800',
  );

  const collectionDate = new Date();
  const collectionTimestamp = collectionDate.toISOString();

  try {
    const feedRuns = await Promise.all(
      RSS_FEEDS.map((feed) => fetchSingleFeedWithRetry(feed, collectionTimestamp)),
    );

    const successfulSources: SourceCollectionTelemetry[] = [];
    const failedSources: SourceCollectionTelemetry[] = [];
    const rawArticles: VerifiedCurrentAffairsArticle[] = [];
    let rejectedInvalid = 0;

    for (const run of feedRuns) {
      rejectedInvalid += run.batch.rejectedInvalid;
      if (run.telemetry.ok) {
        successfulSources.push(run.telemetry);
        rawArticles.push(...run.batch.articles);
      } else {
        failedSources.push(run.telemetry);
      }
    }

    const { articles: deduped, rejectedDuplicatesCount, independentEventClustersCount } =
      deduplicateAndClusterArticles(rawArticles);

    // Sort verified dated items newest-first; keep unverified at bottom instead of pushing them to top!
    deduped.sort((a, b) => {
      const aMs = a.originalPublishedAt ? Date.parse(a.originalPublishedAt) : 0;
      const bMs = b.originalPublishedAt ? Date.parse(b.originalPublishedAt) : 0;
      return bMs - aMs;
    });

    const selected = deduped.slice(0, MAX_RETURNED_ARTICLES);

    // Cross-check up to 4 unverified-date or top articles against publisher page <head> metadata
    const probeTargets = selected
      .filter((a) => !a.originalPublishedAt || a.dateClassification === 'TODAY_NEWS')
      .slice(0, MAX_AUTO_METADATA_PROBES);

    await Promise.all(
      probeTargets.map(async (article) => {
        const probe = await verifyPublisherPageMetadata(article.canonicalUrl);
        if (!probe.reachable) return;

        const nowChecked = new Date().toISOString();
        const conflict = detectTimestampConflict({
          rssPublishedAt: article.originalPublishedAt,
          pagePublishedAt: probe.pagePublishedAt,
          collectionTimestamp,
        });

        let resolvedPub = article.originalPublishedAt;
        let resolvedTz = article.originalTimezone;
        let resolvedSource = article.sourceMetadata.timestampSource;

        if (!resolvedPub && probe.pagePublishedAt) {
          resolvedPub = probe.pagePublishedAt;
          resolvedTz = probe.pagePublishedTz ?? 'Publisher Metadata';
          resolvedSource = probe.timestampSource ?? 'meta_tag';
        }

        let resolvedUpd = article.lastUpdatedAt;
        if (!resolvedUpd && probe.pageUpdatedAt && resolvedPub) {
          const pubMs = Date.parse(resolvedPub);
          const updMs = Date.parse(probe.pageUpdatedAt);
          if (Number.isFinite(pubMs) && Number.isFinite(updMs) && updMs - pubMs >= 15 * 60 * 1000) {
            resolvedUpd = probe.pageUpdatedAt;
          }
        }

        article.originalPublishedAt = resolvedPub;
        article.publishedAt = resolvedPub;
        article.originalTimezone = resolvedTz;
        article.lastUpdatedAt = resolvedUpd;
        article.sourceMetadata = {
          ...article.sourceMetadata,
          httpStatus: probe.httpStatus,
          timestampSource: resolvedSource,
          pagePublishedAt: probe.pagePublishedAt ?? null,
          pageUpdatedAt: probe.pageUpdatedAt ?? null,
          timestampConflictReason: conflict,
          checkedAt: nowChecked,
        };
        article.dateClassification = classifyArticleDate({
          originalPublishedAt: resolvedPub,
          lastUpdatedAt: resolvedUpd,
          collectionTimestamp,
          referenceNow: collectionDate,
          timestampConflictReason: conflict,
        });
        article.verificationStatus = conflict
          ? 'CONFLICTING_TIMESTAMPS'
          : resolvedPub && (probe.pagePublishedAt || resolvedSource !== 'missing')
            ? 'VERIFIED_METADATA'
            : 'PARTIAL_UNVERIFIED_DATE';
      }),
    );

    const counts = buildCollectionCounts(selected, {
      collectedRaw: rawArticles.length,
      rejectedDuplicates: rejectedDuplicatesCount,
      rejectedInvalid,
      independentEventClusters: independentEventClustersCount,
    });

    const syncStatus: CurrentAffairsSyncReport['syncStatus'] =
      successfulSources.length === 0
        ? 'OFFLINE_FALLBACK'
        : failedSources.length > 0
          ? 'PARTIAL_LIVE'
          : 'LIVE';

    const syncReport: CurrentAffairsSyncReport = {
      editionNumber: buildEditionNumber(collectionDate),
      collectionTimestamp,
      lastSuccessfulCollectionAt: successfulSources.length > 0 ? collectionTimestamp : null,
      syncStatus,
      successfulSources,
      failedSources,
      counts,
    };

    if (selected.length === 0) {
      res.status(503).json({
        items: [],
        fallback: true,
        fetchedAt: collectionTimestamp,
        syncReport,
      });
      return;
    }

    res.status(200).json({
      items: selected,
      fallback: false,
      sourcesOkCount: successfulSources.length,
      fetchedAt: collectionTimestamp,
      syncReport,
    });
  } catch {
    res.status(503).json({
      items: [],
      fallback: true,
      fetchedAt: collectionTimestamp,
      syncReport: {
        editionNumber: buildEditionNumber(collectionDate),
        collectionTimestamp,
        lastSuccessfulCollectionAt: null,
        syncStatus: 'OFFLINE_FALLBACK',
        successfulSources: [],
        failedSources: RSS_FEEDS.map((f) => ({
          sourceName: f.sourceName,
          publisher: f.publisher,
          ok: false,
          itemsParsed: 0,
          latencyMs: 0,
          error: 'Collector unhandled error',
        })),
        counts: buildCollectionCounts([], {
          collectedRaw: 0,
          rejectedDuplicates: 0,
          rejectedInvalid: 0,
          independentEventClusters: 0,
        }),
      },
    });
  }
}
