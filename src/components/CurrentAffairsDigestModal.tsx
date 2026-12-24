import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  CheckCircle2,
  Compass,
  ExternalLink,
  Loader2,
  Newspaper,
  RefreshCw,
  Scale,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {
  CurrentAffairsBrief,
  CurrentAffairsTag,
  getDailyCurrentAffairsDigest,
} from '../data/dailyCurrentAffairs';
import { generateGeminiText } from '../services/geminiFreeTier';
import { isBookmarked, toggleBookmark } from '../utils/bookmarksStore';
import { sanitizeHttpsUrl } from '../utils/security';
import { recordStudyActivity } from '../utils/studyStreak';

export interface CurrentAffairsDigestModalProps {
  open: boolean;
  levelNumber: number;
  uid?: string | null;
  aspirantRollId: string;
  highlightHeadlineId?: string | null;
  darkMode?: boolean;
  onClose: () => void;
}

type ModalTab = 'live' | 'curated';

type LiveFilterChip =
  | 'All'
  | 'GS II · Polity'
  | 'GS III · Economy/Sci'
  | 'Police / SI / State PSC'
  | 'International';

interface LiveHeadlineItem {
  id: string;
  title: string;
  source: string;
  link: string;
  publishedAt: string;
  summary: string;
  tag: CurrentAffairsTag;
  isInternational?: boolean;
}

interface AiExamAngleBreakdown {
  whyInNews: string;
  prelimsFact: string;
  mainsInterviewAngle: string;
  sourceLabel: string;
}

const LIVE_FILTER_CHIPS: LiveFilterChip[] = [
  'All',
  'GS II · Polity',
  'GS III · Economy/Sci',
  'Police / SI / State PSC',
  'International',
];

const CURATED_FILTER_TAGS: Array<'All' | CurrentAffairsTag> = [
  'All',
  'GS I',
  'GS II',
  'GS III',
  'GS IV',
  'Police / SI / State PSC',
];

function isHeadlineInternational(title: string, summary: string, flagged?: boolean): boolean {
  if (flagged) return true;
  return /\b(un|unsc|imf|world bank|wto|g20|brics|quad|asean|sco|bilateral|diplomacy|treaty|foreign|china|usa|russia|ukraine|israel|gaza|bangladesh|sri lanka|nepal|maldives|indo-pacific|summit)\b/i.test(
    `${title} ${summary}`,
  );
}

function matchesLiveFilter(item: LiveHeadlineItem, filter: LiveFilterChip): boolean {
  if (filter === 'All') return true;
  if (filter === 'GS II · Polity') return item.tag === 'GS II';
  if (filter === 'GS III · Economy/Sci') return item.tag === 'GS III';
  if (filter === 'Police / SI / State PSC') return item.tag === 'Police / SI / State PSC';
  return isHeadlineInternational(item.title, item.summary, item.isInternational);
}

function mapCuratedToHeadlineItem(brief: CurrentAffairsBrief): LiveHeadlineItem {
  return {
    id: `curated_${brief.id}`,
    title: brief.headline,
    source: brief.sourcePortal,
    link: '',
    publishedAt: new Date().toISOString(),
    summary: brief.summary,
    tag: brief.tag,
    isInternational: isHeadlineInternational(brief.headline, brief.summary),
  };
}

function formatUpdatedClock(isoOrDate: string | null): string {
  if (!isoOrDate) return 'Just now';
  const parsed = Date.parse(isoOrDate);
  if (!Number.isFinite(parsed)) return 'Just now';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(parsed));
}

function parseAiAngleJson(rawText: string, modelLabel: string): AiExamAngleBreakdown {
  const cleaned = rawText
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned) as Partial<{
    whyInNews: string;
    prelimsFact: string;
    mainsInterviewAngle: string;
  }>;

  if (!parsed.whyInNews || !parsed.prelimsFact || !parsed.mainsInterviewAngle) {
    throw new Error('Incomplete exam angle fields');
  }

  return {
    whyInNews: String(parsed.whyInNews).trim(),
    prelimsFact: String(parsed.prelimsFact).trim(),
    mainsInterviewAngle: String(parsed.mainsInterviewAngle).trim(),
    sourceLabel: `Live AI Mentor (${modelLabel})`,
  };
}

function buildOfflineExamAngle(headline: LiveHeadlineItem): AiExamAngleBreakdown {
  return {
    whyInNews: `${headline.source} flagged this under ${headline.tag}: ${headline.title}.`,
    prelimsFact: `Map statutory provisions, nodal ministry, constitutional articles, or institutional indices associated with "${headline.title.slice(0, 72)}".`,
    mainsInterviewAngle: `Frame this under ${headline.tag} governance balance: statutory mandate, execution capacity at district level, and ethical accountability.`,
    sourceLabel: 'Deterministic Exam Rubric (AI Proxy Offline)',
  };
}

function getTagBadgeClasses(tag: CurrentAffairsTag): string {
  switch (tag) {
    case 'GS II':
      return 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300';
    case 'GS III':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300';
    case 'Police / SI / State PSC':
      return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300';
    case 'GS I':
      return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300';
    case 'GS IV':
      return 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-300';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function CurrentAffairsDigestModal({
  open,
  levelNumber,
  uid = null,
  aspirantRollId,
  highlightHeadlineId = null,
  darkMode = false,
  onClose,
}: CurrentAffairsDigestModalProps) {
  const [modalTab, setModalTab] = useState<ModalTab>('live');
  const [liveFilter, setLiveFilter] = useState<LiveFilterChip>('All');
  const [curatedTag, setCuratedTag] = useState<'All' | CurrentAffairsTag>('All');
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});

  const [liveItems, setLiveItems] = useState<LiveHeadlineItem[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);
  const [isFallbackMode, setIsFallbackMode] = useState(false);
  const [lastUpdatedIso, setLastUpdatedIso] = useState<string | null>(null);

  const [aiAngles, setAiAngles] = useState<Record<string, AiExamAngleBreakdown>>({});
  const [loadingAiId, setLoadingAiId] = useState<string | null>(null);
  const [bookmarkTick, setBookmarkTick] = useState(0);
  const bookmarkScope = uid || aspirantRollId || 'local';

  const digest = useMemo(
    () => getDailyCurrentAffairsDigest(levelNumber),
    [levelNumber],
  );

  const fallbackCuratedItems = useMemo(
    () => digest.briefs.map(mapCuratedToHeadlineItem),
    [digest.briefs],
  );

  const fetchLiveHeadlines = useCallback(async () => {
    setLoadingLive(true);
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7000);
      try {
        const res = await fetch('/api/current-affairs', {
          method: 'GET',
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('Live RSS proxy unavailable');
        }
        const data = (await res.json()) as {
          items?: LiveHeadlineItem[];
          fallback?: boolean;
          fetchedAt?: string;
        };
        if (data.fallback || !Array.isArray(data.items) || data.items.length === 0) {
          throw new Error('No live RSS items available');
        }
        setLiveItems(data.items);
        setIsFallbackMode(false);
        setLastUpdatedIso(data.fetchedAt ?? new Date().toISOString());
      } finally {
        window.clearTimeout(timeout);
      }
    } catch {
      setLiveItems([]);
      setIsFallbackMode(true);
      setLastUpdatedIso(new Date().toISOString());
    } finally {
      setLoadingLive(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setModalTab('live');
    recordStudyActivity(uid || aspirantRollId || 'local', 'current_affairs');
    void fetchLiveHeadlines();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, uid, aspirantRollId, onClose, fetchLiveHeadlines]);

  useEffect(() => {
    if (!open || !highlightHeadlineId || modalTab !== 'live') return;
    const timer = window.setTimeout(() => {
      const targetEl = document.getElementById(`ca-item-${highlightHeadlineId}`);
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, highlightHeadlineId, modalTab, liveItems.length]);

  const handleGetExamAngle = async (item: LiveHeadlineItem) => {
    if (aiAngles[item.id] || loadingAiId === item.id) return;
    setLoadingAiId(item.id);
    const prompt = [
      'You are an authoritative UPSC Civil Services & State PSC academic mentor.',
      `Headline (${item.tag} · ${item.source}): "${item.title}"`,
      `Summary: "${item.summary}"`,
      'Return strictly valid JSON with exactly these three concise string keys (max 35 words each, English only):',
      '{"whyInNews": "...", "prelimsFact": "...", "mainsInterviewAngle": "..."}',
    ].join('\n');

    try {
      const res = await generateGeminiText(prompt, { jsonResponse: true });
      const parsed = parseAiAngleJson(res.text, res.model);
      setAiAngles((prev) => ({ ...prev, [item.id]: parsed }));
    } catch {
      const offline = buildOfflineExamAngle(item);
      setAiAngles((prev) => ({ ...prev, [item.id]: offline }));
    } finally {
      setLoadingAiId(null);
    }
  };

  if (!open || typeof document === 'undefined') return null;

  const activeHeadlinePool = isFallbackMode ? fallbackCuratedItems : liveItems;
  const filteredLiveItems = activeHeadlinePool.filter((item) =>
    matchesLiveFilter(item, liveFilter),
  );

  const filteredBriefs =
    curatedTag === 'All'
      ? digest.briefs
      : digest.briefs.filter((b) => b.tag === curatedTag);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Daily Current Affairs and Live Headlines"
      className={`fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden transition-colors ${
        darkMode
          ? 'dark bg-slate-950 text-slate-100'
          : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="modal-fade-slide-in flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Executive PW-Style Top Header */}
        <header className="sticky top-0 z-10 shrink-0 border-b border-slate-200/80 bg-white/95 px-4 py-3.5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {!isFallbackMode ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                      <span className="live-beacon h-2 w-2 rounded-full bg-emerald-500" />
                      <span>LIVE FEED</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                      <WifiOff className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                      <span>Offline Curated</span>
                    </span>
                  )}
                  <span className="font-mono-code text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {digest.editionLabel} · Updated {formatUpdatedClock(lastUpdatedIso)}
                  </span>
                </div>
                <h2 className="mt-1 truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                  Daily Current Affairs
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Daily Current Affairs"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 lg:hidden"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* Right Controls: Segmented Toggle + Refresh + Desktop Close */}
            <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
              <div
                role="tablist"
                aria-label="Current Affairs View Mode"
                className="inline-flex rounded-xl border border-slate-200/80 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={modalTab === 'live'}
                  onClick={() => setModalTab('live')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    modalTab === 'live'
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      modalTab === 'live' ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  <span>Live Headlines</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={modalTab === 'curated'}
                  onClick={() => setModalTab('curated')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    modalTab === 'curated'
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Newspaper className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Editorial Briefs &amp; 3Q Check</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {modalTab === 'live' && (
                  <button
                    type="button"
                    onClick={() => void fetchLiveHeadlines()}
                    disabled={loadingLive}
                    aria-label="Refresh live current affairs headlines"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 ${
                        loadingLive ? 'animate-spin' : ''
                      }`}
                      strokeWidth={1.75}
                    />
                    <span>{loadingLive ? 'Refreshing…' : 'Refresh'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Daily Current Affairs"
                  className="hidden h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 lg:inline-flex"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Executive Newsroom Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
          <div className="mx-auto w-full max-w-6xl space-y-5 pb-10">
            {modalTab === 'live' ? (
              <>
                {/* Horizontally Scrollable Category Filter Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="tablist"
                    aria-label="Filter live headlines by exam category"
                    className="flex w-full items-center gap-2 overflow-x-auto pb-1 lg:w-auto lg:pb-0"
                  >
                    {LIVE_FILTER_CHIPS.map((chip) => {
                      const active = liveFilter === chip;
                      return (
                        <button
                          key={chip}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setLiveFilter(chip)}
                          className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                            active
                              ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500'
                          }`}
                        >
                          {chip}
                        </button>
                      );
                    })}
                  </div>

                  <span className="font-mono-code text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {isFallbackMode
                      ? 'Showing offline curated digest'
                      : 'Sources: PIB · The Hindu · Indian Express'}
                  </span>
                </div>

                {/* Live Headlines 2-Column Executive Card Grid */}
                {loadingLive && activeHeadlinePool.length === 0 ? (
                  <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-10 text-sm text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                    <span>Fetching live PIB, The Hindu &amp; Indian Express headlines…</span>
                  </div>
                ) : filteredLiveItems.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    No headlines matched <strong>{liveFilter}</strong> in this cycle. Switch to{' '}
                    <strong>All</strong> or click <strong>Refresh</strong>.
                  </div>
                ) : (
                  <div
                    key={`${lastUpdatedIso ?? 'init'}-${liveFilter}`}
                    className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2"
                  >
                    {filteredLiveItems.map((item, idx) => {
                      const safeHref = item.link ? sanitizeHttpsUrl(item.link) : null;
                      const angle = aiAngles[item.id];
                      const isLoadingAi = loadingAiId === item.id;
                      const isHighlighted = Boolean(
                        highlightHeadlineId && highlightHeadlineId === item.id,
                      );
                      const saved = isBookmarked(bookmarkScope, `headline_${item.id}`);

                      return (
                        <article
                          id={`ca-item-${item.id}`}
                          key={item.id}
                          style={{ animationDelay: `${Math.min(idx, 12) * 35}ms` }}
                          className={`card-cascade-in flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-xs transition-all hover:border-indigo-200 hover:shadow-md dark:bg-slate-900 dark:hover:border-indigo-500/40 ${
                            isHighlighted
                              ? 'border-indigo-500 ring-2 ring-indigo-500/30 dark:border-indigo-400'
                              : 'border-slate-200/80 dark:border-slate-800'
                          }`}
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase ${getTagBadgeClasses(
                                    item.tag,
                                  )}`}
                                >
                                  {item.tag}
                                </span>
                                {isHeadlineInternational(
                                  item.title,
                                  item.summary,
                                  item.isInternational,
                                ) && (
                                  <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                                    International
                                  </span>
                                )}
                              </div>

                              <span className="font-mono-code text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                {item.source} · {formatUpdatedClock(item.publishedAt)}
                              </span>
                            </div>

                            <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900 dark:text-white sm:text-lg">
                              {safeHref ? (
                                <a
                                  href={safeHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-start gap-1.5 transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                                >
                                  <span>{item.title}</span>
                                  <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} />
                                </a>
                              ) : (
                                item.title
                              )}
                            </h3>

                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                              {item.summary}
                            </p>

                            {angle && (
                              <div className="mt-3.5 space-y-2 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs leading-relaxed dark:border-slate-700/70 dark:bg-slate-800/60">
                                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                  {angle.sourceLabel}
                                </p>
                                <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                                  <li>
                                    <strong className="text-slate-900 dark:text-white">• Why in News:</strong>{' '}
                                    {angle.whyInNews}
                                  </li>
                                  <li>
                                    <strong className="text-emerald-700 dark:text-emerald-300">• Prelims Fact:</strong>{' '}
                                    {angle.prelimsFact}
                                  </li>
                                  <li>
                                    <strong className="text-indigo-700 dark:text-indigo-300">• Mains / Interview Angle:</strong>{' '}
                                    {angle.mainsInterviewAngle}
                                  </li>
                                </ul>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => void handleGetExamAngle(item)}
                              disabled={isLoadingAi}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-60"
                            >
                              {isLoadingAi ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                              ) : (
                                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                              )}
                              <span>
                                {isLoadingAi
                                  ? 'Analyzing…'
                                  : angle
                                    ? 'Exam Angle Ready ✓'
                                    : 'Exam Angle (AI)'}
                              </span>
                            </button>

                            {safeHref && (
                              <a
                                href={safeHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                              >
                                <span>Read Source</span>
                                <ExternalLink className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                              </a>
                            )}

                            <button
                              type="button"
                              data-bt={bookmarkTick}
                              onClick={() => {
                                toggleBookmark(bookmarkScope, {
                                  id: `headline_${item.id}`,
                                  kind: 'headline',
                                  title: item.title,
                                  subtitle: `${item.source} · ${item.tag}`,
                                  detail: item.summary,
                                  tag: item.tag,
                                  link: item.link,
                                });
                                setBookmarkTick((t) => t + 1);
                              }}
                              aria-pressed={saved}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition active:scale-[0.98] sm:ml-auto ${
                                saved
                                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              <Bookmark className="h-3.5 w-3.5" strokeWidth={1.75} />
                              <span>{saved ? 'Saved' : 'Bookmark'}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Curated Editorial Category Filter Chips */}
                <div
                  role="tablist"
                  aria-label="Filter curated current affairs by paper or service"
                  className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0"
                >
                  {CURATED_FILTER_TAGS.map((tag) => {
                    const active = curatedTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCuratedTag(tag)}
                        className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                {/* Brief Cards */}
                {filteredBriefs.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    No briefs match the selected filter today. Switch to <strong>All</strong> to view all{' '}
                    {digest.briefs.length} curated editorials.
                  </div>
                ) : (
                  <div key={curatedTag} className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
                    {filteredBriefs.map((brief, idx) => (
                      <article
                        key={brief.id}
                        style={{ animationDelay: `${Math.min(idx, 12) * 35}ms` }}
                        className="card-cascade-in flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-indigo-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase ${getTagBadgeClasses(
                                brief.tag,
                              )}`}
                            >
                              {brief.tag}
                            </span>
                            <span className="font-mono-code text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              Source: {brief.sourcePortal}
                            </span>
                          </div>

                          <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900 dark:text-white sm:text-lg">
                            {brief.headline}
                          </h3>

                          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                            {brief.summary}
                          </p>
                        </div>

                        <div className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700/60 dark:bg-slate-800/50">
                              <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                                <Compass className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                                <span>Exam Relevance</span>
                              </p>
                              <p className="mt-1 text-slate-600 dark:text-slate-300">{brief.examRelevance}</p>
                            </div>
                            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs leading-relaxed dark:border-emerald-800/50 dark:bg-emerald-950/30">
                              <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                                <Sparkles className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                                <span>Prelims Fact</span>
                              </p>
                              <p className="mt-1 text-emerald-900 dark:text-emerald-200">{brief.prelimsFact}</p>
                            </div>
                          </div>

                          <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700/60 dark:bg-slate-800/50">
                            <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200">
                              <Scale className="h-3 w-3 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                              <span>Mains &amp; Interview Angle</span>
                            </p>
                            <p className="mt-1 text-slate-600 dark:text-slate-300">{brief.mainsInterviewAngle}</p>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {/* 3-Question Quick Practice Check */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Quick 3-Question Editorial Check (Practice Mode)
                  </p>
                  <div className="mt-3 space-y-4">
                    {digest.quickCheckMcqs.map((q, qIdx) => {
                      const picked = mcqAnswers[q.id];
                      const answered = picked !== undefined;
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-slate-200/70 bg-slate-50 p-4 dark:border-slate-700/60 dark:bg-slate-800/50"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono-code text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                              Q{qIdx + 1} / {digest.quickCheckMcqs.length} · {q.tag}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-semibold leading-relaxed text-slate-900 dark:text-white sm:text-base">
                            {q.question}
                          </p>
                          <div className="mt-2.5 space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isRight = optIdx === q.correctIndex;
                              const isChosen = picked === optIdx;
                              let style =
                                'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500';
                              if (answered) {
                                if (isRight) {
                                  style =
                                    'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500/70 dark:bg-emerald-950/50 dark:text-emerald-200';
                                } else if (isChosen) {
                                  style =
                                    'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500/70 dark:bg-rose-950/50 dark:text-rose-200';
                                }
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() =>
                                    setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                  }
                                  className={`flex min-h-[44px] w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs leading-relaxed transition-all active:scale-[0.98] sm:text-sm ${style}`}
                                >
                                  <span className="font-mono-code font-bold text-indigo-600 dark:text-indigo-400">
                                    {String.fromCharCode(65 + optIdx)}.
                                  </span>
                                  <span>{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                          {answered && (
                            <p className="mt-2.5 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs leading-relaxed text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                              <span>{q.explanation}</span>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            <p className="text-center font-mono-code text-[11px] text-slate-400 dark:text-slate-500">
              Public RSS news attribution: PIB, The Hindu &amp; Indian Express.
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
