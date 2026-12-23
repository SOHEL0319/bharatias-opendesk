import { useMemo, useState } from 'react';
import { CalendarDays, Flame, Trophy } from 'lucide-react';
import { getStudyHeatmapSummary, HeatmapCell } from '../utils/studyStreak';

interface StudyHeatmapCardProps {
  scope: string;
}

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'border-[#E5E0D5] bg-white hover:border-[#C9A962]',
  1: 'border-[#E5D3A3] bg-[#F5E6B3] hover:border-[#B48A3E]',
  2: 'border-[#D9BA6B] bg-[#DFC17B] hover:border-[#B48A3E]',
  3: 'border-[#B48A3E] bg-[#C9A962] hover:border-[#0F172A]',
  4: 'border-[#8C6826] bg-[#B48A3E] hover:border-[#0F172A]',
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
      className="rounded-xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-[#F8F6F1] p-4 text-[#0F172A] shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.18em] text-[#B48A3E]">
            CONSISTENCY &amp; DISCIPLINE LOG · LAST 12 WEEKS
          </p>
          <h3 className="font-editorial mt-1 text-base font-bold text-[#0F172A]">
            Daily Streak &amp; Preparation Heatmap
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1.5">
            <Flame className="h-3.5 w-3.5 text-[#B48A3E]" />
            <span className="font-mono-code text-xs font-extrabold text-[#0F172A]">
              {summary.currentStreak}d Streak
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1.5">
            <Trophy className="h-3.5 w-3.5 text-[#B48A3E]" />
            <span className="font-mono-code text-xs font-semibold text-[#475569]">
              Best: {summary.longestStreak}d
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-white px-2.5 py-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-emerald-700" />
            <span className="font-mono-code text-xs font-semibold text-[#475569]">
              {summary.activeDaysLast90} Active Days
            </span>
          </div>
        </div>
      </div>

      {/* 12-week grid */}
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
                      isSelected ? 'ring-2 ring-[#B48A3E] ring-offset-1 ring-offset-[#F8F6F1]' : ''
                    }`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E0D5] pt-2.5 text-[11px] text-[#475569]">
        <span className="font-mono-code">
          {selectedCell ? (
            <>
              <strong className="text-[#0F172A]">{formatHumanDate(selectedCell.dateKey)}:</strong>{' '}
              {selectedCell.count} logged {selectedCell.count === 1 ? 'session' : 'sessions'} ·{' '}
              {summary.totalActivitiesLast90} total actions (90d)
            </>
          ) : (
            `${summary.totalActivitiesLast90} total study actions logged`
          )}
        </span>

        <div className="flex items-center gap-1.5 font-mono-code text-[10px] text-[#64748B]">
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
