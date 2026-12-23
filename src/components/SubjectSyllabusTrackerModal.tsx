import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { PieChart, X } from 'lucide-react';
import { AppUserState } from '../types/curriculum';
import { SubjectSyllabusPieTracker } from './SubjectSyllabusPieTracker';

interface SubjectSyllabusTrackerModalProps {
  open: boolean;
  userState: AppUserState;
  onJumpToLevel: (levelNumber: number) => void;
  onClose: () => void;
}

export function SubjectSyllabusTrackerModal({
  open,
  userState,
  onJumpToLevel,
  onClose,
}: SubjectSyllabusTrackerModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const darkMode = Boolean(userState.darkMode);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Subject Syllabus Completion Tracker"
      className={`fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden ${
        darkMode
          ? 'dark bg-slate-950 text-slate-100'
          : 'bg-[#F8F9FB] text-[#0F172A]'
      }`}
    >
      <header className="shrink-0 border-b border-slate-200/90 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B48A3E] dark:border-[#C9A962]/50 dark:bg-amber-950/40 dark:text-[#C9A962]">
                <PieChart className="h-3 w-3 shrink-0" />
                <span>M.R.S. · SYLLABUS TELEMETRY</span>
              </span>
              <span className="font-mono-code text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                730 Levels · 2,190 Reading Units
              </span>
            </div>
            <h2 className="font-editorial mt-1 truncate text-base font-bold text-[#0F172A] dark:text-white sm:text-xl">
              Subject Syllabus Completion Tracker
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Syllabus Tracker"
            className="btn-luxury inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A] hover:border-[#B48A3E] hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-[#C9A962]"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
        <div className="mx-auto w-full max-w-5xl pb-8">
          <SubjectSyllabusPieTracker
            userState={userState}
            onJumpToLevel={onJumpToLevel}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
