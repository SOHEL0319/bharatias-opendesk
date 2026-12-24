import { useMemo, useState } from 'react';
import { CalendarCheck2, Flame, Trophy } from 'lucide-react';
import { getStudyHeatmapSummary, HeatmapCell } from '../utils/studyStreak';

interface StudyHeatmapCardProps {
  scope: string;
}

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60',
  1: 'bg-emerald-200 dark:bg-emerald-900/70 border border-emerald-300/60 dark:border-emerald-800/70',
  2: 'bg-emerald-400 dark:bg-emerald-700 border border-emerald-500/40 dark:border-emerald-600/70',
  3: 'bg-emerald-500 dark:bg-emerald-500 border border-emerald-600/40 dark:border-emerald-400/50',
  4: 'bg-emerald-600 dark:bg-emerald-400 border border-emerald-700/50 dark:border-emerald-300/60 shadow-xs shadow-emerald-500/30',
};

const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', ''];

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
    const pastCells = summary.weeks.flat().filter((c) => !c.isFuture);
    return pastCells[pastCells.length - 1] ?? null;
  });

  return (
    <section
      aria-label="Daily Study Streak and 16-Week Consistency Heatmap"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 text-[#0F172A] shadow-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
            CONSISTENCY &amp; DISCIPLINE LOG · LAST 16 WEEKS
          </p>
          <h3 className="font-editorial mt-1 text-base font-bold text-[#0F172A] dark:text-white sm:text-lg">
            Daily Streak &amp; Preparation Heatmap
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/70 bg-amber-50 px-3 py-1.5 text-amber-700 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300">
            <Flame className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="font-mono-code text-xs font-bold">
              {summary.currentStreak}d Streak
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200/70 bg-indigo-50 px-3 py-1.5 text-indigo-700 dark:border-indigo-800/50 dark:bg-indigo-950/40 dark:text-indigo-300">
            <Trophy className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="font-mono-code text-xs font-semibold">
              Best: {summary.longestStreak}d
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/70 bg-emerald-50 px-3 py-1.5 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CalendarCheck2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="font-mono-code text-xs font-semibold">
              {summary.activeDaysLast90} Active Days
            </span>
          </div>
        </div>
      </div>

      {/* Responsive full-width 16-week matrix */}
      <div className="mt-5 w-full overflow-x-auto pb-2 sm:overflow-visible sm:pb-0">
        <div className="w-full min-w-[460px] rounded-xl border border-slate-200/60 bg-slate-50/80 p-3.5 dark:border-slate-700/60 dark:bg-slate-800/50 sm:min-w-0 sm:p-4">
          {/* Month Headers Row */}
          <div className="mb-1.5 grid w-full grid-cols-[28px_1fr] items-center gap-2 sm:grid-cols-[32px_1fr] sm:gap-3">
            <span className="shrink-0" aria-hidden="true" />
            <div className="grid w-full grid-flow-col auto-cols-fr gap-1.5 sm:gap-2">
              {summary.monthLabels.map((mLabel, wIdx) => (
                <span
                  key={`month-${wIdx}`}
                  className="overflow-visible whitespace-nowrap text-center font-mono-code text-[10px] font-medium leading-none text-slate-400 dark:text-slate-500"
                >
                  {mLabel}
                </span>
              ))}
            </div>
          </div>

          {/* Left Weekday Labels + Full-Width 16-Week Activity Grid */}
          <div className="grid w-full grid-cols-[28px_1fr] items-stretch gap-2 sm:grid-cols-[32px_1fr] sm:gap-3">
            <div className="grid h-full grid-rows-7 gap-1.5 text-right sm:gap-2">
              {WEEKDAY_LABELS.map((dayLabel, idx) => (
                <span
                  key={`wd-${idx}`}
                  className="flex items-center justify-end pr-0.5 text-[10px] font-medium leading-none text-slate-400 dark:text-slate-500"
                >
                  {dayLabel}
                </span>
              ))}
            </div>

            <div className="grid w-full flex-1 grid-flow-col auto-cols-fr gap-1.5 sm:gap-2">
              {summary.weeks.map((week, wIdx) => (
                <div key={`wk-${wIdx}`} className="grid grid-rows-7 gap-1.5 sm:gap-2">
                  {week.map((cell) => {
                    if (cell.isFuture) {
                      return (
                        <span
                          key={cell.dateKey}
                          aria-hidden="true"
                          className="mx-auto aspect-square w-full max-w-[26px]"
                        />
                      );
                    }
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
                        className={`mx-auto aspect-square w-full max-w-[26px] rounded-[4px] transition-transform duration-150 hover:scale-110 hover:ring-2 hover:ring-indigo-400/70 sm:rounded-md ${
                          INTENSITY_CLASSES[cell.level]
                        } ${
                          isSelected
                            ? 'ring-2 ring-indigo-500 ring-offset-1 ring-offset-slate-50 dark:ring-indigo-400 dark:ring-offset-slate-800'
                            : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Summary Footer Strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
        <span className="font-mono-code">
          {selectedCell ? (
            <>
              <strong className="text-[#0F172A] dark:text-white">
                {formatHumanDate(selectedCell.dateKey)}:
              </strong>{' '}
              {selectedCell.count} logged {selectedCell.count === 1 ? 'action' : 'actions'} ·{' '}
              {summary.totalActivitiesLast90} total actions (90d)
            </>
          ) : (
            `${summary.totalActivitiesLast90} total study actions logged`
          )}
        </span>

        <div className="flex items-center gap-1.5 font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              aria-hidden="true"
              className={`inline-block h-3 w-3 rounded-[3px] ${INTENSITY_CLASSES[lvl]}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
