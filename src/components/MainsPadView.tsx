import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  FileText,
  Lightbulb,
  PenTool,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { CanonicalLevelRecord } from '../types/curriculum';
import {
  getMainsBankQuestion,
  TOTAL_MAINS_BANK_QUESTIONS,
} from '../data/mainsQuestions750';
import {
  getMysteryCase,
  MysteryCaseItem,
  TOTAL_MYSTERY_CASES,
} from '../data/mysteryCases350';
import { DailyMainsExamDesk } from './DailyMainsExamDesk';
import { recordStudyActivity } from '../utils/studyStreak';

export type MainsPadTab = 'evaluator' | 'bank750' | 'cases350';

interface MainsPadViewProps {
  dayData: CanonicalLevelRecord;
  aspirantRollId: string;
  uid?: string | null;
  typedAnswer: string;
  onUpdateTypedAnswer: (day: number, text: string, subject?: string) => void;
  onMarkEvaluatorCompleted?: () => void;
  darkMode: boolean;
}

interface Bank750Progress {
  completedIds: string[];
  currentIndex: number;
}

interface Cases350Progress {
  solvedIds: string[];
  answersById: Record<string, { optionIndex: number; isOptimal: boolean; note: string }>;
  currentIndex: number;
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function MainsPadView({
  dayData,
  aspirantRollId,
  uid = null,
  typedAnswer,
  onUpdateTypedAnswer,
  onMarkEvaluatorCompleted,
  darkMode,
}: MainsPadViewProps) {
  const scope = uid || aspirantRollId || 'local';
  const mainsBankKey = `bharatias_mains750_progress_v1_${scope}`;
  const casesBankKey = `bharatias_mystery350_progress_v1_${scope}`;
  const bankDraftsKey = `bharatias_mains750_drafts_v1_${scope}`;

  const [activeTab, setActiveTab] = useState<MainsPadTab>('evaluator');

  // Sequential 750 Mains Questions state (zero level-locking, auto-advance)
  const [bankProgress, setBankProgress] = useState<Bank750Progress>(() =>
    readJsonStorage<Bank750Progress>(mainsBankKey, {
      completedIds: [],
      currentIndex: 1,
    }),
  );
  const [bankDrafts, setBankDrafts] = useState<Record<string, string>>(() =>
    readJsonStorage<Record<string, string>>(bankDraftsKey, {}),
  );
  const [lastCompletedQuestionNote, setLastCompletedQuestionNote] = useState<string | null>(null);

  // Sequential 350 Mystery Cases state (zero level-locking, auto-advance)
  const [casesProgress, setCasesProgress] = useState<Cases350Progress>(() =>
    readJsonStorage<Cases350Progress>(casesBankKey, {
      solvedIds: [],
      answersById: {},
      currentIndex: 1,
    }),
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [officerNote, setOfficerNote] = useState('');
  const [showClue, setShowClue] = useState(false);
  const [lastSolvedDebrief, setLastSolvedDebrief] = useState<{
    caseItem: MysteryCaseItem;
    chosenIndex: number;
    wasOptimal: boolean;
  } | null>(null);

  useEffect(() => {
    setBankProgress(
      readJsonStorage<Bank750Progress>(mainsBankKey, { completedIds: [], currentIndex: 1 }),
    );
    setBankDrafts(readJsonStorage<Record<string, string>>(bankDraftsKey, {}));
    setCasesProgress(
      readJsonStorage<Cases350Progress>(casesBankKey, {
        solvedIds: [],
        answersById: {},
        currentIndex: 1,
      }),
    );
  }, [mainsBankKey, casesBankKey, bankDraftsKey]);

  useEffect(() => {
    writeJsonStorage(mainsBankKey, bankProgress);
  }, [mainsBankKey, bankProgress]);

  useEffect(() => {
    writeJsonStorage(bankDraftsKey, bankDrafts);
  }, [bankDraftsKey, bankDrafts]);

  useEffect(() => {
    writeJsonStorage(casesBankKey, casesProgress);
  }, [casesBankKey, casesProgress]);

  const activeBankQuestion = useMemo(
    () => getMainsBankQuestion(bankProgress.currentIndex),
    [bankProgress.currentIndex],
  );
  const activeCase = useMemo(
    () => getMysteryCase(casesProgress.currentIndex),
    [casesProgress.currentIndex],
  );

  // Restore saved case selection when navigating solved cases
  useEffect(() => {
    const existing = casesProgress.answersById[activeCase.id];
    setSelectedOption(existing ? existing.optionIndex : null);
    setOfficerNote(existing ? existing.note : '');
    setShowClue(false);
  }, [activeCase.id, casesProgress.answersById]);

  const maxUnlockedQuestion = Math.min(
    TOTAL_MAINS_BANK_QUESTIONS,
    bankProgress.completedIds.length + 1,
  );
  const maxUnlockedCase = Math.min(
    TOTAL_MYSTERY_CASES,
    casesProgress.solvedIds.length + 1,
  );

  const bankCompletionPct = Math.round(
    (bankProgress.completedIds.length / TOTAL_MAINS_BANK_QUESTIONS) * 100,
  );
  const casesCompletionPct = Math.round(
    (casesProgress.solvedIds.length / TOTAL_MYSTERY_CASES) * 100,
  );

  const handleCompleteBankQuestionAndAdvance = () => {
    const completedIdx = activeBankQuestion.index;
    const isLast = completedIdx >= TOTAL_MAINS_BANK_QUESTIONS;
    const nextIdx = isLast ? TOTAL_MAINS_BANK_QUESTIONS : Math.min(TOTAL_MAINS_BANK_QUESTIONS, completedIdx + 1);

    setBankProgress((prev) => {
      const has = prev.completedIds.includes(activeBankQuestion.id);
      return {
        completedIds: has ? prev.completedIds : [...prev.completedIds, activeBankQuestion.id],
        currentIndex: nextIdx,
      };
    });
    recordStudyActivity(scope, 'mains');
    setLastCompletedQuestionNote(
      isLast
        ? `Question ${completedIdx} / ${TOTAL_MAINS_BANK_QUESTIONS} completed. You have cleared the entire 750 Mains Questions Bank.`
        : `Completed Question ${completedIdx} / ${TOTAL_MAINS_BANK_QUESTIONS}. Unlocked & advanced to Question ${nextIdx}.`,
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitMysteryCase = () => {
    if (selectedOption === null) return;
    const solvedCase = activeCase;
    const wasOptimal = selectedOption === solvedCase.optimalOptionIndex;
    const isLast = solvedCase.index >= TOTAL_MYSTERY_CASES;
    const nextIdx = isLast
      ? TOTAL_MYSTERY_CASES
      : Math.min(TOTAL_MYSTERY_CASES, solvedCase.index + 1);

    setCasesProgress((prev) => {
      const solvedSet = prev.solvedIds.includes(solvedCase.id)
        ? prev.solvedIds
        : [...prev.solvedIds, solvedCase.id];
      return {
        solvedIds: solvedSet,
        answersById: {
          ...prev.answersById,
          [solvedCase.id]: {
            optionIndex: selectedOption,
            isOptimal: wasOptimal,
            note: officerNote.trim(),
          },
        },
        currentIndex: nextIdx,
      };
    });

    recordStudyActivity(scope, 'case');
    setLastSolvedDebrief({
      caseItem: solvedCase,
      chosenIndex: selectedOption,
      wasOptimal,
    });
    setSelectedOption(null);
    setOfficerNote('');
    setShowClue(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const difficultyChipClass = (diff: 'Easy' | 'Moderate' | 'Hard') => {
    if (diff === 'Easy') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';
    }
    if (diff === 'Moderate') {
      return 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
    }
    return 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
  };

  return (
    <div className="space-y-6">
      {/* Top PW-Style Header + Clean Sub-Tabs */}
      <section
        className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Open-Access Answer Writing &amp; Case Studio
            </p>
            <h2 className="font-editorial mt-1 text-xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-2xl">
              Mains Pad · 750 Questions &amp; 350 Mystery Cases
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Zero level-locking: practice structured UPSC Mains answer sheets against a live bell timer, work sequentially through 750 graded Mains questions, and solve 350 administrative mystery cases.
            </p>
          </div>

          {/* 3 Clean Stats Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-center dark:border-slate-800 dark:bg-slate-950">
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Mains Bank
              </p>
              <p className="font-mono-code text-sm font-bold text-[#0F172A] dark:text-white">
                {bankProgress.completedIds.length} / {TOTAL_MAINS_BANK_QUESTIONS}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-center dark:border-slate-800 dark:bg-slate-950">
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Mystery Cases
              </p>
              <p className="font-mono-code text-sm font-bold text-[#0F172A] dark:text-white">
                {casesProgress.solvedIds.length} / {TOTAL_MYSTERY_CASES}
              </p>
            </div>
          </div>
        </div>

        {/* Clean Segmented Tab Bar */}
        <div
          role="tablist"
          aria-label="Mains Pad Sections"
          className="mt-5 flex flex-wrap gap-2 border-t border-slate-200/70 pt-4 dark:border-slate-800"
        >
          {[
            {
              id: 'evaluator' as MainsPadTab,
              label: 'Mains Evaluator',
              meta: `Level ${dayData.day} Prompt`,
              icon: PenTool,
            },
            {
              id: 'bank750' as MainsPadTab,
              label: 'Mains Questions (750)',
              meta: `Q${bankProgress.currentIndex} / ${TOTAL_MAINS_BANK_QUESTIONS}`,
              icon: FileText,
            },
            {
              id: 'cases350' as MainsPadTab,
              label: 'Mystery Cases (350)',
              meta: `Case ${casesProgress.currentIndex} / ${TOTAL_MYSTERY_CASES}`,
              icon: Briefcase,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.98] ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-50/90 text-indigo-700 shadow-xs dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200'
                    : 'border-slate-200/80 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                    isActive
                      ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                      : 'bg-white text-slate-500 dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  {tab.meta}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: Standalone Mains Evaluator (Preserves full A4 + Bell Timer + Vision-AI flow) */}
      {activeTab === 'evaluator' && (
        <div className="anim-level-enter">
          <DailyMainsExamDesk
            dayData={dayData}
            aspirantRollId={aspirantRollId}
            uid={uid}
            typedAnswer={typedAnswer}
            onUpdateTypedAnswer={onUpdateTypedAnswer}
            onSubmissionCompleted={onMarkEvaluatorCompleted}
            headerBadgeLabel={`STANDALONE MAINS PAD · LEVEL ${dayData.day}`}
            headerTitle="UPSC Mains Exam & Handwritten Paper Evaluator"
            darkMode={darkMode}
          />
        </div>
      )}

      {/* TAB 2: Sequential 750 Mains Questions Bank (Easy -> Moderate -> Hard, Auto-Advance) */}
      {activeTab === 'bank750' && (
        <div className="anim-level-enter space-y-5">
          {/* Sequential Progress Bar & Controls */}
          <section
            className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${
              darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-white">
                    Question {activeBankQuestion.index} / {TOTAL_MAINS_BANK_QUESTIONS}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-semibold ${difficultyChipClass(
                      activeBankQuestion.difficulty,
                    )}`}
                  >
                    {activeBankQuestion.difficulty}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono-code text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {activeBankQuestion.gsPaper} · {activeBankQuestion.subject}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ordered Easy (1–250) · Moderate (251–500) · Hard (501–750). Evaluate or mark complete to unlock the next question.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={bankProgress.currentIndex <= 1}
                  onClick={() =>
                    setBankProgress((prev) => ({
                      ...prev,
                      currentIndex: Math.max(1, prev.currentIndex - 1),
                    }))
                  }
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={bankProgress.currentIndex >= maxUnlockedQuestion}
                  onClick={() =>
                    setBankProgress((prev) => ({
                      ...prev,
                      currentIndex: Math.min(maxUnlockedQuestion, prev.currentIndex + 1),
                    }))
                  }
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={handleCompleteBankQuestionAndAdvance}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98]"
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>Complete &amp; Next Question</span>
                </button>
              </div>
            </div>

            <div className="mt-3.5 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-[width] duration-500 ease-out dark:bg-indigo-400"
                  style={{ width: `${Math.max(1, bankCompletionPct)}%` }}
                />
              </div>
              <span className="shrink-0 font-mono-code text-xs font-bold text-slate-600 dark:text-slate-300">
                {bankProgress.completedIds.length} / {TOTAL_MAINS_BANK_QUESTIONS} completed
              </span>
            </div>

            {lastCompletedQuestionNote && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{lastCompletedQuestionNote}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setLastCompletedQuestionNote(null)}
                  className="font-mono-code text-[11px] underline"
                >
                  Dismiss
                </button>
              </div>
            )}
          </section>

          {/* Integrated Mains Evaluator Bound to Current 750-Bank Question */}
          <DailyMainsExamDesk
            dayData={dayData}
            aspirantRollId={aspirantRollId}
            uid={uid}
            typedAnswer={bankDrafts[activeBankQuestion.id] ?? ''}
            onUpdateTypedAnswer={(_, text) =>
              setBankDrafts((prev) => ({ ...prev, [activeBankQuestion.id]: text }))
            }
            overrideQuestionSpec={activeBankQuestion.spec}
            headerBadgeLabel={`MAINS BANK · QUESTION ${activeBankQuestion.index} / ${TOTAL_MAINS_BANK_QUESTIONS}`}
            headerTitle={`${activeBankQuestion.topicFocus} (${activeBankQuestion.difficulty})`}
            showFormatTabs={false}
            onSubmissionCompleted={handleCompleteBankQuestionAndAdvance}
            darkMode={darkMode}
          />
        </div>
      )}

      {/* TAB 3: Sequential 350 Real-World Mystery Cases Bank (Easy -> Moderate -> Hard, Auto-Advance) */}
      {activeTab === 'cases350' && (
        <div className="anim-level-enter space-y-5">
          {/* Progress Header */}
          <section
            className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${
              darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
            }`}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-code text-xs font-bold text-[#0F172A] dark:text-white">
                    Case {activeCase.index} / {TOTAL_MYSTERY_CASES}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-semibold ${difficultyChipClass(
                      activeCase.difficulty,
                    )}`}
                  >
                    {activeCase.difficulty}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono-code text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {activeCase.domain}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ordered Easy (1–115) · Moderate (116–235) · Hard (236–350). Solve each administrative mystery to automatically unlock the next field case.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={casesProgress.currentIndex <= 1}
                  onClick={() =>
                    setCasesProgress((prev) => ({
                      ...prev,
                      currentIndex: Math.max(1, prev.currentIndex - 1),
                    }))
                  }
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                  <span>Prev Case</span>
                </button>
                <button
                  type="button"
                  disabled={casesProgress.currentIndex >= maxUnlockedCase}
                  onClick={() =>
                    setCasesProgress((prev) => ({
                      ...prev,
                      currentIndex: Math.min(maxUnlockedCase, prev.currentIndex + 1),
                    }))
                  }
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <span>Next Case</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="mt-3.5 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-[width] duration-500 ease-out dark:bg-emerald-500"
                  style={{ width: `${Math.max(1, casesCompletionPct)}%` }}
                />
              </div>
              <span className="shrink-0 font-mono-code text-xs font-bold text-slate-600 dark:text-slate-300">
                {casesProgress.solvedIds.length} / {TOTAL_MYSTERY_CASES} solved
              </span>
            </div>
          </section>

          {/* Last Solved Case Debrief Banner (Shown cleanly while next case is already open) */}
          {lastSolvedDebrief && (
            <section
              className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${
                lastSolvedDebrief.wasOptimal
                  ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/35'
                  : 'border-amber-200 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/35'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {lastSolvedDebrief.wasOptimal ? (
                    <Award className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" strokeWidth={1.75} />
                  )}
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-[#0F172A] dark:text-white">
                      Case {lastSolvedDebrief.caseItem.index} Recorded —{' '}
                      {lastSolvedDebrief.wasOptimal
                        ? 'Optimal Constitutional & Administrative Action Selected'
                        : `Recommended Action: Option ${String.fromCharCode(65 + lastSolvedDebrief.caseItem.optimalOptionIndex)}`}
                    </p>
                    <p className="leading-relaxed text-slate-700 dark:text-slate-200">
                      {lastSolvedDebrief.caseItem.resolutionVerdict}
                    </p>
                    <p className="font-semibold text-[#B45309] dark:text-amber-300">
                      {lastSolvedDebrief.caseItem.upscEthicalPrinciple}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLastSolvedDebrief(null)}
                  className="font-mono-code text-[11px] font-bold text-slate-600 underline dark:text-slate-300"
                >
                  Close
                </button>
              </div>
            </section>
          )}

          {/* Active Mystery Case Workspace Card */}
          <section
            className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
              darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-4 dark:border-slate-800">
              <div>
                <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
                  {activeCase.roleAssigned} · {activeCase.districtContext}
                </p>
                <h3 className="font-editorial mt-1 text-lg font-bold text-[#0F172A] dark:text-white sm:text-xl">
                  {activeCase.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setShowClue((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
              >
                <Lightbulb className="h-4 w-4 text-[#B45309] dark:text-[#C9A962]" strokeWidth={1.75} />
                <span>{showClue ? 'Hide Investigation Clue' : 'Inspect Field Clue'}</span>
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {activeCase.mysteryBrief}
            </p>

            {showClue && (
              <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs leading-relaxed text-slate-800 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-100">
                <strong className="text-[#B45309] dark:text-amber-300">Forensic / Field Lead: </strong>
                {activeCase.hiddenClue}
              </div>
            )}

            {/* Stakeholders & Statutory Constraints Grid */}
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <Users className="h-4 w-4 text-indigo-500" strokeWidth={1.75} />
                  <span>Key Stakeholders</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeCase.stakeholders.map((st) => (
                    <span
                      key={st}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      {st}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <p className="flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
                  <span>Constraints &amp; Mandate</span>
                </p>
                <ul className="mt-2 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {activeCase.constraints.map((c) => (
                    <li key={c} className="flex items-center gap-1.5">
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Officer Decision Courses */}
            <div className="mt-5 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Select Officer Course of Action
              </p>
              <div className="space-y-2.5">
                {activeCase.options.map((opt, idx) => {
                  const chosen = selectedOption === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedOption(idx)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all duration-200 active:scale-[0.99] ${
                        chosen
                          ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/35'
                          : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-slate-700'
                      }`}
                    >
                      <span
                        className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono-code text-xs font-bold ${
                          chosen
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="leading-relaxed text-slate-800 dark:text-slate-100">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Reasoning Note + Submit Button */}
            <div className="mt-4 space-y-3">
              <textarea
                value={officerNote}
                onChange={(e) => setOfficerNote(e.target.value)}
                rows={3}
                placeholder="Optional officer memo: cite statutory anchor, stakeholder protection, or sequencing rationale..."
                className={`w-full rounded-xl border p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  darkMode
                    ? 'border-slate-700 bg-slate-950 text-slate-100'
                    : 'border-slate-200 bg-slate-50 text-[#0F172A]'
                }`}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono-code text-xs text-slate-500 dark:text-slate-400">
                  {casesProgress.solvedIds.includes(activeCase.id)
                    ? 'Previously solved · You may revise or advance.'
                    : 'Submitting saves completion and reveals the next case automatically.'}
                </span>
                <button
                  type="button"
                  disabled={selectedOption === null}
                  onClick={handleSubmitMysteryCase}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>Submit Case Resolution &amp; Advance</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
