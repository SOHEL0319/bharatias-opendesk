import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Lightbulb,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  getMysteryCase,
  MysteryCaseItem,
  TOTAL_MYSTERY_CASES,
} from '../data/mysteryCases350';
import { recordStudyActivity } from '../utils/studyStreak';

interface CaseFilesViewProps {
  aspirantRollId: string;
  uid?: string | null;
  darkMode: boolean;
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

export function CaseFilesView({
  aspirantRollId,
  uid = null,
  darkMode,
}: CaseFilesViewProps) {
  const scope = uid || aspirantRollId || 'local';
  const casesBankKey = `bharatias_mystery350_progress_v1_${scope}`;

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
  const [activeMobileStep, setActiveMobileStep] = useState<'scenario' | 'dilemma' | 'decision' | 'model'>('scenario');
  const [lastSolvedDebrief, setLastSolvedDebrief] = useState<{
    caseItem: MysteryCaseItem;
    chosenIndex: number;
    wasOptimal: boolean;
  } | null>(null);

  useEffect(() => {
    setCasesProgress(
      readJsonStorage<Cases350Progress>(casesBankKey, {
        solvedIds: [],
        answersById: {},
        currentIndex: 1,
      }),
    );
  }, [casesBankKey]);

  useEffect(() => {
    writeJsonStorage(casesBankKey, casesProgress);
  }, [casesBankKey, casesProgress]);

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

  const maxUnlockedCase = Math.min(
    TOTAL_MYSTERY_CASES,
    casesProgress.solvedIds.length + 1,
  );

  const casesCompletionPct = Math.round(
    (casesProgress.solvedIds.length / TOTAL_MYSTERY_CASES) * 100,
  );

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
    setActiveMobileStep('model');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadCaseBrief = () => {
    const existing = casesProgress.answersById[activeCase.id];
    const lines = [
      `BHARATIAS OPENDESK — CASE FILE #${activeCase.index}`,
      '==================================================',
      `Title: ${activeCase.title}`,
      `Role & Context: ${activeCase.roleAssigned} · ${activeCase.districtContext}`,
      `Domain: ${activeCase.domain} · Difficulty: ${activeCase.difficulty}`,
      '',
      'SCENARIO',
      activeCase.mysteryBrief,
      '',
      'KEY STAKEHOLDERS',
      activeCase.stakeholders.join(', '),
      '',
      'CONSTRAINTS & MANDATE',
      ...activeCase.constraints.map((c) => `- ${c}`),
      '',
      'OPTIONS',
      ...activeCase.options.map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}`),
      ...(existing
        ? [
            '',
            `YOUR SELECTION: Option ${String.fromCharCode(65 + existing.optionIndex)}`,
            existing.note ? `YOUR MEMO: ${existing.note}` : '',
            `RECOMMENDED VERDICT: Option ${String.fromCharCode(65 + activeCase.optimalOptionIndex)} — ${activeCase.resolutionVerdict}`,
            `ETHICAL PRINCIPLE: ${activeCase.upscEthicalPrinciple}`,
          ]
        : []),
    ].filter(Boolean);
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BharatIAS-Case-${activeCase.index}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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
      {/* Top PW-Style Case Files Banner */}
      <section
        className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Briefcase className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="hidden font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-500 lg:block dark:text-slate-400">
                Open-Access Administrative Simulation Bank
              </p>
              <h2 className="font-editorial text-lg font-bold tracking-tight text-[#0F172A] sm:mt-1 sm:text-2xl dark:text-white">
                Case Files · {TOTAL_MYSTERY_CASES} Real-World Cases
              </h2>
              <p className="mt-1 hidden max-w-2xl text-sm text-slate-600 lg:block dark:text-slate-400">
                Solve graded real-world governance, ethics, law-and-order, disaster, and policy mystery cases sequentially from Easy to Hard with zero level locking.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2 text-center dark:border-slate-800 dark:bg-slate-950">
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Solved
              </p>
              <p className="font-mono-code text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
                {casesProgress.solvedIds.length} / {TOTAL_MYSTERY_CASES}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadCaseBrief}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Download</span>
            </button>
          </div>
        </div>
      </section>

      {/* Progress Header & Navigation */}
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
            <p className="hidden text-xs text-slate-500 lg:block dark:text-slate-400">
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

      {/* Last Solved Case Debrief Banner */}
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

      {/* Mobile (< lg): 4 Step Coursera Case Cards (One Open at a Time) */}
      <div className="space-y-2.5 lg:hidden">
        {(
          [
            { id: 'scenario', stepNum: '01', title: 'Scenario' },
            { id: 'dilemma', stepNum: '02', title: 'Key Dilemma' },
            { id: 'decision', stepNum: '03', title: 'Your Decision' },
            { id: 'model', stepNum: '04', title: 'Model Answer' },
          ] as const
        ).map((step) => {
          const isOpen = activeMobileStep === step.id;
          const isSolved = casesProgress.solvedIds.includes(activeCase.id);
          return (
            <section
              key={step.id}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setActiveMobileStep(step.id)}
                aria-expanded={isOpen}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`rounded-lg px-2 py-0.5 font-mono-code text-[11px] font-bold ${
                      isOpen
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {step.stepNum}
                  </span>
                  <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {step.title}
                  </span>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={2}
                />
              </button>

              {isOpen && (
                <div className="space-y-3 border-t border-slate-100 px-4 py-3.5 dark:border-slate-800">
                  {step.id === 'scenario' && (
                    <>
                      <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                        {activeCase.roleAssigned} · {activeCase.districtContext}
                      </p>
                      <h3 className="font-editorial text-base font-bold text-slate-900 dark:text-white">
                        {activeCase.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {activeCase.mysteryBrief}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowClue((v) => !v)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
                      >
                        <Lightbulb className="h-4 w-4 text-indigo-600 dark:text-amber-400" strokeWidth={1.75} />
                        <span>{showClue ? 'Hide Clue' : 'Inspect Clue'}</span>
                      </button>
                      {showClue && (
                        <p className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-slate-800 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-slate-200">
                          {activeCase.hiddenClue}
                        </p>
                      )}
                    </>
                  )}

                  {step.id === 'dilemma' && (
                    <div className="space-y-3">
                      <div>
                        <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500">
                          Key Stakeholders
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {activeCase.stakeholders.map((st) => (
                            <span
                              key={st}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {st}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="font-mono-code text-[10px] font-bold uppercase text-slate-500">
                          Constraints &amp; Mandate
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                          {activeCase.constraints.map((c) => (
                            <li key={c}>• {c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {step.id === 'decision' && (
                    <div className="space-y-2.5">
                      {activeCase.options.map((opt, idx) => {
                        const chosen = selectedOption === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedOption(idx)}
                            className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition ${
                              chosen
                                ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-950/35'
                                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/50'
                            }`}
                          >
                            <span
                              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono-code text-[11px] font-bold ${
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
                      <textarea
                        value={officerNote}
                        onChange={(e) => setOfficerNote(e.target.value)}
                        rows={3}
                        placeholder="Optional officer memo..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        disabled={selectedOption === null}
                        onClick={handleSubmitMysteryCase}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-45"
                      >
                        <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                        <span>Submit Decision</span>
                      </button>
                    </div>
                  )}

                  {step.id === 'model' && (
                    <div className="space-y-2.5 text-xs">
                      {lastSolvedDebrief ? (
                        <>
                          <p className="font-bold text-slate-900 dark:text-white">
                            Case {lastSolvedDebrief.caseItem.index}: Option {String.fromCharCode(65 + lastSolvedDebrief.caseItem.optimalOptionIndex)} Recommended
                          </p>
                          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                            {lastSolvedDebrief.caseItem.resolutionVerdict}
                          </p>
                          <p className="font-semibold text-indigo-700 dark:text-indigo-300">
                            {lastSolvedDebrief.caseItem.upscEthicalPrinciple}
                          </p>
                        </>
                      ) : isSolved ? (
                        <>
                          <p className="font-bold text-slate-900 dark:text-white">
                            Recommended: Option {String.fromCharCode(65 + activeCase.optimalOptionIndex)}
                          </p>
                          <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                            {activeCase.resolutionVerdict}
                          </p>
                          <p className="font-semibold text-indigo-700 dark:text-indigo-300">
                            {activeCase.upscEthicalPrinciple}
                          </p>
                        </>
                      ) : (
                        <p className="text-slate-600 dark:text-slate-400">
                          Select your course of action in Step 03 first to unlock the official Officer Model Answer and ethical reasoning.
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={handleDownloadCaseBrief}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white"
                      >
                        <Download className="h-4 w-4" strokeWidth={1.75} />
                        <span>Download</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Desktop (lg+): Active Mystery Case Workspace Card */}
      <section
        className={`hidden rounded-2xl border p-5 shadow-sm sm:p-6 lg:block ${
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
  );
}
