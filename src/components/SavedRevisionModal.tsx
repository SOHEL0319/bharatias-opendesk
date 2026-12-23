import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  ExternalLink,
  HelpCircle,
  Newspaper,
  Trash2,
  X,
} from 'lucide-react';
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
  scope: string;
  onJumpToLevel?: (levelNumber: number) => void;
  onOpenLiveNews?: (headlineId?: string) => void;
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
  scope,
  onJumpToLevel,
  onOpenLiveNews,
  onClose,
}: SavedRevisionModalProps) {
  const [items, setItems] = useState<BookmarkItem[]>(() => loadBookmarks(scope));
  const [activeFilter, setActiveFilter] = useState<FilterChip>('All');

  useEffect(() => {
    if (!open) return;
    setItems(loadBookmarks(scope));
    const unsub = subscribeBookmarks(() => setItems(loadBookmarks(scope)));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unsub();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, scope, onClose]);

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
      style={{ colorScheme: 'light' }}
      className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F8F6F1] text-[#0F172A]"
    >
      <div className="modal-fade-slide-in flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Sticky Header */}
        <header className="sticky top-0 z-10 shrink-0 border-b border-[#E5E0D5] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:px-6">
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B48A3E] bg-amber-50 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                  <Bookmark className="h-3 w-3 shrink-0 text-[#B48A3E]" />
                  <span>Personal Revision Vault</span>
                </span>
                <span className="font-mono-code text-[11px] font-semibold text-[#64748B]">
                  {items.length} Saved {items.length === 1 ? 'Item' : 'Items'}
                </span>
              </div>
              <h2 className="font-editorial mt-1 truncate text-base font-bold text-[#0F172A] sm:text-xl">
                Saved for Revision &amp; High-Yield Bookmarks
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Saved Bookmarks"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition-all duration-150 hover:border-[#C9A962] hover:text-[#0F172A] active:scale-[0.98]"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>

          {/* Filter Chips */}
          <div className="mx-auto mt-3 flex w-full max-w-4xl flex-wrap gap-2">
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
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs transition-all duration-150 active:scale-[0.98] ${
                    active
                      ? 'border-[#B48A3E] bg-[#C9A962] font-semibold text-[#0F172A] shadow-xs'
                      : 'border-[#E5E0D5] bg-white font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]'
                  }`}
                >
                  <span>{chip}</span>
                  <span className="rounded-full bg-white/80 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-[#0F172A]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
          <div className="mx-auto w-full max-w-3xl space-y-4 pb-8">
            {visibleItems.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-8 text-center shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E0D5] bg-[#F8F6F1] text-[#B48A3E]">
                  <Bookmark className="h-5 w-5" />
                </div>
                <h3 className="font-editorial mt-3 text-lg font-bold text-[#0F172A]">
                  {activeFilter === 'All'
                    ? 'Your Revision Vault Is Empty'
                    : `No ${activeFilter} Bookmarked Yet`}
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#475569] sm:text-sm">
                  Tap the bookmark icon on any <strong>Live Headline</strong>,{' '}
                  <strong>Level Reading Brief</strong>, or <strong>Tricky MCQ</strong> to save high-yield material here for rapid pre-exam review.
                </p>
              </div>
            ) : (
              visibleItems.map((item, idx) => {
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
                    style={{ animationDelay: `${Math.min(idx, 12) * 40}ms` }}
                    className="card-cascade-in rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C9A962]/70 hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#B48A3E] bg-[#C9A962] px-2 py-0.5 font-mono-code text-[10px] font-semibold uppercase text-[#0F172A]">
                          <Icon className="h-3 w-3" />
                          <span>{KIND_LABELS[item.kind]}</span>
                        </span>
                        {item.tag && (
                          <span className="rounded-md border border-[#E5E0D5] bg-[#F8F6F1] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#475569]">
                            {item.tag}
                          </span>
                        )}
                      </div>
                      <span className="font-mono-code text-[10px] text-[#64748B]">
                        Saved {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(item.createdAt))}
                      </span>
                    </div>

                    <h3 className="font-editorial mt-2.5 text-base font-bold text-[#0F172A]">
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="mt-1 font-mono-code text-[11px] font-semibold text-[#B48A3E]">
                        {item.subtitle}
                      </p>
                    )}
                    {item.detail && (
                      <p className="mt-2 text-xs leading-relaxed text-[#475569] sm:text-sm">
                        {item.detail}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {item.kind === 'headline' && onOpenLiveNews && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenLiveNews(item.id.replace(/^headline_/, ''));
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#1E293B] active:scale-[0.98]"
                        >
                          <span>Open in Live News</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#C9A962]" />
                        </button>
                      )}

                      {typeof item.levelNumber === 'number' && onJumpToLevel && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onJumpToLevel(item.levelNumber!);
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#1E293B] active:scale-[0.98]"
                        >
                          <span>Open Level {item.levelNumber}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#C9A962]" />
                        </button>
                      )}

                      {safeHref && (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]"
                        >
                          <span>Source Link</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        className="ml-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
