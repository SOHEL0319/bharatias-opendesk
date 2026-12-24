import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Lock,
  PieChart,
  RotateCcw,
  Search,
  Trophy,
  Unlock,
  Upload,
} from 'lucide-react';
import { DAY_CURRICULUM } from '../data/curriculum730';
import {
  getLevelExamSpec,
  getRankForLevel,
  MASTER_LEVEL_SPECS,
  MASTER_RANK_META,
  RANK_TIERS,
} from '../data/rankSystem';
import { AppUserState } from '../types/curriculum';
import { EarlyStarterTrackBanner } from './EarlyStarterTrackBanner';
import { SubjectSyllabusPieTracker } from './SubjectSyllabusPieTracker';
import { sanitizeDownloadUrl } from '../utils/security';
import { useOptionalAppHistory } from '../hooks/useAppHistory';
import {
  DAILY_STUDY_HOUR_OPTIONS,
  DailyStudyHoursOption,
  estimateLevel730Completion,
  getOrInitStartedAt,
  getSavedDailyStudyHours,
  getSavedPaceMode,
  PaceMode,
  saveDailyStudyHours,
  savePaceMode,
} from '../utils/paceEstimator';

interface Roadmap730Props {
  userState: AppUserState;
  uid?: string;
  dailyTargetHours?: DailyStudyHoursOption;
  isAdmin?: boolean;
  onSelectDay: (day: number) => void;
  onSelectMasterLevel?: (masterLevel: number) => void;
  onUpdateDailyStudyHours?: (hours: DailyStudyHoursOption) => void;
  onExportBackup: () => string;
  onImportBackup: (raw: string) => boolean;
  onResetProgress: () => void;
  onOpenMarksCard: () => void;
  isSchoolFoundationMode: boolean;
  onToggleSchoolFoundationMode: (enabled: boolean) => void;
}

export function Roadmap730({
  userState,
  uid,
  dailyTargetHours,
  isAdmin = false,
  onSelectDay,
  onSelectMasterLevel,
  onUpdateDailyStudyHours,
  onExportBackup,
  onImportBackup,
  onResetProgress,
  onOpenMarksCard,
  isSchoolFoundationMode,
  onToggleSchoolFoundationMode,
}: Roadmap730Props) {
  const [phaseFilter, setPhaseFilter] = useState<number>(1);
  const [search, setSearch] = useState('');
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [showSyllabusTracker, setShowSyllabusTracker] = useState(true);
  const appHistory = useOptionalAppHistory();

  useEffect(() => {
    if (!appHistory) return;
    return appHistory.registerPanelHandler('syllabus_tracker', () => setShowSyllabusTracker(false));
  }, [appHistory]);

  const toggleSyllabusTracker = () => {
    setShowSyllabusTracker((prev) => {
      const next = !prev;
      if (next) {
        appHistory?.openPanel('syllabus_tracker', () => setShowSyllabusTracker(false));
      } else {
        appHistory?.closePanel('syllabus_tracker');
      }
      return next;
    });
  };
  const [dailyHours, setDailyHours] = useState<DailyStudyHoursOption>(() =>
    dailyTargetHours ?? getSavedDailyStudyHours(uid),
  );
  const [paceMode, setPaceMode] = useState<PaceMode>(() => getSavedPaceMode(uid));
  const [startedAt] = useState<number>(() => getOrInitStartedAt(uid));
  const darkMode = userState.darkMode;

  useEffect(() => {
    if (dailyTargetHours && dailyTargetHours !== dailyHours) {
      setDailyHours(dailyTargetHours);
    }
  }, [dailyTargetHours]);

  useEffect(() => {
    setPaceMode(getSavedPaceMode(uid));
  }, [uid]);

  const filteredDays = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DAY_CURRICULUM.filter((d) => {
      if (!q && d.phase !== phaseFilter && !isAdmin) return false;
      if (!q) return true;
      return (
        String(d.day) === q ||
        d.topicTitle.toLowerCase().includes(q) ||
        d.subject.toLowerCase().includes(q) ||
        d.gsPaper.toLowerCase().includes(q)
      );
    });
  }, [phaseFilter, search, isAdmin]);

  const completedCount = Object.values(userState.dayProgress).filter((p) => p.completed).length;

  const completionEstimate = useMemo(
    () =>
      estimateLevel730Completion({
        unlockedUpToDay: userState.unlockedUpToDay,
        completedLevelsCount: completedCount,
        dailyStudyHours: dailyHours,
        paceMode,
        startedAt,
        uid,
      }),
    [userState.unlockedUpToDay, completedCount, dailyHours, paceMode, startedAt, uid]
  );

  const handleHoursChange = (hrs: DailyStudyHoursOption) => {
    setDailyHours(hrs);
    saveDailyStudyHours(hrs, uid);
    onUpdateDailyStudyHours?.(hrs);
  };

  const handlePaceModeChange = (mode: PaceMode) => {
    setPaceMode(mode);
    savePaceMode(mode, uid);
  };

  const handleDownloadBackup = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const safeUrl = sanitizeDownloadUrl(url);
    if (!safeUrl) {
      URL.revokeObjectURL(url);
      setBackupMsg('Backup download failed URL safety validation.');
      return;
    }
    const a = document.createElement('a');
    a.href = safeUrl;
    a.download = `BharatIAS-Portable-Restore-Level-${userState.unlockedUpToDay}.bharatias`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('Offline progress backup downloaded successfully.');
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setBackupMsg('Backup file exceeds the 2 MB import limit.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setBackupMsg('Unable to read the selected backup file.');
        return;
      }
      try {
        const ok = onImportBackup(reader.result);
        setBackupMsg(ok ? 'Backup restored successfully!' : 'Invalid backup file format.');
      } catch {
        setBackupMsg('Backup could not be validated or restored.');
      }
    };
    reader.onerror = () => setBackupMsg('Unable to read the selected backup file.');
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      <EarlyStarterTrackBanner
        enabled={isSchoolFoundationMode}
        completedGoldLevels={Object.entries(userState.dayProgress).filter(
          ([level, progress]) => Number(level) <= 180 && progress.completed,
        ).length}
        onToggle={onToggleSchoolFoundationMode}
      />

      {/* Collapsible Subject Syllabus Completion Tracker (Animated SVG Donut Charts) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleSyllabusTracker}
            aria-expanded={showSyllabusTracker}
            className="btn-luxury inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#C9A962]/50 bg-[#090A0E] px-3.5 py-2 text-xs font-bold text-[#C9A962] hover:bg-[#141720]"
          >
            <PieChart className="h-3.5 w-3.5" />
            <span>
              {showSyllabusTracker
                ? 'Hide Subject Syllabus Donut Tracker'
                : 'Show Subject Syllabus Donut Tracker'}
            </span>
            {showSyllabusTracker ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {showSyllabusTracker && (
          <SubjectSyllabusPieTracker
            userState={userState}
            onJumpToLevel={onSelectDay}
          />
        )}
      </div>

      <section
        className={`rounded-2xl border p-4 sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl font-bold">
              Level 1 to Level 730 Mastery Roadmap
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Gold (1–180) • Platinum (181–420) • Diamond (421–570) • Heroic (571–730) • Master 1–5 unlocked after Level 730 • Clear ≥65% Gate to advance.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 px-3.5 py-2 text-center dark:bg-amber-950/40">
              <p className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                Unlocked
              </p>
              <p className="font-mono-code text-base font-bold">Level {userState.unlockedUpToDay}</p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-center dark:bg-emerald-950/40">
              <p className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                Cleared ★
              </p>
              <p className="font-mono-code text-base font-bold">{completedCount}/730</p>
            </div>
          </div>
        </div>

        {/* Dynamic Projected Level 730 Completion Bar & Study Timing Selector */}
        <div
          className={`mt-4 flex flex-col gap-3 rounded-xl border p-3.5 lg:flex-row lg:items-center lg:justify-between ${
            darkMode
              ? 'border-slate-700 bg-slate-950/70'
              : 'border-amber-200/80 bg-[#FFFBEB]/60'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-amber-400 dark:bg-[#B45309] dark:text-white">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-amber-300">
                {completionEstimate.summaryText}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                {completionEstimate.isMastered
                  ? 'All 730 campaign levels cleared.'
                  : `${completionEstimate.remainingLevels} levels remaining (~${completionEstimate.estimatedDaysRemaining} days at current pace)`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <Clock className="h-3.5 w-3.5 text-[#B45309]" />
              Daily Timing:
            </span>
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
              {DAILY_STUDY_HOUR_OPTIONS.map((hrs) => {
                const active = dailyHours === hrs;
                return (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => handleHoursChange(hrs)}
                    className={`btn-luxury rounded-md px-2.5 py-1 font-mono-code text-[11px] font-bold ${
                      active
                        ? 'bg-[#0F172A] text-white dark:bg-[#B45309]'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {hrs} hrs/day
                  </button>
                );
              })}
            </div>

            {completionEstimate.canUseObservedPace && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => handlePaceModeChange('target')}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                    paceMode === 'target'
                      ? 'bg-[#0F172A] text-white dark:bg-[#B45309]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Target Timing
                </button>
                <button
                  type="button"
                  onClick={() => handlePaceModeChange('actual')}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                    paceMode === 'actual'
                      ? 'bg-[#0F172A] text-white dark:bg-[#B45309]'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Current Pace ({completionEstimate.actualLevelsPerDay.toFixed(1)}/day)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 4 Curriculum Rank Tiers + Master Rank Overview */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {RANK_TIERS.map((tier, idx) => {
            const phaseNum = idx + 1;
            const active = phaseFilter === phaseNum && !search.trim();
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => {
                  setSearch('');
                  setPhaseFilter(phaseNum);
                }}
                className={`btn-luxury rounded-xl border p-3 text-left ${
                  active
                    ? 'border-[#B45309] bg-[#FAF9F6] ring-2 ring-[#B45309]/30 dark:bg-slate-800'
                    : 'border-slate-200 bg-white hover:border-[#B45309]/50 hover:bg-[#FAF9F6] dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-extrabold ${
                    darkMode ? tier.darkBadgeClass : tier.badgeClass
                  }`}
                >
                  <Award className="h-3 w-3" />
                  {tier.shortLabel}
                </span>
                <p className="mt-1.5 font-mono-code text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {tier.levelRangeLabel}
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#0F172A] dark:text-white">
                  Grad: Lvl {tier.graduationLevel} (250Q Mock)
                </p>
                {tier.id === 'gold' && isSchoolFoundationMode && (
                  <p className="mt-1 inline-flex border border-[#B45309]/30 bg-white px-1.5 py-0.5 font-mono-code text-[8px] font-extrabold uppercase text-[#B45309]">
                    School + IAS Foundation Pace
                  </p>
                )}
              </button>
            );
          })}

          <div
            className={`rounded-xl border p-3 text-left ${
              userState.unlockedMasterLevel > 0 || isAdmin
                ? 'border-[#0F172A] bg-[#FAF9F6] dark:border-amber-600 dark:bg-slate-800'
                : 'border-slate-200 bg-slate-50/70 opacity-85 dark:border-slate-800 dark:bg-slate-950/60'
            }`}
          >
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-extrabold ${
                darkMode ? MASTER_RANK_META.darkBadgeClass : MASTER_RANK_META.badgeClass
              }`}
            >
              {userState.unlockedMasterLevel === 0 && !isAdmin ? (
                <Lock className="h-3 w-3" />
              ) : (
                <Trophy className="h-3 w-3" />
              )}
              MASTER 1–5
            </span>
            <p className="mt-1.5 font-mono-code text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {userState.unlockedMasterLevel > 0 || isAdmin
                ? `Unlocked: ${isAdmin ? 5 : userState.unlockedMasterLevel}/5`
                : 'Requires Level 730'}
            </p>
            <p className="mt-0.5 text-xs font-bold text-[#0F172A] dark:text-white">
              Apex Full-Syllabus Tiers
            </p>
          </div>
        </div>

        {/* Search & Offline Backup Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any Level (1–730), topic or GS paper..."
              className={`min-h-[40px] w-full rounded-xl border pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                darkMode
                  ? 'border-slate-700 bg-slate-950 text-slate-100'
                  : 'border-slate-200 bg-slate-50 text-slate-900'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenMarksCard}
              className="btn-luxury inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#B45309] bg-[#FAF9F6] px-3.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-amber-50"
            >
              <Award className="h-3.5 w-3.5 text-[#B45309]" />
              <span>View &amp; Print Marks Card</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="btn-luxury btn-gold-sweep inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Save Portable Restore File</span>
            </button>
            <label className="btn-luxury inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
              <Upload className="h-3.5 w-3.5" />
              <span>Restore Progress</span>
              <input type="file" accept=".bharatias,application/json" onChange={handleFileImport} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all local progress back to Level 1?')) {
                  onResetProgress();
                  setBackupMsg('Progress reset to Level 1.');
                }
              }}
              className="btn-luxury inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
        <p className="mt-2 break-words text-xs text-slate-500 dark:text-slate-400">
          Includes progress, reading checklist, and Mains scores.
        </p>
        {backupMsg && (
          <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {backupMsg}
          </p>
        )}
      </section>

      {/* Master Rank Vault (Master 1–5) — Unlocked strictly after clearing Heroic Level 730 */}
      <section
        className={`rounded-2xl border p-5 sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
              APEX PROGRESSION • MASTER RANK (MASTER 1 TO MASTER 5)
            </p>
            <h3 className="font-editorial mt-0.5 text-lg font-bold text-[#0F172A] dark:text-white">
              {isAdmin || userState.unlockedMasterLevel > 0
                ? 'Master Rank Active — Progressive Full-Syllabus IAS Ranker Assessments'
                : 'Locked — Clear Level 730 (Heroic Tier Graduation) to Unlock Master 1–5'}
            </h3>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono-code text-xs font-extrabold ${
              darkMode ? MASTER_RANK_META.darkBadgeClass : MASTER_RANK_META.badgeClass
            }`}
          >
              {userState.unlockedMasterLevel > 0 || isAdmin ? (
              <Trophy className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            <span>MASTER {isAdmin ? 5 : userState.unlockedMasterLevel}/5 UNLOCKED</span>
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {MASTER_LEVEL_SPECS.map((mSpec) => {
            const isUnlocked = isAdmin || mSpec.masterLevel <= userState.unlockedMasterLevel;
            const mProg = userState.masterProgress[mSpec.masterLevel];
            return (
              <button
                key={mSpec.masterLevel}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectMasterLevel?.(mSpec.masterLevel)}
                className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                  isUnlocked
                    ? 'border-[#B45309]/60 bg-[#FAF9F6] hover:border-[#0F172A] dark:border-amber-700 dark:bg-slate-800'
                    : 'cursor-not-allowed border-slate-200 bg-slate-100/70 opacity-60 dark:border-slate-800 dark:bg-slate-950/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 font-mono-code text-[11px] font-bold">
                    <span>MASTER {mSpec.masterLevel}</span>
                    {mProg?.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : !isUnlocked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5 text-[#B45309]" />
                    )}
                  </div>
                  <p className="mt-1 text-xs font-bold leading-snug text-[#0F172A] dark:text-white">
                    {mSpec.complexityLabel}
                  </p>
                </div>
                <p className="mt-2 font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {mSpec.questionCount} MCQs • {mProg?.completed ? `Best ${mProg.bestScorePercent}%` : '≥65% Gate'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Day Grid */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        {filteredDays.map((d) => {
          const isUnlocked = isAdmin || d.day <= userState.unlockedUpToDay;
          const prog = userState.dayProgress[d.day];
          const isCompleted = Boolean(prog?.completed);
          const isCurrent = d.day === userState.currentDay && !userState.activeMasterLevel;
          const tier = getRankForLevel(d.day);
          const examSpec = getLevelExamSpec(d.day);

          return (
            <button
              key={d.day}
              type="button"
              disabled={!isUnlocked}
              onClick={() => onSelectDay(d.day)}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left shadow-sm transition-all duration-200 active:scale-[0.98] ${
                isCurrent
                  ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20 hover:-translate-y-0.5 hover:shadow-md dark:border-indigo-400 dark:bg-indigo-950/25'
                  : isCompleted
                    ? 'border-emerald-200/80 bg-emerald-50/30 hover:-translate-y-0.5 hover:shadow-md dark:border-emerald-800 dark:bg-emerald-950/20'
                    : isUnlocked
                      ? darkMode
                        ? 'border-slate-800 bg-slate-900 hover:-translate-y-0.5 hover:border-slate-700 hover:shadow-md'
                        : 'border-slate-200/70 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md'
                      : darkMode
                        ? 'cursor-not-allowed border-slate-800 bg-slate-950/60 opacity-60'
                        : 'cursor-not-allowed border-slate-200/70 bg-slate-100/70 opacity-65'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-xs font-bold">
                      LVL {d.day} • {tier.shortLabel} • {examSpec.examTypeLabel.toUpperCase()}
                    </span>
                    {d.day <= 60 && (
                      <span className="inline-flex rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-mono-code text-[8px] font-extrabold tracking-wide text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                        NCERT FOUNDATION • CLASS 10+ READY
                      </span>
                    )}
                  </div>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Level Cleared ★ ({prog.bestScorePercent}%)
                    </span>
                  ) : isCurrent ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#B45309] px-2 py-0.5 text-[10px] font-bold text-white">
                      <Unlock className="h-3 w-3" /> Active Level
                    </span>
                  ) : isUnlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      <Unlock className="h-3 w-3" /> Open
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      <Lock className="h-3 w-3" /> Locked
                    </span>
                  )}
                </div>
                <h3 className="mt-2 line-clamp-2 text-sm font-bold leading-snug">{d.topicTitle}</h3>
                {isSchoolFoundationMode && d.day <= 180 && (
                  <span className="mt-1 inline-flex border border-[#B45309]/30 bg-amber-50 px-1.5 py-0.5 font-mono-code text-[8px] font-extrabold uppercase text-[#B45309]">
                    School + IAS Foundation Pace
                  </span>
                )}
              </div>

              <p className="mt-2.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {d.slots.staticBook90m.bookTitle}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
