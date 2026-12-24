export type StudyActivityKind =
  | 'reading'
  | 'case'
  | 'mains'
  | 'flashcards'
  | 'quiz'
  | 'current_affairs';

export interface HeatmapCell {
  dateKey: string; // YYYY-MM-DD
  label: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
  isFuture?: boolean;
}

export interface StudyHeatmapSummary {
  currentStreak: number;
  longestStreak: number;
  activeDaysLast90: number;
  totalActivitiesLast90: number;
  weeks: HeatmapCell[][]; // 16 columns x 7 rows (Mon -> Sun)
  monthLabels: string[];
}

function getScopeKey(scope: string | null | undefined): string {
  const clean = scope?.trim() || 'local';
  return `bharatias_study_streak_v1_${clean}`;
}

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadActivityMap(scope: string | null | undefined): Record<string, number> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(getScopeKey(scope));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        clean[k] = Math.floor(v);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function recordStudyActivity(
  scope: string | null | undefined,
  _kind: StudyActivityKind = 'reading',
): void {
  if (typeof localStorage === 'undefined') return;
  const key = getScopeKey(scope);
  const map = loadActivityMap(scope);
  const today = toLocalDateKey(new Date());
  map[today] = (map[today] ?? 0) + 1;
  try {
    localStorage.setItem(key, JSON.stringify(map));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bharatias-study-streak-updated'));
    }
  } catch {
    // ignore storage quota limits
  }
}

function computeIntensityLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

export function getStudyHeatmapSummary(scope: string | null | undefined): StudyHeatmapSummary {
  const map = loadActivityMap(scope);
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  // Active days & total activities across last 90 days
  let activeDaysLast90 = 0;
  let totalActivitiesLast90 = 0;
  for (let offset = 0; offset < 90; offset += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const c = map[toLocalDateKey(d)] ?? 0;
    if (c > 0) {
      activeDaysLast90 += 1;
      totalActivitiesLast90 += c;
    }
  }

  // Current streak (includes today if active, or up through yesterday)
  let currentStreak = 0;
  const todayCount = map[toLocalDateKey(now)] ?? 0;
  let cursorOffset = todayCount > 0 ? 0 : 1;
  while (cursorOffset < 730) {
    const d = new Date(now);
    d.setDate(now.getDate() - cursorOffset);
    if ((map[toLocalDateKey(d)] ?? 0) > 0) {
      currentStreak += 1;
      cursorOffset += 1;
    } else {
      break;
    }
  }

  // Longest streak across all recorded dates
  const sortedDates = Object.keys(map).sort();
  let longestStreak = currentStreak;
  let run = 0;
  let prevTime: number | null = null;
  for (const dateStr of sortedDates) {
    const [yy, mm, dd] = dateStr.split('-').map(Number);
    const time = new Date(yy, mm - 1, dd).getTime();
    if (prevTime !== null && Math.round((time - prevTime) / 86_400_000) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevTime = time;
  }

  // Build 16-week Monday-aligned calendar matrix ending on the current week
  const fmt = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'short' });

  // Monday = 0, ..., Sunday = 6
  const todayMonIndex = (now.getDay() + 6) % 7;
  const currentWeekMonday = new Date(now);
  currentWeekMonday.setDate(now.getDate() - todayMonIndex);

  const firstWeekMonday = new Date(currentWeekMonday);
  firstWeekMonday.setDate(currentWeekMonday.getDate() - 15 * 7);

  const weeks: HeatmapCell[][] = [];
  const monthLabels: string[] = [];
  let prevMonth = -1;

  for (let w = 0; w < 16; w += 1) {
    const col: HeatmapCell[] = [];
    let colMonthLabel = '';
    for (let row = 0; row < 7; row += 1) {
      const d = new Date(firstWeekMonday);
      d.setDate(firstWeekMonday.getDate() + w * 7 + row);
      const isFuture = d.getTime() > now.getTime();
      const dk = toLocalDateKey(d);
      const count = isFuture ? 0 : (map[dk] ?? 0);

      if (!isFuture && (row === 0 || d.getDate() === 1)) {
        const m = d.getMonth();
        if (m !== prevMonth && (w === 0 || d.getDate() <= 7)) {
          colMonthLabel = monthFmt.format(d);
          prevMonth = m;
        }
      }

      col.push({
        dateKey: dk,
        label: fmt.format(d),
        count,
        level: computeIntensityLevel(count),
        isFuture,
      });
    }
    weeks.push(col);
    monthLabels.push(colMonthLabel);
  }

  return {
    currentStreak,
    longestStreak,
    activeDaysLast90,
    totalActivitiesLast90,
    weeks,
    monthLabels,
  };
}
