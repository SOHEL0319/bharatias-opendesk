import { CalendarClock, GraduationCap } from 'lucide-react';

interface EarlyStarterTrackBannerProps {
  enabled: boolean;
  completedGoldLevels: number;
  onToggle: (enabled: boolean) => void;
}

export function EarlyStarterTrackBanner({ enabled, completedGoldLevels, onToggle }: EarlyStarterTrackBannerProps) {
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
        <label className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-xs font-bold text-[#0F172A]">
          <CalendarClock className="h-4 w-4 text-[#B45309]" />
          <span>{enabled ? 'Track enabled' : 'Enable foundation pace'}</span>
          <input type="checkbox" checked={enabled} onChange={(event) => onToggle(event.target.checked)} className="h-4 w-4 accent-[#B45309]" />
        </label>
      </div>
    </section>
  );
}