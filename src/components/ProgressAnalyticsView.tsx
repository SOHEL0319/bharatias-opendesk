import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BellOff,
  ChevronDown,
  Download,
  Flame,
  RefreshCw,
  Target,
  TrendingUp,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppUserState } from '../types/curriculum';
import { StudyHeatmapCard } from './StudyHeatmapCard';
import { SubjectSyllabusPieTracker } from './SubjectSyllabusPieTracker';
import { computeSyllabusProgress } from '../utils/syllabusProgress';
import { exportAnalyticsSummaryPdf } from '../utils/studyPdfExports';
import { getStudyHeatmapSummary } from '../utils/studyStreak';
import {
  emitStudyReminderBanner,
  formatReminderSlotLabel,
  getReminderSupportState,
  loadReminderFromFirestore,
  loadReminderPrefs,
  registerAndSubscribeStudyPush,
  REMINDER_TIME_SLOTS,
  ReminderTimeSlot,
  saveReminderPrefs,
  sendStudyReminderNotification,
  StudyReminderPrefs,
  syncReminderToFirestore,
} from '../utils/studyReminders';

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
  const activityScope = uid?.trim() || rollId || 'local';
  const [reminderPrefs, setReminderPrefs] = useState<StudyReminderPrefs>(() =>
    loadReminderPrefs(activityScope),
  );
  const [reminderStatus, setReminderStatus] = useState<{
    tone: 'info' | 'warning' | 'success';
    text: string;
  } | null>(null);
  const [testingReminder, setTestingReminder] = useState(false);
  const [togglingReminder, setTogglingReminder] = useState(false);
  const [supportState, setSupportState] = useState(() => getReminderSupportState());
  const [reportFeedback, setReportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [reportDownloaded, setReportDownloaded] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [openMobileSection, setOpenMobileSection] = useState<'subjects' | 'consistency' | 'summary' | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );

  useEffect(() => {
    setReminderPrefs(loadReminderPrefs(activityScope));
    setSupportState(getReminderSupportState());
  }, [activityScope]);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    void loadReminderFromFirestore(uid).then((remote) => {
      if (!active || !remote) return;
      setReminderPrefs((prev) => {
        const merged: StudyReminderPrefs = {
          ...prev,
          enabled: remote.reminderEnabled,
          timeSlot: remote.reminderTime,
          cloudSynced: true,
          pushSubscribed: prev.pushSubscribed || remote.hasPushChannel,
        };
        saveReminderPrefs(activityScope, merged);
        return merged;
      });
    });
    return () => {
      active = false;
    };
  }, [uid, activityScope]);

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

  const handleToggleReminder = async () => {
    if (togglingReminder) return;
    setTogglingReminder(true);
    try {
      if (reminderPrefs.enabled) {
        const syncedOff = await syncReminderToFirestore(uid, {
          enabled: false,
          timeSlot: reminderPrefs.timeSlot,
        });
        const updated = saveReminderPrefs(activityScope, {
          ...reminderPrefs,
          enabled: false,
          cloudSynced: syncedOff,
        });
        setReminderPrefs(updated);
        setSupportState(getReminderSupportState());
        setReminderStatus({ tone: 'info', text: 'Daily study reminder turned off.' });
        return;
      }

      const regResult = await registerAndSubscribeStudyPush();
      setSupportState(getReminderSupportState());

      if (regResult.permissionState === 'ios_install_required' || regResult.permissionState === 'unsupported') {
        setReminderStatus({
          tone: 'warning',
          text: 'Your browser requires installing the app to the Home Screen for push alerts.',
        });
        return;
      }

      if (regResult.permissionState === 'denied') {
        setReminderStatus({
          tone: 'warning',
          text: 'Phone notifications are blocked — enable them in browser/phone Settings.',
        });
        return;
      }

      if (regResult.permissionState !== 'granted') {
        setReminderStatus({
          tone: 'info',
          text: 'Permission dismissed. Grant notification access when ready to opt in.',
        });
        return;
      }

      const synced = await syncReminderToFirestore(uid, {
        enabled: true,
        timeSlot: reminderPrefs.timeSlot,
        subscription: regResult.subscription,
        fcmToken: regResult.fcmToken,
      });

      const updated = saveReminderPrefs(activityScope, {
        ...reminderPrefs,
        enabled: true,
        cloudSynced: synced,
        pushSubscribed: Boolean(regResult.subscription || regResult.fcmToken),
      });
      setReminderPrefs(updated);

      const slotLabel = formatReminderSlotLabel(updated.timeSlot);
      setReminderStatus({
        tone: 'success',
        text: `Background push active for ${slotLabel} IST (works even when app is closed).`,
      });
    } finally {
      setTogglingReminder(false);
    }
  };

  const handleReminderSlotChange = async (slot: ReminderTimeSlot) => {
    const slotLabel = formatReminderSlotLabel(slot);
    const updated = saveReminderPrefs(activityScope, { ...reminderPrefs, timeSlot: slot });
    setReminderPrefs(updated);

    if (updated.enabled && uid) {
      const synced = await syncReminderToFirestore(uid, {
        enabled: true,
        timeSlot: slot,
      });
      saveReminderPrefs(activityScope, { ...updated, cloudSynced: synced });
      setReminderStatus({
        tone: 'success',
        text: `Background push active for ${slotLabel} IST (works even when app is closed).`,
      });
    } else {
      setReminderStatus({
        tone: 'info',
        text: updated.enabled
          ? `Study reminder schedule updated to ${slotLabel} IST.`
          : `Preferred time saved (${slotLabel} IST). Toggle Reminder ON to activate background push.`,
      });
    }
  };

  const handleSendTestReminder = async () => {
    setTestingReminder(true);
    const slotLabel = formatReminderSlotLabel(reminderPrefs.timeSlot);
    const reminderMessage = `Your UPSC revision window (${slotLabel} IST) is active. Open Level ${levelNumber} to keep your streak going.`;

    emitStudyReminderBanner({
      title: 'Daily Study Reminder',
      slotLabel,
      levelNumber,
      message: reminderMessage,
    });

    try {
      const currentSupport = getReminderSupportState();
      setSupportState(currentSupport);

      if (currentSupport === 'ios_install_required' || currentSupport === 'unsupported') {
        setReminderStatus({
          tone: 'warning',
          text: 'Your browser requires installing the app to the Home Screen for push alerts.',
        });
        return;
      }

      const res = await sendStudyReminderNotification(
        'BharatIAS OpenDesk — Daily Study Reminder',
        reminderMessage,
        `bharatias-test-${Date.now()}`,
      );
      setSupportState(getReminderSupportState());

      if (res.ok) {
        setReminderStatus({ tone: 'success', text: res.statusText });
      } else {
        setReminderStatus({ tone: 'warning', text: res.statusText });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to preview system notification.';
      setReminderStatus({ tone: 'warning', text: msg });
    } finally {
      setTestingReminder(false);
    }
  };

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
        className={`rounded-2xl border p-4 shadow-xs transition-all hover:shadow-md sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
        }`}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 sm:h-11 sm:w-11 dark:bg-indigo-500/15 dark:text-indigo-300">
              <BarChart3 className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <p className="font-mono-code truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {displayName} · {rollId}
              </p>
              <h2 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                My Progress
              </h2>
              <p className="mt-0.5 hidden max-w-2xl text-sm text-slate-600 lg:block dark:text-slate-300">
                Track syllabus mastery across all 730 levels, review your 12-week study consistency heatmap, schedule study reminders, and download your official Marks Card.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
              isOnline
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-amber-500/45 bg-amber-500/15 text-[#B45309] dark:text-amber-300'
            }`}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" strokeWidth={1.75} /> : <WifiOff className="h-3.5 w-3.5" strokeWidth={1.75} />}
            <span>{isOnline ? 'Updated today' : 'Offline mode'}</span>
          </span>
        </div>

        {/* Slim Overall Progress Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Overall Syllabus Mastery
            </span>
            <span className="font-mono-code font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
              {weeklySummary.overallPct} · {weeklySummary.clearedLevels}/730
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500 transition-[width] duration-500 ease-out"
              style={{
                width: `${Math.max(3, Math.round((weeklySummary.clearedLevels / Math.max(1, weeklySummary.totalLevels)) * 100))}%`,
              }}
            />
          </div>
        </div>

        {/* 4 Compact 2x2 KPI Tiles */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <TrendingUp className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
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

          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Award className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
              <span>Rank</span>
            </div>
            <p className="mt-1.5 truncate font-mono-code text-base font-extrabold text-amber-700 dark:text-amber-300">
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
            className="btn-primary-lift btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 sm:flex-none"
          >
            <Award className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Official Marks Card</span>
          </button>

          {onOpenCertificates && (
            <button
              type="button"
              onClick={onOpenCertificates}
              className="btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Award className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
              <span>Rank Certificates</span>
            </button>
          )}

          <button
            type="button"
            disabled={clearingCache}
            onClick={() => void handleClearAppCache()}
            title="Refreshes cached app assets without erasing your study progress"
            className="hidden min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 active:scale-[0.98] disabled:opacity-60 lg:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw
              className={`h-4 w-4 text-sky-600 dark:text-sky-400 ${clearingCache ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
            />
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

      {/* Mobile Collapsible Accordion 2: Streak Heatmap & Reminders */}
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
            Study Consistency &amp; Reminders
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

      {/* 3. Daily Study Reminder */}
      <section
        aria-label="Opt-In Daily Study Reminder Settings"
        className={`rounded-2xl border p-5 shadow-xs transition-all hover:shadow-md sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
              BACKGROUND PUSH · ASIA/KOLKATA (IST)
            </p>
            <h3 className="font-editorial mt-1 text-base font-bold text-[#0F172A] dark:text-white">
              Daily Study Reminder
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Receive background push alerts at your chosen IST study time even when the app or browser is closed.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={reminderPrefs.enabled}
            disabled={togglingReminder}
            onClick={() => void handleToggleReminder()}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition active:scale-[0.98] disabled:opacity-60 ${
              reminderPrefs.enabled
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {reminderPrefs.enabled ? (
              <Bell className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <BellOff className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>
              {togglingReminder
                ? 'Activating…'
                : reminderPrefs.enabled
                  ? 'Reminder ON'
                  : 'Reminder OFF'}
            </span>
          </button>
        </div>

        {/* Live Push Status Badge */}
        <div className="mt-3">
          {supportState === 'ios_install_required' || supportState === 'unsupported' ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <span>Your browser requires installing the app to the Home Screen for push alerts.</span>
            </div>
          ) : supportState === 'denied' ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200">
              <span>Phone notifications are blocked — enable them in browser/phone Settings.</span>
            </div>
          ) : reminderPrefs.enabled && supportState === 'granted' ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                Background push active for {formatReminderSlotLabel(reminderPrefs.timeSlot)} IST (works even when app is closed).
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
              <span>
                Select an IST slot and switch Reminder ON to enable closed-app push notifications.
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200/70 pt-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {REMINDER_TIME_SLOTS.map((slot) => {
              const active = reminderPrefs.timeSlot === slot.value;
              return (
                <button
                  key={slot.value}
                  type="button"
                  onClick={() => void handleReminderSlotChange(slot.value)}
                  className={`min-h-[38px] rounded-xl border px-3 py-1 font-mono-code text-[11px] font-bold transition active:scale-[0.98] ${
                    active
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSendTestReminder}
            disabled={testingReminder}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-[#0F172A] transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Bell className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
            <span>{testingReminder ? 'Sending…' : 'Send Test Reminder'}</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 lg:hidden">
          <button
            type="button"
            disabled={clearingCache}
            onClick={() => void handleClearAppCache()}
            className="btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 text-sky-600 ${clearingCache ? 'animate-spin' : ''}`} strokeWidth={1.75} />
            <span>{cacheCleared ? 'Cleared!' : 'Clear App Cache'}</span>
          </button>
        </div>

        {reminderStatus && (
          <p
            role="status"
            className={`mt-3 rounded-xl border px-3 py-2 text-xs font-medium ${
              reminderStatus.tone === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200'
                : reminderStatus.tone === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200'
            }`}
          >
            {reminderStatus.text}
          </p>
        )}
      </section>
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
            <h3 className="font-editorial mt-1 text-base font-bold text-[#0F172A] dark:text-white">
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5 dark:border-slate-700/60">
            <span className="font-editorial text-sm font-bold text-[#0F172A] dark:text-white">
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
