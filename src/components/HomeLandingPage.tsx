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
  OFFICIAL_ATTRIBUTION,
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

    return () => observer.disconnect();
  }, []);

  const levelsCount = useCountUpWhenVisible(730, metricsVisible, 900);
  const unitsCount = useCountUpWhenVisible(2190, metricsVisible, 900);
  const masterCount = useCountUpWhenVisible(5, metricsVisible, 700);
  const mockQuestionsCount = useCountUpWhenVisible(250, metricsVisible, 850);

  return (
    <div
      className={`min-h-screen transition-colors ${
        darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-[#FAF9F6] text-[#0F172A]'
      }`}
    >
      {/* Official Academy Top Strip */}
      <div className="border-b border-[#B45309]/40 bg-[#0F172A] px-4 py-1.5 text-center text-[11px] font-semibold tracking-widest text-slate-200 uppercase">
        BharatIAS OpenDesk • National Open Civil Services Preparation Academy • MERITOCRATIC DIGITAL DESK
      </div>

      {/* Executive Navigation Header */}
      <header
        className={`sticky top-0 z-30 border-b transition-all duration-300 ${
          headerScrolled
            ? darkMode
              ? 'border-[#C9A962]/40 bg-slate-900/90 shadow-md backdrop-blur-md'
              : 'border-slate-300/80 bg-white/90 shadow-sm backdrop-blur-md'
            : darkMode
              ? 'border-slate-800 bg-slate-900'
              : 'border-slate-200 bg-white'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
              alt="BharatIAS OpenDesk"
              className="h-10 w-10 rounded-lg object-contain transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_16px_rgba(201,169,98,0.38)]"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div>
              <h1 className="font-editorial text-base font-bold tracking-tight">
                BharatIAS <span className="text-[#B45309] dark:text-amber-400">OpenDesk</span>
              </h1>
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {OFFICIAL_ATTRIBUTION}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label="Toggle dark mode"
                className={`btn-luxury inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border ${
                  darkMode
                    ? 'border-slate-700 bg-slate-800 text-amber-400 hover:bg-slate-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                disabled={authLoading || isSigningIn}
                onClick={() => onGoogleLogin('header')}
                className="btn-luxury btn-gold-sweep nav-cta-pulse inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E293B] disabled:opacity-50 dark:bg-[#B45309] dark:hover:bg-amber-700"
              >
                {isSigningIn ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <LogIn className="h-3.5 w-3.5" />}
                <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </div>
            {authError && authErrorSource === 'header' && (
              <GoogleAuthAlert message={authError} onDismiss={onDismissAuthError} />
            )}
          </div>
        </div>
      </header>

      <main ref={mainRef} className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Executive Portal Hero + Formal Aspirant Roll ID Specimen */}
        <section
          className={`relative grid gap-6 overflow-hidden rounded-xl border p-6 lg:grid-cols-12 lg:p-8 ${
            darkMode
              ? 'border-[#C9A962]/25 bg-[#090A0E]'
              : 'border-slate-200 bg-white shadow-xs'
          }`}
        >
          {/* Ambient Champagne-Gold Hairline, Aurora Drift & Atmospheric Glow */}
          <span
            aria-hidden="true"
            className="hero-aurora-mesh pointer-events-none absolute inset-0"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#C9A962] to-transparent opacity-70"
          />
          <span
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse 68% 58% at 24% 18%, rgba(201, 169, 98, 0.9), transparent 72%)',
            }}
            className="hero-ambient-glow pointer-events-none absolute -inset-x-10 -top-20 h-72"
          />

          <div className="relative z-10 border-l-4 border-[#B45309] pl-5 lg:col-span-8">
            <div className="hero-choreo-0 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#C9A962]/45 bg-[#090A0E] px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#F3E3B3]">
                <span
                  aria-hidden="true"
                  className="live-beacon inline-block h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#C9A962]/30"
                />
                <span>LIVE · 730-LEVEL FREE UPSC ECOSYSTEM</span>
              </span>
              <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#B45309] dark:text-[#C9A962]">
                MISSION LBSNAA FELLOWSHIP
              </span>
            </div>

            <h2 className="hero-choreo-90 font-editorial mt-2.5 text-2xl font-bold leading-snug tracking-tight sm:text-4xl">
              Authoritative 730-Level Civil Services Preparation Command Center
            </h2>

            <p className="hero-choreo-180 mt-3.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Engineered for serious self-study aspirants across India. Complete{' '}
              <strong>15–20 calibrated micro-pages per level</strong> across a 6-subject level
              rotation, drill interactive spatial maps, and clear topic-locked proctored{' '}
              <strong>30-Question Level Gates</strong> and{' '}
              <strong>250-Question Prelims Mega Boss Challenges</strong>.
            </p>

            <div className="hero-choreo-260 mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={authLoading || isSigningIn}
                onClick={() => onGoogleLogin('hero')}
                className="btn-luxury btn-gold-sweep btn-icon-nudge inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-[#0F172A] px-6 py-3 text-sm font-bold text-white hover:bg-[#1E293B] disabled:opacity-60 dark:border dark:border-[#C9A962]/50 dark:bg-[#B45309] dark:hover:bg-amber-700"
              >
                {isSigningIn ? (
                  <LoaderCircle className="h-4 w-4 animate-spin text-amber-400 dark:text-white" />
                ) : (
                  <LogIn className="h-4 w-4 text-amber-400 dark:text-white" />
                )}
                <span>
                  {isSigningIn
                    ? 'Signing in...'
                    : authLoading
                      ? 'Verifying Aspirant Session...'
                    : 'Sign in with Google to Enter Preparation'}
                </span>
                {!isSigningIn && <ArrowRight className="h-4 w-4 text-amber-300 dark:text-white" />}
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Private per-candidate Firestore isolation • Instant resume
              </span>
            </div>
            {authError && authErrorSource === 'hero' && (
              <GoogleAuthAlert message={authError} onDismiss={onDismissAuthError} />
            )}

            {/* Dynamic Pace-Aware Level 730 Completion Preview */}
            <div
              className={`hero-choreo-260 mt-5 rounded-xl border p-3.5 ${
                darkMode
                  ? 'border-[#C9A962]/20 bg-[#12151D]'
                  : 'border-amber-200/80 bg-[#FFFBEB]/60'
              }`}
            >
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 shrink-0 text-[#B45309] dark:text-amber-400" />
                  <span className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-amber-300">
                    {homeEstimate.summaryText}
                  </span>
                </div>
                <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                  {DAILY_STUDY_HOUR_OPTIONS.map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => handleSelectHours(hrs)}
                      className={`btn-luxury rounded-md px-2 py-1 font-mono-code text-[10px] font-bold ${
                        dailyHours === hrs
                          ? 'bg-[#0F172A] text-white dark:bg-[#B45309]'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {hrs} hrs/day
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!isFirebaseConfigured && (
              <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50/90 px-4 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                <strong>Firebase Configuration Notice:</strong> Add{' '}
                <code className="font-mono-code">VITE_FIREBASE_*</code> credentials in{' '}
                <code className="font-mono-code">.env</code> and enable Google Sign-In.
              </div>
            )}
          </div>

          {/* Formal Aspirant Roll ID Specimen Card */}
          <div className="hero-choreo-260 relative z-10 lg:col-span-4">
            <div className="hero-float anim-sheen overflow-hidden rounded-xl border border-[#C9A962]/45 bg-[#090A0E] text-slate-100 shadow-[0_14px_38px_-14px_rgba(201,169,98,0.28)] transition-all duration-200 hover:border-[#C9A962]/85">
              <div className="flex items-center justify-between border-b border-[#C9A962]/30 bg-[#10131A] px-4 py-2.5 text-white">
                <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#C9A962]">
                  CADRE DOSSIER SPECIMEN
                </span>
                <Landmark className="h-3.5 w-3.5 text-[#C9A962]" />
              </div>
              <div className="space-y-3 p-4 text-xs">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Assigned Aspirant Roll ID
                  </p>
                  <p className="font-mono-code mt-0.5 text-base font-bold tracking-wide text-[#F3E3B3]">
                    IAS-2026-XXXXXX
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 border-t border-[#1E222D] pt-2.5">
                  <div>
                    <p className="text-[10px] uppercase text-slate-400">Tuition Fee</p>
                    <p className="font-mono-code font-bold text-emerald-400">
                      Open-Access Fellowship
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-slate-400">Pass Criterion</p>
                    <p className="font-mono-code font-bold text-[#F3E3B3]">≥ 65.0% Gate</p>
                  </div>
                </div>
                <div className="border-t border-[#1E222D] pt-2.5 text-[11px] leading-relaxed text-slate-300">
                  Every authenticated aspirant receives an isolated cloud record storing unlocked
                  levels, 1-page micro-notes, Mains answers, and proctored evaluation logs.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Animated Champagne-Gold Shimmer Divider */}
        <div
          aria-hidden="true"
          className="hairline-shimmer mx-auto mt-6 h-[1.5px] w-full rounded-full"
        />

        {/* Sovereign Key Metric Counters Ribbon */}
        <section
          ref={metricsRef}
          data-reveal
          aria-label="Academy Structural Benchmarks"
          className="reveal-on-scroll mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {[
            {
              value: String(levelsCount),
              label: 'Progressive Levels',
              sub: 'Gold -> Platinum -> Diamond -> Heroic',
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
              className={`anim-stagger-${idx + 1} relative overflow-hidden rounded-xl border border-[#C9A962]/30 bg-[#090A0E] p-4 text-[#F5F2EB] transition-all duration-200 hover:-translate-y-[2px] hover:border-[#C9A962]/70`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#C9A962]/70 to-transparent"
              />
              <p className="font-mono-code text-2xl font-extrabold tracking-tight text-[#C9A962] sm:text-3xl">
                {metric.value}
              </p>
              <p className="font-editorial mt-1 text-xs font-bold text-white sm:text-sm">
                {metric.label}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">{metric.sub}</p>
            </div>
          ))}
        </section>

        {/* Structured Syllabus Rotation Matrix */}
        <section
          data-reveal
          className={`reveal-on-scroll mt-6 overflow-hidden rounded-xl border ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div>
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#B45309] dark:text-amber-400">
                LEVEL PROGRESSION ARCHITECTURE • 180 MINUTES PER LEVEL
              </p>
              <h3 className="font-editorial text-base font-bold sm:text-lg">
                Structured 730-Level Civil Services Syllabus Matrix
              </h3>
            </div>
            <span className="font-mono-code rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              15–20 Pages / Level Strict Cap
            </span>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {SYLLABUS_ROTATION_MATRIX.map((row) => (
              <div
                key={row.schedule}
                className="grid gap-4 px-5 py-4 lg:grid-cols-12 lg:items-center"
              >
                <div className="lg:col-span-3">
                  <p className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-amber-400">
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
                      className="group relative overflow-hidden rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/80 hover:shadow-[0_0_18px_-8px_rgba(201,169,98,0.45)] dark:border-slate-800 dark:bg-slate-950 dark:hover:border-[#C9A962]/70"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] scale-x-0 bg-gradient-to-r from-transparent via-[#C9A962] to-transparent transition-transform duration-300 group-hover:scale-x-100"
                      />
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-code text-[10px] font-bold text-[#B45309] dark:text-amber-400">
                          {sub.gs}
                        </span>
                        <span className="font-mono-code text-[10px] text-slate-500">
                          {sub.pages}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold leading-snug">{sub.title}</p>
                    </div>
                  ))}
                </div>
                <div className="lg:col-span-3 lg:text-right">
                  <span className="inline-block rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {row.evaluation}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4 Academy Modules */}
        <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: BookMarked,
              title: 'NCERT & 2nd ARC Archive',
              desc: '19 open-access book groups, 12 official policy digests (Sarkaria, 2nd ARC, Swaminathan), and 48 research briefs.',
            },
            {
              icon: Compass,
              title: 'Spatial Atlas (36 States & 8 Eras)',
              desc: 'Interactive Indian governance & physical maps, animated river corridors, National Parks, and historical pin-drop drills.',
            },
            {
              icon: FileText,
              title: 'Micro-Note & Mains Desk',
              desc: 'Built-in offline/Firestore 1-page micro-note editor and timed 150-word Mains practice pad with structure prompts.',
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
                className={`reveal-on-scroll ${staggerClass} group relative overflow-hidden rounded-xl border p-4 transition-all duration-200 hover:-translate-y-[2px] hover:border-[#C9A962]/85 hover:shadow-[0_10px_28px_-14px_rgba(201,169,98,0.45)] ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] scale-x-0 bg-gradient-to-r from-transparent via-[#C9A962] to-transparent transition-transform duration-300 group-hover:scale-x-100"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#0F172A] transition-colors group-hover:border-[#C9A962]/60 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#B45309]/70 transition-transform duration-200 group-hover:translate-x-0.5 dark:text-[#C9A962]/80" />
                </div>
                <h3 className="font-editorial mt-3 text-sm font-bold">{card.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* Footer Integrity & Parent Organization Strip */}
        <footer
          data-reveal
          className={`reveal-on-scroll mt-6 flex flex-col gap-3 rounded-xl border px-5 py-4 text-xs sm:flex-row sm:items-center sm:justify-between ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="space-y-1">
            <p className="font-semibold text-[#0F172A] dark:text-amber-300">
              Open-access preparation • Meritocratic digital study resources
            </p>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>
                Verified Firebase Google Auth isolation — each candidate resumes at their exact cloud
                progress state.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3.5 sm:justify-end">
            <img
              src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
              alt="M.R.S. — Minds Reimagining Society"
              className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-zinc-950 object-cover p-0.5 shadow-sm"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div className="border-l border-slate-200 pl-3.5 text-left sm:text-right">
              <p className="font-editorial text-xs font-bold italic text-[#0F172A] dark:text-slate-200">
                &ldquo;{BRAND_TAGLINE}&rdquo;
              </p>
              <p className="mt-0.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-400">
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
