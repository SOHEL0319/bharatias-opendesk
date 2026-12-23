import { useEffect, useMemo, useState } from 'react';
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

  useEffect(() => {
    if (!open) return;
    setProgressMap(loadFlashcardProgressMap(scope));
    setFlipped(false);
    setCardIndex(0);
    setReviewedThisSession(0);

    Promise.all(units.map((u) => loadAcademyEnrichmentForUnit(u.unitId))).then(() => {
      setEnrichmentTick((t) => t + 1);
    });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, scope, units, onClose]);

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
    } else if (filter !== 'due' && activeDeck.length > 0) {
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
      className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#090A0E] text-[#F5F2EB]"
    >
      {/* Top Bar */}
      <header className="shrink-0 border-b border-[#C9A962]/30 bg-[#0D1017] px-4 py-3 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A962]/50 bg-[#141720] px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#C9A962]">
                <Layers className="h-3 w-3 shrink-0" />
                <span>SM-2 Active Recall · Level {levelNumber}</span>
              </span>
              <span className="rounded-full bg-[#C9A962] px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold text-[#090A0E]">
                {dueCount} Due Now
              </span>
            </div>
            <h2 className="font-editorial mt-1 truncate text-base font-bold text-white sm:text-xl">
              Spaced Repetition Flashcards
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Flashcards modal"
            className="btn-luxury inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#C9A962]/60 bg-[#141720] px-3 py-2 text-xs font-bold text-[#C9A962] hover:bg-[#C9A962] hover:text-[#090A0E]"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </header>

      {/* Scrollable Deck Area */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
        <div className="mx-auto w-full max-w-2xl space-y-5 pb-8">
          {/* Deck Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Flashcard deck filter">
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
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === t.id}
                  onClick={() => {
                    setFilter(t.id);
                    setCardIndex(0);
                    setFlipped(false);
                  }}
                  className={`btn-luxury min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    filter === t.id
                      ? 'border border-[#C9A962] bg-[#C9A962] text-[#090A0E]'
                      : 'border border-[#23262E] bg-[#101219] text-slate-200 hover:border-[#C9A962]/60'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <span className="font-mono-code text-[11px] text-slate-300">
              Reviewed: {reviewedThisSession}
            </span>
          </div>

          {!activeCard ? (
            <div className="rounded-2xl border border-[#C9A962]/40 bg-[#101219] p-8 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
              <h3 className="font-editorial mt-3 text-lg font-bold text-white">
                No Cards in This View Yet
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                Switch to Short Notes or Due Queue to review key articles, acts, and memory hooks.
              </p>
            </div>
          ) : (
            <>
              {dueCount === 0 && filter === 'due' && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-200">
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
                  <div className="flashcard-face flex min-h-[270px] flex-col justify-between rounded-2xl border border-[#C9A962]/55 bg-[#101219] p-5 shadow-2xl sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-[#090A0E] px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase text-[#C9A962]">
                        {activeCard.badge}
                      </span>
                      <span className="font-mono-code text-[11px] text-slate-300">
                        Card {safeIndex + 1} / {activeDeck.length}
                      </span>
                    </div>

                    <p className="font-editorial my-6 text-base font-bold leading-[1.65] text-white sm:text-xl">
                      {activeCard.front}
                    </p>

                    <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono-code text-[11px] text-[#C9A962]">
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Tap card to flip &amp; verify answer</span>
                      </span>
                      <span>ACTIVE RECALL</span>
                    </div>
                  </div>

                  {/* Back Face */}
                  <div className="flashcard-face flashcard-back flex min-h-[270px] flex-col justify-between rounded-2xl border border-emerald-500/60 bg-[#141720] p-5 shadow-2xl sm:p-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-emerald-500/20 px-2.5 py-1 font-mono-code text-[10px] font-extrabold uppercase text-emerald-300">
                        Answer &amp; Explanation
                      </span>
                      <span className="font-mono-code text-[10px] text-slate-300">
                        Tap card to flip back
                      </span>
                    </div>

                    <div className="my-4 space-y-2.5">
                      <p className="font-editorial text-base font-bold leading-snug text-emerald-200 sm:text-lg">
                        {activeCard.backTitle}
                      </p>
                      <p className="text-sm leading-[1.7] text-[#F5F2EB]">
                        {activeCard.backDetail}
                      </p>
                    </div>

                    {activeCard.memoryHook && (
                      <div className="rounded-xl border border-[#C9A962]/45 bg-[#090A0E] px-3.5 py-2.5 text-xs text-[#C9A962]">
                        <Sparkles className="mr-1.5 inline h-3.5 w-3.5" />
                        <strong>Hook:</strong> {activeCard.memoryHook}
                      </div>
                    )}
                  </div>
                </button>
              </div>

              {/* SM-2-Lite 3-Button Rating Loop */}
              <div className="rounded-2xl border border-[#23262E] bg-[#101219] p-4">
                <p className="font-mono-code text-center text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Rate Recall Confidence (SM-2 Interval)
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleRate('again')}
                    className="btn-luxury flex min-h-[48px] flex-col items-center justify-center rounded-xl border border-rose-500/60 bg-rose-950/35 px-2 py-2 text-rose-200 hover:bg-rose-900/50"
                  >
                    <span className="text-xs font-extrabold">Again</span>
                    <span className="font-mono-code text-[10px] opacity-85">10 mins</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRate('good')}
                    className="btn-luxury flex min-h-[48px] flex-col items-center justify-center rounded-xl border border-[#C9A962] bg-[#141720] px-2 py-2 text-[#C9A962] hover:bg-[#C9A962] hover:text-[#090A0E]"
                  >
                    <span className="text-xs font-extrabold">Good</span>
                    <span className="font-mono-code text-[10px] opacity-85">1–3 days</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRate('easy')}
                    className="btn-luxury flex min-h-[48px] flex-col items-center justify-center rounded-xl border border-emerald-500/70 bg-emerald-950/35 px-2 py-2 text-emerald-200 hover:bg-emerald-900/50"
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
