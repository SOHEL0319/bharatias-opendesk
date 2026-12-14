import { DayProgressRecord } from '../types/curriculum';

export const PASS_THRESHOLD_PERCENT = 65; // 65% required to unlock Day N+1

export interface QuizEvaluationResult {
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  nextUnlockedDay: number;
  weakConcepts: string[];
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
    correctCount,
    totalQuestions: safeTotal,
    passed,
    nextUnlockedDay,
    weakConcepts: Array.from(new Set(weakConcepts)),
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
