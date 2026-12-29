import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Lock,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { DAY_CURRICULUM } from '../data/curriculum730';
import { getLevelExamSpec, getRankForLevel, MASTER_LEVEL_SPECS } from '../data/rankSystem';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { AppUserState } from '../types/curriculum';
import { EarlyStarterTrackBanner } from './EarlyStarterTrackBanner';
import { exportProgressReportPdf } from '../utils/studyPdfExports';
import {
  PARTNER_ACTION_LABELS,
  PARTNER_VIEW_TITLES,
} from '../utils/specialMode';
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
  studentName?: string;
  rollId?: string;
  dailyTargetHours?: DailyStudyHoursOption;
  isAdmin?: boolean;
  onSelectDay: (day: number) => void;
  onSelectMasterLevel?: (masterLevel: number) => void;
  onUpdateDailyStudyHours?: (hours: DailyStudyHoursOption) => void;
  onImportBackup: (raw: string) => boolean;
  onResetProgress: () => void;
  onOpenMarksCard: () => void;
  isSchoolFoundationMode: boolean;
  onToggleSchoolFoundationMode: (enabled: boolean) => void;
}

export function Roadmap730({
  userState,
  uid,
  studentName = 'Aspirant',
  rollId = 'ASPIRANT',
  dailyTargetHours,
  isAdmin = false,
  onSelectDay,
  onSelectMasterLevel,
  onUpdateDailyStudyHours,
  onImportBackup,
  onResetProgress,
  onOpenMarksCard,
  isSchoolFoundationMode,
  onToggleSchoolFoundationMode,
}: Roadmap730Props) {
  const partnerActive = useSpecialPartnerMode();
  const [phaseFilter, setPhaseFilter] = useState<number>(1);
  const [search, setSearch] = useState('');
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [dailyHours, setDailyHours] = useState<DailyStudyHoursOption>(() =>
    dailyTargetHours ?? getSavedDailyStudyHours(uid),
  );
  const [paceMode, setPaceMode] = useState<PaceMode>(() => getSavedPaceMode(uid));
  const [startedAt] = useState<number>(() => getOrInitStartedAt(uid));
  const [showMobileControls, setShowMobileControls] = useState(false);
  const [expandedChunkStart, setExpandedChunkStart] = useState<number | null>(
    () => Math.floor((Math.max(1, userState.currentDay) - 1) / 30) * 30 + 1,
  );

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
    if (!q && phaseFilter === 5) return [];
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

  const groupedDayChunks = useMemo(() => {
    const groups = new Map<number, typeof filteredDays>();
    for (const day of filteredDays) {
      const start = Math.floor((day.day - 1) / 30) * 30 + 1;
      const existing = groups.get(start);
      if (existing) {
        existing.push(day);
      } else {
        groups.set(start, [day]);
      }
    }
    return Array.from(groups.entries()).map(([start, days]) => ({
      start,
      end: Math.min(730, start + 29),
      days,
    }));
  }, [filteredDays]);

  useEffect(() => {
    if (groupedDayChunks.length === 0) {
      setExpandedChunkStart(null);
      return;
    }
    const activeMatch = groupedDayChunks.find((g) =>
      g.days.some((d) => d.day === userState.currentDay),
    );
    setExpandedChunkStart((activeMatch ?? groupedDayChunks[0]).start);
  }, [phaseFilter]);
  const completionPercent = Math.round((completedCount / 730) * 100);
  const parsedJumpLevel = /^\d{1,3}$/.test(search.trim()) ? Number(search.trim()) : null;
  const validJumpLevel =
    parsedJumpLevel !== null && parsedJumpLevel >= 1 && parsedJumpLevel <= 730
      ? parsedJumpLevel
      : null;
  const canQuickJump =
    validJumpLevel !== null && (isAdmin || validJumpLevel <= userState.unlockedUpToDay);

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

  const handleDownloadProgressReport = async () => {
    try {
      await exportProgressReportPdf({
        studentName,
        rollId,
        userState,
      });
      setBackupMsg('Progress Report PDF downloaded.');
    } catch {
      setBackupMsg('Unable to generate Progress Report PDF in this browser.');
    }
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

      <section
        className={`relative border p-5 shadow-sm sm:p-6 ${
          partnerActive
            ? 'partner-glass-card rounded-3xl bg-white dark:bg-zinc-950/90'
            : 'rounded-2xl border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-1 rounded-t-2xl ${
            partnerActive
              ? 'bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-[#38bdf8]'
              : 'bg-gradient-to-r from-indigo-600 via-violet-500 to-emerald-500'
          }`}
        />

        <div className="flex items-start justify-between gap-3 pt-1">
          <div className="min-w-0 flex-1">
            <p
              className={`hidden items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider sm:flex ${
                partnerActive
                  ? 'text-[#ff4d8d] dark:text-rose-300'
                  : 'text-indigo-600 dark:text-indigo-400'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>
                {partnerActive ? PARTNER_ACTION_LABELS.alwaysCheeringSeal : '5-Rank UPSC Mastery Progression'}
              </span>
            </p>
            <h2 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:mt-1.5 sm:text-2xl dark:text-white">
              {partnerActive ? PARTNER_VIEW_TITLES.roadmap : 'Level 1 to Level 730 Mastery Roadmap'}
            </h2>
            <p className="mt-1 hidden text-xs leading-relaxed text-slate-500 lg:block dark:text-slate-400">
              {partnerActive
                ? 'One gentle step each day from Gold to Master — every cleared level brings your dream closer, Mrs Naziya.'
                : 'Gold (1–180) • Platinum (181–420) • Diamond (421–570) • Heroic (571–730) • Master 1–5 unlocked after Level 730 • Clear ≥65% Gate to advance.'}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="hidden rounded-xl border border-indigo-200/70 bg-indigo-50 px-3.5 py-2 text-center sm:block dark:border-indigo-500/30 dark:bg-indigo-500/10">
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                UNLOCKED
              </p>
              <p className="font-mono-code text-sm font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                Level {userState.unlockedUpToDay}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50 px-3 py-1.5 text-center sm:px-3.5 sm:py-2 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <p className="hidden font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 sm:block dark:text-emerald-300">
                CLEARED
              </p>
              <p className="font-mono-code text-xs font-bold tabular-nums text-emerald-700 sm:text-sm dark:text-emerald-300">
                {completedCount} / 730
              </p>
            </div>
          </div>
        </div>

        {/* Clean Slim Overall Mastery Progress Bar */}
        <div className="mt-3 space-y-1.5 sm:mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              Level {userState.unlockedUpToDay} Unlocked
            </span>
            <span className="font-mono-code font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
              {completionPercent}% · {completedCount} / 730
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                partnerActive
                  ? 'bg-gradient-to-r from-[#ff4d8d] via-[#f472b6] to-[#38bdf8]'
                  : 'bg-indigo-600 dark:bg-indigo-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(2, completionPercent))}%` }}
            />
          </div>
        </div>

        {/* Mobile Collapsible Toggle for Pace & Backup Controls */}
        <div className="mt-3 lg:hidden">
          <button
            type="button"
            onClick={() => setShowMobileControls((prev) => !prev)}
            aria-expanded={showMobileControls}
            className={`flex min-h-[44px] w-full items-center justify-between rounded-2xl border px-3.5 py-2 text-xs font-semibold transition ${
              partnerActive
                ? 'border-rose-200/75 bg-rose-50/70 text-rose-800 hover:bg-rose-50 dark:border-rose-500/25 dark:bg-rose-950/25 dark:text-rose-200'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200'
            }`}
          >
            <span className="flex items-center gap-2">
              <CalendarClock className={`h-4 w-4 ${partnerActive ? 'text-[#ff4d8d]' : 'text-indigo-600 dark:text-indigo-400'}`} strokeWidth={1.75} />
              <span>Estimated Level 730 Finish &amp; Backup</span>
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${showMobileControls ? 'rotate-180' : ''}`}
              strokeWidth={2}
            />
          </button>
        </div>

        {/* Calm Soft Indigo/Slate Pacing Strip */}
        <div
          className={`${showMobileControls ? 'mt-3 flex' : 'hidden lg:mt-4 lg:flex'} flex-col gap-3 rounded-2xl border px-4 py-3 lg:flex-row lg:items-center lg:justify-between ${
            partnerActive
              ? 'border-rose-200/70 bg-rose-50/55 dark:border-rose-500/20 dark:bg-rose-950/20'
              : 'border-slate-200/80 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl p-2 ${
                partnerActive
                  ? 'bg-rose-100/90 text-[#ff4d8d] dark:bg-rose-500/20 dark:text-rose-300'
                  : 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
              }`}
            >
              <CalendarClock className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-mono-code text-xs font-bold text-slate-900 dark:text-white">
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
              <Clock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
              Daily Timing:
            </span>
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
              {DAILY_STUDY_HOUR_OPTIONS.map((hrs) => {
                const active = dailyHours === hrs;
                return (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => handleHoursChange(hrs)}
                    className={`min-h-[36px] rounded-lg px-2.5 py-1 font-mono-code text-[11px] font-bold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {hrs} hrs/day
                  </button>
                );
              })}
            </div>

            {completionEstimate.canUseObservedPace && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => handlePaceModeChange('target')}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    paceMode === 'target'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  Target Timing
                </button>
                <button
                  type="button"
                  onClick={() => handlePaceModeChange('actual')}
                  className={`min-h-[36px] rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    paceMode === 'actual'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  Current Pace ({completionEstimate.actualLevelsPerDay.toFixed(1)}/day)
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tier Selection: Mobile Scrollable Pills + Desktop Coursera-Style 5-Tier Grid */}
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          {/* Mobile (< lg): Sticky Scrollable Tier Pills */}
          <div className="no-scrollbar sticky top-0 z-20 -mx-1 flex items-center gap-2 overflow-x-auto bg-white/95 px-1 py-1.5 backdrop-blur-md lg:hidden dark:bg-slate-900/95">
            {[
              { phase: 1, label: 'Gold', range: '1–180' },
              { phase: 2, label: 'Platinum', range: '181–420' },
              { phase: 3, label: 'Diamond', range: '421–570' },
              { phase: 4, label: 'Heroic', range: '571–730' },
              { phase: 5, label: 'Master', range: 'M1–M5' },
            ].map((item) => {
              const active = phaseFilter === item.phase && !search.trim();
              const isMasterLocked =
                item.phase === 5 && userState.unlockedMasterLevel === 0 && !isAdmin;
              return (
                <button
                  key={item.phase}
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPhaseFilter(item.phase);
                  }}
                  className={`select-pill inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold ${
                    active
                      ? partnerActive
                        ? 'partner-hero-cta border-transparent text-white shadow-xs'
                        : 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                      : partnerActive
                        ? 'border-rose-200/80 bg-white/90 text-slate-700 hover:border-rose-300 hover:bg-rose-50/60 dark:border-rose-500/20 dark:bg-zinc-900 dark:text-zinc-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10'
                  }`}
                >
                  {isMasterLocked && <Lock className="h-3 w-3 opacity-75" strokeWidth={1.75} />}
                  <span>{item.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono-code text-[10px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {item.range}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop (lg+): Uniform Coursera-Style 5-Tier Grid */}
          <div className="hidden grid-cols-5 gap-3 lg:grid">
            {[
              {
                phase: 1,
                label: 'GOLD',
                range: 'Levels 1–180',
                meta: 'Grad: Lvl 180 (250Q Mock)',
                badgeClass:
                  'border-amber-200/80 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
              },
              {
                phase: 2,
                label: 'PLATINUM',
                range: 'Levels 181–420',
                meta: 'Grad: Lvl 420 (250Q Mock)',
                badgeClass:
                  'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
              },
              {
                phase: 3,
                label: 'DIAMOND',
                range: 'Levels 421–570',
                meta: 'Grad: Lvl 570 (250Q Mock)',
                badgeClass:
                  'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300',
              },
              {
                phase: 4,
                label: 'HEROIC',
                range: 'Levels 571–730',
                meta: 'Grad: Lvl 730 (250Q Mock)',
                badgeClass:
                  'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300',
              },
              {
                phase: 5,
                label: 'MASTER 1–5',
                range:
                  userState.unlockedMasterLevel > 0 || isAdmin
                    ? `Unlocked: ${isAdmin ? 5 : userState.unlockedMasterLevel}/5`
                    : 'Requires Level 730',
                meta: 'Apex Full-Syllabus Tiers',
                badgeClass:
                  'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
              },
            ].map((tier) => {
              const active = phaseFilter === tier.phase && !search.trim();
              const isMasterLocked =
                tier.phase === 5 && userState.unlockedMasterLevel === 0 && !isAdmin;
              return (
                <button
                  key={tier.phase}
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPhaseFilter(tier.phase);
                  }}
                  className={`flex flex-col justify-between rounded-2xl p-4 text-left transition-all ${
                    active
                      ? 'border-2 border-indigo-600 bg-indigo-50/40 shadow-sm dark:border-indigo-500 dark:bg-indigo-500/10'
                      : 'border border-slate-200/80 bg-white hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50'
                  }`}
                >
                  <div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono-code text-[10px] font-bold ${tier.badgeClass}`}
                    >
                      {tier.phase === 5 ? (
                        isMasterLocked ? (
                          <Lock className="h-3 w-3" strokeWidth={1.75} />
                        ) : (
                          <Trophy className="h-3 w-3" strokeWidth={1.75} />
                        )
                      ) : (
                        <Award className="h-3 w-3" strokeWidth={1.75} />
                      )}
                      <span>{tier.label}</span>
                    </span>
                    <p className="mt-2 font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {tier.range}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">
                      {tier.meta}
                    </p>
                  </div>
                  {tier.phase === 1 && isSchoolFoundationMode && (
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                      <span className="truncate">School + IAS Pace Active</span>
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 pt-1 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-1 items-center gap-2 lg:max-w-md">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && canQuickJump && validJumpLevel !== null) {
                      onSelectDay(validJumpLevel);
                    }
                  }}
                  placeholder="Search any Level (1–730), topic or GS paper..."
                  aria-label="Search any Level 1 to 730, topic, or GS paper"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-500 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear level search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                )}
              </div>

              {canQuickJump && validJumpLevel !== null && (
                <button
                  type="button"
                  onClick={() => onSelectDay(validJumpLevel)}
                  className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  <span>Go #{validJumpLevel}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              )}
            </div>

            <div className={`${showMobileControls ? 'flex' : 'hidden lg:flex'} flex-wrap items-center gap-2`}>
              <button
                type="button"
                onClick={onOpenMarksCard}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 lg:min-h-[40px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Award className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                <span>Marks Card</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleDownloadProgressReport();
                }}
                title="Download Progress Report PDF"
                className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 lg:min-h-[40px]"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Download</span>
              </button>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 lg:min-h-[40px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Restore</span>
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
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 lg:min-h-[40px] dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
        {backupMsg && (
          <p className="mt-2.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {backupMsg}
          </p>
        )}
      </section>

      {/* Master Rank Vault (Master 1–5) */}
      {(phaseFilter === 5 || phaseFilter === 4 || search.trim().length > 0 || userState.unlockedMasterLevel > 0 || isAdmin) && (
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Apex Progression • Master Rank (Master 1 to Master 5)
            </p>
            <h3 className="font-editorial mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
              {isAdmin || userState.unlockedMasterLevel > 0
                ? 'Master Rank Active — Progressive Full-Syllabus IAS Ranker Assessments'
                : 'Locked — Clear Level 730 (Heroic Tier Graduation) to Unlock Master 1–5'}
            </h3>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono-code text-xs font-bold ${
              userState.unlockedMasterLevel > 0 || isAdmin
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {userState.unlockedMasterLevel > 0 || isAdmin ? (
              <Trophy className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            <span>MASTER {isAdmin ? 5 : userState.unlockedMasterLevel}/5 UNLOCKED</span>
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {MASTER_LEVEL_SPECS.map((mSpec) => {
            const isUnlocked = isAdmin || mSpec.masterLevel <= userState.unlockedMasterLevel;
            const mProg = userState.masterProgress[mSpec.masterLevel];
            return (
              <button
                key={mSpec.masterLevel}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectMasterLevel?.(mSpec.masterLevel)}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  isUnlocked
                    ? 'border-indigo-200/80 bg-white shadow-xs hover:border-indigo-400 hover:shadow-md dark:border-indigo-500/30 dark:bg-slate-900 dark:hover:border-indigo-400'
                    : 'cursor-not-allowed border-slate-200/70 bg-slate-50/80 opacity-70 dark:border-slate-800 dark:bg-slate-950/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 font-mono-code text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                    <span>MASTER {mSpec.masterLevel}</span>
                    {mProg?.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                    ) : !isUnlocked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                    ) : (
                      <Unlock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                    )}
                  </div>
                  <p className="mt-1.5 text-xs font-bold leading-snug text-slate-900 dark:text-white">
                    {mSpec.complexityLabel}
                  </p>
                </div>
                <p className="mt-2.5 font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {mSpec.questionCount} MCQs • {mProg?.completed ? `Best ${mProg.bestScorePercent}%` : '≥65% Gate'}
                </p>
              </button>
            );
          })}
        </div>
      </section>
      )}

      {/* Mobile (< lg): Coursera-Style Collapsible Level Accordion Blocks */}
      {groupedDayChunks.length > 0 && (
        <div className="space-y-3 lg:hidden">
          {groupedDayChunks.map((chunk) => {
            const isSearching = search.trim().length > 0;
            const isBlockOpen = isSearching || expandedChunkStart === chunk.start;
            const clearedInChunk = chunk.days.filter(
              (d) => Boolean(userState.dayProgress[d.day]?.completed),
            ).length;
            const hasActiveDay = chunk.days.some(
              (d) => d.day === userState.currentDay && !userState.activeMasterLevel,
            );

            return (
              <section
                key={chunk.start}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedChunkStart((prev) =>
                      prev === chunk.start ? null : chunk.start,
                    )
                  }
                  aria-expanded={isBlockOpen}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50/70 dark:hover:bg-slate-800/50"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      Levels {chunk.start}–{chunk.end}
                    </span>
                    {hasActiveDay && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        Active
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {clearedInChunk}/{chunk.days.length}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                        isBlockOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={2}
                    />
                  </div>
                </button>

                {isBlockOpen && (
                  <div className="space-y-2 border-t border-slate-100 px-3 py-3 dark:border-slate-800">
                    {chunk.days.map((d) => {
                      const isUnlocked = isAdmin || d.day <= userState.unlockedUpToDay;
                      const prog = userState.dayProgress[d.day];
                      const isCompleted = Boolean(prog?.completed);
                      const isCurrent =
                        d.day === userState.currentDay && !userState.activeMasterLevel;

                      return (
                        <button
                          key={d.day}
                          type="button"
                          disabled={!isUnlocked}
                          onClick={() => onSelectDay(d.day)}
                          className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                            isCurrent
                              ? 'border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/10'
                              : isUnlocked
                                ? 'border-slate-200/80 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900'
                                : 'cursor-not-allowed border-slate-200/60 bg-slate-50/80 opacity-70 dark:border-slate-800/80 dark:bg-slate-950/60'
                          }`}
                        >
                          <span
                            className={`shrink-0 rounded-lg px-2 py-0.5 font-mono-code text-[11px] font-bold ${
                              isCompleted
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : isCurrent
                                  ? 'bg-indigo-600 text-white'
                                  : isUnlocked
                                    ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                            }`}
                          >
                            LVL {d.day}
                          </span>

                          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 dark:text-white">
                            {d.topicTitle}
                          </span>

                          <span className="shrink-0">
                            {isCompleted ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={2} />
                            ) : isUnlocked ? (
                              <ArrowRight className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={2} />
                            ) : (
                              <Lock className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Desktop (lg+): Sleek Level Cards Grid */}
      {filteredDays.length > 0 && (
      <div className="hidden gap-4 lg:grid lg:grid-cols-3">
        {filteredDays.map((d) => {
          const isUnlocked = isAdmin || d.day <= userState.unlockedUpToDay;
          const prog = userState.dayProgress[d.day];
          const isCompleted = Boolean(prog?.completed);
          const isCurrent = d.day === userState.currentDay && !userState.activeMasterLevel;
          const tier = getRankForLevel(d.day);
          const examSpec = getLevelExamSpec(d.day);
          const isBossTest = examSpec.kind === 'TIER_PRELIMS_250Q';
          const isRecapMilestone =
            examSpec.kind === 'RECAP_10_50Q' || examSpec.kind === 'RECAP_50_100Q';

          return (
            <button
              key={d.day}
              type="button"
              disabled={!isUnlocked}
              onClick={() => onSelectDay(d.day)}
              className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 ${
                isCurrent
                  ? 'border-indigo-500 bg-white ring-2 ring-indigo-500/30 shadow-sm hover:shadow-md dark:border-indigo-400 dark:bg-slate-900'
                  : isCompleted
                    ? 'border-slate-200/80 bg-white shadow-xs hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50'
                    : isUnlocked
                      ? 'border-slate-200/80 bg-white shadow-xs hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50'
                      : 'cursor-not-allowed border-slate-200/70 bg-slate-50/90 opacity-75 dark:border-slate-800/80 dark:bg-slate-950/60'
              }`}
            >
              <div className="w-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-code text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    LVL {d.day} · {tier.shortLabel}
                  </span>

                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={2} />
                      <span>Cleared · {prog.bestScorePercent}%</span>
                    </span>
                  ) : isCurrent ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                      <span>Current Level</span>
                    </span>
                  ) : isUnlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200/80 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                      <Unlock className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                      <span>Unlocked</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                      <Lock className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                      <span>Locked</span>
                    </span>
                  )}
                </div>

                <h3 className="font-editorial mt-2.5 line-clamp-2 text-sm font-bold leading-snug text-slate-900 dark:text-white">
                  {d.topicTitle}
                </h3>

                {/* Subtle Milestone & Foundation Callouts */}
                {(isBossTest || isRecapMilestone || d.day <= 60 || (isSchoolFoundationMode && d.day <= 180)) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {isBossTest && (
                      <span className="inline-flex items-center rounded-md border border-violet-200/80 bg-violet-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300">
                        250Q Tier Boss Test
                      </span>
                    )}
                    {isRecapMilestone && (
                      <span className="inline-flex items-center rounded-md border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {examSpec.questionCount}Q Recap Milestone
                      </span>
                    )}
                    {d.day <= 60 && (
                      <span className="inline-flex items-center rounded-md border border-emerald-200/70 bg-emerald-50 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                        NCERT Foundation
                      </span>
                    )}
                    {isSchoolFoundationMode && d.day <= 180 && (
                      <span className="inline-flex items-center rounded-md border border-indigo-200/70 bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
                        School Track
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {isUnlocked ? (
                  <>
                    <p className="min-w-0 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {d.slots.staticBook90m.bookTitle}
                    </p>
                    {isCurrent ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition group-hover:bg-indigo-700">
                        <span>Start Level</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 transition group-hover:translate-x-0.5 dark:text-indigo-400">
                        <span>{isCompleted ? 'Review' : 'Open'}</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                      </span>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Clear Level {Math.max(1, d.day - 1)} at 65%+ to unlock
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
      )}
    </div>
  );
}
