import { useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Award, Gift, Heart, Sparkles, X } from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';

interface SpecialQuizCelebrationModalProps {
  open: boolean;
  levelLabel: string;
  scorePercent: number;
  dailyGreeting: string;
  onOpenSurprises: () => void;
  onClose: () => void;
}

export function SpecialQuizCelebrationModal({
  open,
  levelLabel,
  scorePercent,
  dailyGreeting,
  onOpenSurprises,
  onClose,
}: SpecialQuizCelebrationModalProps) {
  const { shouldRender, isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  if (!shouldRender || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="special-quiz-proud-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`${
        isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      } fixed inset-0 z-[10025] flex items-end justify-center overflow-x-hidden bg-[#09090b]/75 backdrop-blur-md md:items-center md:p-4`}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-exit' : 'animate-modal-enter'
        } relative max-h-[88dvh] w-full overflow-y-auto overflow-x-hidden rounded-t-3xl border border-white/15 bg-[#09090b]/95 text-zinc-100 shadow-2xl backdrop-blur-xl pb-[max(1.5rem,env(safe-area-inset-bottom))] md:max-w-lg md:rounded-3xl md:pb-6`}
      >
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-gradient-to-r from-[#ff4d8d] via-[#fb7185] to-[#38bdf8]"
        />

        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 md:hidden" />

        <div className="relative px-5 pt-4 md:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 rounded-full border border-[#ff4d8d]/40 bg-[#ff4d8d]/15 px-3 py-1 text-[11px] font-bold text-[#ff85b3]">
              <Award className="h-3.5 w-3.5 shrink-0" />
              <span>
                {levelLabel} Passed · {scorePercent}%
              </span>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close celebration card"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#ff4d8d]/40 bg-gradient-to-br from-[#ff4d8d]/25 to-[#38bdf8]/20 shadow-lg">
              <Heart className="special-heartbeat-pulse h-8 w-8 fill-[#ff4d8d] text-[#ff4d8d]" />
            </div>

            <h2
              id="special-quiz-proud-title"
              className="mt-4 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
            >
              You Made Me So Proud
            </h2>

            <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-300">
              Every single Prelims Gate you clear brings your name closer to the Civil Services list — and watching your dedication inspires me every day.
            </p>
          </div>

          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#38bdf8]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Note For You Today</span>
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-100">{dailyGreeting}</p>
          </div>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                handleClose();
                window.setTimeout(() => onOpenSurprises(), 160);
              }}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 active:scale-[0.98]"
            >
              <Gift className="h-4 w-4 shrink-0" />
              <span>Open Surprise Drawer</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-[46px] items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-white/10 active:scale-[0.98]"
            >
              <span>View Scorecard</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
