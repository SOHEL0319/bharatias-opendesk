import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, WifiOff } from 'lucide-react';
import {
  CurrentAffairsTag,
  getDailyCurrentAffairsDigest,
} from '../data/dailyCurrentAffairs';
import { fetchVerifiedCurrentAffairs } from '../services/liveCurrentAffairsService';
import {
  DATE_CLASSIFICATION_LABELS,
  formatIstDateTime,
  type DateClassification,
} from '../utils/currentAffairsEngine';

export interface TickerHeadline {
  id: string;
  title: string;
  source: string;
  tag: CurrentAffairsTag;
  dateClassification: DateClassification;
  originalPublishedAt: string | null;
}

interface LiveNewsTickerProps {
  levelNumber: number;
  onSelectHeadline: (headline: TickerHeadline) => void;
}

const REFRESH_INTERVAL_MS = 15 * 60 * 1000;
const FLIP_INTERVAL_MS = 5500;

function formatSourceShortBadge(source: string): string {
  const lower = source.toLowerCase();
  if (lower.includes('pib') || lower.includes('press information')) return 'PIB';
  if (lower.includes('hindu')) return 'The Hindu';
  if (lower.includes('indian express')) return 'IE';
  if (lower.includes('rbi') || lower.includes('reserve bank')) return 'RBI';
  if (lower.includes('down to earth')) return 'DTE';
  if (lower.includes('bbc')) return 'BBC';
  return source.length > 16 ? `${source.slice(0, 14)}…` : source;
}

function formatTagShort(tag: CurrentAffairsTag): string {
  if (tag === 'Police / SI / State PSC') return 'Police / SI';
  return tag;
}

export function LiveNewsTicker({
  levelNumber,
  onSelectHeadline,
}: LiveNewsTickerProps) {
  const curatedFallback = useMemo<TickerHeadline[]>(() => {
    const digest = getDailyCurrentAffairsDigest(levelNumber);
    return digest.briefs.map((b) => ({
      id: `curated_${b.id}`,
      title: b.headline,
      source: b.sourcePortal,
      tag: b.tag,
      dateClassification: 'ARCHIVE',
      originalPublishedAt: b.publishedAt,
    }));
  }, [levelNumber]);

  const [headlines, setHeadlines] = useState<TickerHeadline[]>(curatedFallback);
  const [isLiveFeed, setIsLiveFeed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [flipNonce, setFlipNonce] = useState(0);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [pointerSuspended, setPointerSuspended] = useState(false);

  const lastFetchedAtRef = useRef<number>(0);

  const loadHeadlines = useCallback(
    async (force = false) => {
      const now = Date.now();
      if (!force && now - lastFetchedAtRef.current < REFRESH_INTERVAL_MS) {
        return;
      }

      const res = await fetchVerifiedCurrentAffairs({ bypassClientCache: force });
      if (res.items.length > 0 && res.syncReport.syncStatus !== 'OFFLINE_FALLBACK') {
        setHeadlines(
          res.items.slice(0, 18).map((item) => ({
            id: item.id,
            title: item.headline,
            source: item.publisher,
            tag: item.tag,
            dateClassification: item.dateClassification,
            originalPublishedAt: item.originalPublishedAt,
          })),
        );
        setIsLiveFeed(true);
      } else {
        setHeadlines(curatedFallback);
        setIsLiveFeed(false);
      }
      setActiveIndex(0);
      setFlipNonce((n) => n + 1);
      lastFetchedAtRef.current = Date.now();
    },
    [curatedFallback],
  );

  useEffect(() => {
    void loadHeadlines(true);

    const refreshInterval = window.setInterval(() => {
      void loadHeadlines(true);
    }, REFRESH_INTERVAL_MS);

    const onWindowFocus = () => {
      if (document.visibilityState === 'visible') {
        void loadHeadlines(false);
      }
    };

    window.addEventListener('focus', onWindowFocus);
    document.addEventListener('visibilitychange', onWindowFocus);

    return () => {
      window.clearInterval(refreshInterval);
      window.removeEventListener('focus', onWindowFocus);
      document.removeEventListener('visibilitychange', onWindowFocus);
    };
  }, [loadHeadlines]);

  useEffect(() => {
    if (activeIndex >= headlines.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, headlines.length]);

  useEffect(() => {
    if (pausedByUser || pointerSuspended || headlines.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % headlines.length);
      setFlipNonce((n) => n + 1);
    }, FLIP_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [pausedByUser, pointerSuspended, headlines.length]);

  const current = headlines[activeIndex] ?? headlines[0];
  if (!current) return null;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + headlines.length) % headlines.length);
    setFlipNonce((n) => n + 1);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % headlines.length);
    setFlipNonce((n) => n + 1);
  };

  return (
    <div
      role="region"
      aria-label="Live Current Affairs Headline Ticker"
      onMouseEnter={() => setPointerSuspended(true)}
      onMouseLeave={() => setPointerSuspended(false)}
      onFocusCapture={() => setPointerSuspended(true)}
      onBlurCapture={() => setPointerSuspended(false)}
      className="w-full max-w-full overflow-x-hidden border-b border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-2.5 py-1.5 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {isLiveFeed ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <span aria-hidden="true" className="live-beacon h-1.5 w-1.5 rounded-full bg-emerald-600" />
              <span>LIVE</span>
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
              <WifiOff className="h-2.5 w-2.5" />
              <span className="hidden sm:inline">DIGEST</span>
            </span>
          )}

          <div className="-my-1 min-w-0 flex-1 overflow-x-hidden py-1">
            <button
              key={`${current.id}-${flipNonce}`}
              type="button"
              onClick={() => onSelectHeadline(current)}
              title={`${current.title} (${formatIstDateTime(current.originalPublishedAt)})`}
              className="headline-flip-in group flex min-h-[36px] w-full min-w-0 items-center gap-2 rounded-lg border border-transparent px-2 py-0.5 text-left transition-all duration-150 hover:border-slate-200 hover:bg-slate-50 active:scale-[0.99] dark:hover:border-slate-700 dark:hover:bg-slate-800"
            >
              <span className="hidden shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-slate-600 sm:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {formatSourceShortBadge(current.source)}
              </span>
              <span className="hidden shrink-0 rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono-code text-[9px] font-semibold text-slate-700 md:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {DATE_CLASSIFICATION_LABELS[current.dateClassification]}
              </span>
              <span className="shrink-0 rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 font-mono-code text-[9px] font-semibold uppercase text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                {formatTagShort(current.tag)}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-900 transition-colors group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-400">
                {current.title}
              </span>
            </button>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <span className="hidden font-mono-code text-[10px] font-bold text-slate-500 md:inline-block md:px-1">
            {activeIndex + 1} / {headlines.length}
          </span>

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous headline"
            title="Previous headline"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-all duration-150 hover:border-indigo-300 hover:text-slate-900 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setPausedByUser((p) => !p)}
            aria-label={pausedByUser ? 'Resume live headline ticker' : 'Pause live headline ticker'}
            aria-pressed={pausedByUser}
            title={pausedByUser ? 'Resume ticker' : 'Pause ticker'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-800 transition-all duration-150 hover:border-indigo-300 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {pausedByUser ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next headline"
            title="Next headline"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-all duration-150 hover:border-indigo-300 hover:text-slate-900 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
