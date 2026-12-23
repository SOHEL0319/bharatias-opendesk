interface ProxyRequest {
  method?: string;
}

interface ProxyResponse {
  status: (code: number) => ProxyResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
}

export type ExamNewsTag =
  | 'GS I'
  | 'GS II'
  | 'GS III'
  | 'GS IV'
  | 'Police / SI / State PSC';

export interface LiveCurrentAffairsItem {
  id: string;
  title: string;
  source: string;
  link: string;
  publishedAt: string;
  summary: string;
  tag: ExamNewsTag;
  isInternational?: boolean;
}

interface RssFeedSource {
  sourceName: string;
  url: string;
  defaultInternational?: boolean;
}

const RSS_FEEDS: RssFeedSource[] = [
  {
    sourceName: 'PIB Press Releases',
    url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3',
  },
  {
    sourceName: 'The Hindu · National',
    url: 'https://www.thehindu.com/news/national/feeder/default.rss',
  },
  {
    sourceName: 'Indian Express · Explained',
    url: 'https://indianexpress.com/section/explained/feed/',
  },
  {
    sourceName: 'Indian Express · India',
    url: 'https://indianexpress.com/section/india/feed/',
  },
  {
    sourceName: 'The Hindu · International',
    url: 'https://www.thehindu.com/news/international/feeder/default.rss',
    defaultInternational: true,
  },
];

const FEED_TIMEOUT_MS = 5000;
const MAX_HEADLINES = 15;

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

function cleanXmlText(raw: string, maxLength = 260): string {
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

function extractXmlTag(block: string, tagNames: string[]): string {
  for (const tag of tagNames) {
    const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
    const match = block.match(regex);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return '';
}

function extractAtomHref(block: string): string {
  const alternate = block.match(/<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  if (alternate?.[1]) return alternate[1].trim();
  const m = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
  return m?.[1]?.trim() ?? '';
}

function sanitizeHttpLink(rawLink: string): string {
  const cleaned = decodeXmlEntities(rawLink).trim();
  if (!cleaned) return '';
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid link
  }
  return '';
}

function classifyExamTag(title: string, summary: string): {
  tag: ExamNewsTag;
  isInternational: boolean;
} {
  const text = `${title} ${summary}`.toLowerCase();

  const isInternational =
    /\b(united nations|unsc|unesco|imf|world bank|wto|g20|g7|brics|quad|asean|sco|nato|bilateral|diplomacy|embassy|treaty|foreign minister|external affairs|ukraine|russia|china|united states|usa|indo-pacific|israel|gaza|iran|bangladesh|sri lanka|nepal|maldives|pakistan|european union|cop\d+|summit)\b/i.test(
      text,
    );

  if (
    /\b(police|dgp|ips|bns|bnss|bsa|bharatiya nyaya|cyber crime|cybercrime|cctns|forensic|narcotics|ndps|state psc|traffic|constable|encounter|arrest|investigation|fsl|jail|prison|law enforcement)\b/i.test(
      text,
    )
  ) {
    return { tag: 'Police / SI / State PSC', isInternational };
  }

  if (
    /\b(ethics|integrity|lokpal|vigilance|cvc|probity|ombudsman|compassion|moral|conflict of interest|whistleblower|ethical)\b/i.test(
      text,
    )
  ) {
    return { tag: 'GS IV', isInternational };
  }

  if (
    /\b(supreme court|high court|parliament|lok sabha|rajya sabha|cabinet|bill|ordinance|constitution|article \d+|governor|election commission|eci|panchayat|municipality|federal|treaty|diplomacy|bilateral|foreign|unsc|quad|brics|asean|imf|world bank|wto|scheme|welfare|judiciary|tribunal|writ|reservation)\b/i.test(
      text,
    )
  ) {
    return { tag: 'GS II', isInternational };
  }

  if (
    /\b(rbi|repo rate|inflation|gdp|budget|gst|tax|export|import|rupee|sebi|stock|bank|upi|digital|isro|satellite|rocket|space|quantum|ai|artificial intelligence|semiconductor|solar|renewable|climate|biodiversity|tiger|wetland|ramsar|wildlife|forest|pollution|aqi|monsoon|cyclone|agriculture|msp|defence|missile|drdo|border security)\b/i.test(
      text,
    )
  ) {
    return { tag: 'GS III', isInternational };
  }

  if (
    /\b(heritage|archaeolog|temple|inscription|unesco|festival|museum|history|freedom fighter|tribal|census|urbanization|society|women|river|glacier|earthquake|himalaya|geography|rainfall)\b/i.test(
      text,
    )
  ) {
    return { tag: 'GS I', isInternational };
  }

  return {
    tag: isInternational ? 'GS II' : 'GS III',
    isInternational,
  };
}

function normalizeDateIso(rawDate: string): string {
  const cleaned = cleanXmlText(rawDate, 80);
  if (!cleaned) return new Date().toISOString();
  const parsed = Date.parse(cleaned);
  if (!Number.isFinite(parsed)) return new Date().toISOString();
  return new Date(parsed).toISOString();
}

function createHeadlineId(source: string, title: string, link: string): string {
  const base = `${source}|${title}|${link}`.toLowerCase().replace(/[^a-z0-9]/g, '');
  let hash = 2166136261;
  for (let i = 0; i < base.length; i += 1) {
    hash ^= base.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ca_${(hash >>> 0).toString(36)}`;
}

function parseRssItems(xml: string, feed: RssFeedSource): LiveCurrentAffairsItem[] {
  const items: LiveCurrentAffairsItem[] = [];
  const itemMatches = xml.match(/<(item|entry)\b[^>]*>[\s\S]*?<\/\1>/gi) ?? [];

  for (const block of itemMatches.slice(0, 12)) {
    const rawTitle = extractXmlTag(block, ['title']);
    const title = cleanXmlText(rawTitle, 180);
    if (!title || title.length < 10) continue;

    const rawLink = extractXmlTag(block, ['link', 'guid']) || extractAtomHref(block);
    const link = sanitizeHttpLink(rawLink);
    if (!link) continue;

    const rawDesc = extractXmlTag(block, ['description', 'summary', 'content:encoded', 'content']);
    const summary = cleanXmlText(rawDesc, 260) || `${title} — Reported via ${feed.sourceName}.`;
    const rawDate = extractXmlTag(block, ['pubDate', 'published', 'updated', 'dc:date']);
    const publishedAt = normalizeDateIso(rawDate);

    const { tag, isInternational } = classifyExamTag(title, summary);

    items.push({
      id: createHeadlineId(feed.sourceName, title, link),
      title,
      source: feed.sourceName,
      link,
      publishedAt,
      summary,
      tag,
      isInternational: Boolean(feed.defaultInternational || isInternational),
    });
  }

  return items;
}

async function fetchFeedWithTimeout(feed: RssFeedSource): Promise<LiveCurrentAffairsItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);

  try {
    const response = await fetch(feed.url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'BharatIAS-OpenDesk/1.0 (UPSC Educational Aggregator)',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
    });

    if (!response.ok) {
      throw new Error(`Feed HTTP ${response.status}`);
    }

    const xml = await response.text();
    return parseRssItems(xml, feed);
  } finally {
    clearTimeout(timer);
  }
}

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 72);
}

export default async function handler(req: ProxyRequest, res: ProxyResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');

  try {
    const results = await Promise.allSettled(RSS_FEEDS.map((feed) => fetchFeedWithTimeout(feed)));

    const collected: LiveCurrentAffairsItem[] = [];
    let sourcesOkCount = 0;

    for (const r of results) {
      if (r.status === 'fulfilled' && r.value.length > 0) {
        sourcesOkCount += 1;
        collected.push(...r.value);
      }
    }

    const deduped: LiveCurrentAffairsItem[] = [];
    const seenTitleKeys = new Set<string>();
    const seenLinks = new Set<string>();

    for (const item of collected) {
      const titleKey = normalizeTitleKey(item.title);
      if (!titleKey || seenTitleKeys.has(titleKey) || seenLinks.has(item.link)) {
        continue;
      }
      seenTitleKeys.add(titleKey);
      seenLinks.add(item.link);
      deduped.push(item);
    }

    deduped.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    const topItems = deduped.slice(0, MAX_HEADLINES);

    if (topItems.length === 0) {
      res.status(503).json({
        items: [],
        fallback: true,
        fetchedAt: new Date().toISOString(),
      });
      return;
    }

    res.status(200).json({
      items: topItems,
      fallback: false,
      sourcesOkCount,
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      items: [],
      fallback: true,
      fetchedAt: new Date().toISOString(),
    });
  }
}
