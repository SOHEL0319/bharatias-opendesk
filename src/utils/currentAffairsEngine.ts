export type ExamNewsTag =
  | 'GS I'
  | 'GS II'
  | 'GS III'
  | 'GS IV'
  | 'Police / SI / State PSC';

export type DateClassification =
  | 'TODAY_NEWS'
  | 'PREVIOUS_DAY_NEWS'
  | 'UPDATED_REPORT'
  | 'ARCHIVE'
  | 'DATE_UNVERIFIED';

export type SourceVerificationStatus =
  | 'VERIFIED_METADATA'
  | 'RSS_VERIFIED'
  | 'PARTIAL_UNVERIFIED_DATE'
  | 'CONFLICTING_TIMESTAMPS'
  | 'UNVERIFIED';

export type TimestampSourceKind =
  | 'json_ld'
  | 'meta_tag'
  | 'rss_pubdate'
  | 'atom_published'
  | 'curated_reference'
  | 'missing';

export type CurrentAffairsCategory =
  | 'National Affairs'
  | 'International Relations'
  | 'Indian Polity and Constitution'
  | 'Governance and Public Administration'
  | 'Economy and Banking'
  | 'Environment and Ecology'
  | 'Science and Technology'
  | 'Defence and Internal Security'
  | 'Judiciary and Legal Affairs'
  | 'Social Justice'
  | 'Education and Health Policy'
  | 'Agriculture and Rural Development'
  | 'Infrastructure'
  | 'Reports and Indices'
  | 'Important Appointments'
  | 'Awards and Honours'
  | 'Sports and Miscellaneous';

export type TargetExamName =
  | 'UPSC CSE'
  | 'IAS'
  | 'IPS'
  | 'State PSC'
  | 'Group I'
  | 'Group II'
  | 'Police Constable'
  | 'SI'
  | 'DSP'
  | 'Banking & SSC';

export type UpscPaperTag =
  | 'Prelims'
  | 'GS I'
  | 'GS II'
  | 'GS III'
  | 'GS IV'
  | 'Essay';

export interface SourceVerificationMetadata {
  publisherVerified: boolean;
  canonicalUrlValid: boolean;
  timestampSource: TimestampSourceKind;
  contentAvailable: boolean;
  httpStatus?: number;
  isSyndicated: boolean;
  syndicationAgency?: string | null;
  timestampConflictReason?: string | null;
  pagePublishedAt?: string | null;
  pageUpdatedAt?: string | null;
  checkedAt?: string | null;
}

export interface DuplicateRelationship {
  clusterId: string;
  eventTopic: string;
  mergedDuplicateCount: number;
  mergedSources: string[];
  relatedCoverageIds: string[];
  relatedPublishers: string[];
}

export interface VerifiedCurrentAffairsArticle {
  id: string;
  headline: string;
  /** Backward-compatible alias for headline */
  title: string;
  /** Strictly verified direct English article URL (null when no unique article URL exists) */
  articleUrl?: string | null;
  canonicalUrl: string;
  /** Backward-compatible alias for canonicalUrl */
  link: string;
  publisher: string;
  /** Backward-compatible alias for publisher */
  source: string;
  /** Three independent timestamps (UTC ISO, never fabricated) */
  originalPublishedAt: string | null;
  /** Backward-compatible alias; null when unverified */
  publishedAt: string | null;
  originalTimezone: string | null;
  lastUpdatedAt: string | null;
  collectionTimestamp: string;
  /** Classification & verification */
  dateClassification: DateClassification;
  verificationStatus: SourceVerificationStatus;
  sourceMetadata: SourceVerificationMetadata;
  /** Categorization & Multi-exam relevance */
  primaryCategory: CurrentAffairsCategory;
  categories: CurrentAffairsCategory[];
  targetExams: TargetExamName[];
  upscPapers: UpscPaperTag[];
  /** Backward-compatible compact badge */
  tag: ExamNewsTag;
  isInternational: boolean;
  /** Grounded short factual summary */
  summary: string;
  /** Optional duplicate / multi-source event links */
  duplicateRelationship?: DuplicateRelationship;
}

export interface SourceCollectionTelemetry {
  sourceName: string;
  publisher: string;
  ok: boolean;
  itemsParsed: number;
  latencyMs: number;
  httpStatus?: number;
  error?: string;
}

export interface CollectionCounts {
  collectedRaw: number;
  accepted: number;
  rejectedDuplicates: number;
  rejectedInvalid: number;
  awaitingVerification: number;
  todaysNews: number;
  previousDayNews: number;
  updatedReports: number;
  archive: number;
  dateUnverified: number;
  independentEventClusters: number;
}

export interface CurrentAffairsSyncReport {
  editionNumber: string;
  collectionTimestamp: string;
  lastSuccessfulCollectionAt: string | null;
  syncStatus: 'LIVE' | 'PARTIAL_LIVE' | 'OFFLINE_FALLBACK';
  successfulSources: SourceCollectionTelemetry[];
  failedSources: SourceCollectionTelemetry[];
  counts: CollectionCounts;
}

export const ALL_CURRENT_AFFAIRS_CATEGORIES: readonly CurrentAffairsCategory[] = [
  'National Affairs',
  'International Relations',
  'Indian Polity and Constitution',
  'Governance and Public Administration',
  'Economy and Banking',
  'Environment and Ecology',
  'Science and Technology',
  'Defence and Internal Security',
  'Judiciary and Legal Affairs',
  'Social Justice',
  'Education and Health Policy',
  'Agriculture and Rural Development',
  'Infrastructure',
  'Reports and Indices',
  'Important Appointments',
  'Awards and Honours',
  'Sports and Miscellaneous',
] as const;

export const ALL_TARGET_EXAMS: readonly TargetExamName[] = [
  'UPSC CSE',
  'IAS',
  'IPS',
  'State PSC',
  'Group I',
  'Group II',
  'Police Constable',
  'SI',
  'DSP',
  'Banking & SSC',
] as const;

export const DATE_CLASSIFICATION_LABELS: Record<DateClassification, string> = {
  TODAY_NEWS: "Today's News",
  PREVIOUS_DAY_NEWS: "Previous Day's News",
  UPDATED_REPORT: 'Updated Report',
  ARCHIVE: 'Archive',
  DATE_UNVERIFIED: 'Date Unverified',
};

const NON_ENGLISH_SCRIPT_RE =
  /[\u0900-\u0DFF\u0600-\u06FF\u0750-\u077F\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;
const NON_ENGLISH_URL_HOST_RE =
  /(?:^|\.)(hindi|tamil|telugu|malayalam|bengali|marathi|gujarati|kannada|punjabi|urdu)\./i;
const NON_ENGLISH_URL_PATH_RE =
  /\/(hi|hindi|ta|tamil|te|telugu|ml|malayalam|bn|bengali|mr|marathi|gu|gujarati|kn|kannada|pa|punjabi|ur|urdu)(?:\/|$)/i;

export function isStrictEnglishArticle(
  headline: string,
  summary: string,
  rawUrl?: string | null,
): boolean {
  if (NON_ENGLISH_SCRIPT_RE.test(headline) || NON_ENGLISH_SCRIPT_RE.test(summary)) {
    return false;
  }
  const urlStr = (rawUrl ?? '').trim();
  if (!urlStr) return true;
  if (NON_ENGLISH_SCRIPT_RE.test(urlStr)) return false;
  try {
    const u = new URL(urlStr);
    if (NON_ENGLISH_URL_HOST_RE.test(u.hostname)) return false;
    if (NON_ENGLISH_URL_PATH_RE.test(u.pathname)) return false;
    if (u.hostname.includes('pib.gov.in')) {
      const langParam = u.searchParams.get('Lang') ?? u.searchParams.get('lang');
      if (langParam && langParam !== '1') return false;
    }
  } catch {
    // non-URL handled cleanly by URL validator
  }
  return true;
}

const GENERIC_SECTION_SEGMENTS = new Set([
  'home',
  'index',
  'index.html',
  'index.aspx',
  'default.aspx',
  'news',
  'india',
  'national',
  'economy',
  'business',
  'world',
  'rss',
  'feed',
]);

export function isDirectEnglishArticleUrl(rawUrl: string | null | undefined): boolean {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed || !isStrictEnglishArticle('', '', trimmed)) return false;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:') return false;
    if (!u.hostname || u.username || u.password) return false;
    const segments = u.pathname.split('/').filter(Boolean);
    const hasArticleQuery = ['PRID', 'RelId', 'id', 'p', 'article', 'story'].some((k) =>
      Boolean(u.searchParams.get(k)),
    );
    if (segments.length === 0 && !hasArticleQuery) return false;
    const lastSeg = (segments[segments.length - 1] ?? '').toLowerCase();
    if (!hasArticleQuery && segments.length === 1 && GENERIC_SECTION_SEGMENTS.has(lastSeg)) {
      return false;
    }
    if (lastSeg === 'index.html' || lastSeg === 'index.aspx' || lastSeg === 'default.aspx') {
      return hasArticleQuery;
    }
    return true;
  } catch {
    return false;
  }
}

const INSTITUTIONAL_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bsupreme court\b|\bconstitution bench\b/i, label: 'Supreme Court' },
  { pattern: /\bparliament\b|\blok sabha\b|\brajya sabha\b/i, label: 'Parliament' },
  { pattern: /\bunion cabinet\b|\bcabinet committee\b/i, label: 'Union Cabinet' },
  { pattern: /\b(?:rbi|reserve bank)\b/i, label: 'RBI' },
  { pattern: /\bsebi\b/i, label: 'SEBI' },
  { pattern: /\bisro\b/i, label: 'ISRO' },
  { pattern: /\bdrdo\b/i, label: 'DRDO' },
  { pattern: /\bniti aayog\b/i, label: 'NITI Aayog' },
  { pattern: /\bfinance commission\b/i, label: 'Finance Commission' },
  { pattern: /\belection commission\b|\beci\b/i, label: 'ECI' },
  { pattern: /\bcag\b|\bcomptroller and auditor\b/i, label: 'CAG' },
  { pattern: /\bngt\b|\bnational green tribunal\b/i, label: 'NGT' },
  { pattern: /\bmoefcc\b|\benvironment ministry\b/i, label: 'MoEFCC' },
  { pattern: /\bmeity\b/i, label: 'MeitY' },
  { pattern: /\bmha\b|\bhome ministry\b/i, label: 'MHA' },
  { pattern: /\bmea\b|\bexternal affairs\b/i, label: 'MEA' },
  { pattern: /\bmod\b|\bdefence ministry\b/i, label: 'MoD' },
  { pattern: /\bi4c\b/i, label: 'I4C' },
  { pattern: /\buidai\b|\baadhaar\b/i, label: 'UIDAI / Aadhaar' },
  { pattern: /\btrai\b/i, label: 'TRAI' },
  { pattern: /\bcpcb\b|\bcaqm\b/i, label: 'CPCB / CAQM' },
  { pattern: /\bunited nations\b|\bunsc\b|\bunfccc\b|\bun\b/i, label: 'United Nations' },
  { pattern: /\bimf\b|\bworld bank\b/i, label: 'IMF / World Bank' },
  { pattern: /\bwto\b/i, label: 'WTO' },
  { pattern: /\bbrics\b|\bg20\b|\bquad\b|\bsco\b/i, label: 'Multilateral Grouping' },
  { pattern: /\barticle\s+\d+/i, label: 'Constitutional Article' },
  { pattern: /\b(?:bill|act),?\s*\d{4}\b|\bbnss\b|\bbns\b|\bpmla\b|\brti\b|\bnfsa\b/i, label: 'Statutory Legislation' },
];

export function extractKeyEntitiesAndTerms(
  headline: string,
  summary: string,
  primaryCategory: CurrentAffairsCategory,
): string[] {
  const combined = `${headline} ${summary}`;
  const found: string[] = [];
  for (const item of INSTITUTIONAL_PATTERNS) {
    if (item.pattern.test(combined) && !found.includes(item.label)) {
      found.push(item.label);
    }
    if (found.length >= 5) break;
  }
  if (found.length < 3) {
    found.push(primaryCategory);
  }
  return found.slice(0, 5);
}

const IST_OFFSET_MS = 330 * 60 * 1000;

const TRACKING_QUERY_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'fbclid',
  'gclid',
  'igshid',
  'mc_cid',
  'mc_eid',
  'ref',
  'ref_src',
  'source',
  's',
  'cmpid',
]);

const STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'in',
  'on',
  'at',
  'of',
  'for',
  'to',
  'and',
  'or',
  'with',
  'by',
  'from',
  'as',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'will',
  'over',
  'after',
  'amid',
  'says',
  'said',
  'new',
  'india',
  'indian',
  'govt',
  'government',
  'explains',
  'explained',
  'why',
  'how',
  'what',
]);

const TRUSTED_PUBLISHER_HOSTS = [
  'pib.gov.in',
  'thehindu.com',
  'indianexpress.com',
  'rbi.org.in',
  'prsindia.org',
  'sci.gov.in',
  'eci.gov.in',
  'livelaw.in',
  'barandbench.com',
  'downtoearth.org.in',
  'livemint.com',
  'business-standard.com',
  'reuters.com',
  'bbc.com',
  'bbc.co.uk',
  'aljazeera.com',
  'un.org',
  'who.int',
  'nic.in',
  'gov.in',
];

export function isTrustedPublisherDomain(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  return TRUSTED_PUBLISHER_HOSTS.some(
    (trusted) =>
      host === trusted ||
      host.endsWith(`.${trusted}`) ||
      host.endsWith('.gov.in') ||
      host.endsWith('.nic.in'),
  );
}

export function canonicalizeArticleUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (!url.hostname || url.username || url.password) return '';
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
    }

    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_QUERY_PARAMS.has(key.toLowerCase()) || key.toLowerCase().startsWith('utm_')) {
        url.searchParams.delete(key);
      }
    }
    url.searchParams.sort();

    // Normalize redundant trailing slash on non-root paths
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.slice(0, -1);
    }

    url.hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    return url.toString();
  } catch {
    return '';
  }
}

export interface ParsedTimestampResult {
  utcIso: string | null;
  originalTimezone: string | null;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/**
 * Parses publisher date strings without ever substituting "now" when missing/invalid.
 * Explicitly supports IST (+05:30), GMT, UTC, RFC 2822 offsets, ISO 8601 offsets,
 * and common PIB/Indian publisher date strings.
 */
export function parsePublisherTimestamp(raw: string | null | undefined): ParsedTimestampResult {
  const input = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (!input) {
    return { utcIso: null, originalTimezone: null };
  }

  // Detect explicit timezone indicator first
  let detectedTz: string | null = null;
  const isoOffsetMatch = /([+-]\d{2}:?\d{2}|Z)$/i.exec(input);
  if (isoOffsetMatch) {
    const rawOff = isoOffsetMatch[1].toUpperCase();
    detectedTz = rawOff === 'Z' ? 'UTC' : rawOff === '+05:30' || rawOff === '+0530' ? 'IST (+05:30)' : rawOff;
  } else if (/\bIST\b/i.test(input)) {
    detectedTz = 'IST (+05:30)';
  } else if (/\bGMT\b/i.test(input)) {
    detectedTz = 'GMT';
  } else if (/\bUTC\b/i.test(input)) {
    detectedTz = 'UTC';
  }

  // Replace "IST" with RFC-compliant "+0530" because JS Date.parse does not recognize "IST" reliably
  let normalized = input.replace(/\bIST\b/gi, '+0530');

  // Support DD MMM YYYY HH:mm(:ss)? (e.g. PIB / Indian portals)
  const dmyMatch =
    /^(?:[A-Za-z]{3,9},\s*)?(\d{1,2})[-/\s]([A-Za-z]{3,9})[-/\s](\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?)?(?:\s*([+-]\d{2}:?\d{2}|GMT|UTC|Z))?$/i.exec(
      normalized,
    );
  if (dmyMatch) {
    const day = Number.parseInt(dmyMatch[1], 10);
    const month = MONTH_INDEX[dmyMatch[2].toLowerCase()];
    const year = Number.parseInt(dmyMatch[3], 10);
    let hour = dmyMatch[4] ? Number.parseInt(dmyMatch[4], 10) : 0;
    const min = dmyMatch[5] ? Number.parseInt(dmyMatch[5], 10) : 0;
    const sec = dmyMatch[6] ? Number.parseInt(dmyMatch[6], 10) : 0;
    const ampm = dmyMatch[7]?.toUpperCase();
    const tzToken = dmyMatch[8]?.toUpperCase();

    if (month !== undefined && day >= 1 && day <= 31 && year >= 1990 && year <= 2100) {
      if (ampm === 'PM' && hour < 12) hour += 12;
      if (ampm === 'AM' && hour === 12) hour = 0;

      let offsetMin = 0;
      if (tzToken && /^[+-]\d{2}:?\d{2}$/.test(tzToken)) {
        const clean = tzToken.replace(':', '');
        const sign = clean.startsWith('-') ? -1 : 1;
        offsetMin =
          sign *
          (Number.parseInt(clean.slice(1, 3), 10) * 60 + Number.parseInt(clean.slice(3, 5), 10));
        detectedTz =
          offsetMin === 330 ? 'IST (+05:30)' : `${tzToken.slice(0, 3)}:${clean.slice(3, 5)}`;
      } else if (!tzToken) {
        // Explicit Indian publisher time without suffix is assumed IST only if a clock time is present;
        // pure date without tz keeps IST midnight cautiously tracked.
        offsetMin = 330;
        detectedTz = detectedTz ?? 'Assumed IST (+05:30)';
      } else if (tzToken === 'GMT' || tzToken === 'UTC' || tzToken === 'Z') {
        detectedTz = tzToken === 'Z' ? 'UTC' : tzToken;
      }

      const utcMs = Date.UTC(year, month, day, hour, min, sec) - offsetMin * 60 * 1000;
      if (Number.isFinite(utcMs)) {
        return {
          utcIso: new Date(utcMs).toISOString(),
          originalTimezone: detectedTz,
        };
      }
    }
  }

  // Fallback to native Date.parse for standard ISO 8601 & RFC 2822 strings
  // If raw string has bare YYYY-MM-DD (date-only), do NOT interpret inconsistently; keep UTC midnight of that calendar date
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    const [y, m, d] = normalized.split('-').map((n) => Number.parseInt(n, 10));
    const utcMs = Date.UTC(y, m - 1, d, 0, 0, 0);
    return {
      utcIso: new Date(utcMs).toISOString(),
      originalTimezone: 'Date-only (UTC midnight)',
    };
  }

  // ISO without offset -> treat as UTC explicitly only if time is present
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(normalized)) {
    normalized = `${normalized}Z`;
    detectedTz = detectedTz ?? 'UTC (Unlabeled ISO)';
  }

  const parsedMs = Date.parse(normalized);
  if (!Number.isFinite(parsedMs)) {
    return { utcIso: null, originalTimezone: null };
  }

  const parsedYear = new Date(parsedMs).getUTCFullYear();
  if (parsedYear < 1995 || parsedYear > 2100) {
    return { utcIso: null, originalTimezone: null };
  }

  return {
    utcIso: new Date(parsedMs).toISOString(),
    originalTimezone: detectedTz ?? 'UTC',
  };
}

/**
 * Returns YYYY-MM-DD calendar date in Asia/Kolkata (+05:30).
 */
export function getIstDateKey(utcDateInput: string | Date): string {
  const ms = typeof utcDateInput === 'string' ? Date.parse(utcDateInput) : utcDateInput.getTime();
  if (!Number.isFinite(ms)) return '';
  const shifted = new Date(ms + IST_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousIstDateKey(referenceNow: Date = new Date()): string {
  const todayKey = getIstDateKey(referenceNow);
  if (!todayKey) return '';
  const [y, m, d] = todayKey.split('-').map((n) => Number.parseInt(n, 10));
  const yesterdayUtc = Date.UTC(y, m - 1, d) - 24 * 60 * 60 * 1000;
  // Format UTC date of that exact calendar day
  const dt = new Date(yesterdayUtc);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

export function formatIstDateTime(
  utcIso: string | null | undefined,
  options: { dateOnly?: boolean } = {},
): string {
  if (!utcIso) return 'Date Unverified';
  const ms = Date.parse(utcIso);
  if (!Number.isFinite(ms)) return 'Date Unverified';
  const dt = new Date(ms);
  if (options.dateOnly) {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(dt);
  }
  return `${new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(dt)} IST`;
}

export interface ClassifyArticleDatesInput {
  originalPublishedAt: string | null;
  lastUpdatedAt: string | null;
  collectionTimestamp: string;
  referenceNow?: Date;
  timestampConflictReason?: string | null;
}

/**
 * Classifies an article strictly using original publication date in IST,
 * never substituting collectionTimestamp for originalPublishedAt.
 */
export function classifyArticleDate(input: ClassifyArticleDatesInput): DateClassification {
  if (input.timestampConflictReason) {
    return 'DATE_UNVERIFIED';
  }
  if (!input.originalPublishedAt) {
    return 'DATE_UNVERIFIED';
  }

  const pubMs = Date.parse(input.originalPublishedAt);
  const colMs = Date.parse(input.collectionTimestamp);
  if (!Number.isFinite(pubMs)) {
    return 'DATE_UNVERIFIED';
  }

  // Flag implausible future publication (> 15 minutes ahead of collection)
  if (Number.isFinite(colMs) && pubMs - colMs > 15 * 60 * 1000) {
    return 'DATE_UNVERIFIED';
  }

  const refNow = input.referenceNow ?? new Date();
  const todayIst = getIstDateKey(refNow);
  const prevIst = getPreviousIstDateKey(refNow);
  const pubIst = getIstDateKey(input.originalPublishedAt);

  if (!pubIst || !todayIst) return 'DATE_UNVERIFIED';

  // If original publication fell on current IST calendar date
  if (pubIst === todayIst) {
    return 'TODAY_NEWS';
  }

  // If older article received a meaningful update on current IST date (or meaningfully later than pub)
  if (input.lastUpdatedAt) {
    const updMs = Date.parse(input.lastUpdatedAt);
    if (Number.isFinite(updMs) && updMs - pubMs >= 15 * 60 * 1000) {
      const updIst = getIstDateKey(input.lastUpdatedAt);
      if (updIst === todayIst) {
        return 'UPDATED_REPORT';
      }
    }
  }

  if (pubIst === prevIst) {
    return 'PREVIOUS_DAY_NEWS';
  }

  return 'ARCHIVE';
}

export function detectTimestampConflict(params: {
  rssPublishedAt: string | null;
  pagePublishedAt?: string | null;
  collectionTimestamp: string;
}): string | null {
  const { rssPublishedAt, pagePublishedAt, collectionTimestamp } = params;
  const colMs = Date.parse(collectionTimestamp);

  if (rssPublishedAt) {
    const rssMs = Date.parse(rssPublishedAt);
    if (Number.isFinite(colMs) && Number.isFinite(rssMs) && rssMs - colMs > 15 * 60 * 1000) {
      return 'Publisher timestamp is in the future relative to backend collection time.';
    }
  }

  if (rssPublishedAt && pagePublishedAt) {
    const rssMs = Date.parse(rssPublishedAt);
    const pageMs = Date.parse(pagePublishedAt);
    if (Number.isFinite(rssMs) && Number.isFinite(pageMs)) {
      const diffHours = Math.abs(rssMs - pageMs) / (1000 * 60 * 60);
      const rssIst = getIstDateKey(rssPublishedAt);
      const pageIst = getIstDateKey(pagePublishedAt);
      if (diffHours > 6 && rssIst !== pageIst) {
        return `Conflicting dates: RSS feed reports ${formatIstDateTime(rssPublishedAt)} while publisher page metadata reports ${formatIstDateTime(pagePublishedAt)}.`;
      }
    }
  }

  return null;
}

/**
 * Classifies an article into accurate Current-Affairs categories (17-category taxonomy)
 * without forcing unrelated domains.
 */
export function classifyCategories(
  headline: string,
  summary: string,
  defaultInternational = false,
): {
  primaryCategory: CurrentAffairsCategory;
  categories: CurrentAffairsCategory[];
  isInternational: boolean;
} {
  const text = `${headline} ${summary}`.toLowerCase();
  const matched: CurrentAffairsCategory[] = [];

  const rules: Array<{ cat: CurrentAffairsCategory; pattern: RegExp }> = [
    {
      cat: 'Judiciary and Legal Affairs',
      pattern:
        /\b(supreme court|high court|cji|chief justice|constitution bench|writ|bail|bnss|bns|bsa|tribunal|legal|verdict|judg[e]?ment|contempt|arbitration|law commission|bar council|livelaw|collegium)\b/i,
    },
    {
      cat: 'Indian Polity and Constitution',
      pattern:
        /\b(parliament|lok sabha|rajya sabha|constitution|article \d+|amendment|bill|ordinance|speaker|governor|election commission|eci|federalism|delimitation|panchayat|municipality|anti-defection|fundamental right|citizenship|president of india)\b/i,
    },
    {
      cat: 'International Relations',
      pattern:
        /\b(united nations|unsc|unesco|imf|world bank|wto|g20|g7|brics|quad|asean|sco|nato|bilateral|diplomacy|embassy|treaty|foreign minister|external affairs|indo-pacific|ukraine|russia|china|united states|usa|israel|gaza|iran|bangladesh|sri lanka|nepal|maldives|pakistan|european union|summit|visa|tariffs|geopolitic)\b/i,
    },
    {
      cat: 'Economy and Banking',
      pattern:
        /\b(rbi|repo rate|monetary policy|mpc|inflation|cpi|wpi|gdp|fiscal|budget|gst|tax|sebi|banking|nbfc|npa|rupee|forex|export|import|trade deficit|upi|fdi|credit|bond|treasury|msme|finance commission|stock market)\b/i,
    },
    {
      cat: 'Environment and Ecology',
      pattern:
        /\b(climate|biodiversity|wildlife|tiger|elephant|wetland|ramsar|mangrove|forest|pollution|aqi|air quality|smog|caqm|cpcb|ncap|stubble|emissions|carbon|cop\d+|glacier|conservation|national park|biosphere|ecology|plastic|green hydrogen|heatwave|monsoon|cyclone|flood)\b/i,
    },
    {
      cat: 'Science and Technology',
      pattern:
        /\b(isro|satellite|rocket|space|quantum|artificial intelligence|\bai\b|semiconductor|chip|biotech|genome|crispr|vaccine|cyber|digital public infrastructure|navic|nuclear|fusion|robot|supercomputer|deep tech|5g|6g)\b/i,
    },
    {
      cat: 'Defence and Internal Security',
      pattern:
        /\b(defence|defense|missile|drdo|army|navy|air force|iac|submarine|border security|bsf|crpf|insurgency|naxal|maoist|terrorism|uapa|nia|cybercrime|cyber crime|narcotics|ndps|police|ips|espionage|coastal security|ceasefire)\b/i,
    },
    {
      cat: 'Governance and Public Administration',
      pattern:
        /\b(cabinet|niti aayog|e-governance|cpgrams|aadhaar|digilocker|civil service|district magistrate|collector|municipal|urban local body|transparency|rti|audit|cag|lokpal|vigilance|administrative|public service|mission karmayogi)\b/i,
    },
    {
      cat: 'Social Justice',
      pattern:
        /\b(women|gender|tribal|scheduled tribe|scheduled caste|obc|minority|disability|divyang|child rights|posh|trafficking|reservation|social welfare|elderly|pension|manual scavenging|poverty|inequality)\b/i,
    },
    {
      cat: 'Education and Health Policy',
      pattern:
        /\b(nep 2020|education|university|ugc|ncert|iit|school|literacy|ayushman bharat|health|icmr|disease|malnutrition|maternal|tuberculosis|who|hospital|medical college|nmc|mental health|nutrition)\b/i,
    },
    {
      cat: 'Agriculture and Rural Development',
      pattern:
        /\b(agriculture|farmer|msp|kharif|rabi|irrigation|mgnrega|panchayati raj|rural|crop|fertilizer|soil|millet|dairy|fisheries|e-nam|fci|foodgrain|horticulture|pm-kisan)\b/i,
    },
    {
      cat: 'Infrastructure',
      pattern:
        /\b(highway|expressway|railway|vande bharat|metro|airport|port|sagarmala|gati shakti|bharatmala|smart city|power grid|transmission|dam|canal|telecom|broadband|logistics)\b/i,
    },
    {
      cat: 'Reports and Indices',
      pattern:
        /\b(index|ranking|report released|survey|census|nfhs|plfs|gdp forecast|outlook|global hunger|human development|cpi index|world economic forum|ncrb report|aser)\b/i,
    },
    {
      cat: 'Important Appointments',
      pattern:
        /\b(appointed as|takes charge as|sworn in as|named new|chairperson of|chief of|governor of|judge of|director general|chief election commissioner|cag appointed|cabinet secretary)\b/i,
    },
    {
      cat: 'Awards and Honours',
      pattern:
        /\b(nobel prize|bharat ratna|padma|jnanpith|sahitya akademi|booker|oscar|grammy|rashtriya vigyan|gallantry|chakra|awarded|felicitated|honoured)\b/i,
    },
    {
      cat: 'Sports and Miscellaneous',
      pattern:
        /\b(olympic|paralympic|asian games|commonwealth|chess|world cup|cricket|badminton|athletics|chess olympiad|medal|championship|fifa)\b/i,
    },
    {
      cat: 'National Affairs',
      pattern:
        /\b(union cabinet|ministry|pib|state government|national|chief minister|prime minister|parliamentary|india)\b/i,
    },
  ];

  for (const rule of rules) {
    if (rule.pattern.test(text)) {
      matched.push(rule.cat);
    }
  }

  const isInternational =
    defaultInternational || matched.includes('International Relations');

  if (matched.length === 0) {
    matched.push(isInternational ? 'International Relations' : 'National Affairs');
  }

  const unique = Array.from(new Set(matched)).slice(0, 3);
  return {
    primaryCategory: unique[0],
    categories: unique,
    isInternational,
  };
}

/**
 * Multi-Examination Relevance Engine: assigns only genuinely relevant exam tags and GS papers.
 * Never blasts every article to every exam.
 */
export function classifyExamRelevance(
  headline: string,
  summary: string,
  categories: CurrentAffairsCategory[],
): {
  targetExams: TargetExamName[];
  upscPapers: UpscPaperTag[];
  legacyTag: ExamNewsTag;
} {
  const text = `${headline} ${summary}`.toLowerCase();
  const primary = categories[0];

  const upscPapers = new Set<UpscPaperTag>();
  const targetExams = new Set<TargetExamName>();

  const hasLawOrPolicing =
    /\b(police|dgp|ips|bns|bnss|bsa|cyber crime|cybercrime|cctns|forensic|narcotics|ndps|investigation|arrest|law enforcement|traffic|border security|uapa|nia|criminal justice|constable|jail|prison)\b/i.test(
      text,
    );
  const hasConstitutionalRights =
    /\b(supreme court|high court|fundamental right|article 21|article 14|article 19|constitution bench|habeas corpus|citizenship|election commission)\b/i.test(
      text,
    );
  const hasEthics =
    /\b(ethics|integrity|lokpal|vigilance|cvc|probity|ombudsman|conflict of interest|whistleblower|compassion|social audit)\b/i.test(
      text,
    );
  const hasBankingFinance =
    /\b(rbi|repo rate|monetary policy|mpc|inflation|sebi|bank|nbfc|npa|upi|forex|fiscal|budget|gst|fdi|gdp)\b/i.test(
      text,
    );

  // Map UPSC GS Papers strictly from subject signals
  if (categories.includes('Judiciary and Legal Affairs') || categories.includes('Indian Polity and Constitution') || categories.includes('International Relations') || categories.includes('Governance and Public Administration') || categories.includes('Social Justice') || categories.includes('Education and Health Policy')) {
    upscPapers.add('GS II');
    upscPapers.add('Prelims');
  }
  if (categories.includes('Economy and Banking') || categories.includes('Environment and Ecology') || categories.includes('Science and Technology') || categories.includes('Defence and Internal Security') || categories.includes('Agriculture and Rural Development') || categories.includes('Infrastructure')) {
    upscPapers.add('GS III');
    upscPapers.add('Prelims');
  }
  if (
    /\b(heritage|history|archaeolog|unesco|culture|festival|freedom fighter|tribal|women|urbanization|society|river|glacier|earthquake|himalaya|monsoon|geography)\b/i.test(
      text,
    )
  ) {
    upscPapers.add('GS I');
    upscPapers.add('Prelims');
  }
  if (hasEthics) {
    upscPapers.add('GS IV');
    upscPapers.add('Essay');
  }

  // Sports / minor awards -> predominantly Prelims / State PSC factual, NOT forced into Mains GS I-IV
  if (primary === 'Sports and Miscellaneous' || primary === 'Awards and Honours' || primary === 'Important Appointments') {
    upscPapers.clear();
    upscPapers.add('Prelims');
    targetExams.add('State PSC');
    targetExams.add('Group II');
    targetExams.add('Police Constable');
    targetExams.add('SI');
    if (primary === 'Awards and Honours' && /\b(nobel|bharat ratna|padma|jnanpith)\b/i.test(text)) {
      targetExams.add('UPSC CSE');
    }
    if (primary === 'Important Appointments' && /\b(chief justice|election commissioner|rbi governor|cag|attorney general|cabinet secretary)\b/i.test(text)) {
      targetExams.add('UPSC CSE');
      targetExams.add('IAS');
      targetExams.add('Group I');
    }
  } else {
    // Core policy, polity, economy, environment, security, IR articles
    targetExams.add('UPSC CSE');
    targetExams.add('IAS');
    targetExams.add('State PSC');
    targetExams.add('Group I');

    if (categories.includes('Judiciary and Legal Affairs') || categories.includes('Indian Polity and Constitution') || categories.includes('Reports and Indices') || categories.includes('Economy and Banking') || categories.includes('Agriculture and Rural Development')) {
      targetExams.add('Group II');
    }

    if (hasLawOrPolicing || categories.includes('Defence and Internal Security')) {
      targetExams.add('IPS');
      targetExams.add('DSP');
      targetExams.add('SI');
      if (/\b(police|bns|bnss|bsa|cybercrime|narcotics|traffic|constable|law enforcement)\b/i.test(text)) {
        targetExams.add('Police Constable');
      }
    } else if (hasConstitutionalRights) {
      // Relevant to police legal awareness / civil rights
      targetExams.add('SI');
      targetExams.add('DSP');
    }

    if (hasBankingFinance) {
      targetExams.add('Banking & SSC');
    }
  }

  if (upscPapers.size === 0) {
    upscPapers.add('Prelims');
  }

  // Legacy compact 5-tag mapping for backwards compatibility
  let legacyTag: ExamNewsTag = 'GS III';
  if (hasLawOrPolicing || primary === 'Sports and Miscellaneous' || primary === 'Important Appointments') {
    legacyTag = 'Police / SI / State PSC';
  } else if (hasEthics) {
    legacyTag = 'GS IV';
  } else if (upscPapers.has('GS II')) {
    legacyTag = 'GS II';
  } else if (upscPapers.has('GS I')) {
    legacyTag = 'GS I';
  }

  return {
    targetExams: Array.from(targetExams),
    upscPapers: Array.from(upscPapers),
    legacyTag,
  };
}

/**
 * Normalizes headline text into significant tokens for duplicate & event-cluster analysis.
 */
export function extractHeadlineTokens(headline: string): string[] {
  return headline
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

export function normalizeTitleFingerprint(headline: string): string {
  return extractHeadlineTokens(headline).slice(0, 14).join(' ');
}

export function computeTokenSimilarity(aTokens: string[], bTokens: string[]): number {
  if (aTokens.length === 0 || bTokens.length === 0) return 0;
  const setA = new Set(aTokens);
  const setB = new Set(bTokens);
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection += 1;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

export function detectSyndicationHint(
  title: string,
  summary: string,
  creatorOrSource?: string,
): { isSyndicated: boolean; syndicationAgency: string | null } {
  const combined = `${title} ${summary} ${creatorOrSource ?? ''}`;
  const wireMatch = /\b(PTI|ANI|IANS|Reuters|AFP|AP|Bloomberg)\b/.exec(combined);
  if (wireMatch) {
    return { isSyndicated: true, syndicationAgency: wireMatch[1].toUpperCase() };
  }
  return { isSyndicated: false, syndicationAgency: null };
}

export interface DeduplicationResult {
  articles: VerifiedCurrentAffairsArticle[];
  rejectedDuplicatesCount: number;
  independentEventClustersCount: number;
}

/**
 * Intelligent duplicate detector:
 * - Drops canonical URL duplicates & exact ID duplicates.
 * - Drops syndicated / near-identical duplicates (>= 0.72 Jaccard headline similarity OR exact token fingerprint),
 *   recording merged source metadata onto the kept preferred article.
 * - Preserves independent publisher reports covering the same event (similarity 0.34..0.71 or same primary entity
 *   from different publisher) as separate articles linked via duplicateRelationship.relatedCoverageIds!
 */
export function deduplicateAndClusterArticles(
  candidates: VerifiedCurrentAffairsArticle[],
): DeduplicationResult {
  const seenIds = new Set<string>();
  const seenCanonicalUrls = new Set<string>();
  const kept: VerifiedCurrentAffairsArticle[] = [];
  const keptTokens: string[][] = [];
  let rejectedDuplicatesCount = 0;

  for (const candidate of candidates) {
    const canonUrl = canonicalizeArticleUrl(candidate.canonicalUrl || candidate.link);
    if (!canonUrl || seenIds.has(candidate.id) || seenCanonicalUrls.has(canonUrl)) {
      rejectedDuplicatesCount += 1;
      continue;
    }

    const candTitleFp = normalizeTitleFingerprint(candidate.headline);
    const candTokens = extractHeadlineTokens(candidate.headline);
    const candBodyTokens = extractHeadlineTokens(`${candidate.headline} ${candidate.summary}`);

    let mergedIntoExisting = false;

    for (let i = 0; i < kept.length; i += 1) {
      const existing = kept[i];
      const existingFp = normalizeTitleFingerprint(existing.headline);
      const titleSim =
        existingFp && candTitleFp && existingFp === candTitleFp
          ? 1
          : computeTokenSimilarity(candTokens, keptTokens[i]);

      const existingBodyTokens = extractHeadlineTokens(`${existing.headline} ${existing.summary}`);
      const contentSim = computeTokenSimilarity(candBodyTokens, existingBodyTokens);

      const samePublisher = existing.publisher.toLowerCase() === candidate.publisher.toLowerCase();
      const bothSyndicatedSameAgency =
        Boolean(candidate.sourceMetadata.syndicationAgency) &&
        candidate.sourceMetadata.syndicationAgency === existing.sourceMetadata.syndicationAgency;

      // Exact/near-identical headline OR syndicated identical wire copy -> drop duplicate & preserve source note
      const isDuplicateStory =
        titleSim >= 0.72 ||
        contentSim >= 0.74 ||
        (samePublisher && titleSim >= 0.55) ||
        (bothSyndicatedSameAgency && titleSim >= 0.45);

      if (isDuplicateStory) {
        rejectedDuplicatesCount += 1;
        mergedIntoExisting = true;
        const prevRel = existing.duplicateRelationship ?? {
          clusterId: `cluster_${existing.id}`,
          eventTopic: existing.headline.slice(0, 70),
          mergedDuplicateCount: 0,
          mergedSources: [],
          relatedCoverageIds: [],
          relatedPublishers: [],
        };
        if (!prevRel.mergedSources.includes(candidate.publisher) && candidate.publisher !== existing.publisher) {
          prevRel.mergedSources.push(candidate.publisher);
        }
        prevRel.mergedDuplicateCount += 1;
        existing.duplicateRelationship = prevRel;
        break;
      }
    }

    if (mergedIntoExisting) {
      continue;
    }

    seenIds.add(candidate.id);
    seenCanonicalUrls.add(canonUrl);
    kept.push(candidate);
    keptTokens.push(candTokens);
  }

  // Second pass: link independent multi-publisher reports covering the same underlying event
  const clusterSet = new Set<string>();
  for (let i = 0; i < kept.length; i += 1) {
    for (let j = i + 1; j < kept.length; j += 1) {
      const a = kept[i];
      const b = kept[j];
      if (a.publisher.toLowerCase() === b.publisher.toLowerCase()) continue;

      const aBodyTokens = extractHeadlineTokens(`${a.headline} ${a.summary}`);
      const bBodyTokens = extractHeadlineTokens(`${b.headline} ${b.summary}`);
      const sim = computeTokenSimilarity(keptTokens[i], keptTokens[j]);
      const combinedSim = computeTokenSimilarity(aBodyTokens, bBodyTokens);
      const sharedCombinedTokens = aBodyTokens.filter((t) => bBodyTokens.includes(t));
      const sharesCategory = a.categories.some((c) => b.categories.includes(c));

      // Moderate overlap or >= 3 shared significant domain tokens within same category => independent report on same event
      if (
        sim >= 0.28 ||
        (sharesCategory && (combinedSim >= 0.22 || sharedCombinedTokens.length >= 3))
      ) {
        const sharedWords = Array.from(new Set(sharedCombinedTokens)).slice(0, 3);
        const topic = sharedWords.length > 0 ? sharedWords.join(' · ') : a.primaryCategory;
        const clusterId = a.duplicateRelationship?.clusterId ?? `evt_${a.id}`;
        clusterSet.add(clusterId);

        a.duplicateRelationship = {
          clusterId,
          eventTopic: topic,
          mergedDuplicateCount: a.duplicateRelationship?.mergedDuplicateCount ?? 0,
          mergedSources: a.duplicateRelationship?.mergedSources ?? [],
          relatedCoverageIds: Array.from(
            new Set([...(a.duplicateRelationship?.relatedCoverageIds ?? []), b.id]),
          ),
          relatedPublishers: Array.from(
            new Set([...(a.duplicateRelationship?.relatedPublishers ?? []), b.publisher]),
          ),
        };

        b.duplicateRelationship = {
          clusterId,
          eventTopic: topic,
          mergedDuplicateCount: b.duplicateRelationship?.mergedDuplicateCount ?? 0,
          mergedSources: b.duplicateRelationship?.mergedSources ?? [],
          relatedCoverageIds: Array.from(
            new Set([...(b.duplicateRelationship?.relatedCoverageIds ?? []), a.id]),
          ),
          relatedPublishers: Array.from(
            new Set([...(b.duplicateRelationship?.relatedPublishers ?? []), a.publisher]),
          ),
        };
      }
    }
  }

  return {
    articles: kept,
    rejectedDuplicatesCount,
    independentEventClustersCount: clusterSet.size,
  };
}

export function createDeterministicArticleId(
  publisher: string,
  canonicalUrl: string,
  headline: string,
): string {
  const base = `${publisher}|${canonicalUrl}|${headline.slice(0, 80)}`
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  let hash = 2166136261;
  for (let i = 0; i < base.length; i += 1) {
    hash ^= base.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ca_${(hash >>> 0).toString(36)}`;
}

export function buildEditionNumber(referenceNow: Date = new Date()): string {
  const key = getIstDateKey(referenceNow);
  return key ? `IST-${key}` : 'IST-EDITION';
}

export function buildCollectionCounts(
  articles: VerifiedCurrentAffairsArticle[],
  stats: {
    collectedRaw: number;
    rejectedDuplicates: number;
    rejectedInvalid: number;
    independentEventClusters: number;
  },
): CollectionCounts {
  let todaysNews = 0;
  let previousDayNews = 0;
  let updatedReports = 0;
  let archive = 0;
  let dateUnverified = 0;

  for (const item of articles) {
    switch (item.dateClassification) {
      case 'TODAY_NEWS':
        todaysNews += 1;
        break;
      case 'PREVIOUS_DAY_NEWS':
        previousDayNews += 1;
        break;
      case 'UPDATED_REPORT':
        updatedReports += 1;
        break;
      case 'ARCHIVE':
        archive += 1;
        break;
      case 'DATE_UNVERIFIED':
        dateUnverified += 1;
        break;
    }
  }

  return {
    collectedRaw: stats.collectedRaw,
    accepted: articles.length,
    rejectedDuplicates: stats.rejectedDuplicates,
    rejectedInvalid: stats.rejectedInvalid,
    awaitingVerification: dateUnverified,
    todaysNews,
    previousDayNews,
    updatedReports,
    archive,
    dateUnverified,
    independentEventClusters: stats.independentEventClusters,
  };
}
