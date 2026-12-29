import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Flag,
  Heart,
  LayoutGrid,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { buildFullLength100QPrelimsMock } from '../data/quizzes/questionSelector';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { enterBrowserFullscreen, exitBrowserFullscreen } from './FullScreenCbtExam';
import { QuizQuestion } from '../types/curriculum';
import { isBookmarked, toggleBookmark } from '../utils/bookmarksStore';
import {
  getPartnerScoreBanner,
  PARTNER_ACTION_LABELS,
} from '../utils/specialMode';
import { recordStudyActivity } from '../utils/studyStreak';
import {
  clearFullMockDraft,
  loadFullMockDraft,
  saveFullMockDraft,
} from '../utils/sessionResumeStore';

interface FullMockExamModalProps {
  open: boolean;
  scope: string;
  darkMode?: boolean;
  onClose: () => void;
}

const TOTAL_SECONDS_120M = 120 * 60;
const POSITIVE_MARK = 2.0;
const NEGATIVE_PENALTY = 0.66;

function formatExamClock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface ParsedStemSegment {
  kind: 'intro' | 'statement' | 'prompt';
  label?: string;
  text: string;
}

function parseQuestionSegments(rawQuestion: string): ParsedStemSegment[] {
  const normalized = rawQuestion
    .replace(/\r\n/g, '\n')
    .replace(/(?<!\n)\s+(?=[1-6]\.\s+[A-Z("'])/g, '\n')
    .replace(
      /(?<!\n)\s+(?=(Which of the statements given above|Which of the above statements|Select the correct answer|How many of the above|Which one of the following))/gi,
      '\n',
    );

  const lines = normalized
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) {
    return [{ kind: 'intro', text: rawQuestion.trim() }];
  }

  return lines.map((line, index) => {
    const stmtMatch = line.match(
      /^(\d+\.|[ivxIVX]+\.|[a-zA-Z]\)|Statement\s+[I12]+:|Assertion\s*\(A\):|Reason\s*\(R\):)\s*(.+)$/,
    );
    if (stmtMatch) {
      return {
        kind: 'statement',
        label: stmtMatch[1],
        text: stmtMatch[2],
      };
    }

    const isClosingPrompt =
      index === lines.length - 1 &&
      /^(Which of|Select the|How many|With reference to the above|In the context of the above)/i.test(
        line,
      );
    if (isClosingPrompt) {
      return { kind: 'prompt', text: line };
    }

    return { kind: 'intro', text: line };
  });
}

export function FullMockExamModal({
  open,
  scope,
  darkMode = false,
  onClose,
}: FullMockExamModalProps) {
  const partnerActive = useSpecialPartnerMode();
  const initialDraft = useMemo(() => (open ? loadFullMockDraft(scope) : null), [open, scope]);
  const [attemptSeed, setAttemptSeed] = useState(() => initialDraft?.attemptSeed ?? 0);
  const questions = useMemo<QuizQuestion[]>(
    () => buildFullLength100QPrelimsMock(attemptSeed),
    [attemptSeed],
  );

  const [currentIdx, setCurrentIdx] = useState(() =>
    initialDraft ? Math.max(0, Math.min(99, initialDraft.currentIdx)) : 0,
  );
  const [answers, setAnswers] = useState<Record<number, number>>(
    () => initialDraft?.answers ?? {},
  );
  const [marked, setMarked] = useState<Record<number, boolean>>(
    () => initialDraft?.marked ?? {},
  );
  const [secondsLeft, setSecondsLeft] = useState(() =>
    initialDraft?.secondsLeft && initialDraft.secondsLeft > 0
      ? initialDraft.secondsLeft
      : TOTAL_SECONDS_120M,
  );
  const [isPaused, setIsPaused] = useState(() => Boolean(initialDraft?.isPaused));
  const [submitted, setSubmitted] = useState(false);
  const [showReviewAnswers, setShowReviewAnswers] = useState(false);
  const [savedMcqTick, setSavedMcqTick] = useState(0);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [terminatedByMalpractice, setTerminatedByMalpractice] = useState(false);
  const [blockingViolation, setBlockingViolation] = useState<{
    count: number;
    type: string;
    message: string;
  } | null>(null);
  const [restoredNotice, setRestoredNotice] = useState<string | null>(() =>
    initialDraft ? `Session restored from Question ${initialDraft.currentIdx + 1}` : null,
  );

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;
  const warningCountRef = useRef(warningCount);
  warningCountRef.current = warningCount;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const submittedRef = useRef(submitted);
  submittedRef.current = submitted;
  const terminatedRef = useRef(false);
  const lastStrikeAtRef = useRef<Record<string, number>>({});

  const handleSubmit = useCallback(() => {
    setIsPaused(false);
    setSubmitted(true);
    setMobilePaletteOpen(false);
    setBlockingViolation(null);
    exitBrowserFullscreen();
    clearFullMockDraft(scope);
    recordStudyActivity(scope, 'quiz');
  }, [scope]);

  const handleIntentionalExit = useCallback(() => {
    setMobilePaletteOpen(false);
    setBlockingViolation(null);
    exitBrowserFullscreen();
    clearFullMockDraft(scope);
    onClose();
  }, [scope, onClose]);

  const recordMockViolation = useCallback(
    (type: string, message: string, debounceKey: string, debounceMs = 800) => {
      if (submittedRef.current || isPausedRef.current || terminatedRef.current) return;

      const now = Date.now();
      const last = lastStrikeAtRef.current[debounceKey] ?? 0;
      if (now - last < debounceMs) return;
      lastStrikeAtRef.current[debounceKey] = now;

      const nextCount = warningCountRef.current + 1;
      warningCountRef.current = nextCount;
      setWarningCount(nextCount);

      if (nextCount > 3) {
        terminatedRef.current = true;
        setTerminatedByMalpractice(true);
        setBlockingViolation(null);
        handleSubmit();
        return;
      }

      setBlockingViolation({
        count: nextCount,
        type,
        message,
      });
    },
    [handleSubmit],
  );

  // 3-Strike Proctoring Listeners (ignored when Closed, Submitted, or Paused)
  useEffect(() => {
    if (!open || submitted || isPaused) return;

    const handleFullscreenChange = () => {
      if (submittedRef.current || isPausedRef.current || terminatedRef.current) return;
      if (!document.fullscreenElement) {
        recordMockViolation(
          'FULLSCREEN_EXIT',
          'You exited fullscreen mode during an active 100Q Prelims mock test.',
          'fullscreen',
          800,
        );
      } else {
        setBlockingViolation((prev) => (prev?.type === 'FULLSCREEN_EXIT' ? null : prev));
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        recordMockViolation(
          'TAB_SWITCH',
          'Tab switch or browser minimization detected during the mock exam.',
          'focus_loss',
          900,
        );
      }
    };

    const handleWindowBlur = () => {
      const isCompactViewport = typeof window !== 'undefined' && window.innerWidth < 1024;
      if (isCompactViewport) {
        window.setTimeout(() => {
          if (document.visibilityState === 'hidden') {
            recordMockViolation(
              'WINDOW_BLUR',
              'App switched or minimized during the mock exam.',
              'focus_loss',
              900,
            );
          }
        }, 1200);
        return;
      }

      recordMockViolation(
        'WINDOW_BLUR',
        'Window focus lost (tab switch, OS overlay, or external window detected).',
        'focus_loss',
        900,
      );
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [open, submitted, isPaused, recordMockViolation]);

  const handleResumeAfterViolation = () => {
    enterBrowserFullscreen();
    setBlockingViolation(null);
  };

  const hydratedOpenRef = useRef(open);

  // Re-hydrate from saved draft (or reset to clean attempt) whenever open transitions false -> true
  useEffect(() => {
    if (!open) {
      hydratedOpenRef.current = false;
      return;
    }
    if (hydratedOpenRef.current) return;
    const draft = loadFullMockDraft(scope);
    hydratedOpenRef.current = true;
    terminatedRef.current = false;
    warningCountRef.current = 0;
    setSubmitted(false);
    setShowReviewAnswers(false);
    setMobilePaletteOpen(false);
    setWarningCount(0);
    setTerminatedByMalpractice(false);
    setBlockingViolation(null);
    if (draft) {
      setAttemptSeed(draft.attemptSeed);
      setCurrentIdx(Math.max(0, Math.min(99, draft.currentIdx)));
      setAnswers(draft.answers ?? {});
      setMarked(draft.marked ?? {});
      setSecondsLeft(draft.secondsLeft > 0 ? draft.secondsLeft : TOTAL_SECONDS_120M);
      setIsPaused(Boolean(draft.isPaused));
      setRestoredNotice(`Session restored from Question ${(draft.currentIdx ?? 0) + 1}`);
    } else {
      setAttemptSeed(0);
      setCurrentIdx(0);
      setAnswers({});
      setMarked({});
      setSecondsLeft(TOTAL_SECONDS_120M);
      setIsPaused(false);
      setRestoredNotice(null);
    }
  }, [open, scope]);

  // Persist immediately on answer/question/mark/pause changes
  useEffect(() => {
    if (!open || submitted || !hydratedOpenRef.current) return;
    saveFullMockDraft(scope, {
      attemptSeed,
      currentIdx,
      answers,
      marked,
      secondsLeft: secondsLeftRef.current,
      isPaused,
      questionIds: [],
    });
  }, [open, submitted, scope, attemptSeed, currentIdx, answers, marked, isPaused]);

  // Debounced ~1s timer persistence while countdown runs
  useEffect(() => {
    if (!open || submitted || !hydratedOpenRef.current) return;
    const t = window.setTimeout(() => {
      saveFullMockDraft(scope, {
        attemptSeed,
        currentIdx,
        answers,
        marked,
        secondsLeft,
        isPaused,
        questionIds: [],
      });
    }, 950);
    return () => window.clearTimeout(t);
  }, [open, submitted, scope, attemptSeed, currentIdx, answers, marked, secondsLeft, isPaused]);

  // Auto-dismiss restored notice toast after 5s
  useEffect(() => {
    if (!restoredNotice) return;
    const t = window.setTimeout(() => setRestoredNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [restoredNotice]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && submitted) {
        handleIntentionalExit();
        return;
      }

      if (submitted || isPaused) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      const upper = key.toUpperCase();
      if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D') {
        const optionIndex = upper.charCodeAt(0) - 65;
        const currentQ = questions[currentIdx];
        if (currentQ && optionIndex < currentQ.options.length) {
          e.preventDefault();
          setAnswers((prev) => ({ ...prev, [currentIdx]: optionIndex }));
        }
        return;
      }

      if (key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
        return;
      }

      if (key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
        return;
      }

      if (upper === 'M') {
        e.preventDefault();
        setMarked((prev) => ({ ...prev, [currentIdx]: !prev[currentIdx] }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, submitted, isPaused, currentIdx, questions, handleIntentionalExit]);

  useEffect(() => {
    if (!open || submitted || isPaused) return;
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
  }, [open, submitted, isPaused]);

  useEffect(() => {
    if (open && !submitted && secondsLeft === 0) {
      handleSubmit();
    }
  }, [open, submitted, secondsLeft, handleSubmit]);

  const scoreSummary = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const bySubject = new Map<
      string,
      { correct: number; wrong: number; unattempted: number; total: number }
    >();

    questions.forEach((q, idx) => {
      const subj = q.subjectCategory || 'General Studies';
      if (!bySubject.has(subj)) {
        bySubject.set(subj, { correct: 0, wrong: 0, unattempted: 0, total: 0 });
      }
      const bucket = bySubject.get(subj)!;
      bucket.total += 1;

      const chosen = answers[idx];
      if (chosen === undefined) {
        unattempted += 1;
        bucket.unattempted += 1;
      } else if (chosen === q.correctIndex) {
        correct += 1;
        bucket.correct += 1;
      } else {
        wrong += 1;
        bucket.wrong += 1;
      }
    });

    const netScore = Number(
      Math.max(0, correct * POSITIVE_MARK - wrong * NEGATIVE_PENALTY).toFixed(2),
    );
    const maxMarks = questions.length * POSITIVE_MARK;
    const accuracyPercent =
      correct + wrong > 0 ? Number(((correct / (correct + wrong)) * 100).toFixed(1)) : 0;

    return {
      correct,
      wrong,
      unattempted,
      netScore,
      maxMarks,
      accuracyPercent,
      subjectRows: Array.from(bySubject.entries()).map(([subject, stats]) => ({
        subject,
        ...stats,
        netMarks: Number(
          Math.max(0, stats.correct * POSITIVE_MARK - stats.wrong * NEGATIVE_PENALTY).toFixed(2),
        ),
      })),
    };
  }, [questions, answers]);

  if (!open || typeof document === 'undefined') return null;

  const activeQ = questions[currentIdx];
  const stemSegments = activeQ ? parseQuestionSegments(activeQ.question) : [];
  const answeredCount = Object.keys(answers).length;
  const markedCount = Object.values(marked).filter(Boolean).length;
  const unattemptedCount = Math.max(0, questions.length - answeredCount);
  const progressPercent = Math.round((answeredCount / Math.max(1, questions.length)) * 100);
  const cardPositionPercent = Math.max(
    1,
    Math.min(100, Math.round(((currentIdx + 1) / Math.max(1, questions.length)) * 100)),
  );

  const isTimerDanger = secondsLeft < 300;
  const isTimerWarning = !isTimerDanger && secondsLeft < 900;
  const timerPillClass = isTimerDanger
    ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
    : isTimerWarning
      ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
      : 'border-slate-200 bg-slate-100 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
  const timerIconClass = isTimerDanger
    ? 'text-rose-600 dark:text-rose-400'
    : isTimerWarning
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-indigo-600 dark:text-indigo-400';

  const handleRestartMock = () => {
    clearFullMockDraft(scope);
    terminatedRef.current = false;
    warningCountRef.current = 0;
    setAttemptSeed((s) => s + 1);
    setCurrentIdx(0);
    setAnswers({});
    setMarked({});
    setSecondsLeft(TOTAL_SECONDS_120M);
    setIsPaused(false);
    setSubmitted(false);
    setShowReviewAnswers(false);
    setMobilePaletteOpen(false);
    setWarningCount(0);
    setTerminatedByMalpractice(false);
    setBlockingViolation(null);
    setRestoredNotice(null);
  };

  const handleBookmarkMcq = (q: QuizQuestion) => {
    toggleBookmark(scope, {
      id: `mcq_${q.id}`,
      kind: 'mcq',
      title: q.question,
      subtitle: `Answer: ${q.options[q.correctIndex]}`,
      detail: q.explanation,
      tag: q.subjectCategory || 'GS Prelims',
    });
    setSavedMcqTick((t) => t + 1);
  };

  const advanceToNextOrSubmit = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((i) => i + 1);
    } else {
      handleSubmit();
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-Length 100Q Prelims Mock Examination"
      className={`fixed inset-0 z-[9999] flex h-dvh w-screen flex-col overflow-hidden transition-colors ${
        partnerActive ? 'partner-theme ' : ''
      }${
        darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Top Exam Bar */}
      <header className="shrink-0 border-b border-slate-200/80 bg-white/95 px-3 py-2.5 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:px-5 sm:py-3">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                  partnerActive
                    ? 'border-rose-300/60 bg-rose-50 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>
                  {partnerActive ? `${PARTNER_ACTION_LABELS.fullMock} · ${questions.length} Qs` : `Full GS Prelims Mock · ${questions.length} Qs`}
                </span>
              </span>
              <span className="hidden font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400 sm:inline">
                +2.0 / -0.66 · 200 Marks
              </span>
              {restoredNotice && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {restoredNotice}
                </span>
              )}
            </div>
            <h2 className="mt-1 truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              Practice 100-Question GS Paper-I Simulation
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!submitted && (
              <>
                <div
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1 font-mono-code text-xs font-bold tabular-nums transition-colors sm:min-h-[40px] sm:px-3 ${
                    warningCount === 0
                      ? 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      : warningCount >= 3
                        ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                  title="Proctoring Integrity Strikes"
                >
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{warningCount}/3</span>
                </div>

                <div
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1 font-mono-code text-xs font-bold tabular-nums transition-colors sm:min-h-[40px] sm:gap-2 sm:px-3 ${timerPillClass}`}
                >
                  <Clock className={`h-4 w-4 shrink-0 ${timerIconClass}`} strokeWidth={1.75} />
                  <span>{formatExamClock(secondsLeft)}</span>
                  {isPaused && (
                    <span className="rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-white">
                      Paused
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Resume exam timer' : 'Pause exam timer'}
                  title={isPaused ? 'Resume exam timer' : 'Pause exam timer'}
                  className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {isPaused ? (
                    <Play className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                  ) : (
                    <Pause className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSubmit}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition active:scale-[0.98] ${
                    partnerActive
                      ? 'partner-hero-cta rounded-2xl'
                      : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  <span>Submit Paper</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleIntentionalExit}
              aria-label="Exit Full Mock Exam"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      {!submitted && activeQ ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          <div className="mx-auto grid h-full min-h-0 w-full max-w-7xl grid-cols-1 gap-4 p-2.5 sm:p-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Left Column: Active Question Card */}
            <section className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
              {/* Slim Top Progress Bar (1% -> 100%) */}
              <div className="h-1 w-full shrink-0 bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full transition-all duration-300 ${
                    partnerActive
                      ? 'bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-[#38bdf8]'
                      : 'bg-indigo-600 dark:bg-indigo-400'
                  }`}
                  style={{ width: `${cardPositionPercent}%` }}
                />
              </div>

              {/* Card Metadata Header */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-2.5 dark:border-slate-800 sm:px-6 sm:py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-white ${
                      partnerActive ? 'partner-hero-cta rounded-2xl' : 'rounded-md bg-indigo-600'
                    }`}
                  >
                    QUESTION {currentIdx + 1} / {questions.length}
                  </span>
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono-code text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {activeQ.subjectCategory || 'General Studies'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden font-mono-code text-[10px] font-medium text-slate-500 dark:text-slate-400 xl:inline">
                    Keys: A–D · ←/→ · M
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setMarked((prev) => ({
                        ...prev,
                        [currentIdx]: !prev[currentIdx],
                      }))
                    }
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition sm:px-3 ${
                      marked[currentIdx]
                        ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-amber-400 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Flag
                      className={`h-3.5 w-3.5 ${
                        marked[currentIdx] ? 'fill-white text-white' : 'text-amber-500'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span className="hidden sm:inline">
                      {marked[currentIdx] ? 'Marked for Review' : 'Mark for Review'}
                    </span>
                    <span className="sm:hidden">{marked[currentIdx] ? 'Marked' : 'Mark'}</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Question Stem + Interactive Options (Never clipped on mobile) */}
              <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-5">
                {isPaused && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50/95 p-6 text-center backdrop-blur-xs dark:bg-slate-950/95">
                    <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900">
                      <Pause className="mx-auto h-7 w-7 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                      <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                        Examination Timer Paused
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Your time and responses are safely preserved. Resume whenever you are ready to continue Question {currentIdx + 1}.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsPaused(false)}
                        className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Resume Exam</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 leading-relaxed">
                  {stemSegments.map((seg, sIdx) => {
                    if (seg.kind === 'statement') {
                      return (
                        <div
                          key={sIdx}
                          className="flex items-start gap-2.5 rounded-xl border border-slate-200/70 bg-slate-50/80 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 dark:border-slate-700/70 dark:bg-slate-800/60 dark:text-slate-100 sm:text-[15px]"
                        >
                          <span
                            className={`mt-0.5 shrink-0 font-mono-code text-xs font-bold ${
                              partnerActive
                                ? 'text-[#ff4d8d] dark:text-rose-300'
                                : 'text-indigo-600 dark:text-indigo-400'
                            }`}
                          >
                            {seg.label}
                          </span>
                          <span>{seg.text}</span>
                        </div>
                      );
                    }
                    if (seg.kind === 'prompt') {
                      return (
                        <p
                          key={sIdx}
                          className="pt-1 text-sm font-bold leading-relaxed text-slate-900 dark:text-white sm:text-base"
                        >
                          {seg.text}
                        </p>
                      );
                    }
                    return (
                      <p
                        key={sIdx}
                        className="text-base font-semibold leading-relaxed text-slate-900 dark:text-white sm:text-lg"
                      >
                        {seg.text}
                      </p>
                    );
                  })}
                </div>

                {/* Options A–D */}
                <div className="mt-5 space-y-2.5">
                  {activeQ.options.map((opt, oIdx) => {
                    const chosen = answers[currentIdx] === oIdx;
                    const letter = String.fromCharCode(65 + oIdx);
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [currentIdx]: oIdx }))
                        }
                        className={`group flex min-h-[52px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm leading-relaxed transition-all duration-150 ${
                          chosen
                            ? 'border-indigo-500 bg-indigo-50 font-semibold text-slate-900 ring-1 ring-indigo-500 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-white dark:ring-indigo-400'
                            : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-indigo-400 hover:bg-white hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:border-indigo-500 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono-code text-xs font-bold transition-colors ${
                            chosen
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-200 bg-white text-indigo-600 group-hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="flex-1">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pinned Bottom Action Bar */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/80 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/80 sm:px-6 sm:py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                    <span className="hidden sm:inline">Previous</span>
                    <span className="sm:hidden">Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={answers[currentIdx] === undefined}
                    onClick={() =>
                      setAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[currentIdx];
                        return copy;
                      })
                    }
                    className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobilePaletteOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 lg:hidden"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>
                      Palette ({answeredCount}/{questions.length})
                    </span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMarked((prev) => ({ ...prev, [currentIdx]: true }));
                      advanceToNextOrSubmit();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-600/50 dark:bg-amber-500/15 dark:text-amber-300 sm:px-3.5"
                  >
                    <Flag className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
                    <span className="hidden sm:inline">Mark &amp; Next</span>
                    <span className="sm:hidden">Mark</span>
                  </button>
                  <button
                    type="button"
                    onClick={advanceToNextOrSubmit}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs font-semibold text-white shadow-xs transition active:scale-[0.98] sm:px-4 ${
                      partnerActive
                        ? 'partner-hero-cta rounded-2xl'
                        : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    <span>
                      {currentIdx < questions.length - 1
                        ? 'Save & Next'
                        : 'Finish & Submit'}
                    </span>
                    <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </section>

            {/* Right Column: Desktop OMR Question Palette Sidebar (lg+ only) */}
            <aside className="hidden min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:flex">
              {/* Pinned Top Summary Bar */}
              <div className="shrink-0 border-b border-slate-200/80 px-4 pt-3.5 pb-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                    OMR Question Palette
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-amber-400" />
                    <span>Ans + Marked</span>
                  </span>
                </div>

                {/* 4-Pill Live Summary Bar */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 dark:border-emerald-800/50 dark:bg-emerald-950/30">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                      <span>Answered</span>
                    </span>
                    <span className="font-mono-code text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                      {answeredCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 dark:border-amber-800/50 dark:bg-amber-950/30">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                      <span>Marked</span>
                    </span>
                    <span className="font-mono-code text-xs font-bold tabular-nums text-amber-700 dark:text-amber-300">
                      {markedCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <span className="h-2 w-2 shrink-0 rounded-full border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900" />
                      <span>Unattempted</span>
                    </span>
                    <span className="font-mono-code text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                      {unattemptedCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-2.5 py-1.5 dark:border-indigo-500/30 dark:bg-indigo-500/15">
                    <span className="text-[11px] font-semibold text-indigo-900 dark:text-indigo-200">
                      Total
                    </span>
                    <span className="font-mono-code text-xs font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                      {questions.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* Scrollable OMR Grid (p-1.5 inner pad prevents ring clipping on tile 1) */}
              <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-2">
                <div className="grid grid-cols-5 gap-1.5 p-1.5 sm:grid-cols-10 lg:grid-cols-5">
                  {questions.map((_, qIdx) => {
                    const isAns = answers[qIdx] !== undefined;
                    const isRev = Boolean(marked[qIdx]);
                    const isCurr = qIdx === currentIdx;

                    let pillStyle =
                      'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
                    if (isAns && isRev) {
                      pillStyle =
                        'border-emerald-600 bg-emerald-500 font-bold text-white ring-1 ring-amber-400';
                    } else if (isRev) {
                      pillStyle = 'border-amber-600 bg-amber-500 font-bold text-white';
                    } else if (isAns) {
                      pillStyle = 'border-emerald-600 bg-emerald-500 font-bold text-white';
                    }

                    return (
                      <button
                        key={qIdx}
                        type="button"
                        onClick={() => setCurrentIdx(qIdx)}
                        aria-label={`Jump to Question ${qIdx + 1}`}
                        className={`relative flex aspect-[1.15/1] w-full items-center justify-center rounded-lg border font-mono-code text-[11px] transition ${pillStyle} ${
                          isCurr
                            ? 'ring-2 ring-indigo-600 ring-offset-1 ring-offset-white border-indigo-600 font-semibold dark:ring-indigo-400 dark:ring-offset-slate-900'
                            : ''
                        }`}
                      >
                        <span>{qIdx + 1}</span>
                        {isAns && isRev && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1 right-1 h-2 w-2 rounded-full border border-white bg-amber-400"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pinned OMR Footer */}
              <div className="shrink-0 border-t border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/80">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-code font-bold text-slate-900 dark:text-white">
                    Progress: {progressPercent}%
                  </span>
                  <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {answeredCount}/{questions.length} Attempted
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-400"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : (
        /* Post-Submit Scorecard Breakdown */
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
          <div className="mx-auto w-full max-w-4xl space-y-5 pb-8">
            {terminatedByMalpractice && (
              <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-center text-xs font-bold text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-300">
                Exam Auto-Submitted — Proctoring Malpractice Limit Exceeded (&gt; 3 Warnings)
              </div>
            )}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                      partnerActive
                        ? 'border-rose-300/60 bg-rose-50 text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200'
                        : 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                    }`}
                  >
                    <Award className="h-3 w-3" strokeWidth={1.75} />
                    <span>{partnerActive ? PARTNER_ACTION_LABELS.marksCard : 'UPSC CS(P) Mock Scorecard'}</span>
                  </span>
                  <h3 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                    {scoreSummary.netScore} / {scoreSummary.maxMarks} Marks
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Accuracy: <strong>{scoreSummary.accuracyPercent}%</strong> (+2.0 correct · -0.66 negative penalty)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReviewAnswers((r) => !r)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                    <span>{showReviewAnswers ? 'Hide Answer Key' : 'Review Answer Key'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartMock}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Retake Fresh 100Q</span>
                  </button>
                </div>
              </div>

              {partnerActive && (
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-rose-300/60 bg-gradient-to-br from-rose-50/90 via-white to-pink-50/80 p-4 dark:border-rose-500/30 dark:from-rose-950/35 dark:via-zinc-900/90 dark:to-pink-950/25">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#ff4d8d] dark:bg-rose-500/20">
                    <Heart className="special-heartbeat-pulse h-4 w-4 fill-current" />
                  </span>
                  <p className="text-sm font-medium leading-relaxed text-slate-800 dark:text-zinc-100">
                    {getPartnerScoreBanner(
                      scoreSummary.accuracyPercent,
                      scoreSummary.accuracyPercent >= 50,
                    )}
                  </p>
                </div>
              )}

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center dark:border-emerald-800/60 dark:bg-emerald-950/30">
                  <p className="font-mono-code text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                    Correct (+2.0)
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-emerald-900 dark:text-emerald-200">
                    {scoreSummary.correct}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-center dark:border-rose-800/60 dark:bg-rose-950/30">
                  <p className="font-mono-code text-[10px] font-bold uppercase text-rose-800 dark:text-rose-300">
                    Wrong (-0.66)
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-rose-900 dark:text-rose-200">
                    {scoreSummary.wrong}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center dark:border-slate-700 dark:bg-slate-800/60">
                  <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                    Unattempted
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
                    {scoreSummary.unattempted}
                  </p>
                </div>
              </div>

              <h4 className="mt-5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Subject-Wise Breakdown
              </h4>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {scoreSummary.subjectRows.map((row) => {
                  const pct = row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
                  return (
                    <div
                      key={row.subject}
                      className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 dark:border-slate-700/60 dark:bg-slate-800/50"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">{row.subject}</span>
                        <span className="font-mono-code font-bold text-indigo-600 dark:text-indigo-400">
                          {row.netMarks} pts
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1 font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                        {row.correct}C · {row.wrong}W · {row.unattempted}U ({pct}% acc)
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {showReviewAnswers && (
              <div className="space-y-3" data-tick={savedMcqTick}>
                {questions.map((q, qIdx) => {
                  const chosen = answers[qIdx];
                  const isRight = chosen === q.correctIndex;
                  const bookmarked = isBookmarked(scope, `mcq_${q.id}`);
                  return (
                    <article
                      key={q.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-code text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                          Q{qIdx + 1} · {q.subjectCategory} ·{' '}
                          {chosen === undefined ? 'UNATTEMPTED' : isRight ? 'CORRECT' : 'INCORRECT'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleBookmarkMcq(q)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                            bookmarked
                              ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          <Bookmark className="h-3 w-3" strokeWidth={1.75} />
                          <span>{bookmarked ? 'Saved' : 'Bookmark'}</span>
                        </button>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">{q.question}</p>
                      <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                        <strong>Answer:</strong> {q.options[q.correctIndex]}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{q.explanation}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Slide-Up OMR Question Palette Drawer (< lg only) */}
      {!submitted && mobilePaletteOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-slate-950/55 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile OMR Question Palette"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMobilePaletteOpen(false);
          }}
        >
          <div className="flex max-h-[65dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex justify-center pt-2">
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
            </div>
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
              <div>
                <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  OMR Question Palette
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {answeredCount} Answered · {markedCount} Marked · {unattemptedCount} Unattempted
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobilePaletteOpen(false)}
                aria-label="Close OMR palette"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
                {questions.map((_, qIdx) => {
                  const isAns = answers[qIdx] !== undefined;
                  const isRev = Boolean(marked[qIdx]);
                  const isCurr = qIdx === currentIdx;

                  let pillStyle =
                    'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
                  if (isAns && isRev) {
                    pillStyle =
                      'border-emerald-600 bg-emerald-500 font-bold text-white ring-1 ring-amber-400';
                  } else if (isRev) {
                    pillStyle = 'border-amber-600 bg-amber-500 font-bold text-white';
                  } else if (isAns) {
                    pillStyle = 'border-emerald-600 bg-emerald-500 font-bold text-white';
                  }

                  return (
                    <button
                      key={qIdx}
                      type="button"
                      onClick={() => {
                        setCurrentIdx(qIdx);
                        setMobilePaletteOpen(false);
                      }}
                      aria-label={`Jump to Question ${qIdx + 1}`}
                      className={`relative flex aspect-[1.15/1] w-full items-center justify-center rounded-lg border font-mono-code text-xs transition ${pillStyle} ${
                        isCurr
                          ? 'border-indigo-600 font-semibold ring-2 ring-indigo-600 ring-offset-1 ring-offset-white dark:ring-indigo-400 dark:ring-offset-slate-900'
                          : ''
                      }`}
                    >
                      <span>{qIdx + 1}</span>
                      {isAns && isRev && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1 right-1 h-2 w-2 rounded-full border border-white bg-amber-400"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modern Exam Integrity Alert Overlay (3-Strike Proctoring) */}
      {blockingViolation && !submitted && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
          role="alertdialog"
          aria-modal="true"
          aria-label="Exam Integrity Alert"
        >
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
            <div
              aria-hidden="true"
              className="h-1 w-full bg-gradient-to-r from-rose-500 via-rose-600 to-amber-500"
            />
            <div className="p-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-4 ring-rose-50/70 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-500/10">
                  <ShieldAlert className="h-6 w-6" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                    Strike {blockingViolation.count} of 3
                  </span>
                  <h3 className="mt-1 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    Exam Integrity Alert
                  </h3>
                </div>
              </div>

              {/* 3-Segment Visual Strike Meter */}
              <div className="mt-4 grid grid-cols-3 gap-2" aria-label={`Proctoring strike ${blockingViolation.count} of 3`}>
                {[1, 2, 3].map((strikeStep) => (
                  <div
                    key={strikeStep}
                    className={`h-1.5 rounded-full transition-colors ${
                      strikeStep <= blockingViolation.count
                        ? 'bg-rose-500'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>

              <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                {blockingViolation.message}
              </p>

              <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Warning <strong>{blockingViolation.count} of 3</strong> recorded. Exceeding 3 strikes (&gt; 3 warnings) immediately terminates and submits your mock test.
              </p>

              <button
                type="button"
                onClick={handleResumeAfterViolation}
                className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99]"
              >
                <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Re-Enter Fullscreen &amp; Resume Exam</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
