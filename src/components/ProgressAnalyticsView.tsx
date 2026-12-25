import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BellOff,
  ChevronDown,
  Download,
  FileSpreadsheet,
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
import { getStudyHeatmapSummary } from '../utils/studyStreak';
import {
  emitStudyReminderBanner,
  formatReminderSlotLabel,
  loadReminderPrefs,
  REMINDER_TIME_SLOTS,
  ReminderTimeSlot,
  requestReminderPermission,
  saveReminderPrefs,
  sendStudyReminderNotification,
  StudyReminderPrefs,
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
  onExportBackup: () => string;
  onImportBackup?: (rawJson: string) => boolean;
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
  onExportBackup,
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
  const [reportFeedback, setReportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [reportDownloaded, setReportDownloaded] = useState(false);
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [openMobileSection, setOpenMobileSection] = useState<'subjects' | 'consistency' | 'summary' | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );

  useEffect(() => {
    setReminderPrefs(loadReminderPrefs(activityScope));
  }, [activityScope]);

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
    if (reminderPrefs.enabled) {
      const updated = saveReminderPrefs(activityScope, { ...reminderPrefs, enabled: false });
      setReminderPrefs(updated);
      setReminderStatus({ tone: 'info', text: 'Daily study reminder turned off.' });
      return;
    }

    const perm = await requestReminderPermission();
    if (perm === 'granted') {
      const updated = saveReminderPrefs(activityScope, { ...reminderPrefs, enabled: true });
      setReminderPrefs(updated);
      setReminderStatus({
        tone: 'success',
        text: `Daily reminder enabled for ${updated.timeSlot} local time.`,
      });
    } else if (perm === 'unsupported') {
      setReminderStatus({
        tone: 'warning',
        text: 'This browser does not support system notifications.',
      });
    } else if (perm === 'denied') {
      setReminderStatus({
        tone: 'warning',
        text: 'Notifications are blocked in your browser. Click the site settings icon in the address bar -> Notifications -> Allow.',
      });
    } else {
      setReminderStatus({
        tone: 'info',
        text: 'Permission dismissed. Grant notification access when ready to opt in.',
      });
    }
  };

  const handleReminderSlotChange = (slot: ReminderTimeSlot) => {
    const updated = saveReminderPrefs(activityScope, { ...reminderPrefs, timeSlot: slot });
    setReminderPrefs(updated);
    setReminderStatus({
      tone: 'info',
      text: updated.enabled
        ? `Daily study reminder updated to ${slot} local time.`
        : `Preferred time saved (${slot}). Toggle reminder ON to activate.`,
    });
  };

  const handleSendTestReminder = async () => {
    setTestingReminder(true);
    const slotLabel = formatReminderSlotLabel(reminderPrefs.timeSlot);
    const reminderMessage = `Your UPSC revision window (${slotLabel}) is active. Open Level ${levelNumber} to keep your streak going.`;

    // Always trigger the dismissible in-app banner so visual confirmation is guaranteed even under Windows Do Not Disturb.
    emitStudyReminderBanner({
      title: 'Daily Study Reminder',
      slotLabel,
      levelNumber,
      message: reminderMessage,
    });

    try {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        setReminderStatus({
          tone: 'warning',
          text: 'System notifications are not supported in this browser. In-app reminder displayed.',
        });
        return;
      }

      let permission: NotificationPermission = Notification.permission;
      if (permission === 'default') {
        permission = await Notification.requestPermission();
      }

      if (permission === 'denied') {
        setReminderStatus({
          tone: 'warning',
          text: 'Notifications are blocked in your browser. Click the site settings icon in the address bar -> Notifications -> Allow.',
        });
        return;
      }

      if (permission !== 'granted') {
        setReminderStatus({
          tone: 'info',
          text: 'Notification permission dismissed. Allow notifications when prompted to receive OS banners.',
        });
        return;
      }

      const res = await sendStudyReminderNotification(
        'BharatIAS OpenDesk — Daily Study Reminder',
        reminderMessage,
        `bharatias-test-${Date.now()}`,
      );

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

  const handleExportBackup = () => {
    try {
      const json = onExportBackup();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `bharatias-backup-${rollId.toLowerCase()}-${stamp}.bharatias`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupDownloaded(true);
      setTimeout(() => setBackupDownloaded(false), 2400);
    } catch {
      setReportFeedback({ ok: false, msg: 'Could not generate backup file in this browser.' });
    }
  };

  const handleDownloadWeeklyReport = () => {
    try {
      const reportDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
        new Date(),
      );
      const subjectLines = weeklySummary.subjects.map(
        (s) => `- ${s.label}: ${s.displayPercentage} (${s.completedUnits}/${s.totalUnits} units)`,
      );

      const reportText = [
        'BHARATIAS OPENDESK — WEEKLY STUDY REPORT',
        '==================================================',
        `Aspirant: ${displayName} (${rollId})`,
        `Current Rank: ${rankName} (Level ${levelNumber})`,
        `Generated: ${reportDate}`,
        '',
        'OVERALL PROGRESS',
        '--------------------------------------------------',
        `Levels Cleared: ${weeklySummary.clearedLevels} / ${weeklySummary.totalLevels} (${weeklySummary.overallPct})`,
        `Average Accuracy: ${weeklySummary.avgAccuracy}%`,
        `Study Streak: ${weeklySummary.streakDays} Days`,
        `Logged Study Time: ${telemetry.timeLabel}`,
        `Master Track: ${telemetry.masterStatus}`,
        '',
        'SUBJECT-WISE BREAKDOWN',
        '--------------------------------------------------',
        ...subjectLines,
        '',
        'M.R.S. — Minds Reimagining Society · BharatIAS OpenDesk',
      ].join('\n');

      const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'BharatIAS-Weekly-Report.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setReportDownloaded(true);
      setReportFeedback({ ok: true, msg: 'Weekly Study Report downloaded.' });
      setTimeout(() => setReportDownloaded(false), 2400);
    } catch {
      setReportFeedback({ ok: false, msg: 'Unable to download weekly report in this browser.' });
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
              <h2 className="font-editorial truncate text-lg font-bold tracking-tight text-[#0F172A] sm:text-2xl dark:text-white">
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
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98] sm:flex-none"
          >
            <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Marks Card · Download</span>
          </button>

          {onOpenCertificates && (
            <button
              type="button"
              onClick={onOpenCertificates}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Award className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
              <span>Rank Certificates</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportBackup}
            className="hidden min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 active:scale-[0.98] lg:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
            <span>{backupDownloaded ? 'Backup Saved!' : 'Save Offline Backup'}</span>
          </button>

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
          className="flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 text-left shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            Subject-Wise Breakdown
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
              OPTIONAL DEVICE REMINDER
            </p>
            <h3 className="font-editorial mt-1 text-base font-bold text-[#0F172A] dark:text-white">
              Daily Study Reminder
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Receive a quiet local device reminder during your chosen study window whenever you open the app.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={reminderPrefs.enabled}
            onClick={handleToggleReminder}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition active:scale-[0.98] ${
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
            <span>{reminderPrefs.enabled ? 'Reminder ON' : 'Reminder OFF'}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200/70 pt-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {REMINDER_TIME_SLOTS.map((slot) => {
              const active = reminderPrefs.timeSlot === slot.value;
              return (
                <button
                  key={slot.value}
                  type="button"
                  onClick={() => handleReminderSlotChange(slot.value)}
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
            onClick={handleExportBackup}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
            <span>{backupDownloaded ? 'Backup Saved!' : 'Save Offline Backup'}</span>
          </button>
          <button
            type="button"
            disabled={clearingCache}
            onClick={() => void handleClearAppCache()}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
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
            onClick={handleDownloadWeeklyReport}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98] sm:w-auto"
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
