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
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { buildFullLength100QPrelimsMock } from '../data/quizzes/questionSelector';
import { QuizQuestion } from '../types/curriculum';
import { isBookmarked, toggleBookmark } from '../utils/bookmarksStore';
import { recordStudyActivity } from '../utils/studyStreak';

interface FullMockExamModalProps {
  open: boolean;
  scope: string;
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
  onClose,
}: FullMockExamModalProps) {
  const [attemptSeed, setAttemptSeed] = useState(0);
  const questions = useMemo<QuizQuestion[]>(
    () => buildFullLength100QPrelimsMock(attemptSeed),
    [attemptSeed],
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [marked, setMarked] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS_120M);
  const [isPaused, setIsPaused] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showReviewAnswers, setShowReviewAnswers] = useState(false);
  const [savedMcqTick, setSavedMcqTick] = useState(0);

  const answersRef = useRef(answers);
  answersRef.current = answers;

  const handleSubmit = useCallback(() => {
    setIsPaused(false);
    setSubmitted(true);
    recordStudyActivity(scope, 'quiz');
  }, [scope]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && submitted) {
        onClose();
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
  }, [open, submitted, isPaused, currentIdx, questions, onClose]);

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
    ? 'border-rose-300 bg-rose-50 text-rose-700'
    : isTimerWarning
      ? 'border-amber-300 bg-amber-50 text-amber-800'
      : 'border-[#E5E0D5] bg-[#F8F6F1] text-[#0F172A]';
  const timerIconClass = isTimerDanger
    ? 'text-rose-600'
    : isTimerWarning
      ? 'text-amber-600'
      : 'text-[#B48A3E]';

  const handleRestartMock = () => {
    setAttemptSeed((s) => s + 1);
    setCurrentIdx(0);
    setAnswers({});
    setMarked({});
    setSecondsLeft(TOTAL_SECONDS_120M);
    setIsPaused(false);
    setSubmitted(false);
    setShowReviewAnswers(false);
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
      style={{ colorScheme: 'light' }}
      className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F8F6F1] text-[#0F172A]"
    >
      {/* Top Exam Bar */}
      <header className="shrink-0 border-b border-[#E5E0D5] bg-white/95 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.04)] backdrop-blur-md sm:px-5">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B48A3E]/70 bg-amber-50/90 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                <ClipboardCheck className="h-4 w-4 shrink-0 text-[#B48A3E]" strokeWidth={1.75} />
                <span>Full GS Prelims Mock · {questions.length} Qs</span>
              </span>
              <span className="font-mono-code text-[11px] font-semibold text-[#64748B]">
                +2.0 / -0.66 · 200 Marks
              </span>
            </div>
            <h2 className="font-editorial mt-1 truncate text-base font-bold text-[#0F172A] sm:text-xl">
              Practice 100-Question GS Paper-I Simulation
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!submitted && (
              <>
                <div
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3 py-1.5 font-mono-code text-xs font-extrabold tabular-nums transition-colors ${timerPillClass}`}
                >
                  <Clock className={`h-4 w-4 shrink-0 ${timerIconClass}`} strokeWidth={1.75} />
                  <span>{formatExamClock(secondsLeft)}</span>
                  {isPaused && (
                    <span className="rounded bg-[#0F172A] px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-[#F5E6B3]">
                      Paused
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Resume exam timer' : 'Pause exam timer'}
                  title={isPaused ? 'Resume exam timer' : 'Pause exam timer'}
                  className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-xl border border-[#E5E0D5] bg-white text-[#0F172A] transition hover:border-[#C9A962] hover:bg-[#FAF8F4]"
                >
                  {isPaused ? (
                    <Play className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Pause className="h-4 w-4 text-[#B48A3E]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSubmit}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1E293B]"
                >
                  <span>Submit Paper</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Exit Full Mock Exam"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] transition hover:border-[#C9A962] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      {!submitted && activeQ ? (
        <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
          <div className="mx-auto grid h-full w-full max-w-7xl grid-cols-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Left Column: Active Question Card */}
            <section className="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
              {/* Slim Top Progress Bar (1% -> 100%) */}
              <div className="h-1 w-full shrink-0 bg-[#EFECE4]">
                <div
                  className="h-full bg-[#C9A962] transition-all duration-300"
                  style={{ width: `${cardPositionPercent}%` }}
                />
              </div>

              {/* Card Metadata Header */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5]/80 px-5 py-3 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#0F172A] px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#F5E6B3]">
                    QUESTION {currentIdx + 1} / {questions.length}
                  </span>
                  <span className="rounded-md border border-[#E5E0D5] bg-[#F8F6F1] px-2.5 py-1 font-mono-code text-[10px] font-semibold text-[#475569]">
                    {activeQ.subjectCategory || 'General Studies'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden font-mono-code text-[10px] font-medium text-[#64748B] xl:inline">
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
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                      marked[currentIdx]
                        ? 'border-[#B48A3E] bg-[#C9A962] text-[#0F172A] shadow-xs'
                        : 'border-[#E5E0D5] bg-white text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]'
                    }`}
                  >
                    <Flag
                      className={`h-3.5 w-3.5 ${
                        marked[currentIdx] ? 'fill-[#0F172A] text-[#0F172A]' : 'text-[#B48A3E]'
                      }`}
                    />
                    <span>{marked[currentIdx] ? 'Marked for Review' : 'Mark for Review'}</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Question Stem + Interactive Options */}
              <div className="relative min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
                {isPaused && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#F8F6F1]/95 p-6 text-center backdrop-blur-xs">
                    <div className="max-w-sm rounded-2xl border border-[#E5E0D5] bg-white p-6 shadow-md">
                      <Pause className="mx-auto h-7 w-7 text-[#B48A3E]" />
                      <h3 className="font-editorial mt-2 text-lg font-bold text-[#0F172A]">
                        Examination Timer Paused
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                        Your time and responses are safely preserved. Resume whenever you are ready to continue Question {currentIdx + 1}.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsPaused(false)}
                        className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                      >
                        <Play className="h-3.5 w-3.5 text-[#C9A962]" />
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
                          className="flex items-start gap-2.5 rounded-xl border border-[#E5E0D5]/80 bg-[#FAF8F4] px-3.5 py-2.5 text-sm leading-relaxed text-[#0F172A] sm:text-[15px]"
                        >
                          <span className="mt-0.5 shrink-0 font-mono-code text-xs font-extrabold text-[#B48A3E]">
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
                          className="pt-1 text-sm font-bold leading-relaxed text-[#0F172A] sm:text-base"
                        >
                          {seg.text}
                        </p>
                      );
                    }
                    return (
                      <p
                        key={sIdx}
                        className="font-editorial text-base font-bold leading-relaxed text-[#0F172A] sm:text-lg"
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
                            ? 'border-[#0F172A] bg-[#C9A962]/20 font-semibold text-[#0F172A] ring-1 ring-[#C9A962]'
                            : 'border-[#E5E0D5] bg-[#FAF8F4] text-[#334155] hover:border-[#C9A962] hover:bg-white hover:text-[#0F172A]'
                        }`}
                      >
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono-code text-xs font-extrabold transition-colors ${
                            chosen
                              ? 'border-[#0F172A] bg-[#0F172A] text-[#F5E6B3]'
                              : 'border-[#E5E0D5] bg-white text-[#B48A3E] group-hover:border-[#C9A962]'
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
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E5E0D5] bg-[#FAF8F4] px-5 py-3.5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-semibold text-[#475569] transition hover:border-[#C9A962] hover:text-[#0F172A] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous</span>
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
                    className="inline-flex min-h-[40px] items-center rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-semibold text-[#475569] transition hover:border-rose-300 hover:text-rose-700 disabled:opacity-40"
                  >
                    Clear Response
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMarked((prev) => ({ ...prev, [currentIdx]: true }));
                      advanceToNextOrSubmit();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C9A962] bg-amber-50/80 px-3.5 text-xs font-semibold text-[#0F172A] transition hover:bg-[#C9A962]/30"
                  >
                    <Flag className="h-3.5 w-3.5 text-[#B48A3E]" />
                    <span>Mark &amp; Next</span>
                  </button>
                  <button
                    type="button"
                    onClick={advanceToNextOrSubmit}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-xs font-semibold text-white transition hover:bg-[#1E293B]"
                  >
                    <span>
                      {currentIdx < questions.length - 1
                        ? 'Save & Next'
                        : 'Finish & Submit Paper'}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[#C9A962]" />
                  </button>
                </div>
              </div>
            </section>

            {/* Right Column: OMR Question Palette Sidebar */}
            <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
              {/* Pinned Top Summary Bar */}
              <div className="shrink-0 border-b border-[#E5E0D5] px-4 pt-3.5 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                    OMR Question Palette
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-semibold text-[#64748B]">
                    <span className="h-2 w-2 rounded-full bg-emerald-600 ring-1 ring-[#C9A962]" />
                    <span>Ans + Marked</span>
                  </span>
                </div>

                {/* 4-Pill Live Summary Bar */}
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                      <span>Answered</span>
                    </span>
                    <span className="font-mono-code text-xs font-extrabold tabular-nums text-emerald-800">
                      {answeredCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-[#C9A962]/60 bg-amber-50/70 px-2.5 py-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F172A]">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#C9A962]" />
                      <span>Marked</span>
                    </span>
                    <span className="font-mono-code text-xs font-extrabold tabular-nums text-[#8A6522]">
                      {markedCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-[#E5E0D5] bg-[#F8F6F1] px-2.5 py-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#475569]">
                      <span className="h-2 w-2 shrink-0 rounded-full border border-[#CBD5E1] bg-white" />
                      <span>Unattempted</span>
                    </span>
                    <span className="font-mono-code text-xs font-extrabold tabular-nums text-[#0F172A]">
                      {unattemptedCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-[#0F172A]/15 bg-[#0F172A]/5 px-2.5 py-1.5">
                    <span className="text-[11px] font-semibold text-[#0F172A]">Total</span>
                    <span className="font-mono-code text-xs font-extrabold tabular-nums text-[#0F172A]">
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
                      'border-[#E5E0D5] bg-white text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]';
                    if (isAns && isRev) {
                      pillStyle =
                        'border-emerald-700 bg-emerald-600 font-bold text-white ring-1 ring-[#C9A962]';
                    } else if (isRev) {
                      pillStyle = 'border-[#B48A3E] bg-[#C9A962] font-bold text-[#0F172A]';
                    } else if (isAns) {
                      pillStyle = 'border-emerald-700 bg-emerald-600 font-bold text-white';
                    }

                    return (
                      <button
                        key={qIdx}
                        type="button"
                        onClick={() => setCurrentIdx(qIdx)}
                        aria-label={`Jump to Question ${qIdx + 1}`}
                        className={`relative flex aspect-[1.15/1] w-full items-center justify-center rounded-lg border font-mono-code text-[11px] transition ${pillStyle} ${
                          isCurr ? 'ring-2 ring-[#0F172A] ring-offset-1 ring-offset-white' : ''
                        }`}
                      >
                        <span>{qIdx + 1}</span>
                        {isAns && isRev && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1 right-1 h-2 w-2 rounded-full border border-white bg-[#C9A962]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pinned OMR Footer */}
              <div className="shrink-0 border-t border-[#E5E0D5] bg-[#FAF8F4] px-4 py-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-code font-bold text-[#0F172A]">
                    Progress: {progressPercent}%
                  </span>
                  <span className="font-mono-code text-[11px] font-semibold text-[#64748B]">
                    {answeredCount}/{questions.length} Attempted
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E0D5]">
                  <div
                    className="h-full rounded-full bg-[#C9A962] transition-all duration-300"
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
            <div className="rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B48A3E] bg-amber-50 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                    <Award className="h-3 w-3 text-[#B48A3E]" />
                    <span>UPSC CS(P) Mock Scorecard</span>
                  </span>
                  <h3 className="font-editorial mt-2 text-2xl font-bold text-[#0F172A]">
                    {scoreSummary.netScore} / {scoreSummary.maxMarks} Marks
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Accuracy: <strong>{scoreSummary.accuracyPercent}%</strong> (+2.0 correct · -0.66 negative penalty)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReviewAnswers((r) => !r)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#C9A962]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{showReviewAnswers ? 'Hide Answer Key' : 'Review Answer Key'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestartMock}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#C9A962]" />
                    <span>Retake Fresh 100Q</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center">
                  <p className="font-mono-code text-[10px] font-bold uppercase text-emerald-800">
                    Correct (+2.0)
                  </p>
                  <p className="font-editorial text-xl font-bold text-emerald-900">
                    {scoreSummary.correct}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-center">
                  <p className="font-mono-code text-[10px] font-bold uppercase text-rose-800">
                    Wrong (-0.66)
                  </p>
                  <p className="font-editorial text-xl font-bold text-rose-900">
                    {scoreSummary.wrong}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] p-3 text-center">
                  <p className="font-mono-code text-[10px] font-bold uppercase text-[#64748B]">
                    Unattempted
                  </p>
                  <p className="font-editorial text-xl font-bold text-[#0F172A]">
                    {scoreSummary.unattempted}
                  </p>
                </div>
              </div>

              <h4 className="mt-5 font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#B48A3E]">
                Subject-Wise Breakdown
              </h4>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {scoreSummary.subjectRows.map((row) => {
                  const pct = row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
                  return (
                    <div
                      key={row.subject}
                      className="rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] p-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#0F172A]">{row.subject}</span>
                        <span className="font-mono-code font-bold text-[#B48A3E]">
                          {row.netMarks} pts
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E0D5]">
                        <div
                          className="h-full rounded-full bg-[#C9A962]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1 font-mono-code text-[10px] text-[#64748B]">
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
                      className="rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-4 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-code text-[10px] font-bold text-[#B48A3E]">
                          Q{qIdx + 1} · {q.subjectCategory} ·{' '}
                          {chosen === undefined ? 'UNATTEMPTED' : isRight ? 'CORRECT' : 'INCORRECT'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleBookmarkMcq(q)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                            bookmarked
                              ? 'border-[#B48A3E] bg-[#C9A962] text-[#0F172A]'
                              : 'border-[#E5E0D5] bg-[#F8F6F1] text-[#475569] hover:border-[#C9A962]'
                          }`}
                        >
                          <Bookmark className="h-3 w-3" />
                          <span>{bookmarked ? 'Saved' : 'Bookmark'}</span>
                        </button>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-[#0F172A]">{q.question}</p>
                      <p className="mt-1.5 text-xs text-emerald-800">
                        <strong>Answer:</strong> {q.options[q.correctIndex]}
                      </p>
                      <p className="mt-1 text-xs text-[#475569]">{q.explanation}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
