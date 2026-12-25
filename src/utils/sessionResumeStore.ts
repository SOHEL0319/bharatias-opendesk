export interface PersistedRouteSnapshot {
  uid: string;
  view: string;
  modal: string | null;
  currentDay: number;
  activeMasterLevel: number | null;
  updatedAt: number;
}

export interface PersistedReaderDraft {
  dayNumber: number;
  unitIndex: number;
  mode: string;
  updatedAt: number;
}

export interface PersistedFullMockDraft {
  attemptSeed: number;
  currentIdx: number;
  answers: Record<number, number>;
  marked: Record<number, boolean>;
  secondsLeft: number;
  isPaused: boolean;
  questionIds: string[];
  updatedAt: number;
}

export interface PersistedLevelCbtDraft {
  dayNumber: number;
  masterLevel: number | null;
  launched: boolean;
  currentIdx: number;
  activeSubjectTab: string;
  visitedQuestions: Record<number, boolean>;
  answers: Record<number, number>;
  markedForReview: Record<number, boolean>;
  secondsLeft: number;
  updatedAt: number;
}

const ROUTE_STORAGE_PREFIX = 'bharatias_active_route_v1';
const READER_STORAGE_PREFIX = 'bharatias_reader_draft_v1';
const FULL_MOCK_DRAFT_PREFIX = 'bharatias_full_mock_draft_v1';
const LEVEL_CBT_DRAFT_PREFIX = 'bharatias_level_cbt_draft_v1';
const ACTIVE_CBT_POINTER_PREFIX = 'bharatias_active_cbt_v1';
const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function safeScope(uid?: string | null): string {
  const clean = typeof uid === 'string' ? uid.trim() : '';
  return clean || 'local';
}

function safeReadJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota limits
  }
}

function safeRemove(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function saveActiveRouteState(
  uid: string | null | undefined,
  snapshot: Omit<PersistedRouteSnapshot, 'uid' | 'updatedAt'>,
): void {
  const scope = safeScope(uid);
  safeWriteJson(`${ROUTE_STORAGE_PREFIX}_${scope}`, {
    uid: scope,
    ...snapshot,
    updatedAt: Date.now(),
  } satisfies PersistedRouteSnapshot);
}

export function loadActiveRouteState(
  uid: string | null | undefined,
): PersistedRouteSnapshot | null {
  const scope = safeScope(uid);
  const data = safeReadJson<PersistedRouteSnapshot>(`${ROUTE_STORAGE_PREFIX}_${scope}`);
  if (!data || typeof data.view !== 'string') return null;
  if (typeof data.updatedAt === 'number' && Date.now() - data.updatedAt > DRAFT_MAX_AGE_MS) {
    safeRemove(`${ROUTE_STORAGE_PREFIX}_${scope}`);
    return null;
  }
  return data;
}

export function clearPersistedModalState(uid: string | null | undefined): void {
  const existing = loadActiveRouteState(uid);
  if (!existing) return;
  saveActiveRouteState(uid, {
    view: existing.view,
    modal: null,
    currentDay: existing.currentDay,
    activeMasterLevel: existing.activeMasterLevel,
  });
}

export function saveReaderDraft(
  uid: string | null | undefined,
  draft: Omit<PersistedReaderDraft, 'updatedAt'> | null,
): void {
  const key = `${READER_STORAGE_PREFIX}_${safeScope(uid)}`;
  if (!draft) {
    safeRemove(key);
    return;
  }
  safeWriteJson(key, {
    ...draft,
    updatedAt: Date.now(),
  } satisfies PersistedReaderDraft);
}

export function loadReaderDraft(
  uid: string | null | undefined,
  expectedDayNumber: number,
): PersistedReaderDraft | null {
  const data = safeReadJson<PersistedReaderDraft>(`${READER_STORAGE_PREFIX}_${safeScope(uid)}`);
  if (!data || data.dayNumber !== expectedDayNumber) return null;
  if (typeof data.updatedAt === 'number' && Date.now() - data.updatedAt > DRAFT_MAX_AGE_MS) {
    safeRemove(`${READER_STORAGE_PREFIX}_${safeScope(uid)}`);
    return null;
  }
  return data;
}

export function saveFullMockDraft(
  scope: string,
  draft: Omit<PersistedFullMockDraft, 'updatedAt'>,
): void {
  safeWriteJson(`${FULL_MOCK_DRAFT_PREFIX}_${safeScope(scope)}`, {
    ...draft,
    updatedAt: Date.now(),
  } satisfies PersistedFullMockDraft);
}

export function loadFullMockDraft(scope: string): PersistedFullMockDraft | null {
  const data = safeReadJson<PersistedFullMockDraft>(
    `${FULL_MOCK_DRAFT_PREFIX}_${safeScope(scope)}`,
  );
  if (!data || typeof data.currentIdx !== 'number' || typeof data.secondsLeft !== 'number') {
    return null;
  }
  if (data.secondsLeft <= 0) return null;
  if (typeof data.updatedAt === 'number' && Date.now() - data.updatedAt > DRAFT_MAX_AGE_MS) {
    clearFullMockDraft(scope);
    return null;
  }
  return data;
}

export function clearFullMockDraft(scope: string): void {
  safeRemove(`${FULL_MOCK_DRAFT_PREFIX}_${safeScope(scope)}`);
}

function getLevelCbtDraftKey(
  scope: string,
  dayNumber: number,
  masterLevel: number | null,
): string {
  return `${LEVEL_CBT_DRAFT_PREFIX}_${safeScope(scope)}_${dayNumber}_${masterLevel ?? 'std'}`;
}

export function saveLevelCbtDraft(
  scope: string,
  draft: Omit<PersistedLevelCbtDraft, 'updatedAt'>,
): void {
  const key = getLevelCbtDraftKey(scope, draft.dayNumber, draft.masterLevel);
  safeWriteJson(key, {
    ...draft,
    updatedAt: Date.now(),
  } satisfies PersistedLevelCbtDraft);
  if (draft.launched) {
    safeWriteJson(`${ACTIVE_CBT_POINTER_PREFIX}_${safeScope(scope)}`, {
      dayNumber: draft.dayNumber,
      masterLevel: draft.masterLevel,
      updatedAt: Date.now(),
    });
  }
}

export function loadLevelCbtDraft(
  scope: string,
  dayNumber: number,
  masterLevel: number | null,
): PersistedLevelCbtDraft | null {
  const key = getLevelCbtDraftKey(scope, dayNumber, masterLevel);
  const data = safeReadJson<PersistedLevelCbtDraft>(key);
  if (!data || typeof data.currentIdx !== 'number' || typeof data.secondsLeft !== 'number') {
    return null;
  }
  if (data.secondsLeft <= 0) return null;
  if (typeof data.updatedAt === 'number' && Date.now() - data.updatedAt > DRAFT_MAX_AGE_MS) {
    clearLevelCbtDraft(scope, dayNumber, masterLevel);
    return null;
  }
  return data;
}

export function clearLevelCbtDraft(
  scope: string,
  dayNumber: number,
  masterLevel: number | null,
): void {
  safeRemove(getLevelCbtDraftKey(scope, dayNumber, masterLevel));
  safeRemove(`${ACTIVE_CBT_POINTER_PREFIX}_${safeScope(scope)}`);
}

export function clearAllResumeDraftsForScope(scope: string): void {
  const s = safeScope(scope);
  safeRemove(`${ROUTE_STORAGE_PREFIX}_${s}`);
  safeRemove(`${READER_STORAGE_PREFIX}_${s}`);
  safeRemove(`${FULL_MOCK_DRAFT_PREFIX}_${s}`);
  safeRemove(`${ACTIVE_CBT_POINTER_PREFIX}_${s}`);
  safeRemove(`bharatias_interview_session_v1_${s}`);
  safeRemove('bharatias_interview_session_v1');
  if (typeof window !== 'undefined') {
    try {
      const cbtPrefix = `${LEVEL_CBT_DRAFT_PREFIX}_${s}_`;
      const keysToDelete: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(cbtPrefix)) {
          keysToDelete.push(k);
        }
      }
      keysToDelete.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // ignore storage errors
    }
  }
}
