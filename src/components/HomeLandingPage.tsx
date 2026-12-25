import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  CalendarClock,
  Compass,
  FileText,
  Landmark,
  LoaderCircle,
  LogIn,
  Moon,
  ShieldCheck,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
} from '../config/brandConfig';
import { sanitizeAssetUrl } from '../utils/security';
import {
  DAILY_STUDY_HOUR_OPTIONS,
  DailyStudyHoursOption,
  estimateLevel730Completion,
  getSavedDailyStudyHours,
  saveDailyStudyHours,
} from '../utils/paceEstimator';
import { GoogleSignInSource } from '../hooks/useLocalStorageState';

interface HomeLandingPageProps {
  onGoogleLogin: (source: GoogleSignInSource) => void;
  authLoading: boolean;
  authError: string | null;
  authErrorSource: GoogleSignInSource;
  isSigningIn: boolean;
  onDismissAuthError: () => void;
  isFirebaseConfigured: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const SYLLABUS_ROTATION_MATRIX = [
  {
    schedule: 'ODD LEVELS (1, 3, 5…)',
    group: 'Group A Rotation',
    subjects: [
      { gs: 'GS-II', title: 'Indian Polity & Constitution', pages: '5–7 pp/level' },
      { gs: 'GS-I', title: 'History, Heritage & Culture', pages: '5–6 pp/level' },
      { gs: 'GS-I', title: 'Physical & Indian Geography', pages: '6–7 pp/level' },
    ],
    evaluation: 'Level 30Q Recall Gate (30 Mins • ≥65%)',
  },
  {
    schedule: 'EVEN LEVELS (2, 4, 6…)',
    group: 'Group B Rotation',
    subjects: [
      { gs: 'GS-III', title: 'Indian Economy & Fiscal Policy', pages: '6–7 pp/level' },
      { gs: 'GS-III', title: 'Environment, Ecology & Climate', pages: '5–6 pp/level' },
      { gs: 'GS-IV', title: 'Science, IR & Administrative Ethics', pages: '6–7 pp/level' },
    ],
    evaluation: 'Level 30Q Recall Gate (30 Mins • ≥65%)',
  },
  {
    schedule: 'LEVELS 10, 50 & GRADUATION (180, 420, 570, 730)',
    group: 'Cumulative Milestones & Tier Mocks',
    subjects: [
      { gs: '10th LVL', title: '10-Level Cumulative Recap (50 MCQs)', pages: '45 Mins • Past 10 Levels' },
      { gs: '50th LVL', title: '50-Level Grand Recap Exam (100 MCQs)', pages: '90 Mins • Past 50 Levels' },
      { gs: 'GRAD', title: 'Tier Prelims Mock (250 MCQs · 120 Mins)', pages: '+1 / −0.33 Marking' },
    ],
    evaluation: 'Topic-Locked Cumulative Milestone Gates (≥65%)',
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function useCountUpWhenVisible(
  targetValue: number,
  active: boolean,
  durationMs = 900,
): number {
  const [displayValue, setDisplayValue] = useState<number>(() =>
    prefersReducedMotion() ? targetValue : 0,
  );

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      setDisplayValue(targetValue);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Smooth ease-out cubic curve
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(targetValue * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active, targetValue, durationMs]);

  return displayValue;
}

export function HomeLandingPage({
  onGoogleLogin,
  authLoading,
  authError,
  authErrorSource,
  isSigningIn,
  onDismissAuthError,
  isFirebaseConfigured,
  darkMode,
  onToggleDarkMode,
}: HomeLandingPageProps) {
  const [dailyHours, setDailyHours] = useState<DailyStudyHoursOption>(() => getSavedDailyStudyHours());
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [mobileMatrixTab, setMobileMatrixTab] = useState<'odd' | 'even'>('odd');
  const mainRef = useRef<HTMLElement | null>(null);
  const metricsRef = useRef<HTMLElement | null>(null);
  const [metricsVisible, setMetricsVisible] = useState<boolean>(() => prefersReducedMotion());
  const [headerScrolled, setHeaderScrolled] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.scrollY > 12 : false,
  );

  useEffect(() => {
    const onScroll = () => setHeaderScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const homeEstimate = estimateLevel730Completion({
    unlockedUpToDay: 1,
    completedLevelsCount: 0,
    dailyStudyHours: dailyHours,
    paceMode: 'target',
  });

  const handleSelectHours = (hrs: DailyStudyHoursOption) => {
    setDailyHours(hrs);
    saveDailyStudyHours(hrs);
  };

  useEffect(() => {
    const root = mainRef.current;
    if (!root) return;

    const revealNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (
      prefersReducedMotion() ||
      typeof IntersectionObserver === 'undefined'
    ) {
      for (const node of revealNodes) {
        node.classList.add('is-visible');
      }
      setMetricsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-visible');
          if (entry.target === metricsRef.current) {
            setMetricsVisible(true);
          }
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12 },
    );

    for (const node of revealNodes) {
      observer.observe(node);
    }
    if (metricsRef.current && !metricsRef.current.hasAttribute('data-reveal')) {
      observer.observe(metricsRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const levelsCount = useCountUpWhenVisible(730, metricsVisible, 900);
  const unitsCount = useCountUpWhenVisible(2190, metricsVisible, 900);
  const masterCount = useCountUpWhenVisible(5, metricsVisible, 700);
  const mockQuestionsCount = useCountUpWhenVisible(250, metricsVisible, 850);

  return (
    <div
      className={`relative min-h-screen overflow-x-clip transition-colors ${
        darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Calm Ambient Gradient Aura Layer (GPU-composited; motion-safe gated) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="aura-orb-a absolute -top-24 -left-24 h-72 w-72 rounded-full bg-indigo-400/15 blur-3xl sm:h-96 sm:w-96 dark:opacity-20" />
        <div className="aura-orb-b absolute top-1/4 -right-24 h-72 w-72 rounded-full bg-violet-400/10 blur-3xl sm:h-96 sm:w-96 dark:opacity-20" />
        <div className="aura-orb-c absolute bottom-10 left-1/3 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl sm:h-80 sm:w-80 dark:opacity-20" />
      </div>
      {/* Slim Sticky PW-Style Navigation Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-shadow duration-300 ${
          headerScrolled
            ? darkMode
              ? 'border-slate-800 bg-slate-900/95 shadow-md'
              : 'border-slate-200/90 bg-white/95 shadow-xs'
            : darkMode
              ? 'border-slate-800 bg-slate-900/95'
              : 'border-slate-200/80 bg-white/95'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Go to BharatIAS Home"
            className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl py-0.5 pr-1.5 text-left transition active:scale-[0.98]"
          >
            <img
              src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
              alt="BharatIAS OpenDesk"
              className="h-9 w-9 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-0.5 shadow-xs dark:border-slate-700"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-base font-bold tracking-tight text-slate-900 dark:text-white">
                BharatIAS{' '}
                <span className="hidden text-indigo-600 sm:inline dark:text-indigo-400">
                  OpenDesk
                </span>
              </h1>
              <p className="hidden truncate text-[11px] font-medium text-slate-500 sm:block dark:text-slate-400">
                M.R.S. — Minds Reimagining Society
              </p>
            </div>
          </button>

          <div className="flex shrink-0 flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label="Toggle dark mode"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
              >
                {darkMode ? <Sun className="h-4 w-4" strokeWidth={1.75} /> : <Moon className="h-4 w-4" strokeWidth={1.75} />}
              </button>
              <button
                type="button"
                disabled={authLoading || isSigningIn}
                onClick={() => onGoogleLogin('header')}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-50"
              >
                {isSigningIn ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>{isSigningIn ? 'Signing in...' : 'Sign in'}</span>
              </button>
            </div>
            {authError && authErrorSource === 'header' && (
              <GoogleAuthAlert message={authError} onDismiss={onDismissAuthError} />
            )}
          </div>
        </div>
      </header>

      <main ref={mainRef} className="relative z-10 mx-auto max-w-6xl px-4 pt-6 pb-8 sm:px-6 sm:pt-12">
        {/* Executive Mobile-First Hero + Cadre Dossier Preview Card */}
        <section
          className={`landing-fade-up relative grid items-center gap-6 overflow-hidden rounded-2xl border p-5 shadow-xs sm:p-8 lg:grid-cols-12 ${
            darkMode
              ? 'border-slate-800 bg-slate-900/95'
              : 'border-slate-200/80 bg-white/95'
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-indigo-500/8 blur-3xl dark:bg-indigo-500/15"
          />
          {/* Subtle Concentric Civil-Services Crest Watermark */}
          <svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            fill="none"
            className="pointer-events-none absolute -top-14 -right-14 h-56 w-56 sm:-top-10 sm:-right-10 sm:h-72 sm:w-72"
          >
            <circle cx="120" cy="120" r="110" className="stroke-indigo-500/10 dark:stroke-indigo-400/10" strokeWidth="1" strokeDasharray="4 6" />
            <circle cx="120" cy="120" r="82" className="stroke-indigo-500/10 dark:stroke-indigo-400/10" strokeWidth="1" />
            <circle cx="120" cy="120" r="54" className="stroke-indigo-500/10 dark:stroke-indigo-400/10" strokeWidth="1" strokeDasharray="2 4" />
          </svg>

          <div className="relative z-10 lg:col-span-7">
            <div className="hero-choreo-0 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)] motion-safe:animate-pulse"
                />
                <span>LIVE · FREE 730-LEVEL ECOSYSTEM</span>
              </span>
            </div>

            <h2 className="hero-choreo-90 mt-3 text-2xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Your 730-Level Civil Services Command Center
            </h2>

            <p className="hero-choreo-180 mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Structured 730-level UPSC preparation. Completely free.
            </p>

            <div className="hero-choreo-260 mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled={authLoading || isSigningIn}
                onClick={() => onGoogleLogin('hero')}
                className="btn-cta-sheen inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-60 sm:w-auto"
              >
                {isSigningIn ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" strokeWidth={1.75} />
                )}
                <span>
                  {isSigningIn
                    ? 'Signing in...'
                    : authLoading
                      ? 'Verifying Session...'
                      : 'Continue with Google'}
                </span>
                {!isSigningIn && <ArrowRight className="h-4 w-4" strokeWidth={1.75} />}
              </button>
              <span className="text-center text-xs text-slate-500 sm:text-left dark:text-slate-400">
                Free forever · Private cloud sync — resume seamlessly on any device.
              </span>
            </div>
            {authError && authErrorSource === 'hero' && (
              <GoogleAuthAlert message={authError} onDismiss={onDismissAuthError} />
            )}

            {/* Mobile-only subtle toggle to reveal Roadmap Pace & Dossier Preview */}
            <div className="mt-3 flex justify-center sm:justify-start lg:hidden">
              <button
                type="button"
                onClick={() => setShowMobilePreview((prev) => !prev)}
                aria-expanded={showMobilePreview}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
              >
                <CalendarClock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                <span>{showMobilePreview ? 'Hide Roadmap Preview' : 'Preview Roadmap'}</span>
              </button>
            </div>

            {/* Inline Study Pace Estimator Pill Group (Collapsed on mobile until toggled; always shown lg+) */}
            <div
              className={`${showMobilePreview ? 'block' : 'hidden'} hero-choreo-260 mt-4 rounded-xl border p-3.5 lg:mt-5 lg:block ${
                darkMode
                  ? 'border-slate-800 bg-slate-800/60'
                  : 'border-slate-200/80 bg-slate-50/80'
              }`}
            >
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                  <span className="font-mono-code text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {homeEstimate.summaryText}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-white p-1 sm:inline-flex dark:border-slate-700 dark:bg-slate-900">
                  {DAILY_STUDY_HOUR_OPTIONS.map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => handleSelectHours(hrs)}
                      className={`rounded-md px-2 py-1 font-mono-code text-[10px] font-bold transition ${
                        dailyHours === hrs
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {hrs} hrs
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!isFirebaseConfigured && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                <strong>Configuration Notice:</strong> Sign-in setup is currently incomplete for this environment.
              </div>
            )}
          </div>

          {/* Right Column: Clean Cadre Dossier Preview Card (Collapsed on mobile until toggled; always shown lg+) */}
          <div className={`${showMobilePreview ? 'block' : 'hidden'} hero-choreo-260 relative z-10 lg:col-span-5 lg:block`}>
            <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-5 text-white shadow-xl">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-indigo-500/25 blur-2xl"
              />
              <div className="relative z-10 flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-indigo-400">
                  ASPIRANT DOSSIER PREVIEW
                </span>
                <Landmark className="h-4 w-4 text-indigo-400" strokeWidth={1.75} />
              </div>

              <div className="relative z-10 mt-4 space-y-3.5 text-xs">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Assigned Aspirant Roll ID
                  </p>
                  <p className="font-mono-code mt-0.5 text-lg font-bold tracking-wide text-white">
                    IAS-2026-XXXXXX
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-3">
                  <div>
                    <p className="text-[10px] uppercase text-slate-400">Access Tier</p>
                    <p className="font-mono-code mt-0.5 font-bold text-emerald-400">
                      Open-Access Fellowship
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-400">Pass Criterion</p>
                    <p className="font-mono-code mt-0.5 font-bold text-indigo-300">
                      ≥ 65.0% Gate
                    </p>
                  </div>
                </div>

                <p className="border-t border-slate-800 pt-3 text-[11px] leading-relaxed text-slate-300">
                  Private cloud profile saving your unlocked levels, revision notes, Mains evaluations, and scorecards.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Card Stats Grid with Top Indigo Accent Strips */}
        <section
          ref={metricsRef}
          aria-label="Academy Structural Benchmarks"
          className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        >
          {[
            {
              value: String(levelsCount),
              label: 'Progressive Levels',
              sub: 'Gold → Platinum → Diamond → Heroic',
            },
            {
              value: unitsCount.toLocaleString('en-IN'),
              label: 'Topic-Locked Units',
              sub: 'Deep 8-Part UPSC Study Notes',
            },
            {
              value: String(masterCount),
              label: 'Master Ranks',
              sub: 'Apex IAS Ranker Simulation Tiers',
            },
            {
              value: `${mockQuestionsCount}Q`,
              label: 'Graduation Mocks',
              sub: 'Negative Marking +1 / −0.33 Gate',
            },
          ].map((metric, idx) => (
            <div
              key={metric.label}
              className={`landing-fade-up-${idx + 1} relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900/95 dark:hover:border-indigo-500/40 sm:p-5`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 via-sky-500 to-indigo-600"
              />
              <p className="font-mono-code mt-1 text-2xl font-extrabold tracking-tight text-indigo-600 dark:text-indigo-400 sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                {metric.label}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{metric.sub}</p>
            </div>
          ))}
        </section>

        {/* Structured Syllabus Rotation Matrix */}
        <section
          data-reveal
          className={`reveal-on-scroll mt-6 overflow-hidden rounded-2xl border shadow-xs ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3.5 sm:px-5 dark:border-slate-800">
            <div>
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                DAILY STUDY SCHEDULE
              </p>
              <h3 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                Structured 730-Level Syllabus Rotation
              </h3>
            </div>
            <span className="hidden font-mono-code rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 sm:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              15–20 Pages / Level
            </span>
          </div>

          {/* Mobile (< lg): Crisp 2-Tab Odd/Even Switcher with 3 Compact 1-Line Rows */}
          <div className="space-y-3 p-4 lg:hidden">
            <div
              role="tablist"
              aria-label="Odd and Even Day Subject Rotation"
              className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200/80 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileMatrixTab === 'odd'}
                onClick={() => setMobileMatrixTab('odd')}
                className={`rounded-lg px-2.5 py-2 text-xs font-semibold leading-tight transition ${
                  mobileMatrixTab === 'odd'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                Odd Days (Polity, History, Geo)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileMatrixTab === 'even'}
                onClick={() => setMobileMatrixTab('even')}
                className={`rounded-lg px-2.5 py-2 text-xs font-semibold leading-tight transition ${
                  mobileMatrixTab === 'even'
                    ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                Even Days (Economy, Env, Ethics)
              </button>
            </div>

            <div className="divide-y divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/70 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/40">
              {SYLLABUS_ROTATION_MATRIX[mobileMatrixTab === 'odd' ? 0 : 1].subjects.map((sub) => (
                <div key={sub.title} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {sub.gs}
                    </span>
                    <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {sub.title}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                    {sub.pages}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Desktop (lg+): Full 3-Row Progression Matrix */}
          <div className="hidden divide-y divide-slate-200/80 lg:block dark:divide-slate-800">
            {SYLLABUS_ROTATION_MATRIX.map((row) => (
              <div
                key={row.schedule}
                className="grid gap-4 px-5 py-4 lg:grid-cols-12 lg:items-center"
              >
                <div className="lg:col-span-3">
                  <p className="font-mono-code text-xs font-bold text-slate-900 dark:text-indigo-300">
                    {row.schedule}
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {row.group}
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-3 lg:col-span-6">
                  {row.subjects.map((sub) => (
                    <div
                      key={sub.title}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 transition hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-indigo-500/40"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-code text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                          {sub.gs}
                        </span>
                        <span className="font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                          {sub.pages}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold leading-snug text-slate-900 dark:text-white">
                        {sub.title}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="lg:col-span-3 lg:text-right">
                  <span className="inline-block rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {row.evaluation}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Mobile (< lg): Compact 2x2 Academy Feature Grid */}
        <section
          aria-label="Core Preparation Features"
          className="mt-5 grid grid-cols-2 gap-3 lg:hidden"
        >
          {[
            { icon: BookMarked, title: '730-Level Roadmap', sub: 'Daily structured study' },
            { icon: Compass, title: 'Interactive Maps', sub: 'Rivers, parks & pins' },
            { icon: FileText, title: 'Mains & Notes', sub: '150-word practice pad' },
            { icon: Trophy, title: 'Proctored Mocks', sub: '30Q & 250Q exams' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`rounded-2xl border p-3.5 shadow-xs ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
                }`}
              >
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <h3 className="mt-2.5 text-xs font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{item.sub}</p>
              </div>
            );
          })}
        </section>

        {/* Desktop (lg+): 4 Academy Modules */}
        <section className="mt-6 hidden gap-4 lg:grid lg:grid-cols-4">
          {[
            {
              icon: BookMarked,
              title: 'NCERT & 2nd ARC Archive',
              desc: '33 curated study book groups, official policy digests (Sarkaria, 2nd ARC, Swaminathan), and vetted UPSC research briefs.',
            },
            {
              icon: Compass,
              title: 'Spatial Atlas (36 States & 8 Eras)',
              desc: 'Interactive Indian governance & physical maps, animated river corridors, National Parks, and historical pin-drop drills.',
            },
            {
              icon: FileText,
              title: 'Micro-Note & Mains Desk',
              desc: 'Built-in 1-page note sheet and timed 150-word Mains practice pad with structured answer prompts.',
            },
            {
              icon: Trophy,
              title: 'Proctored CBT Evaluation',
              desc: 'Mandatory fullscreen exam mode with 3-strike anti-cheating safeguards and formal Attempt Evaluation Dossiers.',
            },
          ].map((card, idx) => {
            const Icon = card.icon;
            const staggerClass = `anim-stagger-${Math.min(4, idx + 1)}`;
            return (
              <div
                key={card.title}
                data-reveal
                className={`reveal-on-scroll ${staggerClass} group rounded-2xl border p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md ${
                  darkMode
                    ? 'border-slate-800 bg-slate-900 dark:hover:border-indigo-500/40'
                    : 'border-slate-200/80 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" strokeWidth={1.75} />
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{card.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* Compact M.R.S. Brand Footer */}
        <footer
          data-reveal
          className={`reveal-on-scroll mt-5 flex flex-col gap-3 rounded-2xl border px-4 py-5 text-xs shadow-xs sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
          }`}
        >
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-white">
              Open-access preparation · Meritocratic study resources
            </p>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
              <span>Private cloud sync — resume seamlessly on any device.</span>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-3 sm:shrink-0 sm:justify-end">
            <img
              src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
              alt="M.R.S. — Minds Reimagining Society"
              className="h-10 w-10 shrink-0 rounded-xl bg-black p-0.5 object-contain shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div className="min-w-0 border-l border-slate-200 pl-3 text-left sm:text-right dark:border-slate-800">
              <p className="text-[11px] font-bold tracking-wide text-slate-900 dark:text-white">
                M.R.S. — Minds Reimagining Society
              </p>
              <p className="mt-0.5 text-xs font-medium italic text-slate-700 dark:text-slate-300">
                &ldquo;{BRAND_TAGLINE}&rdquo;
              </p>
              <p className="mt-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                {BRAND_PHILOSOPHY}
              </p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}

function GoogleAuthAlert({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div
      role="alert"
      className="mt-3 flex w-full max-w-[540px] items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-left text-[11px] leading-relaxed text-rose-900 shadow-sm dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-100"
    >
      <span className="min-w-0 flex-1">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss sign-in error"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-rose-800 hover:bg-rose-100 dark:text-rose-100 dark:hover:bg-rose-900"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
