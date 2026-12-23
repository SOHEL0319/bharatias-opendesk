import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, WifiOff } from 'lucide-react';
import {
  CurrentAffairsTag,
  getDailyCurrentAffairsDigest,
} from '../data/dailyCurrentAffairs';

export interface TickerHeadline {
  id: string;
  title: string;
  source: string;
  tag: CurrentAffairsTag;
}

interface LiveNewsTickerProps {
  levelNumber: number;
  onSelectHeadline: (headline: TickerHeadline) => void;
}

const REFRESH_INTERVAL_MS = 15 * 60 * 1000;
const FLIP_INTERVAL_MS = 5500;

function formatSourceShortBadge(source: string): string {
  const lower = source.toLowerCase();
  if (lower.includes('pib')) return 'PIB';
  if (lower.includes('hindu')) return 'The Hindu';
  if (lower.includes('indian express') || lower === 'ie') return 'IE';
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

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 5500);
      try {
        const res = await fetch('/api/current-affairs', {
          method: 'GET',
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('Live news proxy unavailable');
        }
        const data = (await res.json()) as {
          items?: Array<{
            id: string;
            title: string;
            source: string;
            tag: CurrentAffairsTag;
          }>;
          fallback?: boolean;
        };
        if (data.fallback || !Array.isArray(data.items) || data.items.length === 0) {
          throw new Error('No live items');
        }
        setHeadlines(
          data.items.slice(0, 15).map((item) => ({
            id: item.id,
            title: item.title,
            source: item.source,
            tag: item.tag,
          })),
        );
        setIsLiveFeed(true);
        setActiveIndex(0);
        setFlipNonce((n) => n + 1);
        lastFetchedAtRef.current = Date.now();
      } catch {
        setHeadlines(curatedFallback);
        setIsLiveFeed(false);
        setFlipNonce((n) => n + 1);
        lastFetchedAtRef.current = Date.now();
      } finally {
        window.clearTimeout(timeout);
      }
    },
    [curatedFallback],
  );

  // Initial fetch + 15-minute background refresh + focus refresh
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

  // Keep active index bounded if headlines list changes
  useEffect(() => {
    if (activeIndex >= headlines.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, headlines.length]);

  // Smooth auto-flip every 5.5s unless hovered/focused/paused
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
      className="border-b border-[#C9A962]/30 bg-[#090A0E] text-[#F5F2EB]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-2.5 py-1.5 sm:px-6">
        {/* Left Live Status & Clicking Area */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {isLiveFeed ? (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/45 bg-emerald-950/50 px-2 py-0.5 font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-emerald-300">
              <span aria-hidden="true" className="live-beacon h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>LIVE</span>
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#C9A962]/45 bg-[#18140B] px-2 py-0.5 font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-[#F5E6B3]">
              <WifiOff className="h-2.5 w-2.5 text-[#C9A962]" />
              <span className="hidden sm:inline">DIGEST</span>
            </span>
          )}

          {/* Animated Flipping Headline Button */}
          <div className="min-w-0 flex-1 overflow-hidden">
            <button
              key={`${current.id}-${flipNonce}`}
              type="button"
              onClick={() => onSelectHeadline(current)}
              title={`${current.title} — Click to inspect Live Headlines & AI Exam Angle`}
              className="headline-flip-in group flex min-h-[32px] w-full min-w-0 items-center gap-2 rounded-md px-1.5 py-0.5 text-left hover:bg-[#141720]"
            >
              <span className="hidden shrink-0 rounded bg-[#1D212D] px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-[#F5E6B3] sm:inline-block">
                {formatSourceShortBadge(current.source)}
              </span>
              <span className="shrink-0 rounded bg-[#C9A962] px-1.5 py-0.5 font-mono-code text-[9px] font-extrabold uppercase text-[#090A0E]">
                {formatTagShort(current.tag)}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#F5F2EB] transition-colors group-hover:text-[#F5E6B3]">
                {current.title}
              </span>
            </button>
          </div>
        </div>

        {/* Right Compact Controls */}
        <div className="flex shrink-0 items-center gap-1">
          <span className="hidden font-mono-code text-[10px] font-bold text-slate-400 md:inline-block md:px-1">
            {activeIndex + 1} / {headlines.length}
          </span>

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous headline"
            title="Previous headline"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#23262E] bg-[#12141C] text-slate-300 transition hover:border-[#C9A962]/60 hover:text-[#C9A962]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setPausedByUser((p) => !p)}
            aria-label={pausedByUser ? 'Resume live headline ticker' : 'Pause live headline ticker'}
            aria-pressed={pausedByUser}
            title={pausedByUser ? 'Resume ticker' : 'Pause ticker'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#23262E] bg-[#12141C] text-[#C9A962] transition hover:border-[#C9A962]/60 hover:bg-[#191C26]"
          >
            {pausedByUser ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next headline"
            title="Next headline"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#23262E] bg-[#12141C] text-slate-300 transition hover:border-[#C9A962]/60 hover:text-[#C9A962]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
