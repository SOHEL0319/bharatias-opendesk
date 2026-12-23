import { useMemo, useState } from 'react';
import { CalendarDays, Flame, Trophy } from 'lucide-react';
import { getStudyHeatmapSummary, HeatmapCell } from '../utils/studyStreak';

interface StudyHeatmapCardProps {
  scope: string;
}

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'border-[#23262E] bg-[#141720] hover:border-[#C9A962]/40',
  1: 'border-[#C9A962]/30 bg-[#3B3018] hover:border-[#C9A962]/70',
  2: 'border-[#C9A962]/55 bg-[#6E5623] hover:border-[#C9A962]',
  3: 'border-[#C9A962]/80 bg-[#A7883E] hover:border-[#F5E6B3]',
  4: 'border-[#F5E6B3] bg-[#C9A962] hover:border-white',
};

function formatHumanDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

export function StudyHeatmapCard({ scope }: StudyHeatmapCardProps) {
  const summary = useMemo(() => getStudyHeatmapSummary(scope), [scope]);
  const [selectedCell, setSelectedCell] = useState<HeatmapCell | null>(() => {
    const flat = summary.weeks.flat();
    return flat[flat.length - 1] ?? null;
  });

  return (
    <section
      aria-label="Daily Study Streak and 12-Week Consistency Heatmap"
      className="rounded-xl border border-[#23262E] bg-[#090A0E] p-4 text-[#F5F2EB] shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.18em] text-[#C9A962]">
            CONSISTENCY &amp; DISCIPLINE LOG · LAST 12 WEEKS
          </p>
          <h3 className="font-editorial mt-1 text-base font-bold text-white">
            Daily Streak &amp; Preparation Heatmap
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A962]/45 bg-[#12141B] px-2.5 py-1.5">
            <Flame className="h-3.5 w-3.5 text-[#C9A962]" />
            <span className="font-mono-code text-xs font-extrabold text-white">
              {summary.currentStreak}d Streak
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#23262E] bg-[#12141B] px-2.5 py-1.5">
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
            <span className="font-mono-code text-xs font-semibold text-slate-200">
              Best: {summary.longestStreak}d
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#23262E] bg-[#12141B] px-2.5 py-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-emerald-300" />
            <span className="font-mono-code text-xs font-semibold text-slate-200">
              {summary.activeDaysLast90} Active Days
            </span>
          </div>
        </div>
      </div>

      {/* 12-week grid (responsive horizontal scroll safe on very narrow phones) */}
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="inline-flex min-w-full justify-between gap-1.5 sm:gap-2">
          {summary.weeks.map((week, wIdx) => (
            <div key={`wk-${wIdx}`} className="flex flex-col gap-1.5">
              {week.map((cell) => {
                const isSelected = selectedCell?.dateKey === cell.dateKey;
                const readableDate = formatHumanDate(cell.dateKey);
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedCell(cell)}
                    onMouseEnter={() => setSelectedCell(cell)}
                    onFocus={() => setSelectedCell(cell)}
                    aria-label={`${readableDate}: ${cell.count} study ${cell.count === 1 ? 'action' : 'actions'}`}
                    title={`${readableDate}: ${cell.count} study ${cell.count === 1 ? 'action' : 'actions'}`}
                    className={`h-3.5 w-3.5 rounded-[4px] border transition-transform sm:h-4 sm:w-4 ${INTENSITY_CLASSES[cell.level]} ${
                      isSelected ? 'ring-2 ring-[#C9A962] ring-offset-1 ring-offset-[#090A0E]' : ''
                    }`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1D2028] pt-2.5 text-[11px] text-slate-300">
        <span className="font-mono-code">
          {selectedCell ? (
            <>
              <strong className="text-[#C9A962]">{formatHumanDate(selectedCell.dateKey)}:</strong>{' '}
              {selectedCell.count} logged {selectedCell.count === 1 ? 'session' : 'sessions'} ·{' '}
              {summary.totalActivitiesLast90} total actions (90d)
            </>
          ) : (
            `${summary.totalActivitiesLast90} total study actions logged`
          )}
        </span>

        <div className="flex items-center gap-1.5 font-mono-code text-[10px] text-slate-400">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              aria-hidden="true"
              className={`inline-block h-2.5 w-2.5 rounded-[3px] border ${INTENSITY_CLASSES[lvl]}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
