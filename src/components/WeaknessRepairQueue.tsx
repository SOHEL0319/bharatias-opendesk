import { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, Layers, RotateCcw, Target } from 'lucide-react';
import {
  createRedemptionDrill,
  getMistakeVaultEntries,
  markMistakeMastered,
  MistakeVaultEntry,
  recordRedemptionFailure,
  subscribeToMistakeVault,
} from '../services/mistakeVaultService';
import { isBookmarked, toggleBookmark } from '../utils/bookmarksStore';

const DRILL_LENGTH = 15;

export function WeaknessRepairQueue({
  darkMode,
  uid = null,
  onOpenFlashcards,
}: {
  darkMode: boolean;
  uid?: string | null;
  onOpenFlashcards?: () => void;
}) {
  const [vault, setVault] = useState<MistakeVaultEntry[]>(() => getMistakeVaultEntries(uid));
  const [drill, setDrill] = useState<MistakeVaultEntry[]>([]);
  const [position, setPosition] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [bookmarkTick, setBookmarkTick] = useState(0);
  const bookmarkScope = uid || 'local';

  useEffect(() => {
    setVault(getMistakeVaultEntries(uid));
    return subscribeToMistakeVault(() => setVault(getMistakeVaultEntries(uid)));
  }, [uid]);

  const unresolved = vault.filter((entry) => !entry.mastered);
  const dueEntries = vault.filter(
    (entry) =>
      entry.source === 'prelims' &&
      !entry.mastered &&
      entry.options.length > 1 &&
      (!entry.nextReviewAt || Date.parse(entry.nextReviewAt) <= Date.now()),
  );
  const nextScheduledReview = unresolved
    .filter((entry) => entry.nextReviewAt && Date.parse(entry.nextReviewAt) > Date.now())
    .sort((first, second) => Date.parse(first.nextReviewAt) - Date.parse(second.nextReviewAt))[0]
    ?.nextReviewAt;
  const active = drill[position];

  const startDrill = () => {
    setDrill(createRedemptionDrill(DRILL_LENGTH, uid));
    setPosition(0);
    setSelected(null);
    setChecked(false);
  };

  const submitAnswer = () => {
    if (!active || selected === null) return;
    setChecked(true);
    if (selected === active.correctIndex) markMistakeMastered(active.id, uid);
    else recordRedemptionFailure(active.id, uid);
  };

  const nextQuestion = () => {
    setPosition((previous) => previous + 1);
    setSelected(null);
    setChecked(false);
    setVault(getMistakeVaultEntries(uid));
  };

  return (
    <section
      className={`rounded-2xl border p-4 shadow-xs ${
        darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Target className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Weakness Repair Queue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {unresolved.length} unresolved vault items · 15-question Redemption Drill
            </p>
          </div>
        </div>
        {!active && drill.length === 0 && (
          <div className="grid grid-cols-1 gap-2.5 sm:flex sm:items-center">
            {onOpenFlashcards && (
              <button
                type="button"
                onClick={onOpenFlashcards}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-200 active:scale-[0.98] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Layers className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                <span>Flashcard Review</span>
              </button>
            )}
            <button
              type="button"
              onClick={startDrill}
              disabled={dueEntries.length === 0}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Start Redemption Drill</span>
            </button>
          </div>
        )}
      </div>

      {vault.length === 0 && (
        <p className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200">
          No captured mistakes yet. Incorrect CBT answers and Mains omissions will appear here automatically.
        </p>
      )}
      {vault.length > 0 && !active && drill.length === 0 && (
        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
          {unresolved.length === 0
            ? 'All captured items are mastered. New mistakes will be added automatically.'
            : dueEntries.length > 0
              ? 'Your highest-miss topics are due for targeted revision.'
              : nextScheduledReview
                ? `Spaced review scheduled for ${new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(nextScheduledReview))}.`
                : 'Mains omissions are saved in the vault for focused review.'}
        </p>
      )}

      {active && position < drill.length && (
        <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
              Redemption {position + 1} / {drill.length} · Level {active.levelNumber} · {active.gsPaper}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-bt={bookmarkTick}
                onClick={() => {
                  toggleBookmark(bookmarkScope, {
                    id: `mcq_${active.id}`,
                    kind: 'mcq',
                    title: active.questionStem,
                    subtitle:
                      typeof active.correctIndex === 'number' && active.options[active.correctIndex]
                        ? `Answer: ${active.options[active.correctIndex]}`
                        : active.topic,
                    detail: active.explanation,
                    levelNumber: active.levelNumber,
                    tag: active.gsPaper,
                  });
                  setBookmarkTick((t) => t + 1);
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition ${
                  isBookmarked(bookmarkScope, `mcq_${active.id}`)
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Bookmark className="h-3 w-3" strokeWidth={1.75} />
                <span>{isBookmarked(bookmarkScope, `mcq_${active.id}`) ? 'Saved' : 'Save MCQ'}</span>
              </button>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">Prior misses: {active.missedCount}</p>
            </div>
          </div>
          <h3 className="mt-2 text-sm font-bold leading-relaxed text-slate-900 dark:text-white">{active.questionStem}</h3>
          <div className="mt-3 grid gap-2">
            {active.options.map((option, index) => {
              const isCorrect = index === active.correctIndex;
              const isSelected = selected === index;
              const stateClass = checked && isCorrect
                ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                : checked && isSelected
                  ? 'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-500/60 dark:bg-rose-950/40 dark:text-rose-200'
                  : isSelected
                    ? 'border-indigo-500 bg-indigo-50 text-slate-900 ring-1 ring-indigo-500 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200';
              return (
                <button key={index} type="button" disabled={checked} onClick={() => setSelected(index)} className={`flex items-start gap-2 rounded-xl border p-2.5 text-left text-xs transition ${stateClass}`}>
                  <span className="font-mono-code font-bold text-indigo-600 dark:text-indigo-400">{String.fromCharCode(65 + index)}.</span>
                  <span>{option}</span>
                </button>
              );
            })}
          </div>
          {checked && (
            <div className={`mt-3 flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${selected === active.correctIndex ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200' : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'}`}>
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
              <div><p className="font-bold">{selected === active.correctIndex ? 'Mastered and removed from the active queue.' : 'Keep this concept in your repair queue.'}</p><p className="mt-1">{active.explanation}</p></div>
            </div>
          )}
          <div className="mt-3 flex justify-end">
            {!checked ? (
              <button type="button" onClick={submitAnswer} disabled={selected === null} className="min-h-10 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40">Check answer</button>
            ) : (
              <button type="button" onClick={nextQuestion} className="min-h-10 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700">{position + 1 === drill.length ? 'Finish drill' : 'Next question'}</button>
            )}
          </div>
        </div>
      )}
      {drill.length > 0 && position >= drill.length && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Redemption Drill complete. Correctly answered items are marked mastered.</p>
          <button type="button" onClick={() => { setDrill([]); setPosition(0); setVault(getMistakeVaultEntries(uid)); }} className="min-h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">Close drill</button>
        </div>
      )}
    </section>
  );
}