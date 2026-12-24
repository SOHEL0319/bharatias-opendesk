import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock3, X } from 'lucide-react';
import {
  STUDY_REMINDER_EVENT,
  StudyReminderBannerDetail,
} from '../utils/studyReminders';

interface StudyReminderToastProps {
  darkMode?: boolean;
}

export function StudyReminderToast({ darkMode = false }: StudyReminderToastProps) {
  const [banner, setBanner] = useState<StudyReminderBannerDetail | null>(null);

  useEffect(() => {
    const onReminder = (event: Event) => {
      const custom = event as CustomEvent<StudyReminderBannerDetail>;
      if (!custom.detail) return;
      setBanner(custom.detail);
    };
    window.addEventListener(STUDY_REMINDER_EVENT, onReminder);
    return () => window.removeEventListener(STUDY_REMINDER_EVENT, onReminder);
  }, []);

  if (!banner || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={`${
        darkMode ? 'dark' : ''
      } pointer-events-none fixed inset-x-4 top-4 z-[9998] flex justify-center sm:inset-x-auto sm:right-5 sm:top-5 sm:justify-end`}
    >
      <div className="modal-fade-slide-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3.5 text-slate-900 shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100">
        <img
          src="/ias-opendesk-logo.png"
          alt="BharatIAS crest"
          className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold tracking-tight text-slate-900 dark:text-white">
              {banner.title}
            </p>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
              <Clock3 className="h-3 w-3" strokeWidth={1.75} />
              {banner.slotLabel}
            </span>
          </div>

          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {banner.message}
          </p>

          <div className="mt-2 flex items-center justify-between gap-2">
            {banner.levelNumber ? (
              <span className="font-mono-code text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                Level {banner.levelNumber} Session
              </span>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <X className="h-3 w-3" strokeWidth={1.75} />
              <span>Dismiss</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
