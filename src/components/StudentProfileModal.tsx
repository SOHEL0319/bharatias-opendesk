import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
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
  onSave: (cadre: StudentCadreProfile) => Promise<void> | void;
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
  displayName,
  email,
  rollId,
  photoURL,
  userState,
  darkMode,
  cadre,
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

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

  const completionPercent = useMemo(
    () => computeProfileCompletionPercent(form, displayName),
    [form, displayName],
  );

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
    : 'border-slate-200 bg-[#FAF9F6] text-slate-900';

  const subCard = darkMode
    ? 'border-slate-800 bg-slate-950/70 text-slate-100'
    : 'border-slate-200/80 bg-white text-slate-900';

  const inputClass = darkMode
    ? 'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500'
    : 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0F172A]';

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
        className={`${isClosing ? 'anim-modal-out' : 'anim-modal-in'} flex max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-3xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${surfaceCard}`}
      >
        {/* Compact Profile Header */}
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
                    <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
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
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Dossier Completion Bar */}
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

        {/* Scrollable Student Profile Form Fields */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {errorNotice && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {errorNotice}
            </div>
          )}

          {/* Academic Cadre Cohort Selector */}
          <section>
            <label className="mb-2.5 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <GraduationCap className="h-4 w-4 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
              <span>Academic Cadre Cohort (Tailors Reader &amp; Foundation Prompts)</span>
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
                    className={`rounded-2xl border p-3.5 text-left transition ${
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
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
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

          {/* Editable Academic & UPSC Target Form */}
          <section className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${subCard}`}>
            <p className="mb-4 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <User className="h-4 w-4 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
              <span>Candidate Identity, Institution &amp; UPSC Roadmap</span>
            </p>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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

              <div>
                <label htmlFor="profile-state" className={labelClass}>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" strokeWidth={1.75} />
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

              <div>
                <label htmlFor="profile-target-year" className={labelClass}>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" strokeWidth={1.75} />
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

              <div>
                <label htmlFor="profile-optional" className={labelClass}>
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3 w-3" strokeWidth={1.75} />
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

              <div>
                <span className={labelClass}>Exam Medium</span>
                <div className="grid grid-cols-3 gap-2">
                  {EXAM_MEDIUMS.map((med) => (
                    <button
                      key={med}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, examMedium: med as ExamMedium }))}
                      className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                        form.examMedium === med
                          ? darkMode
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-[#0F172A] bg-[#0F172A] text-white'
                          : darkMode
                            ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {med}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={labelClass}>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" strokeWidth={1.75} />
                      Daily Study Commitment
                    </span>
                  </span>
                  <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    <Sparkles className="h-3 w-3" strokeWidth={1.75} />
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
                      className={`rounded-xl border px-3 py-2 font-mono-code text-xs font-extrabold transition ${
                        form.dailyTargetHours === hrs
                          ? darkMode
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-[#0F172A] bg-[#0F172A] text-white'
                          : darkMode
                            ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {hrs} hrs / day
                    </button>
                  ))}
                </div>
              </div>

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
        </div>

        {/* Clean Minimal Footer */}
        <footer
          className={`flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5 sm:px-6 ${
            darkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-white'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
              isOnline
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-amber-500/45 bg-amber-500/15 text-[#B45309] dark:text-amber-300'
            }`}
          >
            {isOnline ? <Wifi className="h-3 w-3" strokeWidth={1.75} /> : <WifiOff className="h-3 w-3" strokeWidth={1.75} />}
            <span>{isOnline ? 'Online · Cloud Ready' : 'Offline · Local Cache'}</span>
          </span>

          <div className="flex flex-wrap items-center gap-2.5">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                Cadre profile saved
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn-luxury btn-gold-sweep min-h-[42px] rounded-xl bg-[#0F172A] px-5 py-2 text-xs font-extrabold text-amber-300 shadow-sm hover:bg-slate-800 active:scale-[0.98] disabled:opacity-60 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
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
