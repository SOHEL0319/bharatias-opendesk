import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ClipboardCheck, HelpCircle, PenTool, RotateCcw, XCircle } from 'lucide-react';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { RotationSubjectUnit } from '../types/curriculum';
import { PARTNER_ACTION_LABELS } from '../utils/specialMode';
import { buildDeepUpscNotes } from '../utils/deepUpscNotes';
import { buildQuickPrelimsStatementMcqs } from '../utils/quickExamCheck';

export interface SubjectQuickExamCheckProps {
  dayNumber: number;
  unit: RotationSubjectUnit;
  aspirantRollId: string;
  darkMode: boolean;
}

interface StoredSubjectMainsPractice {
  draft: string;
  checks: [boolean, boolean, boolean, boolean, boolean];
  selectedAnswers?: Record<string, number>;
}

const DEFAULT_RUBRIC_CHECKS: [boolean, boolean, boolean, boolean, boolean] = [
  false,
  false,
  false,
  false,
  false,
];

const SELF_RUBRIC_ITEMS = [
  'Clear Intro (concise definition + UPSC context)',
  'Sub-headings & Structured Points',
  'Constitutional, Statutory, or Indian Data Anchor',
  'Balanced Way Forward / Reforms',
  'Crisp Citizen-Centric Conclusion',
] as const;

export function SubjectQuickExamCheck({
  dayNumber,
  unit,
  aspirantRollId,
  darkMode,
}: SubjectQuickExamCheckProps) {
  const partnerActive = useSpecialPartnerMode();
  const unitKey = `${dayNumber}-${unit.subject}`;
  const storageKey = `bharatias_qec_mains_v1_${aspirantRollId || 'local'}`;

  const [open, setOpen] = useState(false);
  const compositeKey = `${storageKey}::${unitKey}`;
  const hydratedKeyRef = useRef<string | null>(null);

  const readStoredForKey = (sKey: string, uKey: string) => {
    try {
      const raw = localStorage.getItem(sKey);
      if (!raw) {
        return {
          selectedAnswers: {} as Record<string, number>,
          practiceState: {
            draft: '',
            checks: [...DEFAULT_RUBRIC_CHECKS] as [boolean, boolean, boolean, boolean, boolean],
          },
        };
      }
      const all = JSON.parse(raw) as Record<string, StoredSubjectMainsPractice>;
      const entry = all?.[uKey];
      const checks: [boolean, boolean, boolean, boolean, boolean] =
        entry && Array.isArray(entry.checks) && entry.checks.length === 5
          ? (entry.checks.map(Boolean) as [boolean, boolean, boolean, boolean, boolean])
          : ([...DEFAULT_RUBRIC_CHECKS] as [boolean, boolean, boolean, boolean, boolean]);
      return {
        selectedAnswers: entry?.selectedAnswers ?? {},
        practiceState: {
          draft: typeof entry?.draft === 'string' ? entry.draft : '',
          checks,
        },
      };
    } catch {
      return {
        selectedAnswers: {} as Record<string, number>,
        practiceState: {
          draft: '',
          checks: [...DEFAULT_RUBRIC_CHECKS] as [boolean, boolean, boolean, boolean, boolean],
        },
      };
    }
  };

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(
    () => readStoredForKey(storageKey, unitKey).selectedAnswers,
  );
  const [practiceState, setPracticeState] = useState<StoredSubjectMainsPractice>(
    () => readStoredForKey(storageKey, unitKey).practiceState,
  );

  // Reload state when level/unit/rollId changes before saving
  useEffect(() => {
    const loaded = readStoredForKey(storageKey, unitKey);
    hydratedKeyRef.current = compositeKey;
    setSelectedAnswers(loaded.selectedAnswers);
    setPracticeState(loaded.practiceState);
  }, [storageKey, unitKey, compositeKey]);

  // Persist Mains draft, 5-point rubric & MCQ selections locally
  useEffect(() => {
    if (hydratedKeyRef.current !== compositeKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      const all = raw ? (JSON.parse(raw) as Record<string, StoredSubjectMainsPractice>) : {};
      all[unitKey] = {
        ...practiceState,
        selectedAnswers,
      };
      localStorage.setItem(storageKey, JSON.stringify(all));
    } catch {
      // Ignore storage quota issues
    }
  }, [storageKey, unitKey, compositeKey, practiceState, selectedAnswers]);

  const mcqs = useMemo(
    () => buildQuickPrelimsStatementMcqs(dayNumber, unit),
    [dayNumber, unit],
  );

  const practiceQuestion = useMemo(
    () => buildDeepUpscNotes(unit).part06MainsFramework.practiceQuestion,
    [unit],
  );

  const answeredCount = mcqs.filter((q) => typeof selectedAnswers[q.id] === 'number').length;
  const correctCount = mcqs.filter((q) => selectedAnswers[q.id] === q.correctIndex).length;
  const draftWordCount = practiceState.draft.trim()
    ? practiceState.draft.trim().split(/\s+/).length
    : 0;
  const checkedRubricCount = practiceState.checks.filter(Boolean).length;

  return (
    <div
      className={`min-w-0 overflow-hidden rounded-xl border transition ${
        darkMode
          ? 'border-slate-700 bg-slate-900/90'
          : 'border-slate-200 bg-white'
      }`}
    >
      {/* Collapsible Trigger Bar */}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex min-h-[44px] w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left transition sm:px-4 ${
          darkMode ? 'hover:bg-slate-800/80' : 'hover:bg-slate-50/80'
        }`}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-amber-300">
            <ClipboardCheck className="h-4 w-4 shrink-0 text-[#B45309] dark:text-amber-300" />
            <span>Quick Exam Check</span>
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-100/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {mcqs.length} Prelims MCQs · 1 Mains Prompt
          </span>
          {answeredCount > 0 && (
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono-code text-[10px] font-bold ${
                correctCount === mcqs.length
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                  : 'bg-amber-50 text-[#B45309] border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
              }`}
            >
              Prelims: {correctCount}/{mcqs.length}
            </span>
          )}
          {(draftWordCount > 0 || checkedRubricCount > 0) && (
            <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300">
              Mains Draft ({draftWordCount}w · {checkedRubricCount}/5)
            </span>
          )}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>{open ? 'Hide Check' : 'Practice Now'}</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {open && (
        <div className="space-y-5 border-t border-slate-200 p-3.5 sm:p-4 dark:border-slate-800">
          {/* 1. Prelims Recall Quiz */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Prelims Recall Quiz ({unit.subject})</span>
              </p>
              {answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedAnswers({})}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {mcqs.map((mcq, qIdx) => {
                const chosenIdx = selectedAnswers[mcq.id];
                const isAnswered = typeof chosenIdx === 'number';
                const isCorrect = isAnswered && chosenIdx === mcq.correctIndex;

                return (
                  <div
                    key={mcq.id}
                    className={`min-w-0 rounded-xl border p-3.5 ${
                      darkMode
                        ? 'border-slate-800 bg-slate-950'
                        : 'border-slate-200/90 bg-[#FAF9F6]'
                    }`}
                  >
                    <p className="whitespace-pre-line break-words text-sm font-semibold leading-relaxed text-[#0F172A] dark:text-slate-100">
                      Q{qIdx + 1}. {mcq.question}
                    </p>

                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {mcq.options.map((opt, optIdx) => {
                        const isPicked = chosenIdx === optIdx;
                        const isRightOption = optIdx === mcq.correctIndex;

                        let optionClasses = darkMode
                          ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-500/60'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400';

                        if (isAnswered) {
                          if (isRightOption) {
                            optionClasses =
                              'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-200';
                          } else if (isPicked) {
                            optionClasses =
                              'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-600 dark:bg-rose-950/50 dark:text-rose-200';
                          } else {
                            optionClasses = darkMode
                              ? 'border-slate-800 bg-slate-900/50 text-slate-500'
                              : 'border-slate-200/70 bg-white/60 text-slate-400';
                          }
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [mcq.id]: optIdx,
                              }))
                            }
                            className={`flex min-h-[44px] w-full items-start gap-2 rounded-lg border px-3 py-2 text-left break-words text-xs font-medium leading-relaxed transition sm:text-sm ${optionClasses}`}
                          >
                            <span className="font-mono-code mt-0.5 shrink-0 font-bold">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <span className="min-w-0 flex-1">{opt}</span>
                            {isAnswered && isRightOption && (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            )}
                            {isAnswered && isPicked && !isRightOption && (
                              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div
                        className={`mt-2.5 rounded-lg border px-3 py-2 break-words text-xs leading-relaxed ${
                          isCorrect
                            ? partnerActive
                              ? 'border-rose-300 bg-rose-50/80 text-rose-950 dark:border-rose-500/35 dark:bg-rose-950/30 dark:text-rose-100'
                              : 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
                            : partnerActive
                              ? 'border-rose-200/80 bg-white text-slate-700 dark:border-rose-500/25 dark:bg-zinc-900/90 dark:text-zinc-200'
                              : 'border-rose-200 bg-rose-50/80 text-rose-950 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200'
                        }`}
                      >
                        <strong>
                          {isCorrect
                            ? partnerActive
                              ? PARTNER_ACTION_LABELS.rightAnswerNote
                              : 'Correct ✓'
                            : partnerActive
                              ? PARTNER_ACTION_LABELS.wrongAnswerNote
                              : 'Incorrect ✕'}
                        </strong>{' '}
                        — {mcq.trapExplanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Mains Practice & Self-Rubric */}
          <div className="space-y-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-amber-300">
                <PenTool className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                <span>Mains Practice &amp; Self-Evaluation</span>
              </p>
              <span className="rounded-full bg-[#0F172A] px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
                {practiceQuestion.marksLabel}
              </span>
            </div>

            <div
              className={`rounded-xl border p-3.5 ${
                darkMode
                  ? 'border-slate-800 bg-slate-950'
                  : 'border-slate-200/90 bg-[#FAF9F6]'
              }`}
            >
              <p className="font-editorial break-words text-sm font-semibold leading-relaxed text-[#0F172A] dark:text-slate-100">
                {practiceQuestion.prompt}
              </p>

              <div className="mt-2.5">
                <textarea
                  value={practiceState.draft}
                  onChange={(e) =>
                    setPracticeState((prev) => ({
                      ...prev,
                      draft: e.target.value,
                    }))
                  }
                  rows={4}
                  maxLength={3500}
                  placeholder="Draft your structured answer here (Intro → Subheadings & Anchors → Way Forward → Conclusion). Auto-saved locally…"
                  className="w-full min-w-0 resize-y rounded-lg border border-slate-300 bg-white p-3 text-base leading-relaxed text-slate-900 outline-none focus:border-[#B45309] md:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                  <span>Saved automatically in browser storage</span>
                  <span>Word Count: {draftWordCount} words</span>
                </div>
              </div>

              <div className="mt-3 space-y-1.5 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    5-Point Self-Evaluation Checklist
                  </p>
                  <span className="font-mono-code text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {checkedRubricCount} / 5 Checked
                  </span>
                </div>
                {SELF_RUBRIC_ITEMS.map((label, idx) => {
                  const isChecked = Boolean(practiceState.checks[idx]);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        setPracticeState((prev) => {
                          const nextChecks = [...prev.checks] as [
                            boolean,
                            boolean,
                            boolean,
                            boolean,
                            boolean,
                          ];
                          nextChecks[idx] = !nextChecks[idx];
                          return { ...prev, checks: nextChecks };
                        })
                      }
                      className={`flex min-h-[44px] w-full items-start gap-2 rounded-lg border px-3 py-2 text-left break-words text-xs font-medium leading-relaxed transition sm:text-sm ${
                        isChecked
                          ? 'border-emerald-300 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isChecked ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
