import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Play, Trophy } from 'lucide-react';
import { buildWeeklyMegaTestQuestions } from '../data/quizzes/questionSelector';
import { WeeklyMockRecord, WeeklySubjectCategory } from '../types/curriculum';
import { evaluateWeeklyPrelims250 } from '../utils/weeklyPrelims250';
import {
  CbtScorecardData,
  enterBrowserFullscreen,
  exitBrowserFullscreen,
  FullScreenCbtExam,
  ProctoringTelemetry,
} from './FullScreenCbtExam';

interface WeeklyMegaTest250Props {
  dayNumber: number;
  weekNumber: number;
  aspirantRollId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  attemptsCount: number;
  unlockedUpToDay: number;
  previousMock?: WeeklyMockRecord;
  onMegaTestSubmitted: (
    dayNumber: number,
    record: WeeklyMockRecord & {
      totalQuestions?: number;
      timeTakenSec?: number;
      subjectBreakdown?: unknown;
    }
  ) => void;
  onAdvanceToDay: (day: number) => void;
  onProceedToNextLevel?: (nextLevel: number) => void;
  onExamOpenChange?: (open: boolean) => void;
  launchSignal?: number;
  streakCount?: number;
  darkMode: boolean;
}

const SUBJECT_TABS: WeeklySubjectCategory[] = [
  'Indian Polity',
  'History & Culture',
  'Geography',
  'Indian Economy',
  'Environment & Ecology',
  'Science, IR & Ethics',
];

const MEGA_EXAM_DURATION_SEC = 120 * 60; // 2 Hours (7,200 seconds)

export function WeeklyMegaTest250({
  dayNumber,
  weekNumber,
  aspirantRollId,
  studentName,
  studentPhotoUrl,
  attemptsCount,
  unlockedUpToDay,
  previousMock,
  onMegaTestSubmitted,
  onAdvanceToDay,
  onProceedToNextLevel,
  onExamOpenChange,
  launchSignal,
  streakCount = 1,
  darkMode,
}: WeeklyMegaTest250Props) {
  const questions = useMemo(() => buildWeeklyMegaTestQuestions(weekNumber), [weekNumber]);

  const [launched, setLaunched] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(MEGA_EXAM_DURATION_SEC);
  const [scorecard, setScorecard] = useState<CbtScorecardData | null>(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;

  useEffect(() => {
    onExamOpenChange?.(launched);
  }, [launched, onExamOpenChange]);

  useEffect(() => {
    return () => {
      onExamOpenChange?.(false);
    };
  }, [onExamOpenChange]);

  const handleSubmit = useCallback((proctoring?: ProctoringTelemetry) => {
    const elapsed = Math.max(1, MEGA_EXAM_DURATION_SEC - secondsLeftRef.current);
    const evaluated = evaluateWeeklyPrelims250(weekNumber, answersRef.current, questions);

    const terminatedByMalpractice = Boolean(proctoring?.terminatedByMalpractice);
    const effectivePassed = terminatedByMalpractice ? false : evaluated.passed;

    const attemptedDateLabel = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date());

    setScorecard({
      passed: effectivePassed,
      terminatedByMalpractice,
      warningCount: proctoring?.warningCount ?? 0,
      malpracticeLogs: proctoring?.malpracticeLogs ?? [],
      scoreDisplay: `${evaluated.netScoreOutOf250}/${questions.length}`,
      scoreNumerator: Math.max(0, evaluated.netScoreOutOf250),
      scoreDenominator: questions.length,
      scorePercent: effectivePassed
        ? Math.round(evaluated.percentage)
        : Math.min(64, Math.floor(evaluated.percentage)),
      passingScoreDisplay: '162.5',
      attemptedDateLabel,
      timeTakenSec: elapsed,
      subjectScores: evaluated.subjectBreakdown.map((sb) => ({
        subject: sb.subject,
        correct: sb.correct,
        wrong: sb.wrong,
        unattempted: sb.unattempted,
        total: sb.total,
        netMarks: sb.netMarks,
      })),
      correctCount: evaluated.correctCount,
      wrongCount: evaluated.wrongCount,
      unattemptedCount: evaluated.unattemptedCount,
    });

    onMegaTestSubmitted(dayNumber, {
      weekNumber,
      totalQuestions: questions.length,
      scoreOutOf250: evaluated.netScoreOutOf250,
      accuracyPercent: evaluated.percentage,
      correctCount: evaluated.correctCount,
      wrongCount: evaluated.wrongCount,
      unattemptedCount: evaluated.unattemptedCount,
      passed: effectivePassed,
      timeTakenSec: elapsed,
      attemptedAt: new Date().toISOString(),
      subjectBreakdown: evaluated.subjectBreakdown,
      warningCount: proctoring?.warningCount ?? 0,
      malpracticeLogs: proctoring?.malpracticeLogs ?? [],
      terminatedByMalpractice,
    });
  }, [dayNumber, weekNumber, questions, onMegaTestSubmitted]);

  // Strict 120:00 countdown timer with auto-submit on timeout
  useEffect(() => {
    if (!launched || scorecard) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [launched, scorecard]);

  // Note: Timeout submission at 00:00 is triggered inside FullScreenCbtExam so proctoring telemetry is preserved.

  const handleLaunch = useCallback(() => {
    enterBrowserFullscreen();
    setAnswers({});
    setMarkedForReview({});
    setScorecard(null);
    setSecondsLeft(MEGA_EXAM_DURATION_SEC);
    setLaunched(true);
  }, []);

  const lastLaunchSignalRef = useRef(launchSignal ?? 0);
  useEffect(() => {
    if (launchSignal && launchSignal > lastLaunchSignalRef.current) {
      lastLaunchSignalRef.current = launchSignal;
      handleLaunch();
    }
  }, [launchSignal, handleLaunch]);

  if (!launched) {
    return (
      <section
        className={`rounded-xl border border-l-4 border-l-[#B45309] p-5 sm:p-6 ${
          darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-2.5 py-1 font-mono-code text-[11px] font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
                <Trophy className="h-3.5 w-3.5" />
                LEVEL {dayNumber} • WEEK {weekNumber} WEEKLY MEGA CHALLENGE
              </span>
              {previousMock?.passed && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono-code text-[11px] font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  LEVEL CLEARED ★: {previousMock.scoreOutOf250}/250 ({previousMock.accuracyPercent}%)
                </span>
              )}
            </div>

            <h3 className="font-editorial mt-2.5 text-xl font-bold text-[#0F172A] dark:text-white sm:text-2xl">
              {questions.length} Questions × +1.0 Mark = 250 Marks • 2-Hour Boss Level Simulation
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              Strictly tests all 6 core UPSC subjects studied across Levels {dayNumber - 6}–{dayNumber - 1}.
              Marking scheme: <strong>+1.0</strong> per correct answer, <strong>−0.33</strong>{' '}
              penalty per wrong answer, <strong>0</strong> for unattempted. Score{' '}
              <strong>≥ 65% (162.5 / 250)</strong> to unlock Level {dayNumber + 1} in proctored
              fullscreen mode.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLaunch}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-[#1E293B] active:scale-[0.99] sm:w-auto dark:bg-[#B45309] dark:hover:bg-amber-700"
          >
            <Play className="h-4 w-4 shrink-0 text-amber-400 dark:text-white" />
            <span className="break-words">Launch Level {dayNumber} Weekly Mega Challenge (250 Questions • 2 Hours)</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <FullScreenCbtExam
      examTitle={`Level ${dayNumber} Weekly Mega Challenge`}
      infoTooltip={`Level ${dayNumber} Boss Challenge (${questions.length} MCQs • 120 Mins) covering strictly Levels ${dayNumber - 6}–${dayNumber - 1}. Marking: +1.0 Correct, −0.33 Wrong, 0 Unattempted. Score ≥ 162.5 / 250 (65%) to unlock Level ${dayNumber + 1}.`}
      aspirantRollId={aspirantRollId}
      studentName={studentName}
      studentPhotoUrl={studentPhotoUrl}
      attemptNumber={attemptsCount}
      questions={questions}
      subjectTabs={SUBJECT_TABS}
      allTabLabel={`All ${questions.length}`}
      secondsLeft={secondsLeft}
      answers={answers}
      markedForReview={markedForReview}
      scorecard={scorecard}
      dayNumber={dayNumber}
      canProceedNextDay={unlockedUpToDay > dayNumber || Boolean(scorecard?.passed)}
      isMegaExam
      streakCount={streakCount}
      darkMode={darkMode}
      onSelectAnswer={(idx, optIdx) => {
        if (!scorecard) {
          setAnswers((prev) => ({ ...prev, [idx]: optIdx }));
        }
      }}
      onToggleReview={(idx) =>
        setMarkedForReview((prev) => ({ ...prev, [idx]: !prev[idx] }))
      }
      onSubmitExam={handleSubmit}
      onRetakeExam={handleLaunch}
      onBackToWorkspace={() => {
        exitBrowserFullscreen();
        setLaunched(false);
      }}
      onAdvanceToNextDay={() => {
        exitBrowserFullscreen();
        setLaunched(false);
        (onProceedToNextLevel ?? onAdvanceToDay)(dayNumber + 1);
      }}
      onProceedToNextLevel={(nextLevel) => {
        exitBrowserFullscreen();
        setLaunched(false);
        (onProceedToNextLevel ?? onAdvanceToDay)(nextLevel);
      }}
    />
  );
}
