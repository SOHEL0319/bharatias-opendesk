import { useEffect, useState } from 'react';
import { CalendarClock, ChevronDown, ChevronUp, GraduationCap } from 'lucide-react';
import { useOptionalAppHistory } from '../hooks/useAppHistory';

interface EarlyStarterTrackBannerProps {
  enabled: boolean;
  completedGoldLevels: number;
  onToggle: (enabled: boolean) => void;
}

export function EarlyStarterTrackBanner({ enabled, completedGoldLevels, onToggle }: EarlyStarterTrackBannerProps) {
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
    <section className={`mt-4 border p-3.5 sm:p-4 ${enabled ? 'border-[#B45309]/60 bg-[#FAF9F6]' : 'border-slate-200 bg-white'}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#0F172A] text-amber-300"><GraduationCap className="h-4 w-4" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-extrabold text-[#0F172A]">Class 10–12 Early Starter Track</h3>
              {enabled && <span className="font-mono-code border border-[#B45309]/40 bg-white px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#B45309]">School + IAS Foundation Pace · Levels 1–180</span>}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{enabled ? `1.5 hours on 4 study days/week · weekend-only recap tests · Gold-tier estimate: ${dateLabel} (${remaining} levels remaining).` : 'A school-aware Gold-tier schedule with shorter study sessions and weekend recap tests.'}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleDetails}
            aria-expanded={showScheduleDetails}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-bold text-[#0F172A] hover:border-[#B45309]"
          >
            <span>{showScheduleDetails ? 'Hide Schedule' : 'Track Schedule'}</span>
            {showScheduleDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          <label className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-bold text-[#0F172A]">
            <CalendarClock className="h-4 w-4 text-[#B45309]" />
            <span>{enabled ? 'Track enabled' : 'Enable foundation pace'}</span>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => {
                const next = event.target.checked;
                onToggle(next);
                if (next && !showScheduleDetails) {
                  setShowScheduleDetails(true);
                  appHistory?.openPanel('early_starter', () => setShowScheduleDetails(false));
                }
              }}
              className="h-4 w-4 accent-[#B45309]"
            />
          </label>
        </div>
      </div>

      {showScheduleDetails && (
        <div className="mt-3 grid gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-700 sm:grid-cols-3">
          <div className="rounded-md border border-slate-200 bg-white p-2.5">
            <span className="font-mono-code text-[10px] font-bold uppercase text-[#B45309]">Mon–Thu Core</span>
            <p className="mt-0.5">1.5 hrs/day NCERT + Polity/Geography conceptual foundation without school overload.</p>
          </div>
          <div className="rounded-md border border-slate-200 bg-white p-2.5">
            <span className="font-mono-code text-[10px] font-bold uppercase text-[#B45309]">Weekend Recap</span>
            <p className="mt-0.5">Consolidated 30Q recall check + short-note consolidation every Saturday/Sunday.</p>
          </div>
          <div className="rounded-md border border-slate-200 bg-white p-2.5">
            <span className="font-mono-code text-[10px] font-bold uppercase text-[#B45309]">Gold Target</span>
            <p className="mt-0.5">Projected Gold (1–180) completion: <strong>{dateLabel}</strong> ({remaining} levels left).</p>
          </div>
        </div>
      )}
    </section>
  );
}