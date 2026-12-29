import { useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Award, Gift, Heart, Sparkles, X } from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { CoupleMemoryTrophy } from './coupleStorage';

interface CoupleQuizProudModalProps {
  trophy: CoupleMemoryTrophy | null;
  onViewMilestones: () => void;
  onClose: () => void;
}

export function CoupleQuizProudModal({
  trophy,
  onViewMilestones,
  onClose,
}: CoupleQuizProudModalProps) {
  const open = Boolean(trophy);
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

  if (!shouldRender || !trophy || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="couple-proud-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`${
        isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      } fixed inset-0 z-[10030] flex items-end justify-center overflow-x-hidden bg-[#09090b]/80 backdrop-blur-md md:items-center md:p-4`}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-exit' : 'animate-modal-enter'
        } relative max-h-[88dvh] w-full overflow-y-auto overflow-x-hidden rounded-t-3xl border border-white/15 bg-[#09090b]/95 text-zinc-100 shadow-2xl backdrop-blur-xl pb-[max(1.5rem,env(safe-area-inset-bottom))] md:max-w-lg md:rounded-3xl md:pb-6`}
      >
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-gradient-to-r from-[#ff4d8d] via-fuchsia-400 to-[#38bdf8]"
        />

        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 md:hidden" />

        <div className="space-y-4 px-5 pt-4 md:px-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d8d]/40 bg-[#ff4d8d]/15 px-3 py-1 font-mono-code text-[11px] font-bold text-[#ff85b3]">
              <Award className="h-3.5 w-3.5" />
              <span>
                Level {trophy.levelNumber} Passed · {trophy.scorePercent}%
              </span>
            </span>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close proud celebration"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#ff4d8d]/45 bg-gradient-to-br from-[#ff4d8d]/25 to-[#38bdf8]/20 shadow-lg">
              <Heart className="special-heartbeat-pulse h-8 w-8 fill-[#ff4d8d] text-[#ff4d8d]" />
            </div>
            <h2
              id="couple-proud-title"
              className="mt-3.5 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
            >
              You Made Me So Proud
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-200">{trophy.loveNote}</p>
          </div>

          <div className="rounded-2xl border border-[#38bdf8]/40 bg-gradient-to-br from-[#ff4d8d]/10 via-zinc-900 to-[#38bdf8]/10 p-4">
            <div className="flex items-center gap-2 font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#7dd3fc]">
              <Gift className="h-3.5 w-3.5 text-[#ff4d8d]" />
              <span>Romantic Reward Unlocked</span>
            </div>
            <p className="mt-1.5 text-base font-bold text-white">{trophy.couponTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-300">
              {trophy.couponDescription}
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs text-zinc-300">
            <Sparkles className="h-4 w-4 shrink-0 text-[#38bdf8]" />
            <span>Memory Trophy Card saved permanently to Love &amp; Milestones.</span>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                handleClose();
                window.setTimeout(() => onViewMilestones(), 160);
              }}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" />
              <span>View Love &amp; Milestones</span>
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-[46px] items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-white/10"
            >
              <span>Continue</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
