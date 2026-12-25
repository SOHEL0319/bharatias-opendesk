import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Layers,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { RotationSubjectUnit } from '../types/curriculum';
import {
  ActiveRecallFlashcard,
  buildFlashcardDeck,
  FlashcardRating,
  isFlashcardDue,
  loadFlashcardProgressMap,
  rateFlashcard,
} from '../utils/flashcardsStore';
import { loadAcademyEnrichmentForUnit } from '../utils/academyEnrichmentLoader';
import { recordStudyActivity } from '../utils/studyStreak';

export interface FlashcardsReviewModalProps {
  open: boolean;
  levelNumber: number;
  units: RotationSubjectUnit[];
  uid?: string | null;
  aspirantRollId: string;
  onClose: () => void;
}

type DeckFilter = 'due' | 'mistake_vault' | 'short_notes';

export function FlashcardsReviewModal({
  open,
  levelNumber,
  units,
  uid = null,
  aspirantRollId,
  onClose,
}: FlashcardsReviewModalProps) {
  const scope = uid || aspirantRollId || 'local';
  const [filter, setFilter] = useState<DeckFilter>('due');
  const [flipped, setFlipped] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [reviewedThisSession, setReviewedThisSession] = useState(0);
  const [progressMap, setProgressMap] = useState(() => loadFlashcardProgressMap(scope));
  const [enrichmentTick, setEnrichmentTick] = useState(0);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setProgressMap(loadFlashcardProgressMap(scope));
    setFlipped(false);
    setCardIndex(0);
    setReviewedThisSession(0);

    let cancelled = false;
    Promise.all(units.map((u) => loadAcademyEnrichmentForUnit(u.unitId)))
      .then(() => {
        if (!cancelled) setEnrichmentTick((t) => t + 1);
      })
      .catch(() => {
        // Keep synchronous short notes if chunk fetch fails offline
      });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, scope, units]);

  const fullDeck = useMemo(() => {
    void enrichmentTick;
    return buildFlashcardDeck(levelNumber, units, uid);
  }, [levelNumber, units, uid, enrichmentTick]);

  const dueCount = useMemo(
    () => fullDeck.filter((c) => isFlashcardDue(c.id, progressMap)).length,
    [fullDeck, progressMap],
  );

  const activeDeck: ActiveRecallFlashcard[] = useMemo(() => {
    if (filter === 'mistake_vault') {
      return fullDeck.filter((c) => c.source === 'mistake_vault');
    }
    if (filter === 'short_notes') {
      return fullDeck.filter((c) => c.source === 'short_notes');
    }
    const dueOnly = fullDeck.filter((c) => isFlashcardDue(c.id, progressMap));
    return dueOnly.length > 0 ? dueOnly : fullDeck;
  }, [filter, fullDeck, progressMap]);

  if (!open || typeof document === 'undefined') return null;

  const safeIndex = activeDeck.length > 0 ? Math.min(cardIndex, activeDeck.length - 1) : 0;
  const activeCard = activeDeck[safeIndex] ?? null;

  const handleRate = (rating: FlashcardRating) => {
    if (!activeCard) return;
    const updated = rateFlashcard(scope, activeCard.id, rating);
    setProgressMap(updated);
    recordStudyActivity(scope, 'flashcards');
    setReviewedThisSession((c) => c + 1);
    setFlipped(false);

    if (rating === 'again' && activeDeck.length > 1) {
      setCardIndex((prev) => (prev + 1) % activeDeck.length);
    } else if ((filter !== 'due' || dueCount === 0) && activeDeck.length > 0) {
      setCardIndex((prev) => (prev + 1) % activeDeck.length);
    } else {
      setCardIndex(0);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Spaced Repetition Flashcards Review"
      className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
    >
      {/* Top Bar */}
      <header className="shrink-0 border-b border-slate-200/80 bg-white/95 px-4 py-3.5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Layers className="h-5 w-5" strokeWidth={1.75} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  SM-2 Active Recall · Level {levelNumber}
                </span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {dueCount} Due Now
                </span>
              </div>
              <h2 className="mt-0.5 truncate text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                Spaced Repetition Flashcards
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Flashcards modal"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </header>

      {/* Scrollable Deck Area */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-6">
        <div className="mx-auto w-full max-w-2xl space-y-5 pb-10">
          {/* Segmented Deck Tabs & Session Counter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              role="tablist"
              aria-label="Flashcard deck filter"
            >
              {(
                [
                  { id: 'due', label: `Due Queue (${dueCount})` },
                  {
                    id: 'mistake_vault',
                    label: `Mistake Vault (${fullDeck.filter((c) => c.source === 'mistake_vault').length})`,
                  },
                  {
                    id: 'short_notes',
                    label: `Short Notes (${fullDeck.filter((c) => c.source === 'short_notes').length})`,
                  },
                ] as const
              ).map((t) => {
                const active = filter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setFilter(t.id);
                      setCardIndex(0);
                      setFlipped(false);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono-code text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              Reviewed: {reviewedThisSession}
            </span>
          </div>

          {!activeCard ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
              <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                No Cards in This View Yet
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Switch to Short Notes or Due Queue to review key articles, acts, and memory hooks.
              </p>
            </div>
          ) : (
            <>
              {dueCount === 0 && filter === 'due' && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200">
                  All scheduled cards are caught up! Showing practice deck for extra active recall.
                </div>
              )}

              {/* 3D CSS Flip Card */}
              <div className="flashcard-scene">
                <button
                  type="button"
                  onClick={() => setFlipped((prev) => !prev)}
                  aria-label={flipped ? 'Show question front' : 'Flip card to reveal answer'}
                  className="flashcard-inner block w-full text-left focus:outline-none"
                  data-flipped={flipped ? 'true' : 'false'}
                >
                  {/* Front Face */}
                  <div className="flashcard-face flex min-h-[280px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {activeCard.badge}
                      </span>
                      <span className="font-mono-code text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Card {safeIndex + 1} / {activeDeck.length}
                      </span>
                    </div>

                    <p className="my-6 text-base font-bold leading-relaxed text-slate-900 dark:text-white sm:text-xl">
                      {activeCard.front}
                    </p>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3.5 font-mono-code text-[11px] font-medium text-indigo-600 dark:border-slate-800 dark:text-indigo-400">
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Tap card to flip &amp; verify answer</span>
                      </span>
                      <span>ACTIVE RECALL</span>
                    </div>
                  </div>

                  {/* Back Face */}
                  <div className="flashcard-face flashcard-back flex min-h-[280px] flex-col justify-between rounded-2xl border border-slate-200/80 border-l-4 border-l-emerald-500 bg-white p-6 shadow-xl dark:border-slate-800 dark:border-l-emerald-500 dark:bg-slate-900 sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono-code text-[10px] font-extrabold uppercase text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                        Answer &amp; Explanation
                      </span>
                      <span className="font-mono-code text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        Tap card to flip back
                      </span>
                    </div>

                    <div className="my-4 space-y-2.5">
                      <p className="text-base font-bold leading-snug text-emerald-700 dark:text-emerald-300 sm:text-lg">
                        {activeCard.backTitle}
                      </p>
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {activeCard.backDetail}
                      </p>
                    </div>

                    {activeCard.memoryHook && (
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200">
                        <span className="mr-1.5 inline-flex items-center gap-1 font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                          <Sparkles className="h-3.5 w-3.5" />
                          Concept Lock:
                        </span>
                        {activeCard.memoryHook}
                      </div>
                    )}
                  </div>
                </button>
              </div>

              {/* SM-2-Lite 3-Button Rating Loop */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <p className="font-mono-code text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Rate Recall Confidence (SM-2 Interval)
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => handleRate('again')}
                    className="flex min-h-[52px] flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-2 py-2 text-rose-700 transition hover:bg-rose-100 active:scale-[0.98] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                  >
                    <span className="text-xs font-extrabold">Again</span>
                    <span className="font-mono-code text-[10px] opacity-85">10 mins</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRate('good')}
                    className="flex min-h-[52px] flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50 px-2 py-2 text-amber-700 transition hover:bg-amber-100 active:scale-[0.98] dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                  >
                    <span className="text-xs font-extrabold">Good</span>
                    <span className="font-mono-code text-[10px] opacity-85">1–3 days</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRate('easy')}
                    className="flex min-h-[52px] flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-2 text-emerald-700 transition hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                  >
                    <span className="text-xs font-extrabold">Easy</span>
                    <span className="font-mono-code text-[10px] opacity-85">7 days</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
