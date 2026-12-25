import { QuizQuestion, WeeklySubjectCategory } from '../types/curriculum';

export interface SubjectScoreBreakdown {
  subject: WeeklySubjectCategory;
  total: number;
  correct: number;
  wrong: number;
  unattempted: number;
  netMarks: number;
}

export interface WeeklyPrelimsResult {
  weekNumber: number;
  totalQuestions: number; // 250 UPSC statement-based questions covering all 6 subjects of the week
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  marksPerQuestion: number; // +1.0 mark each -> 250 * 1.0 = 250 Max Marks
  negativePenalty: number; // -0.33 mark penalty per wrong answer
  netScoreOutOf250: number;
  percentage: number;
  passed: boolean; // >= 65% (162.5 / 250) unlocks the next week's days
  subjectBreakdown: SubjectScoreBreakdown[];
}

export function evaluateWeeklyPrelims250(
  weekNumber: number,
  answers: Record<number, number>,
  questions: QuizQuestion[]
): WeeklyPrelimsResult {
  const totalQuestions = questions.length; // 250 questions
  const marksPerQuestion = 250 / (totalQuestions > 0 ? totalQuestions : 1); // 1.0 mark per question
  const negativePenalty = 0.33; // -0.33 mark penalty per incorrect answer

  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;

  const subjectMap = new Map<
    WeeklySubjectCategory,
    { total: number; correct: number; wrong: number; unattempted: number }
  >();

  questions.forEach((q, idx) => {
    const subj: WeeklySubjectCategory = q.subjectCategory ?? 'Indian Polity';
    if (!subjectMap.has(subj)) {
      subjectMap.set(subj, { total: 0, correct: 0, wrong: 0, unattempted: 0 });
    }
    const bucket = subjectMap.get(subj)!;
    bucket.total += 1;

    const chosen = answers[idx];
    if (chosen === undefined || chosen === null) {
      unattemptedCount += 1;
      bucket.unattempted += 1;
    } else if (chosen === q.correctIndex) {
      correctCount += 1;
      bucket.correct += 1;
    } else {
      wrongCount += 1;
      bucket.wrong += 1;
    }
  });

  const rawScore = correctCount * marksPerQuestion - wrongCount * negativePenalty;
  const netScoreOutOf250 = Math.max(0, Number(rawScore.toFixed(2)));
  const exactPercent = (netScoreOutOf250 / 250) * 100;
  const passed = exactPercent >= 65;
  const percentage = passed
    ? Number(exactPercent.toFixed(2))
    : Math.min(64.99, Number(exactPercent.toFixed(2)));

  const subjectBreakdown: SubjectScoreBreakdown[] = Array.from(subjectMap.entries()).map(
    ([subject, stats]) => ({
      subject,
      total: stats.total,
      correct: stats.correct,
      wrong: stats.wrong,
      unattempted: stats.unattempted,
      netMarks: Number(
        Math.max(0, stats.correct * marksPerQuestion - stats.wrong * negativePenalty).toFixed(2)
      ),
    })
  );

  return {
    weekNumber,
    totalQuestions,
    correctCount,
    wrongCount,
    unattemptedCount,
    marksPerQuestion: Number(marksPerQuestion.toFixed(2)),
    negativePenalty,
    netScoreOutOf250,
    percentage,
    passed,
    subjectBreakdown,
  };
}
