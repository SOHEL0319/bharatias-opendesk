import { useMemo, useState } from 'react';
import { ArrowRight, Target } from 'lucide-react';
import { AppUserState } from '../types/curriculum';
import {
  computeSyllabusProgress,
  CoreSyllabusSubjectKey,
  SubjectSyllabusMetric,
} from '../utils/syllabusProgress';

interface SubjectSyllabusPieTrackerProps {
  userState: AppUserState;
  onJumpToLevel?: (levelNumber: number) => void;
  compact?: boolean;
}

export function SubjectSyllabusPieTracker({
  userState,
  onJumpToLevel,
  compact = false,
}: SubjectSyllabusPieTrackerProps) {
  const progress = useMemo(() => computeSyllabusProgress(userState), [userState]);

  const [selectedSubjectKey, setSelectedSubjectKey] = useState<CoreSyllabusSubjectKey>(
    () => progress.subjects[0]?.key ?? 'polity',
  );

  const selectedSubject: SubjectSyllabusMetric =
    progress.subjects.find((s) => s.key === selectedSubjectKey) ?? progress.subjects[0];

  const overallBarWidth = Math.min(100, Math.max(0, progress.exactPercentage));

  return (
    <section
      aria-label="Subject Mastery & Curriculum Progress"
      className="space-y-4"
    >
      {/* 1. Single Slim Overall Progress Card */}
      <div
        className={`rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 ${
          compact ? 'p-4' : 'p-5 sm:p-6'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
            Overall Progress
          </h3>
          <span className="inline-flex items-center rounded-full border border-indigo-200/70 bg-indigo-50 px-3 py-1 font-mono-code text-xs font-semibold tabular-nums text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
            {progress.completedUnits.toLocaleString()} / {progress.totalUnits.toLocaleString()} Units · {progress.displayPercentage}
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={Math.round(progress.exactPercentage)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Overall syllabus completion"
          className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        >
          <div
            className="h-full rounded-full bg-indigo-600 transition-[width] duration-500 ease-out dark:bg-indigo-500"
            style={{ width: `${overallBarWidth}%` }}
          />
        </div>

        <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
          Every cleared level completes 3 units across your active subjects.
        </p>
      </div>

      {/* 2. Clean 2-Column Linear Subject Rows */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {progress.subjects.map((subj, idx) => {
          const isSelected = subj.key === selectedSubject.key;
          const pctRounded = Math.round(subj.exactPercentage);
          const barWidth = Math.min(100, Math.max(0, subj.exactPercentage));
          const spanFullOnDesktop =
            progress.subjects.length % 2 === 1 && idx === progress.subjects.length - 1;

          return (
            <button
              key={subj.key}
              type="button"
              onClick={() => setSelectedSubjectKey(subj.key)}
              aria-pressed={isSelected}
              className={`select-pill w-full rounded-xl border px-4 py-3.5 text-left transition-colors ${
                spanFullOnDesktop ? 'md:col-span-2' : ''
              } ${
                isSelected
                  ? 'border-indigo-400 bg-indigo-50/40 ring-1 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/30'
                  : 'border-slate-200/80 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: subj.accentHex }}
                  />
                  <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {subj.label}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-2 font-mono-code text-xs tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">
                    {subj.completedUnits} / {subj.totalUnits}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {pctRounded}%
                  </span>
                </span>
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full transition-[width] duration-500 ease-out"
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: subj.accentHex,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. Selected Subject Tier Breakdown & Direct Jump Action */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-md px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: selectedSubject.accentHex }}
              >
                {selectedSubject.shortTag}
              </span>
              <span className="font-mono-code text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {selectedSubject.currentTierSummary}
              </span>
            </div>
            <h4 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white sm:text-base">
              {selectedSubject.label}
            </h4>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {selectedSubject.gsFocus}
            </p>
          </div>

          {onJumpToLevel && (
            <button
              type="button"
              onClick={() => onJumpToLevel(selectedSubject.nextRecommendedLevel)}
              className="btn-primary-lift btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              <Target className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>
                Jump to {selectedSubject.label.split(' ')[0]} · Level {selectedSubject.nextRecommendedLevel}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {selectedSubject.tierBreakdown.map((tier) => (
            <div
              key={tier.tierId}
              className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="flex items-center justify-between gap-2 font-mono-code text-[11px]">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {tier.tierLabel}
                </span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {Math.round(tier.percentage)}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
                <div
                  className="h-full rounded-full transition-[width] duration-500 ease-out"
                  style={{
                    width: `${Math.min(100, Math.max(0, tier.percentage))}%`,
                    backgroundColor: selectedSubject.accentHex,
                  }}
                />
              </div>
              <p className="mt-1 font-mono-code text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {tier.completedUnits}/{tier.totalUnits} units
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
