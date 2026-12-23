import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, CheckCircle2, ChevronDown, ChevronUp, Eye, Filter, Play, ShieldCheck, Trophy } from 'lucide-react';
import { buildAssessmentQuestions } from '../data/quizzes/questionSelector';
import { getLevelExamSpec } from '../data/rankSystem';
import { MalpracticeLogEntry, QuizQuestion, RotationSubjectUnit } from '../types/curriculum';
import {
  classifyQuestionServiceTags,
  getServiceFilterCounts,
  TARGET_SERVICE_FILTERS,
  TargetServiceFilter,
} from '../utils/questionServiceFilter';
import { recordStudyActivity } from '../utils/studyStreak';
import { evaluateDayQuiz, normalizeScoreOutOf30, PASS_THRESHOLD_PERCENT } from '../utils/unlockGate';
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
  const examSpec = useMemo(
    () => getLevelExamSpec(dayNumber, masterLevel),
    [dayNumber, masterLevel]
  );

  const examQuestions = useMemo(
    () => buildAssessmentQuestions(examSpec, dailyQuestions),
    [examSpec, dailyQuestions]
  );

  const [launched, setLaunched] = useState(false);
  const [launchingCurtain, setLaunchingCurtain] = useState(false);
  const launchTimerRef = useRef<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(examSpec.durationSeconds);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<number, boolean>>({});
  const [scorecard, setScorecard] = useState<CbtScorecardData | null>(null);
  const [serviceFilter, setServiceFilter] = useState<TargetServiceFilter>('All');
  const [showFilteredPreview, setShowFilteredPreview] = useState(false);

  const serviceCounts = useMemo(() => getServiceFilterCounts(examQuestions), [examQuestions]);
  const filteredPracticeQuestions = useMemo(
    () =>
      serviceFilter === 'All'
        ? examQuestions
        : examQuestions.filter((q) => classifyQuestionServiceTags(q).includes(serviceFilter)),
    [examQuestions, serviceFilter],
  );

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;

  useEffect(() => {
    setSecondsLeft(examSpec.durationSeconds);
  }, [examSpec.durationSeconds]);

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

  const subjectNames = useMemo(() => {
    if (examSpec.kind === 'DAILY_30Q') {
      const names = rotationSubjects.map((u) => u.subject);
      if (names.length > 0) return names;
    }
    return Array.from(
      new Set(
        examQuestions
          .map((q) => q.subjectCategory)
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
      )
    );
  }, [examSpec.kind, rotationSubjects, examQuestions]);

  const requiredMarksDisplay = examSpec.negativeMarking
    ? `${Number(((examQuestions.length * PASS_THRESHOLD_PERCENT) / 100).toFixed(1))}/${examQuestions.length}`
    : `${Math.ceil((examQuestions.length * PASS_THRESHOLD_PERCENT) / 100)}/${examQuestions.length}`;

  const durationMins = Math.round(examSpec.durationSeconds / 60);

  const submitEvaluation = useCallback(
    (proctoring?: ProctoringTelemetry) => {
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
        setScorecard({
          passed: masterPassed,
          terminatedByMalpractice,
          warningCount: proctoring?.warningCount ?? 0,
          malpracticeLogs: proctoring?.malpracticeLogs ?? [],
          scoreDisplay: `${netScore}/${totalQ}`,
          scoreNumerator: netScore,
          scoreDenominator: totalQ,
          scorePercent: roundedPercent,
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
          roundedPercent,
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
        scorePercent: evaluation.scorePercent,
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

  useEffect(() => {
    if (launched && !scorecard && secondsLeft === 0) {
      submitEvaluation();
    }
  }, [launched, scorecard, secondsLeft, submitEvaluation]);

  const handleLaunch = useCallback(() => {
    enterBrowserFullscreen();
    setAnswers({});
    setMarkedForReview({});
    setScorecard(null);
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
        className="anim-backdrop-in fixed inset-0 z-[9999] flex items-center justify-center bg-[#090A0E]/95 p-4 text-[#F5F2EB] backdrop-blur-md"
      >
        <div className="anim-modal-in relative flex w-full max-w-md flex-col items-center rounded-2xl border border-[#C9A962]/45 bg-[#0D1017] px-6 py-8 text-center shadow-2xl">
          <div className="relative flex h-16 w-16 items-center justify-center">
            <span
              aria-hidden="true"
              className="anim-launch-ring absolute inset-0 rounded-full border border-[#C9A962]/70"
            />
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A962]/60 bg-[#090A0E] text-[#C9A962]">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 font-mono-code text-[10px] font-bold uppercase tracking-[0.2em] text-[#C9A962]">
            {examSpec.rankTier.shortLabel} · {examQuestions.length}Q · ≥{PASS_THRESHOLD_PERCENT}% GATE
          </p>
          <h3 className="font-editorial mt-2 text-lg font-bold text-white sm:text-xl">
            Preparing {masterLevel ? `Master ${masterLevel}` : `Level ${dayNumber}`} Proctored CBT Session…
          </h3>
          <p className="mt-1.5 font-mono-code text-[11px] text-slate-400">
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
        className={`rounded-xl border border-l-4 ${rank.panelBorderClass} p-5 sm:p-6 ${
          darkMode
            ? 'border-slate-700 bg-slate-900'
            : 'border-slate-200 bg-white shadow-xs'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono-code text-[11px] font-extrabold ${
                  darkMode ? rank.darkBadgeClass : rank.badgeClass
                }`}
              >
                {rank.id === 'master' || isBossOrMaster ? (
                  <Trophy className="h-3.5 w-3.5" />
                ) : (
                  <Award className="h-3.5 w-3.5" />
                )}
                <span>{rank.name.toUpperCase()}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-2.5 py-1 font-mono-code text-[11px] font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {examSpec.examTypeLabel.toUpperCase()} • ≥{PASS_THRESHOLD_PERCENT}% ({requiredMarksDisplay})
                </span>
              </span>

              {alreadyCompleted && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono-code text-[11px] font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  CLEARED ★ (BEST: {bestScorePercent}%)
                </span>
              )}
            </div>

            <h3 className="font-editorial mt-2.5 text-xl font-bold text-[#0F172A] dark:text-white sm:text-2xl">
              {examSpec.title} ({durationMins} Mins)
            </h3>

            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              <strong>Topic Scope:</strong> {examSpec.topicScopeSummary}{' '}
              {examSpec.kind === 'DAILY_30Q' && subjectNames.length > 0 && (
                <>
                  ({subjectNames.map((s, idx) => `10 Qs ${s}${idx < subjectNames.length - 1 ? ' + ' : ''}`).join('')})
                </>
              )}
            </p>

            {/* Step 3: Non-Blocking PYQ & Target-Service Practice Filter */}
            <div
              className={`mt-4 rounded-xl border p-3.5 ${
                darkMode ? 'border-[#23262E] bg-[#090A0E]' : 'border-slate-200 bg-slate-50/90'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Filter className="h-3.5 w-3.5 text-[#B45309] dark:text-[#C9A962]" />
                  <span className="font-mono-code text-[10px] font-bold uppercase tracking-[0.12em] text-[#0F172A] dark:text-[#C9A962]">
                    Target-Service Practice Lens · {filteredPracticeQuestions.length} Matching Qs
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFilteredPreview((v) => !v)}
                  className="btn-luxury inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#C9A962]/50 bg-[#090A0E] px-2.5 py-1 text-[11px] font-semibold text-[#C9A962] hover:bg-[#141720]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{showFilteredPreview ? 'Hide Sample Qs' : 'Inspect Sample Qs'}</span>
                  {showFilteredPreview ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {TARGET_SERVICE_FILTERS.map((filter) => {
                  const active = serviceFilter === filter;
                  const count = serviceCounts[filter] ?? 0;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => {
                        setServiceFilter(filter);
                        setShowFilteredPreview(true);
                      }}
                      className={`btn-luxury inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                        active
                          ? 'border-[#C9A962] bg-[#C9A962] text-[#090A0E]'
                          : darkMode
                            ? 'border-[#23262E] bg-[#141720] text-slate-200 hover:border-[#C9A962]/50'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-[#0F172A]'
                      }`}
                    >
                      <span>{filter}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono-code text-[10px] ${
                          active
                            ? 'bg-[#090A0E]/15 text-[#090A0E]'
                            : darkMode
                              ? 'bg-[#090A0E] text-[#C9A962]'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-400">
                Non-blocking review filter only: launching the proctored gate tests all{' '}
                <strong>{examQuestions.length}</strong> official questions with ≥{PASS_THRESHOLD_PERCENT}% unlock gating.
              </p>

              {showFilteredPreview && (
                <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-3 dark:border-[#23262E]">
                  {filteredPracticeQuestions.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No items in this level match "{serviceFilter}". Switch back to All or another track above.
                    </p>
                  ) : (
                    filteredPracticeQuestions.slice(0, 4).map((q, idx) => (
                      <div
                        key={q.id}
                        className={`rounded-lg border p-3 text-xs ${
                          darkMode ? 'border-[#23262E] bg-[#111319] text-slate-200' : 'border-slate-200 bg-white text-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
                            Preview {idx + 1} · {q.subjectCategory || 'General Studies'} · {q.conceptTag}
                          </span>
                          <span className="font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                            {classifyQuestionServiceTags(q).filter((t) => t !== 'All').join(' · ')}
                          </span>
                        </div>
                        <p className="mt-1.5 font-semibold leading-relaxed">{q.question}</p>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-emerald-700 dark:text-emerald-300">
                          <strong>Answer:</strong> {q.options[q.correctIndex]} — {q.explanation}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLaunch}
            className="btn-luxury btn-gold-sweep btn-icon-nudge inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 py-3 text-center text-sm font-bold text-white shadow-xs hover:bg-[#1E293B] sm:w-auto dark:bg-[#B45309] dark:hover:bg-amber-700"
          >
            <Play className="h-4 w-4 shrink-0 text-amber-400 dark:text-white" />
            <span>
              Launch Proctored CBT Exam <span className="btn-arrow inline-block">→</span>
            </span>
          </button>
        </div>
      </section>
    );
  }

  const canAdvance =
    examSpec.kind === 'MASTER_EXAM' && examSpec.masterLevel
      ? unlockedMasterLevel > examSpec.masterLevel || Boolean(scorecard?.passed)
      : unlockedUpToDay > dayNumber || Boolean(scorecard?.passed);

  return (
    <FullScreenCbtExam
      examTitle={examSpec.title}
      infoTooltip={`${examSpec.rankTier.name} • ${examSpec.examTypeLabel} (${examQuestions.length} MCQs • ${durationMins} Mins). ${examSpec.topicScopeSummary} Score ≥ ${PASS_THRESHOLD_PERCENT}% (${requiredMarksDisplay}) to pass.`}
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
