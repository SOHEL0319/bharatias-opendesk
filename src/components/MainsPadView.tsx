import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  PenTool,
} from 'lucide-react';
import { CanonicalLevelRecord } from '../types/curriculum';
import {
  getMainsBankQuestion,
  TOTAL_MAINS_BANK_QUESTIONS,
} from '../data/mainsQuestions750';
import { DailyMainsExamDesk } from './DailyMainsExamDesk';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { recordStudyActivity } from '../utils/studyStreak';
import { PARTNER_VIEW_TITLES } from '../utils/specialMode';

export type MainsPadTab = 'evaluator' | 'bank750';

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
  const partnerActive = useSpecialPartnerMode();
  const scope = uid || aspirantRollId || 'local';
  const mainsBankKey = `bharatias_mains750_progress_v1_${scope}`;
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

  useEffect(() => {
    setBankProgress(
      readJsonStorage<Bank750Progress>(mainsBankKey, { completedIds: [], currentIndex: 1 }),
    );
    setBankDrafts(readJsonStorage<Record<string, string>>(bankDraftsKey, {}));
  }, [mainsBankKey, bankDraftsKey]);

  useEffect(() => {
    writeJsonStorage(mainsBankKey, bankProgress);
  }, [mainsBankKey, bankProgress]);

  useEffect(() => {
    writeJsonStorage(bankDraftsKey, bankDrafts);
  }, [bankDraftsKey, bankDrafts]);

  const activeBankQuestion = useMemo(
    () => getMainsBankQuestion(bankProgress.currentIndex),
    [bankProgress.currentIndex],
  );

  const maxUnlockedQuestion = Math.min(
    TOTAL_MAINS_BANK_QUESTIONS,
    bankProgress.completedIds.length + 1,
  );

  const bankCompletionPct = Math.round(
    (bankProgress.completedIds.length / TOTAL_MAINS_BANK_QUESTIONS) * 100,
  );

  const handleCompleteBankQuestionAndAdvance = () => {
    const completedIdx = activeBankQuestion.index;
    const isLast = completedIdx >= TOTAL_MAINS_BANK_QUESTIONS;
    const nextIdx = isLast
      ? TOTAL_MAINS_BANK_QUESTIONS
      : Math.min(TOTAL_MAINS_BANK_QUESTIONS, completedIdx + 1);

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
      {/* Top PW-Style Header + Clean 2-Tab Bar */}
      <section
        className={`border p-5 shadow-sm sm:p-6 ${
          partnerActive
            ? 'partner-glass-card rounded-3xl bg-white dark:bg-zinc-950/90'
            : darkMode
              ? 'rounded-2xl border-slate-800 bg-slate-900'
              : 'rounded-2xl border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="hidden font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-500 lg:block dark:text-slate-400">
              {partnerActive ? 'Graceful Structure · For Mrs Naziya 💋' : 'Open-Access UPSC Mains Answer Writing Desk'}
            </p>
            <h2 className="font-editorial text-lg font-bold tracking-tight text-[#0F172A] sm:mt-1 sm:text-2xl dark:text-white">
              {partnerActive ? PARTNER_VIEW_TITLES.mains : 'Mains Pad'}
            </h2>
            <p className="mt-1 hidden max-w-2xl text-sm text-slate-600 lg:block dark:text-slate-400">
              Zero level-locking: practice structured A4 UPSC Mains answer sheets against a live bell timer and work sequentially through 750 graded Mains questions.
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-center dark:border-slate-800 dark:bg-slate-950">
            <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
              750 Bank
            </p>
            <p className="font-mono-code text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
              {bankProgress.completedIds.length} / {TOTAL_MAINS_BANK_QUESTIONS}
            </p>
          </div>
        </div>

        {/* Clean 2-Tab Bar */}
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

      {/* TAB 1: Standalone Mains Evaluator */}
      {activeTab === 'evaluator' && (
        <div className="anim-level-enter">
          <DailyMainsExamDesk
            dayData={dayData}
            aspirantRollId={aspirantRollId}
            uid={uid}
            typedAnswer={typedAnswer}
            onUpdateTypedAnswer={onUpdateTypedAnswer}
            onSubmissionCompleted={onMarkEvaluatorCompleted}
            headerBadgeLabel={`MAINS PAD · LEVEL ${dayData.day}`}
            headerTitle="UPSC Mains Exam & Handwritten Paper Evaluator"
            darkMode={darkMode}
          />
        </div>
      )}

      {/* TAB 2: Sequential 750 Mains Questions Bank (Easy -> Moderate -> Hard, Auto-Advance) */}
      {activeTab === 'bank750' && (
        <div className="anim-level-enter space-y-5">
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
                <p className="hidden text-xs text-slate-500 lg:block dark:text-slate-400">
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
    </div>
  );
}
