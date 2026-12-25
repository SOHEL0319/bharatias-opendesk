import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CheckCircle2, Flame, ShieldCheck } from 'lucide-react';
import { buildTransitionGreetingOverlayData } from '../utils/levelGreetings';

export interface LevelTransitionModalProps {
  open: boolean;
  completedLevel: number;
  nextLevel: number;
  scorePercent: number;
  streakCount: number;
  nextLevelTheme?: string;
  masterLevel?: number;
  darkMode: boolean;
  onDismiss: () => void;
}

export function LevelTransitionModal({
  open,
  completedLevel,
  nextLevel,
  scorePercent,
  streakCount,
  nextLevelTheme,
  masterLevel,
  darkMode,
  onDismiss,
}: LevelTransitionModalProps) {
  const [closing, setClosing] = useState(false);

  const data = useMemo(
    () =>
      buildTransitionGreetingOverlayData({
        completedLevel,
        nextLevel,
        scorePercent,
        streakCount,
        nextLevelTheme,
        masterLevel,
      }),
    [completedLevel, nextLevel, scorePercent, streakCount, nextLevelTheme, masterLevel],
  );

  const triggerDismiss = useCallback(() => {
    setClosing((prev) => {
      if (prev) return prev;
      return true;
    });
  }, []);

  useEffect(() => {
    if (!open) {
      setClosing(false);
      return;
    }

    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const autoTimer = window.setTimeout(() => {
      if (reduced) {
        onDismiss();
      } else {
        triggerDismiss();
      }
    }, 2600);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter') {
        triggerDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(autoTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onDismiss, triggerDismiss]);

  useEffect(() => {
    if (!open || !closing) return;
    const t = window.setTimeout(() => {
      onDismiss();
    }, 180);
    return () => window.clearTimeout(t);
  }, [open, closing, onDismiss]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Level Completion Greeting"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) triggerDismiss();
      }}
      className={`${darkMode ? 'dark ' : ''}${
        closing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      } fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm`}
    >
      <div
        className={`${
          closing ? 'animate-modal-exit' : 'animate-modal-enter'
        } relative w-full max-w-md overflow-hidden rounded-2xl border border-indigo-200/80 bg-white p-6 text-center shadow-2xl dark:border-indigo-500/30 dark:bg-slate-900`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-emerald-500 via-indigo-600 to-indigo-500"
        />

        <div className="mx-auto mt-1 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-200/80 bg-emerald-50 text-emerald-600 shadow-xs animate-check-pop dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400">
          <CheckCircle2 className="h-7 w-7" strokeWidth={2} />
        </div>

        <p className="mt-4 font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          {data.badgeLabel}
        </p>

        <h2 className="mt-2 text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-xl">
          {data.headline}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {data.subline}
        </p>

        {/* Score & Streak Pill */}
        <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            {data.scoreLabel}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
            ·
          </span>
          <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
            <Flame className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            {data.streakLabel}
          </span>
        </div>

        {/* Animated Level Progress Strip */}
        <div className="mt-5 space-y-1.5 text-left">
          <div className="flex items-center justify-between font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span>{data.fromLabel}</span>
            <span className="text-indigo-600 dark:text-indigo-400">{data.toLabel}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="animate-level-progress h-full w-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-600" />
          </div>
        </div>

        <button
          type="button"
          onClick={triggerDismiss}
          className="btn-primary-lift btn-press mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          <span>{data.ctaLabel.replace(/\s*→$/, '')}</span>
          <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
