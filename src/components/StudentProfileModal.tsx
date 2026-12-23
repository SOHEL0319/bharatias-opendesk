import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  Award,
  Bell,
  BellOff,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileSpreadsheet,
  Flame,
  GraduationCap,
  MapPin,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AcademicStage,
  AppUserState,
  DailyTargetHours,
  ExamMedium,
  StudentCadreProfile,
} from '../types/curriculum';
import {
  ACADEMIC_STAGE_LABELS,
  CAREER_GOAL_PRESETS,
  computeProfileCompletionPercent,
  DAILY_TARGET_OPTIONS,
  EXAM_MEDIUMS,
  getAspirantInitials,
  getFilteredStreamOptions,
  INDIAN_STATES_UTS,
  OPTIONAL_SUBJECTS,
  resolveAspirantDisplayName,
  sanitizeCadreProfile,
  syncStageForStream,
  syncStreamForStage,
  TARGET_YEARS,
} from '../utils/cadreProfile';
import { estimateLevel730Completion } from '../utils/paceEstimator';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from '../utils/security';
import { OFFICIAL_ATTRIBUTION } from '../config/brandConfig';
import { StudyHeatmapCard } from './StudyHeatmapCard';
import { SubjectSyllabusPieTracker } from './SubjectSyllabusPieTracker';
import { computeSyllabusProgress } from '../utils/syllabusProgress';
import { getStudyHeatmapSummary } from '../utils/studyStreak';
import {
  loadReminderPrefs,
  REMINDER_TIME_SLOTS,
  ReminderTimeSlot,
  requestReminderPermission,
  saveReminderPrefs,
  sendStudyReminderNotification,
  StudyReminderPrefs,
} from '../utils/studyReminders';

interface StudentProfileModalProps {
  uid?: string | null;
  displayName: string;
  email?: string;
  rollId: string;
  photoURL: string;
  rankName: string;
  levelNumber: number;
  userState: AppUserState;
  darkMode: boolean;
  cadre: StudentCadreProfile;
  onSave: (cadre: StudentCadreProfile) => Promise<void> | void;
  onOpenMarksCard: () => void;
  onOpenCertificates?: () => void;
  onJumpToLevel?: (levelNumber: number) => void;
  onExportBackup: () => string;
  onImportBackup?: (rawJson: string) => boolean;
  onClose: () => void;
}

const STAGE_CARDS: Array<{
  id: AcademicStage;
  title: string;
  subtitle: string;
  focus: string;
}> = [
  {
    id: 'class-10-12',
    title: 'Class 10–12 (NCERT Foundation)',
    subtitle: 'School Cadre · Levels 1–60 Highlighted',
    focus: 'Highlights NCERT Foundation levels (Levels 1–60) & expands plain-language Core Concepts at a Glance by default.',
  },
  {
    id: 'ug-early',
    title: 'UG Years 1–2 (Core Cadre)',
    subtitle: 'Early College Cadre',
    focus: 'Balances college semesters with 15–20 micro-page level rotation and 30-question level gates.',
  },
  {
    id: 'ug-final',
    title: 'UG Final / Graduate (Mains & Interview Cadre)',
    subtitle: 'Attempt-Ready Cadre',
    focus: 'Prioritizes full GS depth, Mains handwritten answer writing, and 250-question Mega Boss challenges.',
  },
];

export function StudentProfileModal({
  uid = null,
  displayName,
  email,
  rollId,
  photoURL,
  rankName,
  levelNumber,
  userState,
  darkMode,
  cadre,
  onSave,
  onOpenMarksCard,
  onOpenCertificates,
  onJumpToLevel,
  onExportBackup,
  onImportBackup,
  onClose,
}: StudentProfileModalProps) {
  const [form, setForm] = useState<StudentCadreProfile>(() =>
    sanitizeCadreProfile({
      ...cadre,
      displayName: cadre.displayName?.trim() ? cadre.displayName : displayName,
    }),
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [copiedRollId, setCopiedRollId] = useState(false);
  const [backupDownloaded, setBackupDownloaded] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const activityScope = uid?.trim() || rollId || 'local';
  const [reminderPrefs, setReminderPrefs] = useState<StudyReminderPrefs>(() =>
    loadReminderPrefs(activityScope),
  );
  const [reminderStatus, setReminderStatus] = useState<string | null>(null);
  const [testingReminder, setTestingReminder] = useState(false);
  const [restoreFeedback, setRestoreFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const { isClosing, requestClose } = useAnimatedPresence(true, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  useEffect(() => {
    setReminderPrefs(loadReminderPrefs(activityScope));
  }, [activityScope]);

  const handleToggleReminder = async () => {
    if (reminderPrefs.enabled) {
      const updated = saveReminderPrefs(activityScope, { ...reminderPrefs, enabled: false });
      setReminderPrefs(updated);
      setReminderStatus('Daily study reminder turned off.');
      return;
    }

    const perm = await requestReminderPermission();
    if (perm === 'granted') {
      const updated = saveReminderPrefs(activityScope, { ...reminderPrefs, enabled: true });
      setReminderPrefs(updated);
      setReminderStatus(`Daily reminder enabled for ${updated.timeSlot} local time.`);
    } else if (perm === 'unsupported') {
      setReminderStatus('This browser does not support system notifications.');
    } else if (perm === 'denied') {
      setReminderStatus('Notifications are blocked in browser site settings. Allow notifications to enable reminders.');
    } else {
      setReminderStatus('Permission dismissed. Grant notification access when ready to opt in.');
    }
  };

  const handleReminderSlotChange = (slot: ReminderTimeSlot) => {
    const updated = saveReminderPrefs(activityScope, { ...reminderPrefs, timeSlot: slot });
    setReminderPrefs(updated);
    setReminderStatus(
      updated.enabled
        ? `Daily study reminder updated to ${slot} local time.`
        : `Preferred time saved (${slot}). Toggle reminder ON to activate.`,
    );
  };

  const handleSendTestReminder = async () => {
    setTestingReminder(true);
    try {
      const perm = await requestReminderPermission();
      if (perm !== 'granted') {
        setReminderStatus(
          perm === 'unsupported'
            ? 'Browser notifications are unavailable here.'
            : 'Notification permission is required to preview a reminder.',
        );
        return;
      }
      const res = await sendStudyReminderNotification(
        `BharatIAS OpenDesk · Level ${levelNumber} Study Reminder`,
        `Your scheduled UPSC revision slot (${reminderPrefs.timeSlot}) is active. Open Level ${levelNumber} Desk to keep your streak going.`,
      );
      setReminderStatus(res.statusText);
    } finally {
      setTestingReminder(false);
    }
  };

  useEffect(() => {
    setForm(
      sanitizeCadreProfile({
        ...cadre,
        displayName: cadre.displayName?.trim() ? cadre.displayName : displayName,
      }),
    );
  }, [cadre, displayName]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

  const safeAvatarUrl = useMemo(
    () => sanitizeAssetUrl(photoURL) || sanitizeHttpsUrl(photoURL) || '',
    [photoURL],
  );
  const showAvatarImage = Boolean(safeAvatarUrl) && failedAvatarUrl !== safeAvatarUrl;

  const filteredStreamOptions = useMemo(() => {
    const base = [...getFilteredStreamOptions(form.academicStage)];
    const current = (form.streamOrClass ?? '').trim();
    const isSchoolStream = current === 'Class 10' || current === 'Class 11–12';
    if (
      current &&
      !base.includes(current) &&
      ((form.academicStage === 'class-10-12' && isSchoolStream) ||
        (form.academicStage !== 'class-10-12' && !isSchoolStream))
    ) {
      base.push(current);
    }
    return base;
  }, [form.academicStage, form.streamOrClass]);

  const effectiveDisplayName = resolveAspirantDisplayName(
    form.displayName || displayName,
    email,
  );
  const avatarInitials = getAspirantInitials(effectiveDisplayName, email);

  const completionPercent = useMemo(
    () => computeProfileCompletionPercent(form, displayName),
    [form, displayName],
  );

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

  const liveLevel730Eta = useMemo(
    () =>
      estimateLevel730Completion({
        unlockedUpToDay: userState.unlockedUpToDay,
        completedLevelsCount: telemetry.completedCount,
        dailyStudyHours: form.dailyTargetHours,
        paceMode: 'target',
      }),
    [userState.unlockedUpToDay, telemetry.completedCount, form.dailyTargetHours],
  );

  const handleCopyRollId = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(rollId);
        setCopiedRollId(true);
        setTimeout(() => setCopiedRollId(false), 1800);
      }
    } catch {
      // Ignore clipboard permission errors cleanly
    }
  };

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);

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
      setErrorNotice('Could not generate backup file in this browser.');
    }
  };

  const handleExportProgressJson = () => {
    try {
      const json = onExportBackup();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bharatias-progress-backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setRestoreFeedback({ ok: true, msg: 'Exported bharatias-progress-backup.json safely.' });
    } catch {
      setRestoreFeedback({ ok: false, msg: 'Unable to export JSON backup in this browser.' });
    }
  };

  const handleImportProgressJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setRestoreFeedback({ ok: false, msg: 'File exceeds 4 MB safety limit.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setRestoreFeedback({ ok: false, msg: 'Could not read selected JSON file.' });
        return;
      }
      if (!onImportBackup) {
        setRestoreFeedback({ ok: false, msg: 'Import restore handler unavailable.' });
        return;
      }
      const ok = onImportBackup(reader.result);
      setRestoreFeedback(
        ok
          ? { ok: true, msg: 'Progress backup validated and restored successfully!' }
          : { ok: false, msg: 'Invalid backup schema. Please select a genuine BharatIAS JSON file.' },
      );
    };
    reader.onerror = () => setRestoreFeedback({ ok: false, msg: 'Failed reading backup file.' });
    reader.readAsText(file);
  };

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

  const handleSave = async () => {
    setErrorNotice(null);
    const trimmedName = (form.displayName || '').trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setErrorNotice('Candidate Full Name must be between 2 and 80 characters.');
      return;
    }

    setSaving(true);
    setSavedNotice(false);
    try {
      const cleaned = sanitizeCadreProfile({
        ...form,
        displayName: trimmedName,
        profileUpdatedAt: new Date().toISOString(),
      });
      await onSave(cleaned);
      setForm(cleaned);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2800);
    } catch {
      setErrorNotice('Unable to save profile changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === 'undefined') return null;

  const surfaceCard = darkMode
    ? 'border-slate-700 bg-slate-900 text-slate-100'
    : 'border-slate-300 bg-[#FAF9F6] text-slate-900';

  const subCard = darkMode
    ? 'border-slate-800 bg-slate-950/70 text-slate-100'
    : 'border-slate-200 bg-white text-slate-900';

  const inputClass = darkMode
    ? 'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500'
    : 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0F172A]';

  const labelClass = darkMode
    ? 'mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400'
    : 'mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600';

  return createPortal(
    <div
      className={`${isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'} fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-5`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-dossier-title"
    >
      <div
        className={`${isClosing ? 'anim-modal-out' : 'anim-modal-in'} flex max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${surfaceCard}`}
      >
        {/* Section A — Institutional Dossier Header */}
        <header className="border-b border-amber-500/30 bg-[#0F172A] px-5 py-4 text-white sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-start gap-3.5">
              {showAvatarImage ? (
                <img
                  src={safeAvatarUrl}
                  alt={effectiveDisplayName}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedAvatarUrl(safeAvatarUrl)}
                  className="h-14 w-14 shrink-0 rounded-full border-2 border-amber-400/80 object-cover shadow-md"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-amber-400/80 bg-slate-800 text-lg font-extrabold text-amber-300 shadow-md">
                  {avatarInitials}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    <ShieldCheck className="h-3 w-3" />
                    M.R.S. Fellowship
                  </span>
                  <span className="text-[10px] font-medium text-slate-300">
                    {OFFICIAL_ATTRIBUTION}
                  </span>
                </div>

                <h2
                  id="student-dossier-title"
                  className="font-editorial mt-1 truncate text-base font-bold text-white sm:text-lg"
                >
                  Student Cadre Dossier — {effectiveDisplayName}
                </h2>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono-code text-xs font-bold text-amber-300">
                    <span>{rollId}</span>
                    <button
                      type="button"
                      onClick={handleCopyRollId}
                      title="Copy Aspirant Roll ID"
                      className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                    >
                      {copiedRollId ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-300">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </span>

                  <span className="rounded-md border border-slate-700 bg-slate-900/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-200">
                    {ACADEMIC_STAGE_LABELS[form.academicStage]}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close student dossier"
              className="btn-close-spin inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-200 transition hover:bg-slate-700 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Live Profile Completion Bar */}
          <div className="mt-3.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold uppercase tracking-wider text-slate-300">
                Dossier Completion
              </span>
              <span className="font-mono-code font-extrabold text-amber-300">
                {completionPercent}% Complete
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {errorNotice && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {errorNotice}
            </div>
          )}

          {/* Section B — Live Academic Performance Snapshot (Read-Only Telemetry) */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                Live Academic Performance Snapshot
              </p>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Read-only verified telemetry
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className={`rounded-xl border p-3.5 ${subCard}`}>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Award className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Current Rank Tier</span>
                </div>
                <p className="mt-1.5 font-mono-code text-base font-extrabold text-amber-700 dark:text-amber-300">
                  {rankName}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  {telemetry.completedCount} levels cleared
                </p>
              </div>

              <div className={`rounded-xl border p-3.5 ${subCard}`}>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <TrendingUp className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Unlocked Level</span>
                </div>
                <p className="mt-1.5 font-mono-code text-base font-extrabold">
                  Level {levelNumber} / 730
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  {telemetry.masterStatus}
                </p>
              </div>

              <div className={`rounded-xl border p-3.5 ${subCard}`}>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Target className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>30-Q Gate Accuracy</span>
                </div>
                <p className="mt-1.5 font-mono-code text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                  {telemetry.gateAccuracyPercent !== null
                    ? `${telemetry.gateAccuracyPercent}%`
                    : '--%'}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  {telemetry.attemptedCount} gate{telemetry.attemptedCount === 1 ? '' : 's'} attempted
                </p>
              </div>

              <div className={`rounded-xl border p-3.5 ${subCard}`}>
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Flame className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                  <span>Study Consistency</span>
                </div>
                <p className="mt-1.5 font-mono-code text-base font-extrabold">
                  {userState.studyStreakDays} Day{userState.studyStreakDays === 1 ? '' : 's'}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  {telemetry.timeLabel} logged total
                </p>
              </div>
            </div>
          </section>

          {/* Section C — Class 10 – UG Academic Cadre Selector */}
          <section>
            <label className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <GraduationCap className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>Academic Cadre Cohort (Tailors Reader & Foundation Prompts)</span>
            </label>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {STAGE_CARDS.map((card) => {
                const active = form.academicStage === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        academicStage: card.id,
                        streamOrClass: syncStreamForStage(card.id, prev.streamOrClass),
                      }))
                    }
                    className={`rounded-xl border p-3.5 text-left transition ${
                      active
                        ? darkMode
                          ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400'
                          : 'border-[#0F172A] bg-amber-50/70 ring-1 ring-[#0F172A]'
                        : darkMode
                          ? 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                          : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold leading-snug">{card.title}</p>
                      {active && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      )}
                    </div>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                      {card.subtitle}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      {card.focus}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section D — Editable Academic & UPSC Target Form */}
          <section className={`rounded-xl border p-4 sm:p-5 ${subCard}`}>
            <p className="mb-4 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <User className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>Candidate Identity, Institution & UPSC Roadmap</span>
            </p>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Candidate Full Name */}
              <div>
                <label htmlFor="profile-display-name" className={labelClass}>
                  Candidate Full Name *
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={80}
                  value={form.displayName ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                  placeholder="Enter full name (2–80 characters)"
                  className={inputClass}
                />
              </div>

              {/* School / College / University */}
              <div>
                <label htmlFor="profile-institution" className={labelClass}>
                  School / College / University Name
                </label>
                <input
                  id="profile-institution"
                  type="text"
                  maxLength={120}
                  value={form.institutionName}
                  onChange={(e) => setForm((p) => ({ ...p, institutionName: e.target.value }))}
                  placeholder="e.g., Kendriya Vidyalaya, Delhi University, NIT..."
                  className={inputClass}
                />
              </div>

              {/* Specific Stream / Degree (Marks Card) */}
              <div>
                <label htmlFor="profile-stream" className={labelClass}>
                  Specific Stream / Degree (Marks Card)
                </label>
                <select
                  id="profile-stream"
                  value={form.streamOrClass ?? ''}
                  onChange={(e) => {
                    const nextStream = e.target.value;
                    setForm((p) => ({
                      ...p,
                      streamOrClass: nextStream,
                      academicStage: syncStageForStream(nextStream, p.academicStage),
                    }));
                  }}
                  className={inputClass}
                >
                  <option value="">
                    {form.academicStage === 'class-10-12'
                      ? 'Select Class (10 or 11–12)'
                      : 'Select UG / Postgraduate Stream'}
                  </option>
                  {filteredStreamOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Home State / UT */}
              <div>
                <label htmlFor="profile-state" className={labelClass}>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    Home State / Union Territory
                  </span>
                </label>
                <select
                  id="profile-state"
                  value={form.homeState}
                  onChange={(e) => setForm((p) => ({ ...p, homeState: e.target.value }))}
                  className={inputClass}
                >
                  <option value="">Select Home State / UT</option>
                  {INDIAN_STATES_UTS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* District / City */}
              <div>
                <label htmlFor="profile-district" className={labelClass}>
                  District / City
                </label>
                <input
                  id="profile-district"
                  type="text"
                  maxLength={60}
                  value={form.district ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                  placeholder="e.g., Bengaluru Urban, Patna, Jaipur"
                  className={inputClass}
                />
              </div>

              {/* Target UPSC Attempt Year */}
              <div>
                <label htmlFor="profile-target-year" className={labelClass}>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Target UPSC Attempt Year
                  </span>
                </label>
                <select
                  id="profile-target-year"
                  value={form.targetAttemptYear}
                  onChange={(e) => setForm((p) => ({ ...p, targetAttemptYear: e.target.value }))}
                  className={inputClass}
                >
                  {TARGET_YEARS.map((y) => (
                    <option key={y} value={y}>
                      CSE {y}
                    </option>
                  ))}
                </select>
              </div>

              {/* Optional Subject Preference */}
              <div>
                <label htmlFor="profile-optional" className={labelClass}>
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    Optional Subject Preference
                  </span>
                </label>
                <select
                  id="profile-optional"
                  value={form.optionalSubject}
                  onChange={(e) => setForm((p) => ({ ...p, optionalSubject: e.target.value }))}
                  className={inputClass}
                >
                  {OPTIONAL_SUBJECTS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Exam Medium */}
              <div>
                <span className={labelClass}>Exam Medium</span>
                <div className="grid grid-cols-3 gap-2">
                  {EXAM_MEDIUMS.map((med) => (
                    <button
                      key={med}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, examMedium: med as ExamMedium }))}
                      className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${
                        form.examMedium === med
                          ? darkMode
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-[#0F172A] bg-[#0F172A] text-white'
                          : darkMode
                            ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {med}
                    </button>
                  ))}
                </div>
              </div>

              {/* Daily Study Commitment + Live ETA */}
              <div className="md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={labelClass}>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Daily Study Commitment
                    </span>
                  </span>
                  <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    <Sparkles className="h-3 w-3" />
                    Estimated Level 730 Completion:{' '}
                    <span className="font-mono-code font-extrabold">
                      {liveLevel730Eta.formattedDate}
                    </span>{' '}
                    ({liveLevel730Eta.estimatedDaysRemaining} days remaining)
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {DAILY_TARGET_OPTIONS.map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({ ...p, dailyTargetHours: hrs as DailyTargetHours }))
                      }
                      className={`rounded-lg border px-3 py-2 font-mono-code text-xs font-extrabold transition ${
                        form.dailyTargetHours === hrs
                          ? darkMode
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-[#0F172A] bg-[#0F172A] text-white'
                          : darkMode
                            ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {hrs} hrs / day
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Service / Personal Motto */}
              <div className="md:col-span-2">
                <label htmlFor="profile-career-goal" className={labelClass}>
                  Target Service / Personal Motivation Note
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {CAREER_GOAL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, careerGoalNote: preset }))}
                      className={`rounded-md border px-2 py-1 text-[10px] font-bold transition ${
                        form.careerGoalNote === preset
                          ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : darkMode
                            ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {preset.split(' — ')[0]}
                    </button>
                  ))}
                </div>
                <input
                  id="profile-career-goal"
                  type="text"
                  maxLength={140}
                  value={form.careerGoalNote ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, careerGoalNote: e.target.value }))}
                  placeholder="e.g., IAS — Indian Administrative Service · First Attempt"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Section E — Subject Syllabus Completion Tracker (Animated SVG Donut Charts) */}
          <SubjectSyllabusPieTracker
            userState={userState}
            onJumpToLevel={onJumpToLevel}
            compact
          />

          {/* Section F — Daily Streak & Consistency Heatmap */}
          <StudyHeatmapCard scope={activityScope} />

          {/* Section G — Opt-In Daily Study Reminder (PWA Local Notifications) */}
          <section
            aria-label="Opt-In Daily Study Reminder Settings"
            className="rounded-xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-[#F8F6F1] p-4 text-[#0F172A] shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.18em] text-[#B48A3E]">
                  OPTIONAL PWA NUDGE · OFF BY DEFAULT
                </p>
                <h3 className="font-editorial mt-1 text-base font-bold text-[#0F172A]">
                  Daily Study Reminder
                </h3>
                <p className="mt-1 text-xs text-[#475569]">
                  Receive a quiet local device reminder during your chosen study window whenever you open or install the app.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={reminderPrefs.enabled}
                onClick={handleToggleReminder}
                className={`btn-luxury inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold ${
                  reminderPrefs.enabled
                    ? 'border-[#B48A3E] bg-[#C9A962] text-[#0F172A]'
                    : 'border-[#E5E0D5] bg-white text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]'
                }`}
              >
                {reminderPrefs.enabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                <span>{reminderPrefs.enabled ? 'Reminder ON' : 'Reminder OFF'}</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E5E0D5] pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {REMINDER_TIME_SLOTS.map((slot) => {
                  const active = reminderPrefs.timeSlot === slot.value;
                  return (
                    <button
                      key={slot.value}
                      type="button"
                      onClick={() => handleReminderSlotChange(slot.value)}
                      className={`btn-luxury min-h-[38px] rounded-lg border px-2.5 py-1 font-mono-code text-[11px] font-bold ${
                        active
                          ? 'border-[#B48A3E] bg-[#C9A962] text-[#0F172A]'
                          : 'border-[#E5E0D5] bg-white text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]'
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
                className="btn-luxury inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-[#C9A962] disabled:opacity-50"
              >
                <Bell className="h-3.5 w-3.5 text-[#B48A3E]" />
                <span>{testingReminder ? 'Sending…' : 'Send Test Reminder'}</span>
              </button>
            </div>

            {reminderStatus && (
              <p className="mt-2 font-mono-code text-[11px] font-semibold text-[#B48A3E]" role="status">
                {reminderStatus}
              </p>
            )}
          </section>

          {/* Section H — Backup, Restore JSON & Printable Weekly Progress Card */}
          <section
            aria-label="Progress Backup and Printable Weekly Report"
            className="rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] p-4 text-[#0F172A] shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.16em] text-[#B48A3E]">
                  DATA SAFETY &amp; WEEKLY PROGRESS CARD
                </p>
                <h3 className="font-editorial mt-1 text-base font-bold text-[#0F172A]">
                  Backup Restore JSON &amp; Printable Report
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  Export or restore <code>bharatias-progress-backup.json</code> anytime, or print a crisp Weekly Report PDF.
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportProgressJson}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#C9A962]"
                >
                  <Download className="h-3.5 w-3.5 text-[#B48A3E]" />
                  <span>Export Progress JSON</span>
                </button>

                {onImportBackup && (
                  <>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".json,.bharatias,application/json"
                      onChange={handleImportProgressJson}
                      className="hidden"
                      aria-label="Import progress JSON file"
                    />
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#C9A962]"
                    >
                      <Upload className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Import Restore JSON</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                >
                  <Printer className="h-3.5 w-3.5 text-[#C9A962]" />
                  <span>Print / Save Weekly PDF</span>
                </button>
              </div>
            </div>

            {restoreFeedback && (
              <p
                role="status"
                className={`mt-2.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  restoreFeedback.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {restoreFeedback.msg}
              </p>
            )}

            {/* Printable Weekly Report Summary Sheet */}
            <div className="mt-3 rounded-xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-2">
                <span className="font-editorial text-sm font-bold text-[#0F172A]">
                  {effectiveDisplayName} ({rollId}) — Weekly Academic Summary
                </span>
                <span className="font-mono-code text-[10px] font-bold text-[#64748B]">
                  {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date())}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-[#E5E0D5] bg-[#F8F6F1] p-2">
                  <p className="font-mono-code text-[9px] font-bold uppercase text-[#64748B]">Cleared</p>
                  <p className="font-mono-code text-sm font-extrabold text-[#0F172A]">
                    {weeklySummary.clearedLevels}/{weeklySummary.totalLevels} ({weeklySummary.overallPct})
                  </p>
                </div>
                <div className="rounded-lg border border-[#E5E0D5] bg-[#F8F6F1] p-2">
                  <p className="font-mono-code text-[9px] font-bold uppercase text-[#64748B]">Avg Accuracy</p>
                  <p className="font-mono-code text-sm font-extrabold text-emerald-800">
                    {weeklySummary.avgAccuracy}%
                  </p>
                </div>
                <div className="rounded-lg border border-[#E5E0D5] bg-[#F8F6F1] p-2">
                  <p className="font-mono-code text-[9px] font-bold uppercase text-[#64748B]">Study Streak</p>
                  <p className="font-mono-code text-sm font-extrabold text-[#B48A3E]">
                    {weeklySummary.streakDays} Days
                  </p>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {weeklySummary.subjects.map((s) => (
                  <div
                    key={s.key}
                    className="flex items-center justify-between rounded-md border border-[#E5E0D5] bg-[#F8F6F1] px-2 py-1 text-[10px]"
                  >
                    <span className="truncate font-semibold text-[#475569]">{s.label}</span>
                    <span className="ml-1 font-mono-code font-bold text-[#0F172A]">
                      {s.displayPercentage}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Section E — Action Footer */}
        <footer
          className={`flex flex-col gap-3 border-t px-4 py-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6 ${
            darkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={onOpenMarksCard}
              className={`btn-luxury inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold sm:w-auto ${
                darkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-400'
                  : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-[#0F172A]'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>Open Official Marks Card</span>
            </button>

            {onOpenCertificates && (
              <button
                type="button"
                onClick={onOpenCertificates}
                className={`btn-luxury inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold sm:w-auto ${
                  darkMode
                    ? 'border-amber-700/70 bg-amber-950/30 text-amber-300 hover:border-amber-500'
                    : 'border-amber-300 bg-amber-50 text-[#B45309] hover:border-[#B45309]'
                }`}
              >
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>Rank &amp; Grand Certificates</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportBackup}
              className={`btn-luxury inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold sm:w-auto ${
                darkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400'
                  : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-emerald-700'
              }`}
            >
              <Download className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{backupDownloaded ? 'Backup Downloaded!' : 'Export .bharatias Backup'}</span>
            </button>

            <button
              type="button"
              disabled={clearingCache}
              onClick={() => void handleClearAppCache()}
              title="Clears cached shell/assets without erasing your study progress"
              className={`btn-luxury inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-60 sm:w-auto ${
                darkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-400'
                  : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-sky-700'
              }`}
            >
              <RefreshCw className={`h-3.5 w-3.5 text-sky-600 dark:text-sky-400 ${clearingCache ? 'animate-spin' : ''}`} />
              <span>{cacheCleared ? 'App Cache Cleared!' : 'Clear App Cache'}</span>
            </button>

            <span
              className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                isOnline
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/45 bg-amber-500/15 text-[#B45309] dark:text-amber-300'
              }`}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span>{isOnline ? 'Online · Cloud Ready' : 'Offline · Local Cache'}</span>
            </span>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            {savedNotice && (
              <span className="inline-flex items-center justify-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Cadre profile saved
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn-luxury btn-gold-sweep min-h-[44px] w-full rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-extrabold text-amber-300 shadow-sm hover:bg-slate-800 disabled:opacity-60 sm:w-auto dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              {saving ? 'Saving Dossier...' : 'Save Cadre Profile'}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
