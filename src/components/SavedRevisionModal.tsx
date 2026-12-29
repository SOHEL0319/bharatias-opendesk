import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ExternalLink,
  Heart,
  HelpCircle,
  Newspaper,
  Trash2,
  X,
} from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import {
  BookmarkItem,
  BookmarkKind,
  loadBookmarks,
  removeBookmark,
  subscribeBookmarks,
} from '../utils/bookmarksStore';
import { sanitizeHttpsUrl } from '../utils/security';

interface SavedRevisionModalProps {
  open: boolean;
  darkMode?: boolean;
  scope: string;
  onJumpToLevel?: (levelNumber: number) => void;
  onOpenLiveNews?: (headlineId?: string) => void;
  onOpenLevelDesk?: () => void;
  onPracticeMcqs?: () => void;
  onClose: () => void;
}

type FilterChip = 'All' | 'Headlines' | 'Reading Units' | 'MCQs';

const FILTER_MAP: Record<FilterChip, BookmarkKind | null> = {
  All: null,
  Headlines: 'headline',
  'Reading Units': 'reading',
  MCQs: 'mcq',
};

const KIND_LABELS: Record<BookmarkKind, string> = {
  headline: 'Headline',
  reading: 'Reading Unit',
  mcq: 'MCQ',
};

export function SavedRevisionModal({
  open,
  darkMode = false,
  scope,
  onJumpToLevel,
  onOpenLiveNews,
  onOpenLevelDesk,
  onPracticeMcqs,
  onClose,
}: SavedRevisionModalProps) {
  const partnerActive = useSpecialPartnerMode();
  const [items, setItems] = useState<BookmarkItem[]>(() => loadBookmarks(scope));
  const [activeFilter, setActiveFilter] = useState<FilterChip>('All');
  const { isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  useEffect(() => {
    if (!open) return;
    setItems(loadBookmarks(scope));
    const unsub = subscribeBookmarks(() => setItems(loadBookmarks(scope)));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unsub();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, scope, handleClose]);

  if (!open || typeof document === 'undefined') return null;

  const targetKind = FILTER_MAP[activeFilter];
  const visibleItems = targetKind
    ? items.filter((it) => it.kind === targetKind)
    : items;

  const handleRemove = (id: string) => {
    setItems(removeBookmark(scope, id));
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved for Revision Bookmarks"
      className={`${partnerActive ? 'partner-theme ' : ''}${darkMode ? 'dark' : ''} ${
        isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      } fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden ${
        partnerActive
          ? 'bg-[#fff9fb] text-slate-900 dark:bg-zinc-950 dark:text-zinc-100'
          : 'bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100'
      }`}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <header
          className={`sticky top-0 z-10 shrink-0 border-b px-4 py-4 backdrop-blur-xl sm:px-6 ${
            partnerActive
              ? 'border-rose-200/70 bg-white/90 dark:border-rose-500/20 dark:bg-zinc-950/90'
              : 'border-slate-200/80 bg-white/90 dark:border-white/10 dark:bg-zinc-950/90'
          }`}
        >
          <div className="mx-auto flex w-full max-w-4xl items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    partnerActive
                      ? 'text-[#ff4d8d] dark:text-rose-300'
                      : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                >
                  {partnerActive ? 'ALWAYS CHEERING FOR YOU · MRS NAZIYA' : 'Personal Revision Vault'}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                    partnerActive
                      ? 'border border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                      : 'bg-slate-100 text-slate-600 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  {items.length} saved
                </span>
              </div>
              <h2
                className={`mt-1 font-sans text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-zinc-100 ${
                  partnerActive ? 'leading-snug' : 'truncate'
                }`}
              >
                {partnerActive ? (
                  'Your Saved Favorites'
                ) : (
                  <>Saved for Revision &amp; High-Yield Bookmarks</>
                )}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Saved Bookmarks"
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition active:scale-[0.97] ${
                partnerActive
                  ? 'border-rose-200/80 bg-white/95 text-rose-600 shadow-xs hover:border-rose-300 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-300 dark:hover:bg-rose-500/15'
                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white'
              }`}
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="mx-auto mt-3.5 w-full max-w-4xl overflow-x-auto pb-0.5">
            <div
              className={`inline-flex gap-1.5 p-1 ${
                partnerActive
                  ? 'rounded-2xl border border-rose-200/70 bg-rose-50/70 dark:border-rose-500/20 dark:bg-zinc-900/90'
                  : 'rounded-xl bg-slate-100 dark:bg-zinc-900'
              }`}
            >
              {(Object.keys(FILTER_MAP) as FilterChip[]).map((chip) => {
                const kind = FILTER_MAP[chip];
                const count = kind
                  ? items.filter((i) => i.kind === kind).length
                  : items.length;
                const active = activeFilter === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setActiveFilter(chip)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs font-semibold transition active:scale-[0.97] ${
                      partnerActive ? 'rounded-xl' : 'rounded-lg'
                    } ${
                      partnerActive
                        ? active
                          ? 'bg-gradient-to-r from-[#ff4d8d] to-[#f472b6] text-white shadow-[0_4px_14px_rgba(255,77,141,0.28)]'
                          : 'border border-rose-200/60 bg-white/90 text-slate-600 hover:border-rose-300 hover:text-rose-700 dark:border-rose-500/20 dark:bg-zinc-900/80 dark:text-zinc-300 dark:hover:text-rose-200'
                        : active
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span>{chip}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        partnerActive
                          ? active
                            ? 'bg-white/25 text-white'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                          : active
                            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                            : 'bg-slate-200/70 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto w-full max-w-4xl space-y-4 pb-8">
            {visibleItems.length === 0 ? (
              <div
                className={`mx-auto max-w-lg text-center ${
                  partnerActive
                    ? 'rounded-3xl border border-rose-200/70 bg-white/90 p-8 shadow-[0_8px_28px_rgba(244,114,182,0.10)] backdrop-blur-md sm:p-10 dark:border-rose-500/25 dark:bg-zinc-900/75'
                    : 'rounded-2xl border border-slate-200/80 bg-white p-10 shadow-sm dark:border-white/10 dark:bg-zinc-900/60'
                }`}
              >
                {partnerActive ? (
                  <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50 via-pink-50 to-rose-100 text-[#ff4d8d] shadow-xs dark:border-rose-500/30 dark:from-rose-500/20 dark:to-pink-500/10 dark:text-rose-300">
                    <Bookmark className="h-5 w-5" strokeWidth={1.75} />
                    <Heart className="special-heartbeat-pulse absolute -right-1.5 -top-1.5 h-4 w-4 fill-[#ff4d8d] text-[#ff4d8d]" />
                  </div>
                ) : (
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                    <Bookmark className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                )}
                <h3 className="mt-4 font-sans text-lg font-bold tracking-tight text-slate-900 dark:text-zinc-100">
                  {partnerActive
                    ? activeFilter === 'All'
                      ? 'Your little treasure box is empty'
                      : `No ${activeFilter} saved in your treasure box yet`
                    : activeFilter === 'All'
                      ? 'Your Revision Vault is empty'
                      : `No ${activeFilter} bookmarked yet`}
                </h3>
                <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 sm:text-sm dark:text-zinc-400">
                  {partnerActive
                    ? 'Save any headline, reading unit, or tricky question here so revision always feels calm and easy, love.'
                    : <>Save any Live Headline, Reading Unit, or tricky MCQ to build a focused revision sheet for Prelims &amp; Mains.</>}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenLiveNews) {
                        onOpenLiveNews();
                      } else {
                        handleClose();
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition active:scale-[0.96] ${
                      partnerActive
                        ? 'border-rose-200/80 bg-rose-50/75 text-rose-800 shadow-xs hover:border-rose-300 hover:bg-rose-100/75 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300'
                    }`}
                  >
                    <Newspaper
                      className={`h-3.5 w-3.5 ${
                        partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span>Browse Live News</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenLevelDesk) {
                        onOpenLevelDesk();
                      } else {
                        handleClose();
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition active:scale-[0.96] ${
                      partnerActive
                        ? 'border-rose-200/80 bg-rose-50/75 text-rose-800 shadow-xs hover:border-rose-300 hover:bg-rose-100/75 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300'
                    }`}
                  >
                    <BookOpen
                      className={`h-3.5 w-3.5 ${
                        partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span>{partnerActive ? 'Open My Study Desk' : 'Open Level Desk'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onPracticeMcqs) {
                        onPracticeMcqs();
                      } else {
                        handleClose();
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition active:scale-[0.96] ${
                      partnerActive
                        ? 'border-rose-200/80 bg-rose-50/75 text-rose-800 shadow-xs hover:border-rose-300 hover:bg-rose-100/75 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300'
                    }`}
                  >
                    <HelpCircle
                      className={`h-3.5 w-3.5 ${
                        partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span>Practice MCQs</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {visibleItems.map((item, idx) => {
                  const safeHref = item.link ? sanitizeHttpsUrl(item.link) : null;
                  const Icon =
                    item.kind === 'headline'
                      ? Newspaper
                      : item.kind === 'reading'
                        ? BookOpen
                        : HelpCircle;

                  return (
                    <article
                      key={item.id}
                      style={{ animationDelay: `${Math.min(idx, 12) * 35}ms` }}
                      className={`card-cascade-in p-4 transition-all duration-200 sm:p-5 ${
                        partnerActive
                          ? 'partner-glass-card rounded-3xl hover:border-rose-300/80'
                          : 'rounded-2xl border border-slate-200/80 bg-white shadow-xs hover:border-indigo-300 hover:shadow-md dark:border-white/10 dark:bg-zinc-900/70 dark:hover:border-indigo-500/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold ${
                              partnerActive
                                ? 'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                                : 'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300'
                            }`}
                          >
                            <Icon className="h-3 w-3" strokeWidth={1.75} />
                            <span>{KIND_LABELS[item.kind]}</span>
                          </span>
                          {item.tag && (
                            <span
                              className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium ${
                                partnerActive
                                  ? 'border-rose-200/60 bg-rose-50/50 text-rose-700 dark:border-rose-500/20 dark:bg-zinc-800 dark:text-rose-200'
                                  : 'border-slate-200/80 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300'
                              }`}
                            >
                              {item.tag}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium tabular-nums text-slate-500 dark:text-zinc-400">
                          Saved{' '}
                          {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
                            new Date(item.createdAt),
                          )}
                        </span>
                      </div>

                      <h3 className="mt-2.5 font-sans text-base font-bold leading-snug text-slate-900 dark:text-zinc-100">
                        {item.title}
                      </h3>
                      {item.subtitle && (
                        <p
                          className={`mt-1 text-xs font-semibold ${
                            partnerActive
                              ? 'text-[#ff4d8d] dark:text-rose-300'
                              : 'text-indigo-600 dark:text-indigo-400'
                          }`}
                        >
                          {item.subtitle}
                        </p>
                      )}
                      {item.detail && (
                        <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-zinc-300">
                          {item.detail}
                        </p>
                      )}

                      <div
                        className={`mt-4 flex flex-wrap items-center gap-2 border-t pt-3 ${
                          partnerActive
                            ? 'border-rose-200/60 dark:border-rose-500/20'
                            : 'border-slate-100 dark:border-white/10'
                        }`}
                      >
                        {item.kind === 'headline' && onOpenLiveNews && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenLiveNews(item.id.replace(/^headline_/, ''));
                            }}
                            className={`inline-flex min-h-[38px] items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition active:scale-[0.98] ${
                              partnerActive
                                ? 'partner-hero-cta rounded-2xl'
                                : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                            }`}
                          >
                            <span>Open in Live News</span>
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        )}

                        {typeof item.levelNumber === 'number' && onJumpToLevel && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onJumpToLevel(item.levelNumber!);
                            }}
                            className={`inline-flex min-h-[38px] items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition active:scale-[0.98] ${
                              partnerActive
                                ? 'partner-hero-cta rounded-2xl'
                                : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                            }`}
                          >
                            <span>Open Level {item.levelNumber}</span>
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        )}

                        {safeHref && (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                              partnerActive
                                ? 'border-rose-200/80 bg-white text-rose-700 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-200'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300'
                            }`}
                          >
                            <span>Source Link</span>
                            <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          className="ml-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 dark:border-white/10 dark:bg-zinc-900 dark:text-rose-400 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
