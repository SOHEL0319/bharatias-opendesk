import { CSSProperties, useEffect, useMemo, useState } from 'react';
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

function useAnimatedNumber(target: number, durationMs = 700): number {
  const [value, setValue] = useState<number>(target);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setValue(target);
      return;
    }
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const startVal = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(startVal + (target - startVal) * eased);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setValue(target);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return value;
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
  const [hasExplicitSliceFocus, setHasExplicitSliceFocus] = useState(false);

  const selectedSubject: SubjectSyllabusMetric =
    progress.subjects.find((s) => s.key === selectedSubjectKey) ?? progress.subjects[0];
  const activeSliceSubject: SubjectSyllabusMetric | null = hoveredSliceKey
    ? progress.subjects.find((s) => s.key === hoveredSliceKey) ?? null
    : hasExplicitSliceFocus
      ? selectedSubject
      : null;

  // Theme-adaptive crisp SVG track strokes
  const emptyTrackStroke = darkMode ? '#1E293B' : '#E2E8F0';
  const innerRingStroke = darkMode ? '#334155' : '#CBD5E1';
  const tickStroke = darkMode ? '#475569' : '#CBD5E1';

  // Hero Completion Donut Geometry (Nagar OS sleek rounded-arc style)
  const heroRadius = 64;
  const heroCircumference = 2 * Math.PI * heroRadius;
  const heroRatio = Math.max(0, Math.min(1, progress.exactRatio));
  const heroTargetOffset = heroCircumference * (1 - heroRatio);

  // Multi-Slice Curriculum Distribution Donut Geometry (seamless continuous 2,190-unit ring)
  const distRadius = 64;
  const distCircumference = 2 * Math.PI * distRadius;
  const distSegments = useMemo(() => {
    const safeTotal = Math.max(1, progress.totalUnits);
    let accumulatedRatio = 0;

    return progress.subjects.map((subj) => {
      const share = subj.totalUnits / safeTotal;
      // +0.8px hairline mathematical overlap ensures zero gray track bleeds through joints
      const segmentLength = share * distCircumference + 0.8;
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

  const activeSharePercent = activeSliceSubject
    ? Number(((activeSliceSubject.totalUnits / Math.max(1, progress.totalUnits)) * 100).toFixed(1))
    : 100;

  const targetCenterUnits = activeSliceSubject
    ? activeSliceSubject.totalUnits
    : progress.totalUnits;
  const animatedCenterUnits = Math.round(useAnimatedNumber(targetCenterUnits, 700));
  const animatedHeroPct = useAnimatedNumber(progress.exactPercentage, 750);

  const glowAccentHex = activeSliceSubject?.accentHex ?? '#4F46E5';

  const selectAndFocusSubject = (key: CoreSyllabusSubjectKey) => {
    setSelectedSubjectKey(key);
    setHasExplicitSliceFocus(true);
  };

  return (
    <section
      aria-label="Interactive Subject Syllabus Completion Tracker"
      className={`rounded-2xl border border-slate-200/80 bg-white text-[#0F172A] shadow-xs transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      {/* Top Header Strip */}
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-300">
              <PieChart className="h-3 w-3" strokeWidth={1.75} />
              <span>730-LEVEL SYLLABUS ANALYTICS</span>
            </div>
            <h3 className="font-editorial mt-2 text-lg font-bold text-[#0F172A] dark:text-white sm:text-xl">
              Subject Syllabus Completion Tracker
            </h3>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Live progress across all <strong>730 levels ({progress.totalUnits.toLocaleString()} units)</strong>.
              Hover or tap any capsule arc or legend pill below to inspect tier breakdown and jump straight to your next level.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl border border-emerald-200/80 bg-emerald-50 px-3 py-1 font-mono-code text-[11px] font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              Cleared: {progress.completedLevels}/{progress.totalLevels} Levels
            </span>
            <span className="rounded-xl border border-indigo-200/80 bg-indigo-50 px-3 py-1 font-mono-code text-[11px] font-bold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-300">
              {progress.currentRankLabel}
            </span>
          </div>
        </div>

        {/* Hero Pair: Overall Mastery Donut + Rounded-Arc 7-Subject Donut */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Card 1: Overall Syllabus Mastery Donut */}
          <div className="flex flex-col items-center gap-4 rounded-xl border border-slate-200/60 bg-slate-50/80 p-5 dark:border-slate-700/60 dark:bg-slate-800/50 sm:flex-row xl:col-span-5">
            <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full opacity-20 blur-xl transition-colors duration-300"
                style={{ backgroundColor: '#4F46E5' }}
              />
              <svg
                viewBox="0 0 180 180"
                className="relative h-full w-full"
                role="img"
                aria-label={`Overall syllabus completion ${progress.displayPercentage} (${progress.completedUnits} of ${progress.totalUnits} units)`}
              >
                <defs>
                  <linearGradient id="iasIndigoHeroGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#818CF8" />
                    <stop offset="55%" stopColor="#4F46E5" />
                    <stop offset="100%" stopColor="#3730A3" />
                  </linearGradient>
                  <filter id="nagarHeroGlow" x="-25%" y="-25%" width="150%" height="150%">
                    <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#4F46E5" floodOpacity="0.3" />
                  </filter>
                </defs>

                <circle
                  cx="90"
                  cy="90"
                  r="80"
                  fill="none"
                  stroke={tickStroke}
                  strokeWidth="1.25"
                  strokeDasharray="2 6"
                />

                <circle
                  cx="90"
                  cy="90"
                  r={heroRadius}
                  fill="none"
                  stroke={emptyTrackStroke}
                  strokeWidth="16"
                />

                <circle
                  cx="90"
                  cy="90"
                  r={heroRadius}
                  fill="none"
                  stroke="url(#iasIndigoHeroGradient)"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={heroCircumference}
                  transform="rotate(-90 90 90)"
                  filter="url(#nagarHeroGlow)"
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

              {/* Raised Inner Circular Disc */}
              <div className="syllabus-center-fade pointer-events-none absolute flex h-[104px] w-[104px] flex-col items-center justify-center rounded-full border border-slate-200/80 bg-white text-center shadow-[inset_0_1px_4px_rgba(15,23,42,0.05),0_4px_14px_rgba(15,23,42,0.06)] dark:border-slate-700 dark:bg-slate-900">
                <span className="font-mono-code text-[9px] font-extrabold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                  OVERALL
                </span>
                <span className="font-editorial mt-0.5 text-xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                  {animatedHeroPct.toFixed(1)}%
                </span>
                <span className="font-mono-code text-[10px] font-bold text-slate-500 dark:text-slate-300">
                  {progress.completedUnits}/{progress.totalUnits}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Mastery Velocity
              </p>
              <h4 className="font-editorial text-base font-bold text-[#0F172A] dark:text-white">
                {progress.completedUnits === 0
                  ? 'Ready for Level 1 Kickoff'
                  : `${progress.completedLevels} Levels Cleared`}
              </h4>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Every cleared level completes <strong>3 units</strong> across your active rotation subjects toward all {progress.totalUnits.toLocaleString()} curriculum units.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1 sm:justify-start">
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-mono-code text-[10px] font-bold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  Done: {progress.completedUnits} units
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-mono-code text-[10px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  Left: {progress.remainingUnits.toLocaleString()} units
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: 7-Subject Executive Distribution Donut */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/60 bg-slate-50/80 p-5 dark:border-slate-700/60 dark:bg-slate-800/50 xl:col-span-7">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              {/* Sleek Rounded-Arc Donut with Radial Glow & Raised Inner Disc */}
              <div className="relative flex h-48 w-48 shrink-0 items-center justify-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 rounded-full opacity-25 blur-xl transition-all duration-300"
                  style={{ backgroundColor: glowAccentHex }}
                />

                <svg
                  viewBox="0 0 180 180"
                  className="relative h-full w-full"
                  role="img"
                  aria-label="Overall 2,190-unit distribution across 7 UPSC subjects"
                >
                  <defs>
                    <filter id="nagarGlow" x="-30%" y="-30%" width="160%" height="160%">
                      <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.18" />
                    </filter>
                    {/* Seamless 360° clockwise circular sweep mask */}
                    <mask id="nagarRingSweepMask">
                      <circle
                        cx="90"
                        cy="90"
                        r={distRadius}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="30"
                        strokeLinecap="round"
                        strokeDasharray={distCircumference}
                        transform="rotate(-90 90 90)"
                        className="nagar-ring-sweep"
                        style={
                          {
                            '--donut-circumference': `${distCircumference}`,
                            '--donut-target': '0',
                            strokeDashoffset: 0,
                          } as CSSProperties
                        }
                      />
                    </mask>
                  </defs>

                  <circle
                    cx="90"
                    cy="90"
                    r={distRadius}
                    fill="none"
                    stroke={emptyTrackStroke}
                    strokeWidth="19"
                  />

                  <g mask="url(#nagarRingSweepMask)">
                    {/* Render base continuous arcs first, then focused slice on top so hover +4px never clips neighbors */}
                    {[...distSegments]
                      .sort((a, b) => {
                        const aFocused = activeSliceSubject?.key === a.subject.key ? 1 : 0;
                        const bFocused = activeSliceSubject?.key === b.subject.key ? 1 : 0;
                        return aFocused - bFocused;
                      })
                      .map((seg) => {
                        const isFocused = activeSliceSubject
                          ? activeSliceSubject.key === seg.subject.key
                          : false;
                        const dimmed = Boolean(
                          (hoveredSliceKey || hasExplicitSliceFocus) && !isFocused,
                        );

                        return (
                          <circle
                            key={seg.subject.key}
                            cx="90"
                            cy="90"
                            r={distRadius}
                            fill="none"
                            stroke={seg.subject.accentHex}
                            strokeWidth={isFocused ? 23 : 19}
                            strokeLinecap="butt"
                            strokeDasharray={`${seg.segmentLength} ${distCircumference}`}
                            transform={`rotate(${seg.startAngleDeg} 90 90)`}
                            filter={isFocused ? 'url(#nagarGlow)' : undefined}
                            onMouseEnter={() => setHoveredSliceKey(seg.subject.key)}
                            onMouseLeave={() => setHoveredSliceKey(null)}
                            onClick={() => selectAndFocusSubject(seg.subject.key)}
                            className="cursor-pointer transition-all duration-200"
                            style={{
                              opacity: dimmed ? 0.55 : 1,
                            }}
                          >
                            <title>{`${seg.subject.label}: ${seg.subject.totalUnits} units (${seg.sharePercent}% share) · ${seg.subject.displayPercentage} cleared`}</title>
                          </circle>
                        );
                      })}
                  </g>
                </svg>

                {/* Raised Inner Circular Disc */}
                <div
                  key={activeSliceSubject?.key ?? 'total'}
                  className="syllabus-center-fade pointer-events-none absolute flex h-[106px] w-[106px] flex-col items-center justify-center rounded-full border border-slate-200/80 bg-white px-2 text-center shadow-[inset_0_1px_4px_rgba(15,23,42,0.05),0_6px_18px_rgba(15,23,42,0.07)] transition-all duration-200 dark:border-slate-700 dark:bg-slate-900"
                >
                  <span className="font-mono-code text-[9px] font-extrabold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                    {activeSliceSubject ? activeSliceSubject.shortTag : 'TOTAL UNITS'}
                  </span>
                  <span className="font-editorial mt-0.5 text-xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                    {animatedCenterUnits.toLocaleString()}
                  </span>
                  <span
                    className="font-mono-code mt-0.5 text-[9px] font-extrabold uppercase tracking-wider"
                    style={{
                      color: activeSliceSubject
                        ? activeSliceSubject.accentHex
                        : darkMode
                          ? '#818CF8'
                          : '#4F46E5',
                    }}
                  >
                    {activeSliceSubject
                      ? `${activeSharePercent}% SHARE`
                      : `${progress.displayPercentage} CLEARED`}
                  </span>
                </div>
              </div>

              {/* Clean Narrative Summary Beside Distribution Ring */}
              <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    2,190-UNIT CURRICULUM MIX
                  </span>
                  {activeSliceSubject && (
                    <span
                      className="rounded-full px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-white"
                      style={{ backgroundColor: activeSliceSubject.accentHex }}
                    >
                      {activeSliceSubject.label} · {activeSliceSubject.displayPercentage} Cleared
                    </span>
                  )}
                </div>

                <h4 className="font-editorial text-base font-bold text-[#0F172A] dark:text-white">
                  {activeSliceSubject
                    ? `${activeSliceSubject.label} (${activeSliceSubject.totalUnits} Scheduled Units)`
                    : 'All 7 Core Civil Services Pillars Balanced Across 730 Levels'}
                </h4>

                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeSliceSubject
                    ? activeSliceSubject.gsFocus
                    : 'Polity, History, Geography, Economy, and Environment hold balanced 365-unit schedules alongside dedicated Science, IR & Ethics mastery tracks.'}
                </p>

                {hasExplicitSliceFocus && (
                  <button
                    type="button"
                    onClick={() => setHasExplicitSliceFocus(false)}
                    className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-slate-600 hover:border-indigo-400 hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    Reset to Overall (2,190)
                  </button>
                )}
              </div>
            </div>

            {/* Clean Non-Truncated Bottom Pill Legend Bar */}
            <div
              role="group"
              aria-label="Subject syllabus distribution legend"
              className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-700/70 sm:justify-start"
            >
              {distSegments.map((seg) => {
                const isActive = activeSliceSubject?.key === seg.subject.key;
                return (
                  <button
                    key={seg.subject.key}
                    type="button"
                    onMouseEnter={() => setHoveredSliceKey(seg.subject.key)}
                    onMouseLeave={() => setHoveredSliceKey(null)}
                    onClick={() => selectAndFocusSubject(seg.subject.key)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
                      isActive
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-900 shadow-xs dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-white'
                        : 'border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.subject.accentHex }}
                    />
                    <span className="whitespace-nowrap">{seg.subject.label}</span>
                    <span className="font-mono-code text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      {seg.subject.totalUnits} ({seg.sharePercent}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Subject-Wise Mini Progress Rings Grid (Equal Height + Top Accent Strip) */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {progress.subjects.map((subj, idx) => {
          const isSelected = subj.key === selectedSubject.key;
          const miniRadius = 33;
          const miniCircumference = 2 * Math.PI * miniRadius;
          const miniOffset = miniCircumference * (1 - Math.max(0, Math.min(1, subj.exactRatio)));

          return (
            <button
              key={subj.key}
              type="button"
              onClick={() => selectAndFocusSubject(subj.key)}
              aria-pressed={isSelected}
              className={`group relative flex h-full flex-col items-center justify-between overflow-hidden rounded-2xl border p-4 pt-5 text-center shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] ${
                isSelected
                  ? 'border-indigo-400 bg-indigo-50/40 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/30'
                  : 'border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 rounded-t-2xl"
                style={{ backgroundColor: subj.accentHex }}
              />

              <div className="relative flex h-[88px] w-[88px] items-center justify-center">
                <svg
                  viewBox="0 0 88 88"
                  className="h-full w-full transition-transform duration-200 group-hover:scale-[1.04]"
                  aria-hidden="true"
                >
                  <circle
                    cx="44"
                    cy="44"
                    r="40"
                    fill="none"
                    stroke={tickStroke}
                    strokeWidth="1"
                    strokeDasharray="1.5 4"
                  />

                  <circle
                    cx="44"
                    cy="44"
                    r={miniRadius}
                    fill="none"
                    stroke={emptyTrackStroke}
                    strokeWidth="8.5"
                  />

                  <circle
                    cx="44"
                    cy="44"
                    r={miniRadius - 6}
                    fill="none"
                    stroke={innerRingStroke}
                    strokeWidth="1"
                    opacity="0.7"
                  />

                  <circle
                    cx="44"
                    cy="44"
                    r={miniRadius}
                    fill="none"
                    stroke={subj.accentHex}
                    strokeWidth={isSelected ? 9.5 : 8.5}
                    strokeLinecap="round"
                    strokeDasharray={miniCircumference}
                    transform="rotate(-90 44 44)"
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

              <div className="mt-2.5 flex flex-col items-center">
                <span
                  className="inline-flex items-center gap-1 font-mono-code text-[9px] font-extrabold uppercase tracking-[0.14em]"
                  style={{ color: subj.accentHex }}
                >
                  {subj.shortTag}
                </span>
                <span className="mt-0.5 text-xs font-bold leading-snug text-[#0F172A] dark:text-white">
                  {subj.label}
                </span>
                <span className="mt-0.5 font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {subj.completedUnits}/{subj.totalUnits} units
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Selected Subject Inspection Card */}
      <div className="mt-4 rounded-xl border border-slate-200/70 bg-slate-50/80 p-4 dark:border-slate-700/60 dark:bg-slate-800/50">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-md px-2 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-white"
                style={{ backgroundColor: selectedSubject.accentHex }}
              >
                {selectedSubject.shortTag}
              </span>
              <span className="font-mono-code text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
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
              className="btn-icon-nudge inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-extrabold text-white shadow-xs transition-all duration-150 hover:bg-slate-800 active:scale-[0.98] dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              <Target className="h-3.5 w-3.5 text-indigo-300 dark:text-white" strokeWidth={1.75} />
              <span>
                Jump to {selectedSubject.label.split(' ')[0]} · Level {selectedSubject.nextRecommendedLevel}
              </span>
              <ArrowRight className="btn-arrow h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Metrics Summary Strip */}
        <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/70 bg-white px-3 py-2.5 dark:border-slate-700/60 dark:bg-slate-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
            <div>
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Completed Units
              </p>
              <p className="font-mono-code text-sm font-extrabold text-[#0F172A] dark:text-white">
                {selectedSubject.completedUnits} / {selectedSubject.totalUnits}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/70 bg-white px-3 py-2.5 dark:border-slate-700/60 dark:bg-slate-900">
            <Layers className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
            <div>
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Remaining Units
              </p>
              <p className="font-mono-code text-sm font-extrabold text-[#0F172A] dark:text-white">
                {selectedSubject.remainingUnits} units left
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/70 bg-white px-3 py-2.5 dark:border-slate-700/60 dark:bg-slate-900">
            <PieChart className="h-4 w-4 shrink-0 text-[#0F172A] dark:text-indigo-400" strokeWidth={1.75} />
            <div>
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Exact Mastery Ratio
              </p>
              <p className="font-mono-code text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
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
              className="rounded-xl border border-slate-200/70 bg-white p-2.5 dark:border-slate-700/60 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2 font-mono-code text-[10px]">
                <span className="font-bold text-[#0F172A] dark:text-slate-200">
                  {tier.tierLabel}
                </span>
                <span className="font-extrabold text-slate-700 dark:text-slate-300">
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
