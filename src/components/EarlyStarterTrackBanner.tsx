import { useEffect, useState } from 'react';
import { CalendarClock, ChevronDown, ChevronUp, GraduationCap } from 'lucide-react';
import { useOptionalAppHistory } from '../hooks/useAppHistory';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';

interface EarlyStarterTrackBannerProps {
  enabled: boolean;
  completedGoldLevels: number;
  onToggle: (enabled: boolean) => void;
}

export function EarlyStarterTrackBanner({ enabled, completedGoldLevels, onToggle }: EarlyStarterTrackBannerProps) {
  const partnerActive = useSpecialPartnerMode();
  const [showScheduleDetails, setShowScheduleDetails] = useState(false);
  const appHistory = useOptionalAppHistory();

  useEffect(() => {
    if (!appHistory) return;
    return appHistory.registerPanelHandler('early_starter', () => setShowScheduleDetails(false));
  }, [appHistory]);

  const toggleDetails = () => {
    setShowScheduleDetails((prev) => {
      const next = !prev;
      if (next) {
        appHistory?.openPanel('early_starter', () => setShowScheduleDetails(false));
      } else {
        appHistory?.closePanel('early_starter');
      }
      return next;
    });
  };

  const remaining = Math.max(0, 180 - completedGoldLevels);
  const studyWeeks = Math.ceil(remaining / 4);
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + studyWeeks * 7);
  const dateLabel = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' }).format(targetDate);

  return (
    <section
      className={`flex flex-wrap items-center justify-between gap-3 border p-4 shadow-xs ${
        partnerActive
          ? 'partner-glass-card rounded-3xl bg-white dark:bg-zinc-950/90'
          : 'rounded-2xl border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl p-2.5 ${
              partnerActive
                ? 'bg-rose-50 text-[#ff4d8d] dark:bg-rose-500/15 dark:text-rose-300'
                : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400'
            }`}
          >
            <GraduationCap className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Class 10–12 Early Starter Track
              </h3>
              {enabled && (
                <span className="rounded-lg border border-indigo-200/70 bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                  Foundation Pace · Levels 1–180
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {enabled
                ? `1.5 hours on 4 study days/week · weekend-only recap tests · Gold-tier estimate: ${dateLabel} (${remaining} levels remaining).`
                : 'A school-aware Gold-tier schedule with shorter study sessions and weekend recap tests.'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleDetails}
            aria-expanded={showScheduleDetails}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50"
          >
            <span>{showScheduleDetails ? 'Hide Schedule' : 'Track Schedule'}</span>
            {showScheduleDetails ? (
              <ChevronUp className="h-3.5 w-3.5" strokeWidth={2} />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" strokeWidth={2} />
            )}
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => {
              const next = !enabled;
              onToggle(next);
              if (next && !showScheduleDetails) {
                setShowScheduleDetails(true);
                appHistory?.openPanel('early_starter', () => setShowScheduleDetails(false));
              }
            }}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
              enabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <CalendarClock
              className={`h-4 w-4 ${
                enabled
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-indigo-600 dark:text-indigo-400'
              }`}
              strokeWidth={1.75}
            />
            <span>{enabled ? 'Track enabled' : 'Enable foundation pace'}</span>
          </button>
        </div>
      </div>

      {showScheduleDetails && (
        <div className="mt-1 grid w-full gap-2.5 border-t border-slate-100 pt-3 text-xs text-slate-600 sm:grid-cols-3 dark:border-slate-800 dark:text-slate-300">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Mon–Thu Core
            </span>
            <p className="mt-1">
              1.5 hrs/day NCERT + Polity/Geography conceptual foundation without school overload.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Weekend Recap
            </span>
            <p className="mt-1">
              Consolidated 30Q recall check + short-note consolidation every Saturday/Sunday.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Gold Target
            </span>
            <p className="mt-1">
              Projected Gold (1–180) completion:{' '}
              <strong className="text-slate-900 dark:text-white">{dateLabel}</strong> ({remaining}{' '}
              levels left).
            </p>
          </div>
        </div>
      )}
    </section>
  );
}