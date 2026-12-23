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

export function CurrentAffairsDigestModal({
  open,
  levelNumber,
  uid = null,
  aspirantRollId,
  highlightHeadlineId = null,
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
      aria-label="Daily Current Affairs and Live Headlines Digest"
      style={{ colorScheme: 'light' }}
      className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F8F6F1] text-[#0F172A]"
    >
      <div className="modal-fade-slide-in flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Sticky Editorial Header */}
        <header className="sticky top-0 z-10 shrink-0 border-b border-[#E5E0D5] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:px-6">
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {!isFallbackMode ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                    <span className="live-beacon h-2 w-2 rounded-full bg-[#059669]" />
                    <span>Live News Feed</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B48A3E] bg-amber-50 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                    <WifiOff className="h-3 w-3 shrink-0 text-[#B48A3E]" />
                    <span>Offline Curated Digest</span>
                  </span>
                )}
                <span className="font-mono-code text-[11px] font-semibold text-[#64748B]">
                  {digest.editionLabel} · English
                </span>
              </div>
              <h2 className="font-editorial mt-1 truncate text-base font-bold text-[#0F172A] sm:text-xl">
                Daily Current Affairs &amp; Live Headlines
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Current Affairs Digest"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition-all duration-150 hover:border-[#C9A962] hover:text-[#0F172A] active:scale-[0.98]"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>

          {/* Mode Switch Tabs */}
          <div className="mx-auto mt-3 flex w-full max-w-4xl flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModalTab('live')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs transition-all duration-150 active:scale-[0.98] ${
                modalTab === 'live'
                  ? 'border-[#B48A3E] bg-[#C9A962] font-semibold text-[#0F172A] shadow-xs'
                  : 'border-[#E5E0D5] bg-white font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`live-beacon h-2 w-2 rounded-full ${
                  modalTab === 'live' ? 'bg-[#059669]' : 'bg-emerald-500'
                }`}
              />
              <span>Live Today&apos;s Headlines</span>
            </button>

            <button
              type="button"
              onClick={() => setModalTab('curated')}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs transition-all duration-150 active:scale-[0.98] ${
                modalTab === 'curated'
                  ? 'border-[#B48A3E] bg-[#C9A962] font-semibold text-[#0F172A] shadow-xs'
                  : 'border-[#E5E0D5] bg-white font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]'
              }`}
            >
              <Newspaper className="h-3.5 w-3.5" />
              <span>Curated Editorial Briefs &amp; 3Q Check</span>
            </button>
          </div>
        </header>

        {/* Scrollable Editorial Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
          <div className="mx-auto w-full max-w-3xl space-y-5 pb-8">
            {modalTab === 'live' ? (
              <>
                {/* Live Feed Controls Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                  <div className="flex flex-wrap items-center gap-2">
                    {!isFallbackMode ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-emerald-800">
                        <span className="live-beacon h-2 w-2 rounded-full bg-[#059669]" />
                        <span>PIB · The Hindu · Indian Express</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#B48A3E] bg-amber-50 px-2.5 py-1 font-mono-code text-[10px] font-bold text-[#0F172A]">
                        <WifiOff className="h-3 w-3 text-[#B48A3E]" />
                        <span>Offline Curated Digest</span>
                      </span>
                    )}
                    <span className="font-mono-code text-[11px] font-medium text-[#64748B]">
                      Updated: {formatUpdatedClock(lastUpdatedIso)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void fetchLiveHeadlines()}
                    disabled={loadingLive}
                    aria-label="Refresh live current affairs headlines"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-1.5 font-mono-code text-[11px] font-bold text-[#475569] transition-all duration-150 hover:border-[#C9A962] hover:text-[#0F172A] active:scale-[0.98] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingLive ? 'animate-spin' : ''}`} />
                    <span>{loadingLive ? 'Refreshing…' : 'Refresh'}</span>
                  </button>
                </div>

                {/* Live Category Filter Chips */}
                <div
                  role="tablist"
                  aria-label="Filter live headlines by exam topic"
                  className="flex flex-wrap gap-2"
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
                        className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs transition-all duration-150 active:scale-[0.98] ${
                          active
                            ? 'border-[#B48A3E] bg-[#C9A962] font-semibold text-[#0F172A] shadow-xs'
                            : 'border-[#E5E0D5] bg-white font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]'
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>

                {/* Live Headlines Feed */}
                {loadingLive && activeHeadlinePool.length === 0 ? (
                  <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-8 text-sm text-[#475569] shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#B48A3E]" />
                    <span>Fetching live PIB, The Hindu &amp; Indian Express headlines…</span>
                  </div>
                ) : filteredLiveItems.length === 0 ? (
                  <div className="rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-6 text-center text-sm text-[#475569] shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                    No headlines matched <strong>{liveFilter}</strong> in this cycle. Switch to{' '}
                    <strong>All</strong> or click <strong>Refresh</strong>.
                  </div>
                ) : (
                  <div key={`${lastUpdatedIso ?? 'init'}-${liveFilter}`} className="space-y-4">
                    {filteredLiveItems.map((item, idx) => {
                      const safeHref = item.link ? sanitizeHttpsUrl(item.link) : null;
                      const angle = aiAngles[item.id];
                      const isLoadingAi = loadingAiId === item.id;
                      const isHighlighted = Boolean(
                        highlightHeadlineId && highlightHeadlineId === item.id,
                      );

                      return (
                        <article
                          id={`ca-item-${item.id}`}
                          key={item.id}
                          style={{ animationDelay: `${Math.min(idx, 12) * 40}ms` }}
                          className={`card-cascade-in rounded-2xl border border-l-4 border-l-[#C9A962] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C9A962]/70 hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] sm:p-5 ${
                            isHighlighted
                              ? 'border-[#C9A962] ring-2 ring-[#C9A962]/45'
                              : 'border-[#E5E0D5]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md border border-[#B48A3E] bg-[#C9A962] px-2.5 py-0.5 font-mono-code text-[10px] font-semibold uppercase text-[#0F172A]">
                                {item.tag}
                              </span>
                              {isHeadlineInternational(item.title, item.summary, item.isInternational) && (
                                <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-sky-800">
                                  International
                                </span>
                              )}
                            </div>
                            <span className="font-mono-code text-[10px] font-medium text-[#64748B]">
                              {item.source} · {formatUpdatedClock(item.publishedAt)}
                            </span>
                          </div>

                          <h3 className="font-editorial mt-2.5 text-base font-bold leading-snug text-[#0F172A] sm:text-lg">
                            {safeHref ? (
                              <a
                                href={safeHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-start gap-1.5 text-[#0F172A] transition-colors hover:text-[#B48A3E]"
                              >
                                <span>{item.title}</span>
                                <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-[#B48A3E]" />
                              </a>
                            ) : (
                              item.title
                            )}
                          </h3>

                          <p className="mt-2 text-sm leading-[1.7] text-[#475569]">
                            {item.summary}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => void handleGetExamAngle(item)}
                              disabled={isLoadingAi}
                              className="btn-gold-sweep inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[#1E293B] active:scale-[0.98] disabled:opacity-60"
                            >
                              {isLoadingAi ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C9A962]" />
                              ) : (
                                <Sparkles className="h-3.5 w-3.5 text-[#C9A962]" />
                              )}
                              <span>
                                {isLoadingAi
                                  ? 'Analyzing UPSC Angle…'
                                  : angle
                                    ? 'Exam Angle Ready ✓'
                                    : 'Get Exam Angle (AI)'}
                              </span>
                            </button>

                            {safeHref && (
                              <a
                                href={safeHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] transition-all duration-150 hover:border-[#C9A962] hover:text-[#0F172A] active:scale-[0.98]"
                              >
                                <span>Read Source</span>
                                <ExternalLink className="h-3 w-3" />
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
                              aria-pressed={isBookmarked(bookmarkScope, `headline_${item.id}`)}
                              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                                isBookmarked(bookmarkScope, `headline_${item.id}`)
                                  ? 'border-[#B48A3E] bg-[#C9A962] text-[#0F172A]'
                                  : 'border-[#E5E0D5] bg-white text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]'
                              }`}
                            >
                              <Bookmark className="h-3.5 w-3.5" />
                              <span>
                                {isBookmarked(bookmarkScope, `headline_${item.id}`)
                                  ? 'Saved ✓'
                                  : 'Bookmark'}
                              </span>
                            </button>
                          </div>

                          {angle && (
                            <div className="mt-3 space-y-2 rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] p-3.5 text-xs leading-relaxed">
                              <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B48A3E]">
                                {angle.sourceLabel}
                              </p>
                              <ul className="space-y-1.5 text-[#475569]">
                                <li>
                                  <strong className="text-[#0F172A]">• Why in News:</strong>{' '}
                                  {angle.whyInNews}
                                </li>
                                <li>
                                  <strong className="text-emerald-800">• Prelims Fact:</strong>{' '}
                                  {angle.prelimsFact}
                                </li>
                                <li>
                                  <strong className="text-[#B48A3E]">• Mains / Interview Angle:</strong>{' '}
                                  {angle.mainsInterviewAngle}
                                </li>
                              </ul>
                            </div>
                          )}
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
                  className="flex flex-wrap gap-2"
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
                        className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs transition-all duration-150 active:scale-[0.98] ${
                          active
                            ? 'border-[#B48A3E] bg-[#C9A962] font-semibold text-[#0F172A] shadow-xs'
                            : 'border-[#E5E0D5] bg-white font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                {/* Brief Cards */}
                {filteredBriefs.length === 0 ? (
                  <div className="rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-6 text-center text-sm text-[#475569] shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                    No briefs match the selected filter today. Switch to <strong>All</strong> to view all{' '}
                    {digest.briefs.length} curated editorials.
                  </div>
                ) : (
                  <div key={curatedTag} className="space-y-4">
                    {filteredBriefs.map((brief, idx) => (
                      <article
                        key={brief.id}
                        style={{ animationDelay: `${Math.min(idx, 12) * 40}ms` }}
                        className="card-cascade-in rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C9A962]/70 hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] sm:p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-md border border-[#B48A3E] bg-[#C9A962] px-2.5 py-0.5 font-mono-code text-[10px] font-semibold uppercase text-[#0F172A]">
                            {brief.tag}
                          </span>
                          <span className="font-mono-code text-[10px] font-medium text-[#64748B]">
                            Source: {brief.sourcePortal}
                          </span>
                        </div>

                        <h3 className="font-editorial mt-2.5 text-base font-bold leading-snug text-[#0F172A] sm:text-lg">
                          {brief.headline}
                        </h3>

                        <p className="mt-2 text-sm leading-[1.75] text-[#475569]">
                          {brief.summary}
                        </p>

                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div className="rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] p-3 text-xs leading-relaxed">
                            <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-[#B48A3E]">
                              <Compass className="h-3 w-3 shrink-0" />
                              <span>Exam Relevance</span>
                            </p>
                            <p className="mt-1 text-[#475569]">{brief.examRelevance}</p>
                          </div>
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed">
                            <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-800">
                              <Sparkles className="h-3 w-3 shrink-0" />
                              <span>Prelims Fact</span>
                            </p>
                            <p className="mt-1 text-emerald-900">{brief.prelimsFact}</p>
                          </div>
                        </div>

                        <div className="mt-2.5 rounded-xl border border-[#C9A962]/45 bg-amber-50/55 p-3 text-xs leading-relaxed">
                          <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-[#B48A3E]">
                            <Scale className="h-3 w-3 shrink-0" />
                            <span>Mains &amp; Interview Angle</span>
                          </p>
                          <p className="mt-1 text-[#475569]">{brief.mainsInterviewAngle}</p>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {/* 3-Question Quick Practice Check */}
                <section className="rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:p-5">
                  <p className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#B48A3E]">
                    Quick 3-Question Editorial Check (Practice Mode)
                  </p>
                  <div className="mt-3 space-y-4">
                    {digest.quickCheckMcqs.map((q, qIdx) => {
                      const picked = mcqAnswers[q.id];
                      const answered = picked !== undefined;
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono-code text-[10px] font-bold text-[#B48A3E]">
                              Q{qIdx + 1} / {digest.quickCheckMcqs.length} · {q.tag}
                            </span>
                          </div>
                          <p className="font-editorial mt-1.5 text-sm font-bold leading-relaxed text-[#0F172A] sm:text-base">
                            {q.question}
                          </p>
                          <div className="mt-2.5 space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isRight = optIdx === q.correctIndex;
                              const isChosen = picked === optIdx;
                              let style =
                                'border-[#E5E0D5] bg-white text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]';
                              if (answered) {
                                if (isRight) {
                                  style =
                                    'border-emerald-500 bg-emerald-50 text-emerald-950';
                                } else if (isChosen) {
                                  style = 'border-rose-500 bg-rose-50 text-rose-950';
                                }
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() =>
                                    setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                  }
                                  className={`flex min-h-[44px] w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs leading-relaxed transition-all duration-150 active:scale-[0.98] sm:text-sm ${style}`}
                                >
                                  <span className="font-mono-code font-bold text-[#B48A3E]">
                                    {String.fromCharCode(65 + optIdx)}.
                                  </span>
                                  <span>{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                          {answered && (
                            <p className="mt-2.5 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs leading-relaxed text-emerald-900">
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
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
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
