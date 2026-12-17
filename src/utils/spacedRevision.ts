import { DayProgressRecord, RotationSubjectUnit } from '../types/curriculum';
import { getDayCurriculum } from '../data/curriculum730';

export type RevisionIntervalDays = 3 | 7 | 30;

export const REVISION_INTERVALS: readonly RevisionIntervalDays[] = [3, 7, 30];

export interface SubjectRevisionRecord {
  key: string; // `${dayNumber}-${subject}`
  dayNumber: number;
  subject: string;
  topicFocus: string;
  completedAt: string;
  lastRevisedAt: string;
  intervalIndex: number; // 0 => next due at +3d, 1 => +7d, 2 => +30d, >=3 => mastered
}

export interface DueRevisionItem {
  record: SubjectRevisionRecord;
  dueIntervalDays: RevisionIntervalDays;
  daysSinceLastReview: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getSpacedRevisionStorageKey(aspirantRollId: string): string {
  return `bharatias_spaced_revisions_v1_${aspirantRollId || 'local'}`;
}

export function loadSpacedRevisionMap(
  storageKey: string,
): Record<string, SubjectRevisionRecord> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, SubjectRevisionRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSpacedRevisionMap(
  storageKey: string,
  map: Record<string, SubjectRevisionRecord>,
): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordSubjectRevisionCompletion(
  prevMap: Record<string, SubjectRevisionRecord>,
  dayNumber: number,
  unit: RotationSubjectUnit,
  nowIso: string = new Date().toISOString(),
): Record<string, SubjectRevisionRecord> {
  const key = `${dayNumber}-${unit.subject}`;
  const existing = prevMap[key];
  return {
    ...prevMap,
    [key]: {
      key,
      dayNumber,
      subject: unit.subject,
      topicFocus: unit.topicFocus,
      completedAt: existing?.completedAt ?? nowIso,
      lastRevisedAt: existing?.lastRevisedAt ?? nowIso,
      intervalIndex: existing?.intervalIndex ?? 0,
    },
  };
}

export function removeSubjectRevisionRecord(
  prevMap: Record<string, SubjectRevisionRecord>,
  dayNumber: number,
  subject: string,
): Record<string, SubjectRevisionRecord> {
  const key = `${dayNumber}-${subject}`;
  if (!(key in prevMap)) return prevMap;
  const next = { ...prevMap };
  delete next[key];
  return next;
}

export function advanceRevisionInterval(
  prevMap: Record<string, SubjectRevisionRecord>,
  itemKey: string,
  fallbackRecord?: SubjectRevisionRecord,
  nowIso: string = new Date().toISOString(),
): Record<string, SubjectRevisionRecord> {
  const base = prevMap[itemKey] ?? fallbackRecord;
  if (!base) return prevMap;
  const nextIndex = Math.min(REVISION_INTERVALS.length, (base.intervalIndex ?? 0) + 1);
  return {
    ...prevMap,
    [itemKey]: {
      ...base,
      lastRevisedAt: nowIso,
      intervalIndex: nextIndex,
    },
  };
}

export function getDueRevisions(
  revisionMap: Record<string, SubjectRevisionRecord>,
  dayProgress: Record<number, DayProgressRecord>,
  nowMs: number = Date.now(),
): DueRevisionItem[] {
  const combined: Record<string, SubjectRevisionRecord> = { ...revisionMap };

  // Also hydrate any completed levels with completedAt that aren't already tracked per-subject
  for (const [dayStr, prog] of Object.entries(dayProgress)) {
    const dayNum = Number(dayStr);
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 730) continue;
    if (!prog?.completed || !prog.completedAt) continue;

    const curriculum = getDayCurriculum(dayNum);
    for (const unit of curriculum.rotationSubjects) {
      const key = `${dayNum}-${unit.subject}`;
      if (!combined[key]) {
        combined[key] = {
          key,
          dayNumber: dayNum,
          subject: unit.subject,
          topicFocus: unit.topicFocus,
          completedAt: prog.completedAt,
          lastRevisedAt: prog.completedAt,
          intervalIndex: 0,
        };
      }
    }
  }

  const due: DueRevisionItem[] = [];
  for (const rec of Object.values(combined)) {
    if (rec.intervalIndex >= REVISION_INTERVALS.length) continue;
    const targetDays = REVISION_INTERVALS[rec.intervalIndex];
    const anchorTime = Date.parse(rec.lastRevisedAt || rec.completedAt);
    if (!Number.isFinite(anchorTime)) continue;
    const elapsedDays = Math.floor((nowMs - anchorTime) / MS_PER_DAY);
    if (elapsedDays >= targetDays) {
      due.push({
        record: rec,
        dueIntervalDays: targetDays,
        daysSinceLastReview: elapsedDays,
      });
    }
  }

  return due.sort(
    (a, b) => b.daysSinceLastReview - a.daysSinceLastReview || a.record.dayNumber - b.record.dayNumber,
  );
}
