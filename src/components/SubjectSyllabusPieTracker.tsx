import { CSSProperties, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Layers, PieChart, Target } from 'lucide-react';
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

  // Hero SVG donut geometry
  const heroRadius = 64;
  const heroCircumference = 2 * Math.PI * heroRadius;
  const heroRatio = Math.max(0, Math.min(1, progress.exactRatio));
  const heroTargetOffset = heroCircumference * (1 - heroRatio);

  return (
    <section
      aria-label="Interactive Subject Syllabus Completion Tracker"
      className={`rounded-2xl border border-[#23262E] bg-[#090A0E] text-[#F5F2EB] shadow-sm ${
        compact ? 'p-4' : 'p-4 sm:p-6'
      }`}
    >
      {/* Top Header + Hero Donut Row */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          {/* Overall Hero SVG Donut */}
          <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 160 160"
              className="h-full w-full drop-shadow-[0_0_14px_rgba(201,169,98,0.16)]"
              role="img"
              aria-label={`Overall syllabus completion ${progress.displayPercentage} (${progress.completedUnits} of ${progress.totalUnits} units)`}
            >
              <defs>
                <linearGradient id="iasGoldHeroGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F5E6B3" />
                  <stop offset="55%" stopColor="#C9A962" />
                  <stop offset="100%" stopColor="#9A7B3C" />
                </linearGradient>
              </defs>

              {/* Outer fine institutional tick ring */}
              <circle
                cx="80"
                cy="80"
                r="74"
                fill="none"
                stroke="#23262E"
                strokeWidth="1.5"
                strokeDasharray="2 5"
              />

              {/* Background Track Ring */}
              <circle
                cx="80"
                cy="80"
                r={heroRadius}
                fill="none"
                stroke="#181B24"
                strokeWidth="12"
              />

              {/* Animated Gold Progress Arc */}
              <circle
                cx="80"
                cy="80"
                r={heroRadius}
                fill="none"
                stroke="url(#iasGoldHeroGradient)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={heroCircumference}
                transform="rotate(-90 80 80)"
                className="syllabus-donut-arc"
                style={
                  {
                    '--donut-circumference': `${heroCircumference}`,
                    '--donut-target': `${heroTargetOffset}`,
                    strokeDashoffset: heroTargetOffset,
                  } as CSSProperties
                }
              />
            </svg>

            {/* Centered Metric Readout */}
            <div className="syllabus-center-fade pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono-code text-[9px] font-bold uppercase tracking-[0.18em] text-[#C9A962]">
                OVERALL
              </span>
              <span className="font-editorial text-2xl font-extrabold tracking-tight text-white">
                {progress.displayPercentage}
              </span>
              <span className="font-mono-code text-[10px] font-semibold text-slate-300">
                {progress.completedUnits}/{progress.totalUnits} units
              </span>
            </div>
          </div>

          <div className="text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A962]/45 bg-[#12141B] px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-[0.16em] text-[#C9A962]">
              <PieChart className="h-3 w-3" />
              <span>730-LEVEL SYLLABUS ANALYTICS</span>
            </div>
            <h3 className="font-editorial mt-2 text-lg font-bold text-white sm:text-xl">
              Subject Syllabus Completion Tracker
            </h3>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-300">
              Live unit mastery across all <strong>730 levels ({progress.totalUnits.toLocaleString()} units)</strong>.
              Tap any subject donut chart below to inspect tier breakdown and jump straight to its next study level.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="rounded-lg border border-[#23262E] bg-[#12141B] px-2.5 py-1 font-mono-code text-[11px] font-bold text-emerald-300">
                Cleared: {progress.completedLevels}/{progress.totalLevels} Levels
              </span>
              <span className="rounded-lg border border-[#23262E] bg-[#12141B] px-2.5 py-1 font-mono-code text-[11px] font-bold text-[#F5E6B3]">
                Remaining: {progress.remainingUnits.toLocaleString()} Units
              </span>
              <span className="rounded-lg border border-[#C9A962]/40 bg-[#18140B] px-2.5 py-1 font-mono-code text-[11px] font-bold text-[#C9A962]">
                {progress.currentRankLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Subject-Wise Mini Donut Charts Grid (2 cols mobile, 3-4 cols desktop) */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {progress.subjects.map((subj, idx) => {
          const isSelected = subj.key === selectedSubject.key;
          const miniRadius = 32;
          const miniCircumference = 2 * Math.PI * miniRadius;
          const miniOffset = miniCircumference * (1 - Math.max(0, Math.min(1, subj.exactRatio)));

          return (
            <button
              key={subj.key}
              type="button"
              onClick={() => setSelectedSubjectKey(subj.key)}
              aria-pressed={isSelected}
              className={`group btn-luxury flex flex-col items-center rounded-xl border p-3 text-center transition ${
                isSelected
                  ? 'border-[#C9A962] bg-[#151822] shadow-[0_0_20px_rgba(201,169,98,0.14)]'
                  : 'border-[#23262E] bg-[#11131A] hover:border-[#C9A962]/55 hover:bg-[#141720]'
              }`}
            >
              <div className="relative flex h-20 w-20 items-center justify-center">
                <svg
                  viewBox="0 0 84 84"
                  className={`h-full w-full transition-all duration-300 ${
                    isSelected
                      ? 'drop-shadow-[0_0_10px_rgba(201,169,98,0.42)]'
                      : 'group-hover:drop-shadow-[0_0_8px_rgba(201,169,98,0.3)]'
                  }`}
                  aria-hidden="true"
                >
                  <circle
                    cx="42"
                    cy="42"
                    r={miniRadius}
                    fill="none"
                    stroke="#1D202A"
                    strokeWidth="7.5"
                  />
                  <circle
                    cx="42"
                    cy="42"
                    r={miniRadius}
                    fill="none"
                    stroke={subj.accentHex}
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    strokeDasharray={miniCircumference}
                    transform="rotate(-90 42 42)"
                    className="syllabus-donut-arc"
                    style={
                      {
                        '--donut-circumference': `${miniCircumference}`,
                        '--donut-target': `${miniOffset}`,
                        strokeDashoffset: miniOffset,
                        animationDelay: `${idx * 65}ms`,
                      } as CSSProperties
                    }
                  />
                </svg>

                <span className="font-mono-code absolute text-xs font-extrabold text-white">
                  {subj.displayPercentage}
                </span>
              </div>

              <span className="mt-2 font-mono-code text-[9px] font-bold uppercase tracking-[0.14em] text-[#C9A962]">
                {subj.shortTag}
              </span>
              <span className="mt-0.5 line-clamp-1 text-xs font-bold text-white">
                {subj.label}
              </span>
              <span className="mt-0.5 font-mono-code text-[10px] text-slate-400">
                {subj.completedUnits}/{subj.totalUnits} units
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Selected Subject Inspection Card */}
      <div className="mt-4 rounded-xl border border-[#C9A962]/45 bg-[#12141C] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#C9A962] px-2 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#090A0E]">
                {selectedSubject.shortTag}
              </span>
              <span className="font-mono-code text-[11px] font-bold text-[#F5E6B3]">
                {selectedSubject.currentTierSummary}
              </span>
            </div>
            <h4 className="font-editorial mt-1.5 text-base font-bold text-white">
              {selectedSubject.label} — {selectedSubject.displayPercentage} Completed
            </h4>
            <p className="mt-0.5 text-xs text-slate-300">{selectedSubject.gsFocus}</p>
          </div>

          {onJumpToLevel && (
            <button
              type="button"
              onClick={() => onJumpToLevel(selectedSubject.nextRecommendedLevel)}
              className="btn-luxury btn-gold-sweep btn-icon-nudge inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#C9A962] px-4 py-2 text-xs font-extrabold text-[#090A0E] hover:bg-[#DFC17B]"
            >
              <Target className="h-3.5 w-3.5" />
              <span>
                Jump to {selectedSubject.label.split(' ')[0]} · Level {selectedSubject.nextRecommendedLevel}
              </span>
              <ArrowRight className="btn-arrow h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Metrics Summary Strip */}
        <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-lg border border-[#23262E] bg-[#090A0E] px-3 py-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <p className="font-mono-code text-[10px] uppercase text-slate-400">Completed Units</p>
              <p className="font-mono-code text-sm font-extrabold text-white">
                {selectedSubject.completedUnits} / {selectedSubject.totalUnits}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-[#23262E] bg-[#090A0E] px-3 py-2">
            <Layers className="h-4 w-4 shrink-0 text-[#C9A962]" />
            <div>
              <p className="font-mono-code text-[10px] uppercase text-slate-400">Remaining Units</p>
              <p className="font-mono-code text-sm font-extrabold text-white">
                {selectedSubject.remainingUnits} units left
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-[#23262E] bg-[#090A0E] px-3 py-2">
            <PieChart className="h-4 w-4 shrink-0 text-[#F5E6B3]" />
            <div>
              <p className="font-mono-code text-[10px] uppercase text-slate-400">Exact Mastery Ratio</p>
              <p className="font-mono-code text-sm font-extrabold text-[#F5E6B3]">
                {selectedSubject.displayPercentage}
              </p>
            </div>
          </div>
        </div>

        {/* 4-Tier Subject Breakdown Bars */}
        <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {selectedSubject.tierBreakdown.map((tier) => (
            <div
              key={tier.tierId}
              className="rounded-lg border border-[#23262E] bg-[#090A0E] p-2.5"
            >
              <div className="flex items-center justify-between gap-2 font-mono-code text-[10px]">
                <span className="font-bold text-slate-200">{tier.tierLabel}</span>
                <span className="font-extrabold text-[#C9A962]">{tier.percentage.toFixed(1)}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1B1E28]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, tier.percentage))}%`,
                    backgroundColor: selectedSubject.accentHex,
                  }}
                />
              </div>
              <p className="mt-1 font-mono-code text-[10px] text-slate-400">
                {tier.completedUnits}/{tier.totalUnits} units
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
