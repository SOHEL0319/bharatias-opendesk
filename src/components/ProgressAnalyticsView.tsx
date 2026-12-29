import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  ChevronDown,
  Download,
  Flame,
  Heart,
  RefreshCw,
  Target,
  TrendingUp,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppUserState } from '../types/curriculum';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import { StudyHeatmapCard } from './StudyHeatmapCard';
import { SubjectSyllabusPieTracker } from './SubjectSyllabusPieTracker';
import { computeSyllabusProgress } from '../utils/syllabusProgress';
import { exportAnalyticsSummaryPdf } from '../utils/studyPdfExports';
import { getStudyHeatmapSummary } from '../utils/studyStreak';
import {
  getPartnerStreakMilestoneMessage,
  PARTNER_ACTION_LABELS,
  PARTNER_VIEW_TITLES,
} from '../utils/specialMode';

interface ProgressAnalyticsViewProps {
  uid?: string | null;
  displayName: string;
  rollId: string;
  rankName: string;
  levelNumber: number;
  userState: AppUserState;
  darkMode: boolean;
  onJumpToLevel: (levelNumber: number) => void;
  onOpenMarksCard: () => void;
  onOpenCertificates?: () => void;
}

export function ProgressAnalyticsView({
  uid = null,
  displayName,
  rollId,
  rankName,
  levelNumber,
  userState,
  darkMode,
  onJumpToLevel,
  onOpenMarksCard,
  onOpenCertificates,
}: ProgressAnalyticsViewProps) {
  const partnerActive = useSpecialPartnerMode();
  const activityScope = uid?.trim() || rollId || 'local';
  const [reportFeedback, setReportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [reportDownloaded, setReportDownloaded] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [openMobileSection, setOpenMobileSection] = useState<'subjects' | 'consistency' | 'summary' | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const telemetry = useMemo(() => {
    const progressRecords = Object.values(userState.dayProgress || {});
    const completedCount = progressRecords.filter((r) => r.completed).length;
    const attemptedRecords = progressRecords.filter((r) => (r.attempts ?? 0) > 0);
    const gateAccuracyPercent =
      attemptedRecords.length > 0
        ? Math.round(
            attemptedRecords.reduce(
              (acc, r) => acc + (r.bestScorePercent || r.lastScorePercent || 0),
              0,
            ) / attemptedRecords.length,
          )
        : null;

    const hours = Math.floor((userState.totalMinutesLogged || 0) / 60);
    const mins = (userState.totalMinutesLogged || 0) % 60;
    const timeLabel = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

    const masterStatus =
      userState.unlockedMasterLevel > 0
        ? `Master M${userState.unlockedMasterLevel} / M5`
        : levelNumber >= 730
          ? 'Heroic Gate Ready'
          : 'Master Unlocks at 730';

    return {
      completedCount,
      attemptedCount: attemptedRecords.length,
      gateAccuracyPercent,
      timeLabel,
      masterStatus,
    };
  }, [userState, levelNumber]);

  const weeklySummary = useMemo(() => {
    const syl = computeSyllabusProgress(userState);
    const streak = getStudyHeatmapSummary(activityScope);
    const scores = Object.values(userState.dayProgress)
      .filter((d) => d.attempts > 0)
      .map((d) => d.bestScorePercent);
    const avgAccuracy =
      scores.length > 0
        ? (scores.reduce((acc, s) => acc + s, 0) / scores.length).toFixed(1)
        : '0.0';
    return {
      clearedLevels: syl.completedLevels,
      totalLevels: syl.totalLevels,
      overallPct: syl.displayPercentage,
      avgAccuracy,
      streakDays: Math.max(userState.studyStreakDays || 0, streak.currentStreak),
      subjects: syl.subjects,
    };
  }, [userState, activityScope]);

  const partnerStreakMilestone = useMemo(
    () => (partnerActive ? getPartnerStreakMilestoneMessage(weeklySummary.streakDays) : null),
    [partnerActive, weeklySummary.streakDays],
  );

  const handleClearAppCache = async () => {
    if (clearingCache) return;
    setClearingCache(true);
    try {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((key) => window.caches.delete(key)));
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_BHARATIAS_CACHE' });
      }
      setCacheCleared(true);
      setTimeout(() => setCacheCleared(false), 2600);
    } catch {
      // Cache API may be restricted in private tabs
    } finally {
      setClearingCache(false);
    }
  };

  const handleDownloadWeeklyReport = async () => {
    try {
      await exportAnalyticsSummaryPdf({
        displayName,
        rollId,
        rankName,
        levelNumber,
        clearedLevels: weeklySummary.clearedLevels,
        totalLevels: weeklySummary.totalLevels,
        overallPct: weeklySummary.overallPct,
        avgAccuracy: weeklySummary.avgAccuracy,
        streakDays: weeklySummary.streakDays,
        timeLabel: telemetry.timeLabel,
        masterStatus: telemetry.masterStatus,
        subjects: weeklySummary.subjects,
      });
      setReportDownloaded(true);
      setReportFeedback({ ok: true, msg: 'Analytics Summary PDF downloaded.' });
      setTimeout(() => setReportDownloaded(false), 2400);
    } catch {
      setReportFeedback({ ok: false, msg: 'Unable to download PDF summary in this browser.' });
    }
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Header & Academic Summary + 2x2 KPIs */}
      <section
        className={`border p-4 shadow-xs transition-all hover:shadow-md sm:p-6 ${
          partnerActive
            ? darkMode
              ? 'partner-glass-card rounded-3xl bg-zinc-950/90'
              : 'partner-glass-card rounded-3xl bg-white/95'
            : darkMode
              ? 'rounded-2xl border-slate-800 bg-slate-900'
              : 'rounded-2xl border-slate-200/80 bg-white'
        }`}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${
                partnerActive
                  ? 'bg-rose-50 text-[#ff4d8d] dark:bg-rose-500/15 dark:text-rose-300'
                  : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
              }`}
            >
              {partnerActive ? (
                <Heart className="special-heartbeat-pulse h-5 w-5 fill-current" strokeWidth={1.75} />
              ) : (
                <BarChart3 className="h-5 w-5" strokeWidth={1.75} />
              )}
            </div>
            <div className="min-w-0">
              <p
                className={`font-mono-code text-[11px] font-semibold uppercase tracking-wider ${
                  partnerActive
                    ? 'whitespace-normal break-words text-rose-600 dark:text-rose-300'
                    : 'truncate text-slate-500 dark:text-slate-400'
                }`}
              >
                {partnerActive ? PARTNER_ACTION_LABELS.alwaysCheeringSeal : `${displayName} · ${rollId}`}
              </p>
              <h2 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                {partnerActive ? PARTNER_VIEW_TITLES.progress : 'My Progress'}
              </h2>
              <p className="mt-0.5 hidden max-w-2xl text-sm text-slate-600 lg:block dark:text-slate-300">
                {partnerActive
                  ? 'Every quiet study session, cleared level, and streak milestone — crafted with pride for Mrs Naziya.'
                  : 'Track syllabus mastery across all 730 levels, review your 12-week study consistency heatmap, and download your official Marks Card.'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
              partnerActive
                ? 'border-rose-300/60 bg-rose-50 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200'
                : isOnline
                  ? 'border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" strokeWidth={1.75} /> : <WifiOff className="h-3.5 w-3.5" strokeWidth={1.75} />}
            <span>{partnerActive ? 'Always cheering for you' : isOnline ? 'Updated today' : 'Offline mode'}</span>
          </span>
        </div>

        {partnerActive && partnerStreakMilestone && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-rose-300/60 bg-gradient-to-br from-rose-50/90 via-white to-amber-50/60 p-3.5 dark:border-rose-500/30 dark:from-rose-950/35 dark:via-zinc-900/90 dark:to-amber-950/20">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#ff4d8d] dark:bg-rose-500/20">
              <Heart className="special-heartbeat-pulse h-4 w-4 fill-current" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-rose-700 dark:text-rose-200">
                {partnerStreakMilestone.title}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-zinc-200">
                {partnerStreakMilestone.body}
              </p>
            </div>
          </div>
        )}

        {/* Slim Overall Progress Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Overall Syllabus Mastery
            </span>
            <span
              className={`font-mono-code font-bold tabular-nums ${
                partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
              }`}
            >
              {weeklySummary.overallPct} · {weeklySummary.clearedLevels}/730
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                partnerActive
                  ? 'bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-[#38bdf8]'
                  : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500'
              }`}
              style={{
                width: `${Math.max(3, Math.round((weeklySummary.clearedLevels / Math.max(1, weeklySummary.totalLevels)) * 100))}%`,
              }}
            />
          </div>
        </div>

        {/* 4 Compact 2x2 KPI Tiles */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div
            className={`rounded-2xl border p-3.5 ${
              partnerActive
                ? 'border-rose-200/70 bg-rose-50/45 dark:border-rose-500/20 dark:bg-rose-950/15'
                : 'border-slate-200/70 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <TrendingUp
                className={`h-3.5 w-3.5 ${
                  partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
                }`}
                strokeWidth={1.75}
              />
              <span>Levels</span>
            </div>
            <p className="mt-1.5 font-mono-code text-base font-extrabold text-[#0F172A] dark:text-white">
              {telemetry.completedCount} / 730
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Unlocked: Level {levelNumber}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Target className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
              <span>Accuracy</span>
            </div>
            <p className="mt-1.5 font-mono-code text-base font-extrabold text-emerald-700 dark:text-emerald-300">
              {telemetry.gateAccuracyPercent !== null ? `${telemetry.gateAccuracyPercent}%` : '--%'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {telemetry.attemptedCount} attempt{telemetry.attemptedCount === 1 ? '' : 's'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Flame className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" strokeWidth={1.75} />
              <span>Streak</span>
            </div>
            <p className="mt-1.5 font-mono-code text-base font-extrabold text-[#0F172A] dark:text-white">
              {userState.studyStreakDays} Day{userState.studyStreakDays === 1 ? '' : 's'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {telemetry.timeLabel} logged
            </p>
          </div>

          <div
            className={`rounded-2xl border p-3.5 ${
              partnerActive
                ? 'border-rose-200/70 bg-rose-50/45 dark:border-rose-500/20 dark:bg-rose-950/15'
                : 'border-slate-200/70 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-950/60'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <Award
                className={`h-3.5 w-3.5 ${
                  partnerActive ? 'text-amber-600 dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
                }`}
                strokeWidth={1.75}
              />
              <span>Rank</span>
            </div>
            <p
              className={`mt-1.5 truncate font-mono-code text-base font-extrabold ${
                partnerActive
                  ? 'text-rose-700 dark:text-rose-200'
                  : 'text-indigo-700 dark:text-indigo-300'
              }`}
            >
              {rankName}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {telemetry.masterStatus}
            </p>
          </div>
        </div>

        {/* Single Marks Card Action + Quick Tools */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onOpenMarksCard}
            className={`btn-primary-lift btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-4 text-xs font-semibold text-white shadow-xs sm:flex-none ${
              partnerActive
                ? 'partner-hero-cta rounded-full'
                : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            <Award className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{partnerActive ? PARTNER_ACTION_LABELS.marksCard : 'Official Marks Card'}</span>
          </button>

          {onOpenCertificates && (
            <button
              type="button"
              onClick={onOpenCertificates}
              className="btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Award className={`h-4 w-4 shrink-0 ${partnerActive ? 'text-[#ff4d8d]' : 'text-indigo-600 dark:text-indigo-400'}`} strokeWidth={1.75} />
              <span>{partnerActive ? PARTNER_ACTION_LABELS.certificates : 'Rank Certificates'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={clearingCache}
            onClick={() => void handleClearAppCache()}
            title="Refreshes cached app assets without erasing your study progress"
            className="hidden min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 active:scale-[0.98] disabled:opacity-60 lg:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {partnerActive && clearingCache ? (
              <PartnerHeartbeatLoader compact />
            ) : (
              <RefreshCw
                className={`h-4 w-4 text-sky-600 dark:text-sky-400 ${clearingCache ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
            )}
            <span>{cacheCleared ? 'App Cache Cleared!' : 'Clear App Cache'}</span>
          </button>
        </div>
      </section>

      {/* Mobile Collapsible Accordion 1: Subject-Wise Breakdown */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() =>
            setOpenMobileSection((prev) => (prev === 'subjects' ? null : 'subjects'))
          }
          aria-expanded={openMobileSection === 'subjects'}
          className="btn-press flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 text-left shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            Subject Mastery Breakdown
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform ${
              openMobileSection === 'subjects' ? 'rotate-180' : ''
            }`}
            strokeWidth={2}
          />
        </button>
      </div>

      <div className={openMobileSection === 'subjects' ? 'block' : 'hidden lg:block'}>
        {/* 1. Subject Syllabus Completion Tracker (2,190 Units Donut Chart & Breakdown) */}
        <SubjectSyllabusPieTracker
          userState={userState}
          onJumpToLevel={onJumpToLevel}
        />
      </div>

      {/* Mobile Collapsible Accordion 2: Study Consistency & Heatmap */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() =>
            setOpenMobileSection((prev) => (prev === 'consistency' ? null : 'consistency'))
          }
          aria-expanded={openMobileSection === 'consistency'}
          className="flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 text-left shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            Study Consistency &amp; Heatmap
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform ${
              openMobileSection === 'consistency' ? 'rotate-180' : ''
            }`}
            strokeWidth={2}
          />
        </button>
      </div>

      <div className={openMobileSection === 'consistency' ? 'space-y-4' : 'hidden space-y-6 lg:block'}>
        {/* 2. Daily Streak & Consistency Heatmap */}
        <StudyHeatmapCard scope={activityScope} />

        <div className="flex flex-wrap gap-2 lg:hidden">
          <button
            type="button"
            disabled={clearingCache}
            onClick={() => void handleClearAppCache()}
            className="btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {partnerActive && clearingCache ? (
              <PartnerHeartbeatLoader compact />
            ) : (
              <RefreshCw className={`h-4 w-4 text-sky-600 ${clearingCache ? 'animate-spin' : ''}`} strokeWidth={1.75} />
            )}
            <span>{cacheCleared ? 'Cleared!' : 'Clear App Cache'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Accordion 3: Weekly Study Report */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() =>
            setOpenMobileSection((prev) => (prev === 'summary' ? null : 'summary'))
          }
          aria-expanded={openMobileSection === 'summary'}
          className="flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 text-left shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            Weekly Study Report
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform ${
              openMobileSection === 'summary' ? 'rotate-180' : ''
            }`}
            strokeWidth={2}
          />
        </button>
      </div>

      <div className={openMobileSection === 'summary' ? 'block' : 'hidden lg:block'}>
      {/* 4. Weekly Study Report */}
      <section
        aria-label="Weekly Study Report"
        className={`rounded-2xl border p-5 shadow-xs transition-all hover:shadow-md sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
              WEEKLY PROGRESS SUMMARY
            </p>
            <h3 className="mt-1 font-sans text-base font-bold text-[#0F172A] dark:text-zinc-100">
              Weekly Study Report
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Download a clean summary of your weekly progress anytime.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              void handleDownloadWeeklyReport();
            }}
            className="btn-primary-lift btn-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 sm:w-auto"
          >
            <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{reportDownloaded ? 'Downloaded' : 'Download'}</span>
          </button>
        </div>

        {reportFeedback && (
          <p
            role="status"
            className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              reportFeedback.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
            }`}
          >
            {reportFeedback.msg}
          </p>
        )}

        {/* Weekly Academic Summary Card */}
        <div className="mt-4 rounded-xl border border-slate-200/60 bg-slate-50/80 p-4 dark:border-slate-700/60 dark:bg-slate-800/50">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5 dark:border-zinc-700/60">
            <span className="font-sans text-sm font-bold text-[#0F172A] dark:text-zinc-100">
              {displayName} ({rollId}) — Weekly Academic Summary
            </span>
            <span className="font-mono-code text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date())}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 text-center sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/70 bg-white p-3 dark:border-slate-700/60 dark:bg-slate-900">
              <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                Cleared
              </p>
              <p className="font-mono-code mt-0.5 text-sm font-extrabold text-[#0F172A] dark:text-white">
                {weeklySummary.clearedLevels}/{weeklySummary.totalLevels} ({weeklySummary.overallPct})
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-white p-3 dark:border-slate-700/60 dark:bg-slate-900">
              <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                Avg Accuracy
              </p>
              <p className="font-mono-code mt-0.5 text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                {weeklySummary.avgAccuracy}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/70 bg-white p-3 dark:border-slate-700/60 dark:bg-slate-900">
              <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                Study Streak
              </p>
              <p className="font-mono-code mt-0.5 text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                {weeklySummary.streakDays} Days
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {weeklySummary.subjects.map((s) => (
              <div
                key={s.key}
                className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="truncate font-semibold text-slate-600 dark:text-slate-300">
                  {s.label}
                </span>
                <span className="ml-1 font-mono-code font-bold text-[#0F172A] dark:text-white">
                  {s.displayPercentage}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
