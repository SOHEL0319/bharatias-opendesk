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
  const darkMode = Boolean(userState.darkMode);
  const progress = useMemo(() => computeSyllabusProgress(userState), [userState]);

  const [selectedSubjectKey, setSelectedSubjectKey] = useState<CoreSyllabusSubjectKey>(
    () => progress.subjects[0]?.key ?? 'polity',
  );
  const [hoveredSliceKey, setHoveredSliceKey] = useState<CoreSyllabusSubjectKey | null>(null);

  const selectedSubject: SubjectSyllabusMetric =
    progress.subjects.find((s) => s.key === selectedSubjectKey) ?? progress.subjects[0];
  const activeSliceSubject: SubjectSyllabusMetric =
    progress.subjects.find((s) => s.key === (hoveredSliceKey ?? selectedSubjectKey)) ??
    selectedSubject;

  // Theme-adaptive crisp SVG track strokes
  const emptyTrackStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const innerRingStroke = darkMode ? '#334155' : '#CBD5E1';
  const tickStroke = darkMode ? '#475569' : '#CBD5E1';

  // Hero Completion Donut Geometry
  const heroRadius = 60;
  const heroCircumference = 2 * Math.PI * heroRadius;
  const heroRatio = Math.max(0, Math.min(1, progress.exactRatio));
  const heroTargetOffset = heroCircumference * (1 - heroRatio);

  // Multi-Slice Curriculum Distribution Donut Geometry (2,190 units across 7 subjects)
  const distRadius = 56;
  const distCircumference = 2 * Math.PI * distRadius;
  const distSegments = useMemo(() => {
    const gap = 3.2; // crisp visual gap between slices
    const safeTotal = Math.max(1, progress.totalUnits);
    let accumulatedRatio = 0;

    return progress.subjects.map((subj) => {
      const share = subj.totalUnits / safeTotal;
      const rawLength = share * distCircumference;
      const segmentLength = Math.max(4, rawLength - gap);
      const startAngleDeg = accumulatedRatio * 360 - 90;
      accumulatedRatio += share;

      return {
        subject: subj,
        sharePercent: Number((share * 100).toFixed(1)),
        segmentLength,
        startAngleDeg,
      };
    });
  }, [progress.subjects, progress.totalUnits, distCircumference]);

  return (
    <section
      aria-label="Interactive Subject Syllabus Completion Tracker"
      className={`rounded-2xl border border-slate-200/90 bg-white text-[#0F172A] shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${
        compact ? 'p-4' : 'p-4 sm:p-6'
      }`}
    >
      {/* Header + Hero Analytics Donuts */}
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#B48A3E] dark:border-[#C9A962]/50 dark:bg-amber-950/40 dark:text-[#C9A962]">
              <PieChart className="h-3 w-3" />
              <span>730-LEVEL SYLLABUS ANALYTICS</span>
            </div>
            <h3 className="font-editorial mt-2 text-lg font-bold text-[#0F172A] dark:text-white sm:text-xl">
              Subject Syllabus Completion Tracker
            </h3>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Live progress across all <strong>730 levels ({progress.totalUnits.toLocaleString()} units)</strong>.
              Tap any chart slice or subject ring to inspect tier progress and jump straight to its next level.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono-code text-[11px] font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              Cleared: {progress.completedLevels}/{progress.totalLevels} Levels
            </span>
            <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-mono-code text-[11px] font-bold text-[#B48A3E] dark:border-[#C9A962]/50 dark:bg-amber-950/40 dark:text-[#C9A962]">
              {progress.currentRankLabel}
            </span>
          </div>
        </div>

        {/* Dual Hero Analytics Row: Overall Completion Donut + 7-Subject Distribution Donut */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Card 1: Overall Progress Ring */}
          <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-200/90 bg-[#F8F9FB] p-4 dark:border-slate-800 dark:bg-slate-950/70 sm:flex-row">
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 160 160"
                className="h-full w-full drop-shadow-[0_2px_8px_rgba(15,23,42,0.08)]"
                role="img"
                aria-label={`Overall syllabus completion ${progress.displayPercentage} (${progress.completedUnits} of ${progress.totalUnits} units)`}
              >
                <defs>
                  <linearGradient id="iasGoldHeroGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#D4AF37" />
                    <stop offset="55%" stopColor="#C9A962" />
                    <stop offset="100%" stopColor="#9A7B3C" />
                  </linearGradient>
                </defs>

                {/* Outer subtle institutional dial ring */}
                <circle
                  cx="80"
                  cy="80"
                  r="72"
                  fill="none"
                  stroke={tickStroke}
                  strokeWidth="1.5"
                  strokeDasharray="2 5"
                />

                {/* Visible Empty Track Ring (sharp even at 0.0%) */}
                <circle
                  cx="80"
                  cy="80"
                  r={heroRadius}
                  fill="none"
                  stroke={emptyTrackStroke}
                  strokeWidth="12"
                />

                {/* Crisp Inner Hairline Border */}
                <circle
                  cx="80"
                  cy="80"
                  r={heroRadius - 8}
                  fill="none"
                  stroke={innerRingStroke}
                  strokeWidth="1"
                  opacity="0.7"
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

              <div className="syllabus-center-fade pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-code text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#B48A3E] dark:text-[#C9A962]">
                  OVERALL
                </span>
                <span className="font-editorial text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                  {progress.displayPercentage}
                </span>
                <span className="font-mono-code text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  {progress.completedUnits}/{progress.totalUnits}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B48A3E] dark:text-[#C9A962]">
                Mastery Velocity
              </p>
              <h4 className="font-editorial text-base font-bold text-[#0F172A] dark:text-white">
                {progress.completedUnits === 0
                  ? 'Ready for Level 1 Kickoff'
                  : `${progress.completedLevels} Levels Cleared`}
              </h4>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Every cleared level adds <strong>3 completed units</strong> across your active rotation subjects toward all {progress.totalUnits.toLocaleString()} curriculum units.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1 sm:justify-start">
                <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono-code text-[10px] font-bold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  Done: {progress.completedUnits} units
                </span>
                <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono-code text-[10px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  Left: {progress.remainingUnits.toLocaleString()} units
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Multi-Slice Overall Syllabus Breakdown Donut */}
          <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-200/90 bg-[#F8F9FB] p-4 dark:border-slate-800 dark:bg-slate-950/70 sm:flex-row">
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 160 160"
                className="h-full w-full drop-shadow-[0_2px_8px_rgba(15,23,42,0.08)]"
                role="img"
                aria-label="Overall 2,190-unit distribution across 7 UPSC subjects"
              >
                <circle
                  cx="80"
                  cy="80"
                  r={distRadius}
                  fill="none"
                  stroke={emptyTrackStroke}
                  strokeWidth="16"
                />
                {distSegments.map((seg) => {
                  const isFocused = activeSliceSubject.key === seg.subject.key;
                  return (
                    <circle
                      key={seg.subject.key}
                      cx="80"
                      cy="80"
                      r={distRadius}
                      fill="none"
                      stroke={seg.subject.accentHex}
                      strokeWidth={isFocused ? 19 : 15}
                      strokeLinecap="butt"
                      strokeDasharray={`${seg.segmentLength} ${distCircumference}`}
                      transform={`rotate(${seg.startAngleDeg} 80 80)`}
                      onMouseEnter={() => setHoveredSliceKey(seg.subject.key)}
                      onMouseLeave={() => setHoveredSliceKey(null)}
                      onClick={() => setSelectedSubjectKey(seg.subject.key)}
                      className="cursor-pointer transition-all duration-200"
                      style={{
                        opacity: hoveredSliceKey && !isFocused ? 0.55 : 1,
                      }}
                    >
                      <title>{`${seg.subject.label}: ${seg.subject.totalUnits} units (${seg.sharePercent}% of syllabus) · ${seg.subject.completedUnits} completed`}</title>
                    </circle>
                  );
                })}
              </svg>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {activeSliceSubject.shortTag}
                </span>
                <span className="font-editorial text-lg font-extrabold text-[#0F172A] dark:text-white">
                  {activeSliceSubject.totalUnits}
                </span>
                <span className="font-mono-code text-[9px] font-bold text-slate-600 dark:text-slate-300">
                  of {progress.totalUnits} units
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B48A3E] dark:text-[#C9A962]">
                  2,190-Unit Syllabus Mix
                </p>
                <span className="rounded-md bg-[#0F172A] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#F5E6B3] dark:bg-[#C9A962] dark:text-[#0F172A]">
                  {activeSliceSubject.label} · {activeSliceSubject.displayPercentage} done
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                {distSegments.map((seg) => {
                  const isActive = activeSliceSubject.key === seg.subject.key;
                  return (
                    <button
                      key={seg.subject.key}
                      type="button"
                      onMouseEnter={() => setHoveredSliceKey(seg.subject.key)}
                      onMouseLeave={() => setHoveredSliceKey(null)}
                      onClick={() => setSelectedSubjectKey(seg.subject.key)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-[11px] font-semibold transition ${
                        isActive
                          ? 'border-[#B48A3E] bg-amber-50 text-[#0F172A] dark:border-[#C9A962] dark:bg-slate-900 dark:text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: seg.subject.accentHex }}
                      />
                      <span className="truncate">{seg.subject.label}</span>
                      <span className="ml-auto font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                        {seg.sharePercent}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subject-Wise Mini Donut Charts Grid (2 cols mobile, 3 tablet, 4 desktop) */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {progress.subjects.map((subj, idx) => {
          const isSelected = subj.key === selectedSubject.key;
          const miniRadius = 31;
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
                  ? 'border-[#B48A3E] bg-amber-50/70 shadow-sm dark:border-[#C9A962] dark:bg-slate-800/90'
                  : 'border-slate-200/90 bg-[#F8F9FB] hover:border-[#C9A962] hover:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-[#C9A962]/60'
              }`}
            >
              <div className="relative flex h-20 w-20 items-center justify-center">
                <svg
                  viewBox="0 0 84 84"
                  className={`h-full w-full drop-shadow-[0_1px_4px_rgba(15,23,42,0.08)] transition-all duration-300 ${
                    isSelected
                      ? 'scale-[1.03]'
                      : 'group-hover:scale-[1.03]'
                  }`}
                  aria-hidden="true"
                >
                  {/* Subtle Outer Tick Ring */}
                  <circle
                    cx="42"
                    cy="42"
                    r="38"
                    fill="none"
                    stroke={tickStroke}
                    strokeWidth="1"
                    strokeDasharray="1.5 4"
                  />

                  {/* Crisp Remaining Track (clearly visible even at 0.0%) */}
                  <circle
                    cx="42"
                    cy="42"
                    r={miniRadius}
                    fill="none"
                    stroke={emptyTrackStroke}
                    strokeWidth="7.5"
                  />

                  {/* Inner Hairline Ring Border */}
                  <circle
                    cx="42"
                    cy="42"
                    r={miniRadius - 5}
                    fill="none"
                    stroke={innerRingStroke}
                    strokeWidth="0.9"
                    opacity="0.7"
                  />

                  {/* Progress Arc */}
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

                <span className="font-mono-code absolute text-xs font-extrabold text-[#0F172A] dark:text-white">
                  {subj.displayPercentage}
                </span>
              </div>

              <span
                className="mt-2 inline-flex items-center gap-1 font-mono-code text-[9px] font-extrabold uppercase tracking-[0.14em]"
                style={{ color: darkMode ? '#C9A962' : '#9A7B3C' }}
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: subj.accentHex }}
                />
                {subj.shortTag}
              </span>
              <span className="mt-0.5 line-clamp-1 text-xs font-bold text-[#0F172A] dark:text-white">
                {subj.label}
              </span>
              <span className="mt-0.5 font-mono-code text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                {subj.completedUnits}/{subj.totalUnits} units
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Selected Subject Inspection Card */}
      <div className="mt-4 rounded-xl border border-slate-200/90 bg-[#F8F9FB] p-4 dark:border-slate-700 dark:bg-slate-950/70">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-md px-2 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-white"
                style={{ backgroundColor: selectedSubject.accentHex }}
              >
                {selectedSubject.shortTag}
              </span>
              <span className="font-mono-code text-[11px] font-bold text-[#B48A3E] dark:text-[#C9A962]">
                {selectedSubject.currentTierSummary}
              </span>
            </div>
            <h4 className="font-editorial mt-1.5 text-base font-bold text-[#0F172A] dark:text-white">
              {selectedSubject.label} — {selectedSubject.displayPercentage} Completed
            </h4>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {selectedSubject.gsFocus}
            </p>
          </div>

          {onJumpToLevel && (
            <button
              type="button"
              onClick={() => onJumpToLevel(selectedSubject.nextRecommendedLevel)}
              className="btn-luxury btn-gold-sweep btn-icon-nudge inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#1E293B] dark:bg-[#C9A962] dark:text-[#0F172A] dark:hover:bg-[#DFC17B]"
            >
              <Target className="h-3.5 w-3.5 text-[#C9A962] dark:text-[#0F172A]" />
              <span>
                Jump to {selectedSubject.label.split(' ')[0]} · Level {selectedSubject.nextRecommendedLevel}
              </span>
              <ArrowRight className="btn-arrow h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Metrics Summary Strip */}
        <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200/90 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Completed Units
              </p>
              <p className="font-mono-code text-sm font-extrabold text-[#0F172A] dark:text-white">
                {selectedSubject.completedUnits} / {selectedSubject.totalUnits}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200/90 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            <Layers className="h-4 w-4 shrink-0 text-[#B48A3E] dark:text-[#C9A962]" />
            <div>
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Remaining Units
              </p>
              <p className="font-mono-code text-sm font-extrabold text-[#0F172A] dark:text-white">
                {selectedSubject.remainingUnits} units left
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200/90 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            <PieChart className="h-4 w-4 shrink-0 text-[#0F172A] dark:text-[#C9A962]" />
            <div>
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Exact Mastery Ratio
              </p>
              <p className="font-mono-code text-sm font-extrabold text-[#B48A3E] dark:text-[#C9A962]">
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
              className="rounded-lg border border-slate-200/90 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2 font-mono-code text-[10px]">
                <span className="font-bold text-[#0F172A] dark:text-slate-200">
                  {tier.tierLabel}
                </span>
                <span className="font-extrabold text-[#B48A3E] dark:text-[#C9A962]">
                  {tier.percentage.toFixed(1)}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, Math.max(0, tier.percentage))}%`,
                    backgroundColor: selectedSubject.accentHex,
                  }}
                />
              </div>
              <p className="mt-1 font-mono-code text-[10px] font-medium text-slate-600 dark:text-slate-400">
                {tier.completedUnits}/{tier.totalUnits} units
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
