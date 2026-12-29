import { useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Heart, Sparkles, X } from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';

interface SpecialLoveLetterModalProps {
  open: boolean;
  letter: string;
  onClose: () => void;
}

export function SpecialLoveLetterModal({
  open,
  letter,
  onClose,
}: SpecialLoveLetterModalProps) {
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

  const paragraphs = letter
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="special-secret-letter-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`${
        isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      } fixed inset-0 z-[10050] flex items-end justify-center overflow-x-hidden bg-[#09090b]/80 backdrop-blur-md md:items-center md:p-4`}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-exit' : 'animate-modal-enter'
        } relative max-h-[88dvh] w-full overflow-y-auto overflow-x-hidden rounded-t-3xl border border-white/15 bg-[#09090b]/95 text-zinc-100 shadow-2xl backdrop-blur-xl pb-[max(1.5rem,env(safe-area-inset-bottom))] md:max-w-lg md:rounded-3xl md:pb-6`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,77,141,0.28), transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.22), transparent 70%)' }}
        />

        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 md:hidden" />

        <header className="relative flex items-center justify-between gap-3 border-b border-white/10 px-5 pb-4 pt-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#ff4d8d]/40 bg-[#ff4d8d]/15 text-[#ff4d8d] shadow-inner">
              <Heart className="special-heartbeat-pulse h-5 w-5 fill-current" />
            </span>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#38bdf8]">
                <Sparkles className="h-3 w-3" />
                <span>Secret 5-Tap Letter</span>
              </span>
              <h2
                id="special-secret-letter-title"
                className="truncate text-base font-bold tracking-tight text-white md:text-lg"
              >
                Just Between Us Two
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close secret love letter"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="relative space-y-4 px-5 py-5 md:px-6">
          <div className="space-y-3.5 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
            {paragraphs.map((para, idx) => (
              <p
                key={idx}
                className="whitespace-pre-line text-sm leading-relaxed text-zinc-200 sm:text-[15px]"
              >
                {para}
              </p>
            ))}
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 active:scale-[0.98]"
          >
            <Heart className="h-4 w-4 fill-white" />
            <span>Back to Study Desk</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
