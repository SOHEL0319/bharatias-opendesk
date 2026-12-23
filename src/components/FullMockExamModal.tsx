import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  RotateCcw,
  ShieldCheck,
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
  const [submitted, setSubmitted] = useState(false);
  const [showReviewAnswers, setShowReviewAnswers] = useState(false);
  const [savedMcqTick, setSavedMcqTick] = useState(0);

  const answersRef = useRef(answers);
  answersRef.current = answers;

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && submitted) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, submitted, onClose]);

  const handleSubmit = useCallback(() => {
    setSubmitted(true);
    recordStudyActivity(scope, 'quiz');
  }, [scope]);

  useEffect(() => {
    if (!open || submitted) return;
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
  }, [open, submitted]);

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
  const answeredCount = Object.keys(answers).length;
  const markedCount = Object.values(marked).filter(Boolean).length;

  const handleRestartMock = () => {
    setAttemptSeed((s) => s + 1);
    setCurrentIdx(0);
    setAnswers({});
    setMarked({});
    setSecondsLeft(TOTAL_SECONDS_120M);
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

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-Length 100Q Prelims Mock Examination"
      style={{ colorScheme: 'light' }}
      className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F8F6F1] text-[#0F172A]"
    >
      <div className="modal-fade-slide-in flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Sticky Header */}
        <header className="sticky top-0 z-10 shrink-0 border-b border-[#E5E0D5] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:px-6">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B48A3E] bg-amber-50 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                  <ShieldCheck className="h-3 w-3 shrink-0 text-[#B48A3E]" />
                  <span>Full GS Prelims Mock · {questions.length} Qs</span>
                </span>
                <span className="font-mono-code text-[11px] font-semibold text-[#64748B]">
                  +2.0 / -0.66 UPSC Marking · 200 Marks
                </span>
              </div>
              <h2 className="font-editorial mt-1 truncate text-base font-bold text-[#0F172A] sm:text-xl">
                Practice 100-Question GS Paper-I Simulation
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!submitted && (
                <div className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] px-3 py-1.5 font-mono-code text-xs font-extrabold text-[#0F172A]">
                  <Clock className={`h-3.5 w-3.5 ${secondsLeft < 600 ? 'text-rose-600' : 'text-[#B48A3E]'}`} />
                  <span>{formatExamClock(secondsLeft)}</span>
                </div>
              )}

              {!submitted && (
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                >
                  <span>Submit Paper</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Exit Full Mock Exam"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
                <span className="hidden sm:inline">Exit</span>
              </button>
            </div>
          </div>
        </header>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
          {!submitted && activeQ ? (
            <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-5 pb-8 lg:grid-cols-3">
              {/* Active Question Area */}
              <div className="space-y-4 lg:col-span-2">
                <div className="rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#C9A962] px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase text-[#0F172A]">
                        Question {currentIdx + 1} / {questions.length}
                      </span>
                      <span className="rounded-md border border-[#E5E0D5] bg-[#F8F6F1] px-2 py-0.5 font-mono-code text-[10px] font-semibold text-[#475569]">
                        {activeQ.subjectCategory || 'General Studies'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setMarked((prev) => ({
                          ...prev,
                          [currentIdx]: !prev[currentIdx],
                        }))
                      }
                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                        marked[currentIdx]
                          ? 'border-[#B48A3E] bg-amber-50 text-[#0F172A]'
                          : 'border-[#E5E0D5] bg-white text-[#475569] hover:border-[#C9A962]'
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5 text-[#B48A3E]" />
                      <span>{marked[currentIdx] ? 'Marked for Review' : 'Mark for Review'}</span>
                    </button>
                  </div>

                  <p className="font-editorial mt-4 whitespace-pre-line text-base font-bold leading-relaxed text-[#0F172A] sm:text-lg">
                    {activeQ.question}
                  </p>

                  <div className="mt-4 space-y-2.5">
                    {activeQ.options.map((opt, oIdx) => {
                      const chosen = answers[currentIdx] === oIdx;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [currentIdx]: oIdx }))
                          }
                          className={`flex min-h-[46px] w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm leading-relaxed transition ${
                            chosen
                              ? 'border-[#B48A3E] bg-[#C9A962]/25 font-semibold text-[#0F172A] ring-1 ring-[#C9A962]'
                              : 'border-[#E5E0D5] bg-[#F8F6F1] text-[#475569] hover:border-[#C9A962] hover:bg-white hover:text-[#0F172A]'
                          }`}
                        >
                          <span className="font-mono-code font-bold text-[#B48A3E]">
                            {String.fromCharCode(65 + oIdx)}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E0D5] pt-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={currentIdx === 0}
                        onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-semibold text-[#475569] hover:border-[#C9A962] disabled:opacity-40"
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
                        className="inline-flex min-h-[40px] items-center rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] px-3 text-xs font-semibold text-[#475569] hover:border-rose-300 hover:text-rose-700 disabled:opacity-40"
                      >
                        Clear Response
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (currentIdx < questions.length - 1) {
                          setCurrentIdx((i) => i + 1);
                        } else {
                          handleSubmit();
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#1E293B]"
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
              </div>

              {/* OMR Question Palette */}
              <aside className="rounded-2xl border border-[#E5E0D5] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                <div className="flex items-center justify-between gap-2 border-b border-[#E5E0D5] pb-2.5">
                  <span className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                    OMR Question Palette
                  </span>
                  <span className="font-mono-code text-[10px] font-semibold text-[#64748B]">
                    {answeredCount}/100 Ans · {markedCount} Rev
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-2 text-[10px] font-semibold text-[#475569]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded bg-emerald-600" /> Answered
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded bg-[#C9A962]" /> Marked
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded border border-[#E5E0D5] bg-[#F8F6F1]" /> Unattempted
                  </span>
                </div>

                <div className="mt-3 grid max-h-[340px] grid-cols-5 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-10 lg:grid-cols-5">
                  {questions.map((_, qIdx) => {
                    const isAns = answers[qIdx] !== undefined;
                    const isRev = Boolean(marked[qIdx]);
                    const isCurr = qIdx === currentIdx;

                    let pillStyle =
                      'border-[#E5E0D5] bg-[#F8F6F1] text-[#475569] hover:border-[#C9A962]';
                    if (isRev) {
                      pillStyle = 'border-[#B48A3E] bg-[#C9A962] font-bold text-[#0F172A]';
                    } else if (isAns) {
                      pillStyle = 'border-emerald-700 bg-emerald-600 font-bold text-white';
                    }

                    return (
                      <button
                        key={qIdx}
                        type="button"
                        onClick={() => setCurrentIdx(qIdx)}
                        className={`h-8 rounded-lg border font-mono-code text-[11px] transition ${pillStyle} ${
                          isCurr ? 'ring-2 ring-[#0F172A] ring-offset-1' : ''
                        }`}
                      >
                        {qIdx + 1}
                      </button>
                    );
                  })}
                </div>
              </aside>
            </div>
          ) : (
            /* Post-Submit Scorecard Breakdown */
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
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
