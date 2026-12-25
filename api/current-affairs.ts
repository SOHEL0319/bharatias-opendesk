import type {
  CollectionCounts,
  CurrentAffairsCategory,
  CurrentAffairsSyncReport,
  DateClassification,
  ExamNewsTag,
  SourceCollectionTelemetry,
  TargetExamName,
  TimestampSourceKind,
  UpscPaperTag,
  VerifiedCurrentAffairsArticle,
} from '../src/utils/currentAffairsEngine';

// Self-contained runtime helpers (no extensionless relative runtime imports in Vercel Node ESM)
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
  'prsindia.org',
  'rbi.org.in',
  'sci.gov.in',
  'eci.gov.in',
  'thehindu.com',
  'indianexpress.com',
  'livemint.com',
  'scroll.in',
  'business-standard.com',
  'downtoearth.org.in',
  'livelaw.in',
  'barandbench.com',
  'nic.in',
  'gov.in',
];

const NON_ENGLISH_SCRIPT_RE =
  /[\u0900-\u0DFF\u0600-\u06FF\u0750-\u077F\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;
const NON_ENGLISH_HOST_RE =
  /(?:^|\.)(hindi|tamil|telugu|malayalam|bengali|marathi|gujarati|kannada|punjabi|urdu)\./i;
const NON_ENGLISH_PATH_RE =
  /\/(hi|hindi|ta|tamil|te|telugu|ml|malayalam|bn|bengali|mr|marathi|gu|gujarati|kn|kannada|pa|punjabi|ur|urdu)(?:\/|$)/i;
const LOW_VALUE_NOISE_RE =
  /\b(murder|murdered|shot dead|stabbed|chain snatch|snatcher|robbery|burglary|petty theft|arrested with ganja|bollywood|bigg boss|box office|horoscope|zodiac|astrology|celebrity|ipl\b|dream11|actress|film review|trailer launch)\b/i;
const POLICY_EXCEPTION_RE =
  /\b(supreme court|high court|parliament|lok sabha|rajya sabha|constitution bench|bill\b|statute|ncrb|sebi|rbi|pib|cabinet|ministry|policy|treaty)\b/i;
const GENERIC_SECTION_SLUGS = new Set([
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

function isStrictEnglishItem(headline: string, summary: string, rawUrl: string): boolean {
  if (NON_ENGLISH_SCRIPT_RE.test(headline) || NON_ENGLISH_SCRIPT_RE.test(summary)) return false;
  if (NON_ENGLISH_SCRIPT_RE.test(rawUrl)) return false;
  try {
    const u = new URL(rawUrl);
    if (NON_ENGLISH_HOST_RE.test(u.hostname)) return false;
    if (NON_ENGLISH_PATH_RE.test(u.pathname)) return false;
    if (u.hostname.includes('pib.gov.in')) {
      const langParam = u.searchParams.get('Lang') ?? u.searchParams.get('lang');
      if (langParam && langParam !== '1') return false;
    }
  } catch {
    return false;
  }
  return true;
}

function isDirectArticleUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' || !u.hostname || u.username || u.password) return false;
    const segments = u.pathname.split('/').filter(Boolean);
    const hasArticleQuery = ['PRID', 'RelId', 'id', 'p', 'article', 'story'].some((k) =>
      Boolean(u.searchParams.get(k)),
    );
    if (segments.length === 0 && !hasArticleQuery) return false;
    const lastSeg = (segments[segments.length - 1] ?? '').toLowerCase();
    if (!hasArticleQuery && segments.length === 1 && GENERIC_SECTION_SLUGS.has(lastSeg)) {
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

function scoreUpscPriorityAndFilterNoise(
  headline: string,
  summary: string,
  publisher: string,
): { keep: boolean; score: number } {
  const combined = `${headline} ${summary}`;
  if (LOW_VALUE_NOISE_RE.test(combined) && !POLICY_EXCEPTION_RE.test(combined)) {
    return { keep: false, score: 0 };
  }

  let score = 10;
  if (/Press Information Bureau|PRS Legislative|Reserve Bank/i.test(publisher)) score += 8;
  if (/Indian Express|The Hindu|Livemint|Scroll/i.test(publisher)) score += 4;
  if (
    /\b(parliament|bill|act|supreme court|constitution|rbi|inflation|gdp|fiscal|isro|climate|bilateral|summit|treaty|cabinet|niti|commission|defence|security|governance)\b/i.test(
      combined,
    )
  ) {
    score += 6;
  }
  return { keep: true, score };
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

function isTrustedPublisherDomain(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  return TRUSTED_PUBLISHER_HOSTS.some(
    (trusted) =>
      host === trusted ||
      host.endsWith(`.${trusted}`) ||
      host.endsWith('.gov.in') ||
      host.endsWith('.nic.in'),
  );
}

function canonicalizeArticleUrl(rawUrl: string): string {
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
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.slice(0, -1);
    }
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    return url.toString();
  } catch {
    return '';
  }
}

function parsePublisherTimestamp(raw: string | null | undefined): {
  utcIso: string | null;
  originalTimezone: string | null;
} {
  const input = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (!input) return { utcIso: null, originalTimezone: null };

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

  let normalized = input.replace(/\bIST\b/gi, '+0530');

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

  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    const [y, m, d] = normalized.split('-').map((n) => Number.parseInt(n, 10));
    const utcMs = Date.UTC(y, m - 1, d, 0, 0, 0);
    return {
      utcIso: new Date(utcMs).toISOString(),
      originalTimezone: 'Date-only (UTC midnight)',
    };
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(normalized)) {
    normalized = `${normalized}Z`;
    detectedTz = detectedTz ?? 'UTC (Unlabeled ISO)';
  }

  const parsedMs = Date.parse(normalized);
  if (!Number.isFinite(parsedMs)) return { utcIso: null, originalTimezone: null };

  const parsedYear = new Date(parsedMs).getUTCFullYear();
  if (parsedYear < 1995 || parsedYear > 2100) return { utcIso: null, originalTimezone: null };

  return {
    utcIso: new Date(parsedMs).toISOString(),
    originalTimezone: detectedTz ?? 'UTC',
  };
}

function getIstDateKey(utcDateInput: string | Date): string {
  const ms = typeof utcDateInput === 'string' ? Date.parse(utcDateInput) : utcDateInput.getTime();
  if (!Number.isFinite(ms)) return '';
  const shifted = new Date(ms + IST_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousIstDateKey(referenceNow: Date = new Date()): string {
  const todayKey = getIstDateKey(referenceNow);
  if (!todayKey) return '';
  const [y, m, d] = todayKey.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d) - 24 * 60 * 60 * 1000);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

function formatIstDateTime(utcIso: string | null | undefined): string {
  if (!utcIso) return 'Date Unverified';
  const ms = Date.parse(utcIso);
  if (!Number.isFinite(ms)) return 'Date Unverified';
  return `${new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(ms))} IST`;
}

function classifyArticleDate(input: {
  originalPublishedAt: string | null;
  lastUpdatedAt: string | null;
  collectionTimestamp: string;
  referenceNow?: Date;
  timestampConflictReason?: string | null;
}): DateClassification {
  if (input.timestampConflictReason || !input.originalPublishedAt) return 'DATE_UNVERIFIED';

  const pubMs = Date.parse(input.originalPublishedAt);
  const colMs = Date.parse(input.collectionTimestamp);
  if (!Number.isFinite(pubMs)) return 'DATE_UNVERIFIED';
  if (Number.isFinite(colMs) && pubMs - colMs > 15 * 60 * 1000) return 'DATE_UNVERIFIED';

  const refNow = input.referenceNow ?? new Date();
  const todayIst = getIstDateKey(refNow);
  const prevIst = getPreviousIstDateKey(refNow);
  const pubIst = getIstDateKey(input.originalPublishedAt);
  if (!pubIst || !todayIst) return 'DATE_UNVERIFIED';
  if (pubIst === todayIst) return 'TODAY_NEWS';

  if (input.lastUpdatedAt) {
    const updMs = Date.parse(input.lastUpdatedAt);
    if (Number.isFinite(updMs) && updMs - pubMs >= 15 * 60 * 1000 && getIstDateKey(input.lastUpdatedAt) === todayIst) {
      return 'UPDATED_REPORT';
    }
  }
  if (pubIst === prevIst) return 'PREVIOUS_DAY_NEWS';
  return 'ARCHIVE';
}

function detectTimestampConflict(params: {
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
      if (diffHours > 6 && getIstDateKey(rssPublishedAt) !== getIstDateKey(pagePublishedAt)) {
        return `Conflicting dates: RSS feed reports ${formatIstDateTime(rssPublishedAt)} while publisher page metadata reports ${formatIstDateTime(pagePublishedAt)}.`;
      }
    }
  }
  return null;
}

function classifyCategories(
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
    { cat: 'Judiciary and Legal Affairs', pattern: /\b(supreme court|high court|cji|chief justice|constitution bench|writ|bail|bnss|bns|bsa|tribunal|legal|verdict|judg[e]?ment|contempt|arbitration|law commission|bar council|livelaw|collegium)\b/i },
    { cat: 'Indian Polity and Constitution', pattern: /\b(parliament|lok sabha|rajya sabha|constitution|article \d+|amendment|bill|ordinance|speaker|governor|election commission|eci|federalism|delimitation|panchayat|municipality|anti-defection|fundamental right|citizenship|president of india)\b/i },
    { cat: 'International Relations', pattern: /\b(united nations|unsc|unesco|imf|world bank|wto|g20|g7|brics|quad|asean|sco|nato|bilateral|diplomacy|embassy|treaty|foreign minister|external affairs|indo-pacific|ukraine|russia|china|united states|usa|israel|gaza|iran|bangladesh|sri lanka|nepal|maldives|pakistan|european union|summit|visa|tariffs|geopolitic)\b/i },
    { cat: 'Economy and Banking', pattern: /\b(rbi|repo rate|monetary policy|mpc|inflation|cpi|wpi|gdp|fiscal|budget|gst|tax|sebi|banking|nbfc|npa|rupee|forex|export|import|trade deficit|upi|fdi|credit|bond|treasury|msme|finance commission|stock market)\b/i },
    { cat: 'Environment and Ecology', pattern: /\b(climate|biodiversity|wildlife|tiger|elephant|wetland|ramsar|mangrove|forest|pollution|aqi|air quality|smog|caqm|cpcb|ncap|stubble|emissions|carbon|cop\d+|glacier|conservation|national park|biosphere|ecology|plastic|green hydrogen|heatwave|monsoon|cyclone|flood)\b/i },
    { cat: 'Science and Technology', pattern: /\b(isro|satellite|rocket|space|quantum|artificial intelligence|\bai\b|semiconductor|chip|biotech|genome|crispr|vaccine|cyber|digital public infrastructure|navic|nuclear|fusion|robot|supercomputer|deep tech|5g|6g)\b/i },
    { cat: 'Defence and Internal Security', pattern: /\b(defence|defense|missile|drdo|army|navy|air force|iac|submarine|border security|bsf|crpf|insurgency|naxal|maoist|terrorism|uapa|nia|cybercrime|cyber crime|narcotics|ndps|police|ips|espionage|coastal security|ceasefire)\b/i },
    { cat: 'Governance and Public Administration', pattern: /\b(cabinet|niti aayog|e-governance|cpgrams|aadhaar|digilocker|civil service|district magistrate|collector|municipal|urban local body|transparency|rti|audit|cag|lokpal|vigilance|administrative|public service|mission karmayogi)\b/i },
    { cat: 'Social Justice', pattern: /\b(women|gender|tribal|scheduled tribe|scheduled caste|obc|minority|disability|divyang|child rights|posh|trafficking|reservation|social welfare|elderly|pension|manual scavenging|poverty|inequality)\b/i },
    { cat: 'Education and Health Policy', pattern: /\b(nep 2020|education|university|ugc|ncert|iit|school|literacy|ayushman bharat|health|icmr|disease|malnutrition|maternal|tuberculosis|who|hospital|medical college|nmc|mental health|nutrition)\b/i },
    { cat: 'Agriculture and Rural Development', pattern: /\b(agriculture|farmer|msp|kharif|rabi|irrigation|mgnrega|panchayati raj|rural|crop|fertilizer|soil|millet|dairy|fisheries|e-nam|fci|foodgrain|horticulture|pm-kisan)\b/i },
    { cat: 'Infrastructure', pattern: /\b(highway|expressway|railway|vande bharat|metro|airport|port|sagarmala|gati shakti|bharatmala|smart city|power grid|transmission|dam|canal|telecom|broadband|logistics)\b/i },
    { cat: 'Reports and Indices', pattern: /\b(index|ranking|report released|survey|census|nfhs|plfs|gdp forecast|outlook|global hunger|human development|cpi index|world economic forum|ncrb report|aser)\b/i },
    { cat: 'Important Appointments', pattern: /\b(appointed as|takes charge as|sworn in as|named new|chairperson of|chief of|governor of|judge of|director general|chief election commissioner|cag appointed|cabinet secretary)\b/i },
    { cat: 'Awards and Honours', pattern: /\b(nobel prize|bharat ratna|padma|jnanpith|sahitya akademi|booker|oscar|grammy|rashtriya vigyan|gallantry|chakra|awarded|felicitated|honoured)\b/i },
    { cat: 'Sports and Miscellaneous', pattern: /\b(olympic|paralympic|asian games|commonwealth|chess|world cup|cricket|badminton|athletics|chess olympiad|medal|championship|fifa)\b/i },
    { cat: 'National Affairs', pattern: /\b(union cabinet|ministry|pib|state government|national|chief minister|prime minister|parliamentary|india)\b/i },
  ];
  for (const rule of rules) {
    if (rule.pattern.test(text)) matched.push(rule.cat);
  }
  const isInternational = defaultInternational || matched.includes('International Relations');
  if (matched.length === 0) matched.push(isInternational ? 'International Relations' : 'National Affairs');
  const unique = Array.from(new Set(matched)).slice(0, 3);
  return { primaryCategory: unique[0], categories: unique, isInternational };
}

function classifyExamRelevance(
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

  const hasLawOrPolicing = /\b(police|dgp|ips|bns|bnss|bsa|cyber crime|cybercrime|cctns|forensic|narcotics|ndps|investigation|arrest|law enforcement|traffic|border security|uapa|nia|criminal justice|constable|jail|prison)\b/i.test(text);
  const hasConstitutionalRights = /\b(supreme court|high court|fundamental right|article 21|article 14|article 19|constitution bench|habeas corpus|citizenship|election commission)\b/i.test(text);
  const hasEthics = /\b(ethics|integrity|lokpal|vigilance|cvc|probity|ombudsman|conflict of interest|whistleblower|compassion|social audit)\b/i.test(text);
  const hasBankingFinance = /\b(rbi|repo rate|monetary policy|mpc|inflation|sebi|bank|nbfc|npa|upi|forex|fiscal|budget|gst|fdi|gdp)\b/i.test(text);

  if (categories.includes('Judiciary and Legal Affairs') || categories.includes('Indian Polity and Constitution') || categories.includes('International Relations') || categories.includes('Governance and Public Administration') || categories.includes('Social Justice') || categories.includes('Education and Health Policy')) {
    upscPapers.add('GS II');
    upscPapers.add('Prelims');
  }
  if (categories.includes('Economy and Banking') || categories.includes('Environment and Ecology') || categories.includes('Science and Technology') || categories.includes('Defence and Internal Security') || categories.includes('Agriculture and Rural Development') || categories.includes('Infrastructure')) {
    upscPapers.add('GS III');
    upscPapers.add('Prelims');
  }
  if (/\b(heritage|history|archaeolog|unesco|culture|festival|freedom fighter|tribal|women|urbanization|society|river|glacier|earthquake|himalaya|monsoon|geography)\b/i.test(text)) {
    upscPapers.add('GS I');
    upscPapers.add('Prelims');
  }
  if (hasEthics) {
    upscPapers.add('GS IV');
    upscPapers.add('Essay');
  }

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
      targetExams.add('SI');
      targetExams.add('DSP');
    }
    if (hasBankingFinance) targetExams.add('Banking & SSC');
  }

  if (upscPapers.size === 0) upscPapers.add('Prelims');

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

  return { targetExams: Array.from(targetExams), upscPapers: Array.from(upscPapers), legacyTag };
}

function extractHeadlineTokens(headline: string): string[] {
  return headline
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

function computeTokenSimilarity(aTokens: string[], bTokens: string[]): number {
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

function detectSyndicationHint(
  title: string,
  summary: string,
  creatorOrSource?: string,
): { isSyndicated: boolean; syndicationAgency: string | null } {
  const wireMatch = /\b(PTI|ANI|IANS|Reuters|AFP|AP|Bloomberg)\b/.exec(`${title} ${summary} ${creatorOrSource ?? ''}`);
  return wireMatch ? { isSyndicated: true, syndicationAgency: wireMatch[1].toUpperCase() } : { isSyndicated: false, syndicationAgency: null };
}

function deduplicateAndClusterArticles(candidates: VerifiedCurrentAffairsArticle[]): {
  articles: VerifiedCurrentAffairsArticle[];
  rejectedDuplicatesCount: number;
  independentEventClustersCount: number;
} {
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
    const candTokens = extractHeadlineTokens(candidate.headline);
    const candFp = candTokens.slice(0, 14).join(' ');
    const candBodyTokens = extractHeadlineTokens(`${candidate.headline} ${candidate.summary}`);
    let mergedIntoExisting = false;

    for (let i = 0; i < kept.length; i += 1) {
      const existing = kept[i];
      const existingFp = keptTokens[i].slice(0, 14).join(' ');
      const titleSim = existingFp && candFp && existingFp === candFp ? 1 : computeTokenSimilarity(candTokens, keptTokens[i]);
      const contentSim = computeTokenSimilarity(candBodyTokens, extractHeadlineTokens(`${existing.headline} ${existing.summary}`));
      const samePublisher = existing.publisher.toLowerCase() === candidate.publisher.toLowerCase();
      const bothSyndicatedSameAgency =
        Boolean(candidate.sourceMetadata.syndicationAgency) &&
        candidate.sourceMetadata.syndicationAgency === existing.sourceMetadata.syndicationAgency;

      if (titleSim >= 0.72 || contentSim >= 0.74 || (samePublisher && titleSim >= 0.55) || (bothSyndicatedSameAgency && titleSim >= 0.45)) {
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

    if (mergedIntoExisting) continue;
    seenIds.add(candidate.id);
    seenCanonicalUrls.add(canonUrl);
    kept.push(candidate);
    keptTokens.push(candTokens);
  }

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
      if (sim >= 0.28 || (sharesCategory && (combinedSim >= 0.22 || sharedCombinedTokens.length >= 3))) {
        const sharedWords = Array.from(new Set(sharedCombinedTokens)).slice(0, 3);
        const topic = sharedWords.length > 0 ? sharedWords.join(' · ') : a.primaryCategory;
        const clusterId = a.duplicateRelationship?.clusterId ?? `evt_${a.id}`;
        clusterSet.add(clusterId);
        a.duplicateRelationship = {
          clusterId,
          eventTopic: topic,
          mergedDuplicateCount: a.duplicateRelationship?.mergedDuplicateCount ?? 0,
          mergedSources: a.duplicateRelationship?.mergedSources ?? [],
          relatedCoverageIds: Array.from(new Set([...(a.duplicateRelationship?.relatedCoverageIds ?? []), b.id])),
          relatedPublishers: Array.from(new Set([...(a.duplicateRelationship?.relatedPublishers ?? []), b.publisher])),
        };
        b.duplicateRelationship = {
          clusterId,
          eventTopic: topic,
          mergedDuplicateCount: b.duplicateRelationship?.mergedDuplicateCount ?? 0,
          mergedSources: b.duplicateRelationship?.mergedSources ?? [],
          relatedCoverageIds: Array.from(new Set([...(b.duplicateRelationship?.relatedCoverageIds ?? []), a.id])),
          relatedPublishers: Array.from(new Set([...(b.duplicateRelationship?.relatedPublishers ?? []), a.publisher])),
        };
      }
    }
  }

  return { articles: kept, rejectedDuplicatesCount, independentEventClustersCount: clusterSet.size };
}

function createDeterministicArticleId(publisher: string, canonicalUrl: string, headline: string): string {
  const base = `${publisher}|${canonicalUrl}|${headline.slice(0, 80)}`.toLowerCase().replace(/[^a-z0-9]/g, '');
  let hash = 2166136261;
  for (let i = 0; i < base.length; i += 1) {
    hash ^= base.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ca_${(hash >>> 0).toString(36)}`;
}

function buildEditionNumber(referenceNow: Date = new Date()): string {
  const key = getIstDateKey(referenceNow);
  return key ? `IST-${key}` : 'IST-EDITION';
}

function buildCollectionCounts(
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
    if (item.dateClassification === 'TODAY_NEWS') todaysNews += 1;
    else if (item.dateClassification === 'PREVIOUS_DAY_NEWS') previousDayNews += 1;
    else if (item.dateClassification === 'UPDATED_REPORT') updatedReports += 1;
    else if (item.dateClassification === 'ARCHIVE') archive += 1;
    else dateUnverified += 1;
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
    sourceName: 'PIB Press Releases (English)',
    publisher: 'Press Information Bureau (GoI)',
    url: 'https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3',
  },
  {
    sourceName: 'PRS Legislative Research',
    publisher: 'PRS India',
    url: 'https://prsindia.org/rss',
  },
  {
    sourceName: 'RBI Press Releases',
    publisher: 'Reserve Bank of India',
    url: 'https://www.rbi.org.in/pressreleases_rss.xml',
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
    sourceName: 'Mint · Top News',
    publisher: 'Livemint',
    url: 'https://www.livemint.com/rss/news',
  },
  {
    sourceName: 'The Hindu · Economy',
    publisher: 'The Hindu',
    url: 'https://www.thehindu.com/business/Economy/feeder/default.rss',
  },
  {
    sourceName: 'The Hindu · Environment',
    publisher: 'The Hindu',
    url: 'https://www.thehindu.com/sci-tech/energy-and-environment/feeder/default.rss',
  },
  {
    sourceName: 'The Hindu · Science & Tech',
    publisher: 'The Hindu',
    url: 'https://www.thehindu.com/sci-tech/feeder/default.rss',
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
    sourceName: 'Scroll.in · India & Policy',
    publisher: 'Scroll.in',
    url: 'https://scroll.in/feed',
  },
];

const FEED_TIMEOUT_MS = 6500;
const METADATA_PROBE_TIMEOUT_MS = 1800;
const MAX_RETURNED_ARTICLES = 36;
const MAX_AUTO_METADATA_PROBES = 2;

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
    const headline = cleanXmlText(rawTitle, 220);

    const { value: rawLinkTag } = extractXmlTag(block, ['link']);
    const rawLink = rawLinkTag || extractAtomHref(block) || extractGuidPermalink(block);
    const canonicalUrl = canonicalizeArticleUrl(decodeXmlEntities(rawLink));
    if (!canonicalUrl || !isDirectArticleUrl(canonicalUrl)) {
      rejectedInvalid += 1;
      continue;
    }

    const { value: rawDesc } = extractXmlTag(block, ['description', 'summary', 'content:encoded', 'content']);
    const summary =
      cleanXmlText(rawDesc, 320) ||
      `Summary excerpt unavailable in ${feed.publisher} feed. Open the verified article directly to read details.`;

    if (!headline || headline.length < 10 || !isStrictEnglishItem(headline, summary, canonicalUrl)) {
      rejectedInvalid += 1;
      continue;
    }

    const qualityCheck = scoreUpscPriorityAndFilterNoise(headline, summary, feed.publisher);
    if (!qualityCheck.keep) {
      rejectedInvalid += 1;
      continue;
    }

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
      articleUrl: canonicalUrl,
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
      let currentUrl = feed.url;
      let response: Response | null = null;
      for (let hop = 0; hop < 3; hop += 1) {
        response = await fetch(currentUrl, {
          method: 'GET',
          signal: controller.signal,
          redirect: 'manual',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
            'Accept-Language': 'en-IN,en;q=0.9',
          },
        });
        if (response.status >= 300 && response.status < 400) {
          const loc = response.headers.get('location');
          if (!loc) break;
          const resolved = new URL(loc, currentUrl);
          if (resolved.protocol === 'http:') resolved.protocol = 'https:';
          const safeNext = isSafeVerificationUrl(resolved.toString());
          if (!safeNext) {
            throw new Error('Blocked unsafe feed redirect');
          }
          currentUrl = safeNext.toString();
          continue;
        }
        break;
      }

      if (!response) {
        throw new Error('Empty upstream response');
      }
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
          ...(batch.articles.length === 0 ? { error: '0 valid English items in XML feed' } : {}),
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
      // Retry only on fast transient failures so total execution never threatens Vercel's 10s limit
      if (attempt === 0 && Date.now() - startedAt < 2000) {
        await new Promise((r) => setTimeout(r, 200));
        continue;
      }
      break;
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
    const settledRuns = await Promise.allSettled(
      RSS_FEEDS.map((feed) => fetchSingleFeedWithRetry(feed, collectionTimestamp)),
    );

    const successfulSources: SourceCollectionTelemetry[] = [];
    const failedSources: SourceCollectionTelemetry[] = [];
    const rawArticles: VerifiedCurrentAffairsArticle[] = [];
    let rejectedInvalid = 0;

    settledRuns.forEach((outcome, idx) => {
      if (outcome.status === 'fulfilled') {
        const run = outcome.value;
        rejectedInvalid += run.batch.rejectedInvalid;
        if (run.telemetry.ok) {
          successfulSources.push(run.telemetry);
          rawArticles.push(...run.batch.articles);
        } else {
          failedSources.push(run.telemetry);
        }
      } else {
        const src = RSS_FEEDS[idx];
        failedSources.push({
          sourceName: src.sourceName,
          publisher: src.publisher,
          ok: false,
          itemsParsed: 0,
          latencyMs: 0,
          error: outcome.reason instanceof Error ? outcome.reason.message : 'Feed promise rejected',
        });
      }
    });

    const { articles: deduped, rejectedDuplicatesCount, independentEventClustersCount } =
      deduplicateAndClusterArticles(rawArticles);

    // Sort dated items newest-first by IST calendar day, prioritizing higher UPSC relevance score within the same day
    deduped.sort((a, b) => {
      const aDay = a.originalPublishedAt ? (getIstDateKey(a.originalPublishedAt) ?? '') : '';
      const bDay = b.originalPublishedAt ? (getIstDateKey(b.originalPublishedAt) ?? '') : '';
      if (aDay !== bDay) {
        if (!aDay) return 1;
        if (!bDay) return -1;
        return bDay.localeCompare(aDay);
      }
      const aScore = scoreUpscPriorityAndFilterNoise(a.headline, a.summary, a.publisher).score;
      const bScore = scoreUpscPriorityAndFilterNoise(b.headline, b.summary, b.publisher).score;
      if (aScore !== bScore) return bScore - aScore;
      const aMs = a.originalPublishedAt ? Date.parse(a.originalPublishedAt) : 0;
      const bMs = b.originalPublishedAt ? Date.parse(b.originalPublishedAt) : 0;
      return bMs - aMs;
    });

    const selected = deduped.slice(0, MAX_RETURNED_ARTICLES);

    // Cross-check up to 4 unverified-date or top articles against publisher page <head> metadata
    const probeTargets = selected
      .filter((a) => !a.originalPublishedAt || a.dateClassification === 'TODAY_NEWS')
      .slice(0, MAX_AUTO_METADATA_PROBES);

    await Promise.allSettled(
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
      console.error('[current-affairs] All RSS feeds returned 0 valid articles:', failedSources);
      res.status(503).json({
        items: [],
        fallback: true,
        fetchedAt: collectionTimestamp,
        diagnostic: `0 valid articles collected across ${RSS_FEEDS.length} feeds (${failedSources.length} failed).`,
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
  } catch (err) {
    console.error('[current-affairs] Unhandled collector error:', err);
    res.status(503).json({
      items: [],
      fallback: true,
      fetchedAt: collectionTimestamp,
      diagnostic: err instanceof Error ? err.message : 'Unhandled collector failure',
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
