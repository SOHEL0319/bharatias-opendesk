export type DailyStudyHoursOption = 2 | 3 | 4.5 | 6;
export type PaceMode = 'target' | 'actual';

export const DAILY_STUDY_HOUR_OPTIONS: DailyStudyHoursOption[] = [2, 3, 4.5, 6];
export const TOTAL_LEVELS = 730;
export const HOURS_PER_LEVEL = 3;

const STARTED_AT_STORAGE_KEY = 'bharatias_campaign_started_at_v1';
const STUDY_HOURS_STORAGE_KEY = 'bharatias_daily_study_hours_v1';
const PACE_MODE_STORAGE_KEY = 'bharatias_pace_mode_v1';

export function resolveScopedPaceKey(baseKey: string, uid?: string | null): string {
  const cleanUid = typeof uid === 'string' ? uid.trim() : '';
  return cleanUid ? `${baseKey}_${cleanUid}` : baseKey;
}

export interface Level730Estimate {
  startedAt: number;
  dailyStudyHours: DailyStudyHoursOption;
  paceMode: PaceMode;
  clearedLevelsCount: number;
  remainingLevels: number;
  elapsedDays: number;
  targetLevelsPerDay: number;
  actualLevelsPerDay: number;
  effectiveLevelsPerDay: number;
  estimatedDaysRemaining: number;
  estimatedCompletionDate: Date;
  formattedDate: string;
  canUseObservedPace: boolean;
  isMastered: boolean;
  summaryText: string;
}

export function getOrInitStartedAt(uid?: string | null): number {
  if (typeof window === 'undefined') return Date.now();
  const key = resolveScopedPaceKey(STARTED_AT_STORAGE_KEY, uid);
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    const now = Date.now();
    window.localStorage.setItem(key, String(now));
    return now;
  } catch {
    return Date.now();
  }
}

export function getSavedDailyStudyHours(uid?: string | null): DailyStudyHoursOption {
  if (typeof window === 'undefined') return 3;
  const key = resolveScopedPaceKey(STUDY_HOURS_STORAGE_KEY, uid);
  try {
    const raw = Number(window.localStorage.getItem(key));
    if (DAILY_STUDY_HOUR_OPTIONS.includes(raw as DailyStudyHoursOption)) {
      return raw as DailyStudyHoursOption;
    }
  } catch {
    // ignore storage errors
  }
  return 3;
}

export function saveDailyStudyHours(
  hours: DailyStudyHoursOption,
  uid?: string | null,
): void {
  if (typeof window === 'undefined') return;
  const key = resolveScopedPaceKey(STUDY_HOURS_STORAGE_KEY, uid);
  try {
    window.localStorage.setItem(key, String(hours));
  } catch {
    // ignore storage errors
  }
}

export function getSavedPaceMode(uid?: string | null): PaceMode {
  if (typeof window === 'undefined') return 'target';
  const key = resolveScopedPaceKey(PACE_MODE_STORAGE_KEY, uid);
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'actual' || raw === 'target') return raw;
  } catch {
    // ignore storage errors
  }
  return 'target';
}

export function savePaceMode(mode: PaceMode, uid?: string | null): void {
  if (typeof window === 'undefined') return;
  const key = resolveScopedPaceKey(PACE_MODE_STORAGE_KEY, uid);
  try {
    window.localStorage.setItem(key, mode);
  } catch {
    // ignore storage errors
  }
}

export function estimateLevel730Completion({
  unlockedUpToDay,
  completedLevelsCount,
  dailyStudyHours,
  paceMode = 'target',
  startedAt,
  uid,
  now = Date.now(),
}: {
  unlockedUpToDay: number;
  completedLevelsCount?: number;
  dailyStudyHours: DailyStudyHoursOption;
  paceMode?: PaceMode;
  startedAt?: number;
  uid?: string | null;
  now?: number;
}): Level730Estimate {
  const effectiveStartedAt = startedAt ?? getOrInitStartedAt(uid);
  const derivedCleared = Math.max(0, unlockedUpToDay - 1);
  const clearedLevelsCount = Math.min(
    TOTAL_LEVELS,
    Math.max(derivedCleared, completedLevelsCount ?? 0)
  );
  const remainingLevels = Math.max(0, TOTAL_LEVELS - clearedLevelsCount);
  const elapsedDays = Math.max(1, (now - effectiveStartedAt) / 86400000);

  const targetLevelsPerDay = dailyStudyHours / HOURS_PER_LEVEL;
  const canUseObservedPace = clearedLevelsCount >= 2;
  const actualLevelsPerDay = canUseObservedPace
    ? clearedLevelsCount / elapsedDays
    : targetLevelsPerDay;

  const activePaceMode: PaceMode =
    paceMode === 'actual' && canUseObservedPace ? 'actual' : 'target';
  const blendedVelocity =
    activePaceMode === 'actual'
      ? Math.max(0.25, actualLevelsPerDay * 0.7 + targetLevelsPerDay * 0.3)
      : targetLevelsPerDay;
  const effectiveLevelsPerDay = Number(blendedVelocity.toFixed(2));

  const estimatedDaysRemaining =
    remainingLevels === 0 ? 0 : Math.ceil(remainingLevels / effectiveLevelsPerDay);
  const estimatedCompletionDate = new Date(now + estimatedDaysRemaining * 86400000);
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(estimatedCompletionDate);

  const isMastered = remainingLevels === 0;
  const rateLabel = `${effectiveLevelsPerDay.toFixed(1)} Level/day`;
  const timingTag =
    activePaceMode === 'actual'
      ? `Observed Pace • ${dailyStudyHours} hrs/day`
      : `${dailyStudyHours} hrs/day`;

  const summaryText = isMastered
    ? '100% Mastered — Level 730 Reached!'
    : `Estimated Level 730 Finish: ${formattedDate} • ${rateLabel} (${timingTag})`;

  return {
    startedAt: effectiveStartedAt,
    dailyStudyHours,
    paceMode: activePaceMode,
    clearedLevelsCount,
    remainingLevels,
    elapsedDays,
    targetLevelsPerDay,
    actualLevelsPerDay,
    effectiveLevelsPerDay,
    estimatedDaysRemaining,
    estimatedCompletionDate,
    formattedDate,
    canUseObservedPace,
    isMastered,
    summaryText,
  };
}
