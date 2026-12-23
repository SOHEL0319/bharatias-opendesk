import { DayProgressRecord } from '../types/curriculum';

export const PASS_THRESHOLD_PERCENT = 65; // 65% unrounded accuracy required to unlock Level N+1

export interface QuizEvaluationResult {
  scorePercent: number;
  exactPercent: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  nextUnlockedDay: number;
  weakConcepts: string[];
}

export function normalizeScoreOutOf30(
  correctCount: number,
  totalQuestions: number,
): number {
  const safeTotal = totalQuestions > 0 ? totalQuestions : 1;
  const clamped = Math.max(0, Math.min(safeTotal, correctCount));
  return Math.min(30, Math.max(0, Math.round((clamped / safeTotal) * 30)));
}

export function resolveQuizPassOutcome(input: {
  passed: boolean;
  exactPercent?: number;
  terminatedByMalpractice?: boolean;
}): boolean {
  if (input.terminatedByMalpractice) return false;
  if (typeof input.exactPercent === 'number' && Number.isFinite(input.exactPercent)) {
    return input.exactPercent >= PASS_THRESHOLD_PERCENT;
  }
  return Boolean(input.passed);
}

export function evaluateDayQuiz(
  dayNumber: number,
  correctCount: number,
  totalQuestions: number,
  unlockedUpToDay: number,
  weakConcepts: string[] = []
): QuizEvaluationResult {
  const safeTotal = totalQuestions > 0 ? totalQuestions : 1;
  const exactPercent = (correctCount / safeTotal) * 100;
  const scorePercent = Math.round(exactPercent);
  const passed = exactPercent >= PASS_THRESHOLD_PERCENT;
  const nextUnlockedDay =
    passed && dayNumber < 730
      ? Math.max(unlockedUpToDay, dayNumber + 1)
      : unlockedUpToDay;

  return {
    scorePercent,
    exactPercent,
    correctCount,
    totalQuestions: safeTotal,
    passed,
    nextUnlockedDay,
    weakConcepts: Array.from(new Set(weakConcepts)),
  };
}

export function buildNextDayProgressAfterQuiz(input: {
  day: number;
  existing?: DayProgressRecord;
  scorePercent: number;
  exactPercent?: number;
  passed: boolean;
  nextUnlockedDay: number;
  unlockedUpToDay: number;
  unlockedMasterLevel: number;
  terminatedByMalpractice?: boolean;
  nowIso?: string;
}): {
  effectivePassed: boolean;
  updatedRecord: DayProgressRecord;
  nextUnlockedUpToDay: number;
  nextUnlockedMasterLevel: number;
  wasPreviouslyCompleted: boolean;
} {
  const existing = input.existing ?? getDefaultDayProgress();
  const wasPreviouslyCompleted = existing.completed;
  const effectivePassed = resolveQuizPassOutcome({
    passed: input.passed,
    exactPercent: input.exactPercent,
    terminatedByMalpractice: input.terminatedByMalpractice,
  });
  const nowCompleted = wasPreviouslyCompleted || effectivePassed;
  const nowIso = input.nowIso ?? new Date().toISOString();

  const nextUnlockedUpToDay =
    effectivePassed && input.day < 730
      ? Math.max(input.unlockedUpToDay, input.nextUnlockedDay, input.day + 1)
      : Math.max(input.unlockedUpToDay, effectivePassed ? input.nextUnlockedDay : 1);

  const nextUnlockedMasterLevel =
    effectivePassed && input.day === 730
      ? Math.max(input.unlockedMasterLevel, 1)
      : input.unlockedMasterLevel;

  const updatedRecord: DayProgressRecord = {
    ...existing,
    completed: nowCompleted,
    bestScorePercent: Math.max(existing.bestScorePercent, input.scorePercent),
    lastScorePercent: input.scorePercent,
    attempts: existing.attempts + 1,
    completedAt: nowCompleted ? existing.completedAt ?? nowIso : undefined,
    slotChecks: {
      ...existing.slotChecks,
      slot4: effectivePassed ? true : existing.slotChecks.slot4,
    },
  };

  return {
    effectivePassed,
    updatedRecord,
    nextUnlockedUpToDay,
    nextUnlockedMasterLevel,
    wasPreviouslyCompleted,
  };
}

export function buildNextMasterProgressAfterQuiz(input: {
  masterLevel: number;
  existing?: DayProgressRecord;
  scorePercent: number;
  exactPercent?: number;
  passed: boolean;
  unlockedMasterLevel: number;
  terminatedByMalpractice?: boolean;
  nowIso?: string;
}): {
  effectivePassed: boolean;
  updatedRecord: DayProgressRecord;
  nextUnlockedMasterLevel: number;
} {
  const existing = input.existing ?? getDefaultDayProgress();
  const effectivePassed = resolveQuizPassOutcome({
    passed: input.passed,
    exactPercent: input.exactPercent,
    terminatedByMalpractice: input.terminatedByMalpractice,
  });
  const nowCompleted = existing.completed || effectivePassed;
  const nowIso = input.nowIso ?? new Date().toISOString();

  const nextUnlockedMasterLevel =
    effectivePassed && input.masterLevel < 5
      ? Math.max(input.unlockedMasterLevel, input.masterLevel + 1)
      : input.unlockedMasterLevel;

  const updatedRecord: DayProgressRecord = {
    ...existing,
    completed: nowCompleted,
    bestScorePercent: Math.max(existing.bestScorePercent, input.scorePercent),
    lastScorePercent: input.scorePercent,
    attempts: existing.attempts + 1,
    completedAt: nowCompleted ? existing.completedAt ?? nowIso : undefined,
    slotChecks: {
      ...existing.slotChecks,
      slot4: effectivePassed ? true : existing.slotChecks.slot4,
    },
  };

  return {
    effectivePassed,
    updatedRecord,
    nextUnlockedMasterLevel,
  };
}

export function getDefaultDayProgress(): DayProgressRecord {
  return {
    completed: false,
    bestScorePercent: 0,
    lastScorePercent: 0,
    attempts: 0,
    slotChecks: {
      slot1: false,
      slot2: false,
      slot3: false,
      slot4: false,
    },
  };
}
