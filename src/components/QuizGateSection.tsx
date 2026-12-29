import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, CheckCircle2, Play, ShieldCheck, Trophy } from 'lucide-react';
import { buildAssessmentQuestions } from '../data/quizzes/questionSelector';
import { getLevelExamSpec } from '../data/rankSystem';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { MalpracticeLogEntry, QuizQuestion, RotationSubjectUnit } from '../types/curriculum';
import { recordStudyActivity } from '../utils/studyStreak';
import { evaluateDayQuiz, normalizeScoreOutOf30, PASS_THRESHOLD_PERCENT } from '../utils/unlockGate';
import {
  clearLevelCbtDraft,
  loadLevelCbtDraft,
  saveLevelCbtDraft,
} from '../utils/sessionResumeStore';
import {
  CbtScorecardData,
  enterBrowserFullscreen,
  exitBrowserFullscreen,
  FullScreenCbtExam,
  ProctoringTelemetry,
} from './FullScreenCbtExam';

interface QuizGateSectionProps {
  dayNumber: number;
  masterLevel?: number | null;
  uid?: string | null;
  aspirantRollId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  attemptsCount: number;
  questions: QuizQuestion[];
  rotationSubjects: RotationSubjectUnit[];
  unlockedUpToDay: number;
  unlockedMasterLevel?: number;
  bestScorePercent: number;
  alreadyCompleted: boolean;
  onQuizEvaluated: (
    scorePercent: number,
    passed: boolean,
    nextUnlockedDay: number,
    weakConcepts: string[],
    details: {
      scoreOutOf30: number;
      correctCount?: number;
      totalQuestions?: number;
      exactPercent?: number;
      subjectScores: Array<{ subject: string; correct: number; total: number }>;
      timeTakenSec: number;
      warningCount?: number;
      malpracticeLogs?: MalpracticeLogEntry[];
      terminatedByMalpractice?: boolean;
    }
  ) => void;
  onMasterEvaluated?: (
    masterLevel: number,
    scorePercent: number,
    passed: boolean,
    terminatedByMalpractice?: boolean,
    exactPercent?: number
  ) => void;
  onAdvanceToDay: (day: number) => void;
  onProceedToNextLevel?: (nextLevel: number) => void;
  onExamOpenChange?: (open: boolean) => void;
  launchSignal?: number;
  streakCount?: number;
  darkMode: boolean;
}

function formatCompactSubjectLabel(raw: string): string {
  switch (raw) {
    case 'Indian Polity':
    case 'Indian Polity & Constitution':
      return 'Polity';
    case 'History & Culture':
    case 'History, Heritage & Culture':
      return 'History';
    case 'Geography':
    case 'Physical & Indian Geography':
      return 'Geography';
    case 'Indian Economy':
    case 'Indian Economy & Fiscal Policy':
      return 'Economy';
    case 'Environment & Ecology':
    case 'Environment, Ecology & Climate':
      return 'Environment';
    case 'Science, IR & Ethics':
    case 'Science, IR & Administrative Ethics':
      return 'Sci, IR & Ethics';
    default:
      return raw;
  }
}

export function QuizGateSection({
  dayNumber,
  masterLevel = null,
  uid = null,
  aspirantRollId,
  studentName,
  studentPhotoUrl,
  attemptsCount,
  questions: dailyQuestions,
  rotationSubjects,
  unlockedUpToDay,
  unlockedMasterLevel = 0,
  bestScorePercent,
  alreadyCompleted,
  onQuizEvaluated,
  onMasterEvaluated,
  onAdvanceToDay,
  onProceedToNextLevel,
  onExamOpenChange,
  launchSignal,
  streakCount = 1,
  darkMode,
}: QuizGateSectionProps) {
  const partnerActive = useSpecialPartnerMode();
  const examSpec = useMemo(
    () => getLevelExamSpec(dayNumber, masterLevel),
    [dayNumber, masterLevel]
  );

  const examQuestions = useMemo(
    () => buildAssessmentQuestions(examSpec, dailyQuestions),
    [examSpec, dailyQuestions]
  );

  const draftScope = uid || aspirantRollId || 'local';
  const initialDraft = useMemo(
    () => loadLevelCbtDraft(draftScope, dayNumber, masterLevel),
    [draftScope, dayNumber, masterLevel],
  );

  const [launched, setLaunched] = useState(() => Boolean(initialDraft?.launched));
  const [launchingCurtain, setLaunchingCurtain] = useState(false);
  const launchTimerRef = useRef<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    initialDraft?.secondsLeft && initialDraft.secondsLeft > 0
      ? initialDraft.secondsLeft
      : examSpec.durationSeconds,
  );
  const [answers, setAnswers] = useState<Record<number, number>>(
    () => initialDraft?.answers ?? {},
  );
  const [markedForReview, setMarkedForReview] = useState<Record<number, boolean>>(
    () => initialDraft?.markedForReview ?? {},
  );
  const [scorecard, setScorecard] = useState<CbtScorecardData | null>(null);
  const [restoredNotice, setRestoredNotice] = useState<string | null>(() =>
    initialDraft?.launched ? `Session restored from Question ${initialDraft.currentIdx + 1}` : null,
  );
  const navStateRef = useRef<{
    currentIdx: number;
    activeSubjectTab: string;
    visitedQuestions: Record<number, boolean>;
  }>({
    currentIdx: initialDraft?.currentIdx ?? 0,
    activeSubjectTab: initialDraft?.activeSubjectTab ?? 'ALL',
    visitedQuestions: initialDraft?.visitedQuestions ?? { 0: true },
  });

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const markedRef = useRef(markedForReview);
  markedRef.current = markedForReview;

  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;

  // Restore saved quiz draft when switching back to a level with an in-progress draft
  useEffect(() => {
    const draft = loadLevelCbtDraft(draftScope, dayNumber, masterLevel);
    if (draft?.launched) {
      navStateRef.current = {
        currentIdx: draft.currentIdx,
        activeSubjectTab: draft.activeSubjectTab || 'ALL',
        visitedQuestions: draft.visitedQuestions ?? { 0: true },
      };
      setAnswers(draft.answers ?? {});
      setMarkedForReview(draft.markedForReview ?? {});
      setSecondsLeft(draft.secondsLeft > 0 ? draft.secondsLeft : examSpec.durationSeconds);
      setScorecard(null);
      setRestoredNotice(`Session restored from Question ${draft.currentIdx + 1}`);
      setLaunched(true);
    } else {
      navStateRef.current = {
        currentIdx: 0,
        activeSubjectTab: 'ALL',
        visitedQuestions: { 0: true },
      };
      setAnswers({});
      setMarkedForReview({});
      setSecondsLeft(examSpec.durationSeconds);
      setScorecard(null);
      setRestoredNotice(null);
      setLaunched(false);
    }
  }, [draftScope, dayNumber, masterLevel, examSpec.durationSeconds]);

  // Persist immediately on answers or mark-for-review change while exam is live
  useEffect(() => {
    if (!launched || scorecard) return;
    saveLevelCbtDraft(draftScope, {
      dayNumber,
      masterLevel,
      launched: true,
      currentIdx: navStateRef.current.currentIdx,
      activeSubjectTab: navStateRef.current.activeSubjectTab,
      visitedQuestions: navStateRef.current.visitedQuestions,
      answers,
      markedForReview,
      secondsLeft: secondsLeftRef.current,
    });
  }, [launched, scorecard, draftScope, dayNumber, masterLevel, answers, markedForReview]);

  // Debounced ~1s timer persistence
  useEffect(() => {
    if (!launched || scorecard) return;
    const t = window.setTimeout(() => {
      saveLevelCbtDraft(draftScope, {
        dayNumber,
        masterLevel,
        launched: true,
        currentIdx: navStateRef.current.currentIdx,
        activeSubjectTab: navStateRef.current.activeSubjectTab,
        visitedQuestions: navStateRef.current.visitedQuestions,
        answers: answersRef.current,
        markedForReview: markedRef.current,
        secondsLeft,
      });
    }, 950);
    return () => window.clearTimeout(t);
  }, [launched, scorecard, draftScope, dayNumber, masterLevel, secondsLeft]);

  useEffect(() => {
    if (!restoredNotice) return;
    const t = window.setTimeout(() => setRestoredNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [restoredNotice]);

  useEffect(() => {
    onExamOpenChange?.(launched);
  }, [launched, onExamOpenChange]);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
      }
      onExamOpenChange?.(false);
    };
  }, [onExamOpenChange]);

  const subjectBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of examQuestions) {
      const cat = q.subjectCategory ?? 'General Studies';
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }

    const orderedKeys: string[] = [];
    if (examSpec.kind === 'DAILY_30Q') {
      for (const u of rotationSubjects) {
        if (counts.has(u.subject) && !orderedKeys.includes(u.subject)) {
          orderedKeys.push(u.subject);
        }
      }
    }
    for (const key of counts.keys()) {
      if (!orderedKeys.includes(key)) {
        orderedKeys.push(key);
      }
    }

    return orderedKeys.map((subject) => ({
      subject,
      shortLabel: formatCompactSubjectLabel(subject),
      count: counts.get(subject) ?? 0,
    }));
  }, [examSpec.kind, rotationSubjects, examQuestions]);

  const subjectNames = useMemo(
    () => subjectBreakdown.map((item) => item.subject),
    [subjectBreakdown],
  );

  const gateHeadline = useMemo(() => {
    switch (examSpec.kind) {
      case 'DAILY_30Q':
        return `Level ${dayNumber} Prelims Gate`;
      case 'RECAP_10_50Q':
        return `Level ${dayNumber} · 10-Level Cumulative Recap`;
      case 'RECAP_50_100Q':
        return `Level ${dayNumber} · 50-Level Grand Recap`;
      case 'TIER_PRELIMS_250Q':
        return `Level ${dayNumber} · ${examSpec.rankTier.name} Graduation Mock`;
      case 'MASTER_EXAM':
        return examSpec.title.replace(/\s*\([^)]*MCQs?[^)]*\)/gi, '').trim();
    }
  }, [dayNumber, examSpec]);

  const requiredMarksDisplay = examSpec.negativeMarking
    ? `${Number(((examQuestions.length * PASS_THRESHOLD_PERCENT) / 100).toFixed(1))}/${examQuestions.length}`
    : `${Math.ceil((examQuestions.length * PASS_THRESHOLD_PERCENT) / 100)}/${examQuestions.length}`;

  const durationMins = Math.round(examSpec.durationSeconds / 60);

  const submitEvaluation = useCallback(
    (proctoring?: ProctoringTelemetry) => {
      clearLevelCbtDraft(draftScope, dayNumber, masterLevel);
      setRestoredNotice(null);
      const currentAnswers = answersRef.current;
      let correctCount = 0;
      let wrongCount = 0;
      let unattemptedCount = 0;
      const weakConcepts: string[] = [];
      const subjMap = new Map<
        string,
        { correct: number; wrong: number; unattempted: number; total: number }
      >();

      examQuestions.forEach((q, idx) => {
        const cat = q.subjectCategory ?? 'General Studies';
        if (!subjMap.has(cat)) {
          subjMap.set(cat, { correct: 0, wrong: 0, unattempted: 0, total: 0 });
        }
        const bucket = subjMap.get(cat)!;
        bucket.total += 1;

        const chosen = currentAnswers[idx];
        if (chosen === undefined) {
          unattemptedCount += 1;
          bucket.unattempted += 1;
          weakConcepts.push(q.conceptTag);
        } else if (chosen === q.correctIndex) {
          correctCount += 1;
          bucket.correct += 1;
        } else {
          wrongCount += 1;
          bucket.wrong += 1;
          weakConcepts.push(q.conceptTag);
        }
      });

      const totalQ = Math.max(1, examQuestions.length);
      const netScore = examSpec.negativeMarking
        ? Math.max(0, Number((correctCount - wrongCount * 0.33).toFixed(2)))
        : correctCount;

      const exactPercent = (netScore / totalQ) * 100;
      const roundedPercent = Math.round(exactPercent);
      const terminatedByMalpractice = Boolean(proctoring?.terminatedByMalpractice);

      const subjectScores = Array.from(subjMap.entries()).map(([subject, stats]) => ({
        subject,
        correct: stats.correct,
        wrong: stats.wrong,
        unattempted: stats.unattempted,
        total: stats.total,
        ...(examSpec.negativeMarking
          ? {
              netMarks: Math.max(
                0,
                Number((stats.correct - stats.wrong * 0.33).toFixed(2))
              ),
            }
          : {}),
      }));

      const elapsed = Math.max(1, examSpec.durationSeconds - secondsLeftRef.current);

      const attemptedDateLabel = new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date());

      recordStudyActivity(uid || aspirantRollId, 'quiz');

      if (examSpec.kind === 'MASTER_EXAM' && examSpec.masterLevel) {
        const masterPassed = !terminatedByMalpractice && exactPercent >= PASS_THRESHOLD_PERCENT;
        const displayMasterPercent = masterPassed
          ? roundedPercent
          : Math.min(PASS_THRESHOLD_PERCENT - 1, Math.floor(exactPercent));
        setScorecard({
          passed: masterPassed,
          terminatedByMalpractice,
          warningCount: proctoring?.warningCount ?? 0,
          malpracticeLogs: proctoring?.malpracticeLogs ?? [],
          scoreDisplay: `${netScore}/${totalQ}`,
          scoreNumerator: netScore,
          scoreDenominator: totalQ,
          scorePercent: displayMasterPercent,
          passingScoreDisplay: requiredMarksDisplay,
          attemptedDateLabel,
          timeTakenSec: elapsed,
          subjectScores,
          weakConcepts: Array.from(new Set(weakConcepts)),
          correctCount,
          wrongCount,
          unattemptedCount,
        });

        onMasterEvaluated?.(
          examSpec.masterLevel,
          displayMasterPercent,
          masterPassed,
          terminatedByMalpractice,
          exactPercent
        );
        return;
      }

      const evaluation = evaluateDayQuiz(
        dayNumber,
        examSpec.negativeMarking ? netScore : correctCount,
        totalQ,
        unlockedUpToDay,
        weakConcepts
      );

      const effectivePassed = !terminatedByMalpractice && evaluation.passed;
      const effectiveNextUnlockedDay = terminatedByMalpractice
        ? unlockedUpToDay
        : evaluation.nextUnlockedDay;

      setScorecard({
        passed: effectivePassed,
        terminatedByMalpractice,
        warningCount: proctoring?.warningCount ?? 0,
        malpracticeLogs: proctoring?.malpracticeLogs ?? [],
        scoreDisplay: examSpec.negativeMarking ? `${netScore}/${totalQ}` : `${correctCount}/${totalQ}`,
        scoreNumerator: examSpec.negativeMarking ? netScore : correctCount,
        scoreDenominator: totalQ,
        scorePercent: effectivePassed
          ? evaluation.scorePercent
          : Math.min(PASS_THRESHOLD_PERCENT - 1, Math.floor(evaluation.exactPercent)),
        passingScoreDisplay: requiredMarksDisplay,
        attemptedDateLabel,
        timeTakenSec: elapsed,
        subjectScores,
        weakConcepts: evaluation.weakConcepts,
        correctCount,
        wrongCount,
        unattemptedCount,
      });

      onQuizEvaluated(
        evaluation.scorePercent,
        effectivePassed,
        effectiveNextUnlockedDay,
        evaluation.weakConcepts,
        {
          scoreOutOf30: normalizeScoreOutOf30(
            examSpec.negativeMarking ? netScore : correctCount,
            totalQ,
          ),
          correctCount,
          totalQuestions: totalQ,
          exactPercent: evaluation.exactPercent,
          subjectScores: subjectScores.map(({ subject, correct, total }) => ({
            subject,
            correct,
            total,
          })),
          timeTakenSec: elapsed,
          warningCount: proctoring?.warningCount ?? 0,
          malpracticeLogs: proctoring?.malpracticeLogs ?? [],
          terminatedByMalpractice,
        }
      );
    },
    [
      dayNumber,
      examQuestions,
      examSpec,
      requiredMarksDisplay,
      unlockedUpToDay,
      uid,
      aspirantRollId,
      onQuizEvaluated,
      onMasterEvaluated,
    ]
  );

  // Strict countdown timer with auto-submit at 00:00
  useEffect(() => {
    if (!launched || scorecard) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [launched, scorecard]);

  // Note: Timeout submission at 00:00 is triggered cleanly inside FullScreenCbtExam so proctoring telemetry is always preserved.

  const handleLaunch = useCallback(() => {
    enterBrowserFullscreen();
    clearLevelCbtDraft(draftScope, dayNumber, masterLevel);
    navStateRef.current = { currentIdx: 0, activeSubjectTab: 'ALL', visitedQuestions: { 0: true } };
    setAnswers({});
    setMarkedForReview({});
    setScorecard(null);
    setRestoredNotice(null);
    setSecondsLeft(examSpec.durationSeconds);

    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setLaunchingCurtain(false);
      setLaunched(true);
      return;
    }

    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
    }
    setLaunchingCurtain(true);
    launchTimerRef.current = window.setTimeout(() => {
      launchTimerRef.current = null;
      setLaunchingCurtain(false);
      setLaunched(true);
    }, 500);
  }, [examSpec.durationSeconds]);

  const lastLaunchSignalRef = useRef(launchSignal ?? 0);
  useEffect(() => {
    if (launchSignal && launchSignal > lastLaunchSignalRef.current) {
      lastLaunchSignalRef.current = launchSignal;
      handleLaunch();
    }
  }, [launchSignal, handleLaunch]);

  if (launchingCurtain) {
    const curtain = (
      <div
        role="status"
        aria-live="polite"
        className={`${
          darkMode ? 'dark ' : ''
        }animate-backdrop-enter fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md`}
      >
        <div className="animate-modal-enter relative flex w-full max-w-md flex-col items-center overflow-hidden rounded-2xl border border-slate-200/80 bg-white px-6 py-8 text-center shadow-2xl dark:border-slate-800 dark:bg-slate-900">
          <div className="absolute inset-x-0 top-0 h-1 bg-indigo-600 dark:bg-indigo-500" />
          <div className="relative flex h-16 w-16 items-center justify-center">
            <span
              aria-hidden="true"
              className="anim-launch-ring absolute inset-0 rounded-full border border-indigo-400/60"
            />
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-400">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {examSpec.rankTier.name} · {examQuestions.length} Questions · Pass {PASS_THRESHOLD_PERCENT}%
          </p>
          <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
            Preparing {masterLevel ? `Master Level ${masterLevel}` : `Level ${dayNumber}`} Exam…
          </h3>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {durationMins} Mins · Locking Question Bank &amp; 3-Strike Proctoring
          </p>
        </div>
      </div>
    );
    return typeof document !== 'undefined' ? createPortal(curtain, document.body) : curtain;
  }

  if (!launched) {
    const rank = examSpec.rankTier;
    const isBossOrMaster = examSpec.kind !== 'DAILY_30Q';

    return (
      <section
        className={`flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-4 md:p-5 border border-t-4 shadow-xs ${
          partnerActive
            ? 'partner-glass-card rounded-3xl bg-white dark:bg-zinc-950/90 border-rose-200/80 dark:border-rose-500/25 border-t-[#ff4d8d]'
            : 'rounded-2xl bg-white dark:bg-zinc-900 border-slate-200 dark:border-white/10 border-t-indigo-600'
        }`}
      >
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                partnerActive
                  ? 'border-rose-300/60 bg-rose-50 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200'
                  : 'border-indigo-200/70 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
              }`}
            >
              {rank.id === 'master' || isBossOrMaster ? (
                <Trophy className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Award className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{rank.name}</span>
            </span>

            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
              {examQuestions.length} Questions · {durationMins} Mins
              {examSpec.negativeMarking ? ' · −0.33 Negative' : ''}
            </span>

            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>
                Pass: {PASS_THRESHOLD_PERCENT}% ({requiredMarksDisplay})
              </span>
            </span>

            {alreadyCompleted && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Cleared · Best {bestScorePercent}%</span>
              </span>
            )}
          </div>

          <h3 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
            {gateHeadline}
          </h3>

          {subjectBreakdown.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {subjectBreakdown.map((item) => (
                <span
                  key={item.subject}
                  className="inline-flex items-center rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-200"
                >
                  {item.shortLabel} · {item.count}Q
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLaunch}
          className={`btn-primary-lift btn-press relative inline-flex min-h-[48px] w-full md:w-auto md:shrink-0 items-center justify-center gap-2 overflow-hidden px-5 py-3 text-sm font-semibold text-white shadow-sm ${
            partnerActive
              ? 'partner-hero-cta rounded-full'
              : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
          }`}
        >
          {partnerActive && (
            <span
              aria-hidden="true"
              className="special-coupon-shimmer pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/25 to-transparent"
            />
          )}
          <Play className="relative z-10 h-4 w-4 shrink-0 fill-current" />
          <span className="relative z-10">Start Prelims Gate →</span>
        </button>
      </section>
    );
  }

  const canAdvance =
    examSpec.kind === 'MASTER_EXAM' && examSpec.masterLevel
      ? unlockedMasterLevel > examSpec.masterLevel || Boolean(scorecard?.passed)
      : unlockedUpToDay > dayNumber || Boolean(scorecard?.passed);

  return (
    <FullScreenCbtExam
      examTitle={gateHeadline}
      infoTooltip={`${examSpec.rankTier.name} · ${examQuestions.length} Questions · ${durationMins} Mins. ${examSpec.topicScopeSummary} Score ≥ ${PASS_THRESHOLD_PERCENT}% (${requiredMarksDisplay}) to pass.`}
      aspirantRollId={aspirantRollId}
      studentName={studentName}
      studentPhotoUrl={studentPhotoUrl}
      attemptNumber={attemptsCount}
      questions={examQuestions}
      subjectTabs={subjectNames}
      allTabLabel={`All ${examQuestions.length}`}
      secondsLeft={secondsLeft}
      answers={answers}
      markedForReview={markedForReview}
      scorecard={scorecard}
      dayNumber={dayNumber}
      canProceedNextDay={canAdvance}
      isMegaExam={examSpec.negativeMarking}
      masterLevel={masterLevel}
      rankBadgeLabel={`${examSpec.rankTier.shortLabel} RANK`}
      examTypeLabel={examSpec.examTypeLabel}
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
      onSubmitExam={submitEvaluation}
      onRetakeExam={handleLaunch}
      initialQuestionIndex={navStateRef.current.currentIdx}
      initialSubjectTab={navStateRef.current.activeSubjectTab}
      initialVisitedQuestions={navStateRef.current.visitedQuestions}
      restoredNotice={restoredNotice}
      onNavigationStateChange={(nav) => {
        navStateRef.current = nav;
        if (!scorecard) {
          saveLevelCbtDraft(draftScope, {
            dayNumber,
            masterLevel,
            launched: true,
            currentIdx: nav.currentIdx,
            activeSubjectTab: nav.activeSubjectTab,
            visitedQuestions: nav.visitedQuestions,
            answers: answersRef.current,
            markedForReview: markedRef.current,
            secondsLeft: secondsLeftRef.current,
          });
        }
      }}
      onBackToWorkspace={() => {
        clearLevelCbtDraft(draftScope, dayNumber, masterLevel);
        exitBrowserFullscreen();
        setLaunched(false);
      }}
      onAdvanceToNextDay={() => {
        clearLevelCbtDraft(draftScope, dayNumber, masterLevel);
        exitBrowserFullscreen();
        setLaunched(false);
        (onProceedToNextLevel ?? onAdvanceToDay)(dayNumber + 1);
      }}
      onProceedToNextLevel={(nextLevel) => {
        clearLevelCbtDraft(draftScope, dayNumber, masterLevel);
        exitBrowserFullscreen();
        setLaunched(false);
        (onProceedToNextLevel ?? onAdvanceToDay)(nextLevel);
      }}
    />
  );
}
