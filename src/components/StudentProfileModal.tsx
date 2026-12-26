import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  Sparkles,
  Target,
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
  getMissingRequiredCadreFields,
  INDIAN_STATES_UTS,
  OPTIONAL_SUBJECTS,
  RequiredCadreFieldKey,
  resolveAspirantDisplayName,
  sanitizeCadreProfile,
  syncStageForStream,
  syncStreamForStage,
  TARGET_YEARS,
} from '../utils/cadreProfile';
import { estimateLevel730Completion } from '../utils/paceEstimator';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from '../utils/security';

interface StudentProfileModalProps {
  uid?: string | null;
  displayName: string;
  email?: string;
  rollId: string;
  photoURL: string;
  rankName?: string;
  levelNumber?: number;
  userState: AppUserState;
  darkMode: boolean;
  cadre: StudentCadreProfile;
  forceComplete?: boolean;
  onSave: (cadre: StudentCadreProfile) => Promise<void> | void;
  onClose: () => void;
}

const COHORT_OPTIONS: Array<{
  id: AcademicStage;
  label: string;
  tag: string;
}> = [
  { id: 'class-10-12', label: 'Class 10–12', tag: 'NCERT' },
  { id: 'ug-early', label: 'UG Years 1–2', tag: 'Core' },
  { id: 'ug-final', label: 'UG Final / Grad', tag: 'Mains' },
];

export function StudentProfileModal({
  displayName,
  email,
  rollId,
  photoURL,
  userState,
  darkMode,
  cadre,
  forceComplete = false,
  onSave,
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
  const [attemptedIncompleteSave, setAttemptedIncompleteSave] = useState(false);
  const [copiedRollId, setCopiedRollId] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );
  const { isClosing, requestClose } = useAnimatedPresence(true, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  useEffect(() => {
    setForm(
      sanitizeCadreProfile({
        ...cadre,
        displayName: cadre.displayName?.trim() ? cadre.displayName : displayName,
      }),
    );
  }, [cadre, displayName]);

  const missingFieldEntries = useMemo(
    () => getMissingRequiredCadreFields(form),
    [form],
  );
  const missingFields = useMemo(
    () => missingFieldEntries.map((f) => f.label),
    [missingFieldEntries],
  );
  const missingFieldKeys = useMemo(
    () => new Set<RequiredCadreFieldKey>(missingFieldEntries.map((f) => f.key)),
    [missingFieldEntries],
  );
  const completionPercent = useMemo(
    () => computeProfileCompletionPercent(form),
    [form],
  );
  const isProfileComplete = completionPercent === 100 && missingFields.length === 0;
  const lockDismissal = Boolean(forceComplete && !isProfileComplete);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !lockDismissal) handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose, lockDismissal]);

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

  useEffect(() => {
    if (isProfileComplete) {
      setAttemptedIncompleteSave(false);
      setErrorNotice((prev) =>
        prev && prev.startsWith('Please complete your profile to 100%') ? null : prev,
      );
    } else if (attemptedIncompleteSave) {
      setErrorNotice(
        `Please complete your profile to 100% before saving. Missing: ${missingFields.join(', ')}.`,
      );
    }
  }, [isProfileComplete, attemptedIncompleteSave, missingFields]);

  const completedCount = useMemo(
    () => Object.values(userState.dayProgress || {}).filter((r) => r.completed).length,
    [userState.dayProgress],
  );

  const liveLevel730Eta = useMemo(
    () =>
      estimateLevel730Completion({
        unlockedUpToDay: userState.unlockedUpToDay,
        completedLevelsCount: completedCount,
        dailyStudyHours: form.dailyTargetHours,
        paceMode: 'target',
      }),
    [userState.unlockedUpToDay, completedCount, form.dailyTargetHours],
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

  const handleSaveProfile = async () => {
    if (!isProfileComplete) {
      setAttemptedIncompleteSave(true);
      setSavedNotice(false);
      setErrorNotice(
        `Please complete your profile to 100% before saving. Missing: ${missingFields.join(', ')}.`,
      );
      const firstMissing = missingFieldEntries[0];
      if (firstMissing && typeof document !== 'undefined') {
        const el = document.getElementById(firstMissing.inputId);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (el && typeof (el as HTMLElement).focus === 'function') {
          (el as HTMLElement).focus({ preventScroll: true });
        }
      }
      return;
    }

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
      setAttemptedIncompleteSave(false);
      if (forceComplete) {
        handleClose();
      } else {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2800);
      }
    } catch {
      setErrorNotice('Unable to save profile changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (typeof document === 'undefined') return null;

  const getInputClass = (fieldKey: RequiredCadreFieldKey) => {
    const isFieldMissing = attemptedIncompleteSave && missingFieldKeys.has(fieldKey);
    return `h-10 w-full rounded-lg border px-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
      isFieldMissing
        ? 'border-amber-400 bg-amber-50/40 dark:border-amber-400/80 dark:bg-amber-950/25 focus:border-amber-500 focus:ring-amber-500/20'
        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:border-indigo-500 focus:ring-indigo-500/20'
    }`;
  };

  const optionalInputClass =
    'h-10 w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition';

  const labelClass =
    'text-[11px] font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase mb-1.5 flex items-center gap-1.5';

  const pillClass = (active: boolean) =>
    `rounded-lg border px-3 py-2 text-xs font-semibold transition active:scale-[0.98] ${
      active
        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:hover:bg-slate-800'
    } select-pill`;

  return createPortal(
    <div
      className={`${isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'} fixed inset-0 z-[9999] flex items-end justify-center bg-slate-950/75 p-2 backdrop-blur-xs sm:items-center sm:p-5 ${
        darkMode ? 'dark' : ''
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !lockDismissal) handleClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-dossier-title"
    >
      <div
        className={`${isClosing ? 'animate-modal-exit' : 'animate-modal-enter'} flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl sm:max-h-[90vh] sm:max-w-3xl dark:border-slate-800 dark:bg-slate-900`}
      >
        {/* Compact Refined Slate-900 Header */}
        <header className="shrink-0 bg-slate-900 px-5 py-4 text-white sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
              {showAvatarImage ? (
                <img
                  src={safeAvatarUrl}
                  alt={effectiveDisplayName}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedAvatarUrl(safeAvatarUrl)}
                  className="h-11 w-11 shrink-0 rounded-full border border-slate-600 object-cover sm:h-12 sm:w-12"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-600 bg-slate-800 text-sm font-bold text-indigo-300 sm:h-12 sm:w-12">
                  {avatarInitials}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <h2
                  id="student-dossier-title"
                  className="truncate text-base font-bold tracking-tight text-white sm:text-lg"
                >
                  Student Cadre Dossier
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/90 px-2 py-0.5 font-mono-code text-[11px] font-semibold text-slate-200">
                    <span>{rollId}</span>
                    <button
                      type="button"
                      onClick={handleCopyRollId}
                      title="Copy Aspirant Roll ID"
                      className="inline-flex items-center gap-1 rounded px-1 py-px text-[10px] text-slate-300 transition hover:bg-slate-700 hover:text-white"
                    >
                      {copiedRollId ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" strokeWidth={1.75} />
                          <span className="text-emerald-300">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" strokeWidth={1.75} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </span>
                  <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-200">
                    {ACADEMIC_STAGE_LABELS[form.academicStage]}
                  </span>
                </div>
              </div>
            </div>

            {!lockDismissal && (
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close student dossier"
                className="btn-close-spin inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/80 text-slate-300 transition hover:bg-slate-700 hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>

          {forceComplete && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/15 px-3 py-2 text-xs font-medium text-indigo-100">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-300" strokeWidth={1.75} />
              <span>Welcome! Please complete your Student Cadre Dossier (100%) to continue.</span>
            </div>
          )}

          {/* Slim Dossier Completion Bar */}
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-medium">Dossier Completion</span>
              <span className="font-mono-code font-semibold text-slate-200">
                {completionPercent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </header>

        {/* Clean Two-Section Form Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Section 1: Identity & Academic Background */}
          <section className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-700/60 dark:bg-slate-800/40">
            <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              <User className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
              <span>Identity &amp; Academic Background</span>
            </h3>

            {/* Academic Cohort Segmented Row */}
            <div className="mb-4">
              <span className={labelClass}>Academic Cohort *</span>
              <div
                id="profile-academic-cohort"
                className={`grid grid-cols-1 gap-2 rounded-xl sm:grid-cols-3 ${
                  attemptedIncompleteSave && missingFieldKeys.has('academicStage')
                    ? 'p-1 ring-2 ring-amber-400/80'
                    : ''
                }`}
              >
                {COHORT_OPTIONS.map((cohort) => {
                  const active = form.academicStage === cohort.id;
                  return (
                    <button
                      key={cohort.id}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          academicStage: cohort.id,
                          streamOrClass: syncStreamForStage(cohort.id, prev.streamOrClass),
                        }))
                      }
                      className={`flex items-center justify-between gap-2 ${pillClass(active)}`}
                    >
                      <span>{cohort.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono-code text-[10px] font-bold uppercase ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {cohort.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-display-name" className={labelClass}>
                  Full Name *
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={80}
                  value={form.displayName ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                  placeholder="Enter full name (2–80 characters)"
                  className={getInputClass('displayName')}
                />
              </div>

              <div>
                <label htmlFor="profile-institution" className={labelClass}>
                  Institution / College *
                </label>
                <input
                  id="profile-institution"
                  type="text"
                  maxLength={120}
                  value={form.institutionName}
                  onChange={(e) => setForm((p) => ({ ...p, institutionName: e.target.value }))}
                  placeholder="e.g., Kendriya Vidyalaya, Delhi University..."
                  className={getInputClass('institutionName')}
                />
              </div>

              <div>
                <label htmlFor="profile-stream" className={labelClass}>
                  Specific Stream / Degree *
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
                  className={getInputClass('streamOrClass')}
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

              <div>
                <label htmlFor="profile-state" className={labelClass}>
                  <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Home State / UT *</span>
                </label>
                <select
                  id="profile-state"
                  value={form.homeState}
                  onChange={(e) => setForm((p) => ({ ...p, homeState: e.target.value }))}
                  className={getInputClass('homeState')}
                >
                  <option value="">Select Home State / UT</option>
                  {INDIAN_STATES_UTS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-district" className={labelClass}>
                  District / City *
                </label>
                <input
                  id="profile-district"
                  type="text"
                  maxLength={60}
                  value={form.district ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                  placeholder="e.g., Bengaluru Urban, Patna, Jaipur"
                  className={getInputClass('district')}
                />
              </div>
            </div>
          </section>

          {/* Section 2: UPSC Strategy & Commitment */}
          <section className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 sm:p-5 dark:border-slate-700/60 dark:bg-slate-800/40">
            <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              <Target className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
              <span>UPSC Strategy &amp; Commitment</span>
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-target-year" className={labelClass}>
                  <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Target UPSC Attempt Year *</span>
                </label>
                <select
                  id="profile-target-year"
                  value={form.targetAttemptYear}
                  onChange={(e) => setForm((p) => ({ ...p, targetAttemptYear: e.target.value }))}
                  className={getInputClass('targetAttemptYear')}
                >
                  {TARGET_YEARS.map((y) => (
                    <option key={y} value={y}>
                      CSE {y}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="profile-optional" className={labelClass}>
                  <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Optional Subject Preference *</span>
                </label>
                <select
                  id="profile-optional"
                  value={form.optionalSubject}
                  onChange={(e) => setForm((p) => ({ ...p, optionalSubject: e.target.value }))}
                  className={getInputClass('optionalSubject')}
                >
                  {OPTIONAL_SUBJECTS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <span className={labelClass}>Exam Medium *</span>
                <div
                  id="profile-exam-medium"
                  className={`grid grid-cols-3 gap-2 rounded-xl ${
                    attemptedIncompleteSave && missingFieldKeys.has('examMedium')
                      ? 'p-1 ring-2 ring-amber-400/80'
                      : ''
                  }`}
                >
                  {EXAM_MEDIUMS.map((med) => (
                    <button
                      key={med}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, examMedium: med as ExamMedium }))}
                      className={`h-10 ${pillClass(form.examMedium === med)}`}
                    >
                      {med}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Daily Study Commitment</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                    <span>
                      Estimated Level 730 Completion:{' '}
                      <strong className="font-mono-code">{liveLevel730Eta.formattedDate}</strong>{' '}
                      ({liveLevel730Eta.estimatedDaysRemaining}d)
                    </span>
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
                      className={`h-10 font-mono-code ${pillClass(form.dailyTargetHours === hrs)}`}
                    >
                      {hrs} hrs / day
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-career-goal" className={labelClass}>
                  Target Service / Personal Motivation Note
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {CAREER_GOAL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, careerGoalNote: preset }))}
                      className={pillClass(form.careerGoalNote === preset)}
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
                  className={optionalInputClass}
                />
              </div>
            </div>
          </section>
        </div>

        {errorNotice && (
          <div
            role="alert"
            className="flex shrink-0 items-start gap-2 border-t border-amber-200 bg-amber-50 px-5 py-2.5 text-xs font-semibold text-amber-800 sm:px-6 dark:border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
            <span>{errorNotice}</span>
          </div>
        )}

        {/* Sticky Uncluttered Footer */}
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200/80 bg-white px-5 py-3.5 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
              isOnline
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300'
            }`}
          >
            {isOnline ? (
              <Wifi className="h-3 w-3" strokeWidth={1.75} />
            ) : (
              <WifiOff className="h-3 w-3" strokeWidth={1.75} />
            )}
            <span>{isOnline ? 'Online · Cloud Ready' : 'Offline · Local Cache'}</span>
          </span>

          <div className="flex items-center gap-2.5">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Cadre profile saved</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={saving}
              className={`rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-60 ${
                isProfileComplete
                  ? 'bg-indigo-600 shadow-sm hover:bg-indigo-700'
                  : 'bg-slate-400 opacity-80 hover:bg-slate-500 dark:bg-slate-600 dark:hover:bg-slate-500'
              }`}
            >
              {saving
                ? 'Saving...'
                : isProfileComplete
                  ? 'Save Cadre Profile'
                  : `Complete Profile (${completionPercent}%)`}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
