import { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2, RotateCcw, Sparkles, Target } from 'lucide-react';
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
    <section className={`rounded-xl border p-4 ${darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0F172A] text-amber-300"><Target className="h-4 w-4" /></div>
          <div>
            <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-white">Weakness Repair Queue</h2>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">{unresolved.length} unresolved vault items · 15-question Redemption Drill</p>
          </div>
        </div>
        {!active && drill.length === 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {onOpenFlashcards && (
              <button
                type="button"
                onClick={onOpenFlashcards}
                className="btn-luxury inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#C9A962]/60 bg-[#090A0E] px-3.5 py-2 text-xs font-bold text-[#C9A962] hover:bg-[#141720]"
              >
                <Sparkles className="h-3.5 w-3.5" /> Flashcard Review
              </button>
            )}
            <button type="button" onClick={startDrill} disabled={dueEntries.length === 0} className="btn-luxury inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#B45309] px-3.5 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-45">
              <RotateCcw className="h-3.5 w-3.5" /> Start Redemption Drill
            </button>
          </div>
        )}
      </div>

      {vault.length === 0 && <p className="mt-3 border-l-2 border-emerald-500 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">No captured mistakes yet. Incorrect CBT answers and Mains omissions will appear here automatically.</p>}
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
        <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-code text-[10px] font-bold uppercase text-[#B45309]">Redemption {position + 1} / {drill.length} · Level {active.levelNumber} · {active.gsPaper}</p>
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
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                  isBookmarked(bookmarkScope, `mcq_${active.id}`)
                    ? 'border-[#B48A3E] bg-[#C9A962] text-[#0F172A]'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-[#C9A962]'
                }`}
              >
                <Bookmark className="h-3 w-3" />
                <span>{isBookmarked(bookmarkScope, `mcq_${active.id}`) ? 'Saved ✓' : 'Save MCQ'}</span>
              </button>
              <p className="text-[10px] text-slate-500">Prior misses: {active.missedCount}</p>
            </div>
          </div>
          <h3 className="mt-2 text-sm font-bold leading-relaxed text-[#0F172A] dark:text-white">{active.questionStem}</h3>
          <div className="mt-3 grid gap-2">
            {active.options.map((option, index) => {
              const isCorrect = index === active.correctIndex;
              const isSelected = selected === index;
              const stateClass = checked && isCorrect
                ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                : checked && isSelected
                  ? 'border-rose-400 bg-rose-50 text-rose-900'
                  : isSelected
                    ? 'border-[#B45309] bg-amber-50 text-[#0F172A]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#B45309] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200';
              return (
                <button key={index} type="button" disabled={checked} onClick={() => setSelected(index)} className={`flex items-start gap-2 rounded-md border p-2.5 text-left text-xs ${stateClass}`}>
                  <span className="font-mono-code font-bold">{String.fromCharCode(65 + index)}.</span>{option}
                </button>
              );
            })}
          </div>
          {checked && (
            <div className={`mt-3 flex items-start gap-2 border p-3 text-xs leading-relaxed ${selected === active.correctIndex ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-950'}`}>
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div><p className="font-bold">{selected === active.correctIndex ? 'Mastered and removed from the active queue.' : 'Keep this concept in your repair queue.'}</p><p className="mt-1">{active.explanation}</p></div>
            </div>
          )}
          <div className="mt-3 flex justify-end">
            {!checked ? (
              <button type="button" onClick={submitAnswer} disabled={selected === null} className="min-h-10 rounded-md bg-[#0F172A] px-4 text-xs font-bold text-white disabled:opacity-40">Check answer</button>
            ) : (
              <button type="button" onClick={nextQuestion} className="min-h-10 rounded-md bg-[#0F172A] px-4 text-xs font-bold text-white">{position + 1 === drill.length ? 'Finish drill' : 'Next question'}</button>
            )}
          </div>
        </div>
      )}
      {drill.length > 0 && position >= drill.length && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">Redemption Drill complete. Correctly answered items are marked mastered.</p>
          <button type="button" onClick={() => { setDrill([]); setPosition(0); setVault(getMistakeVaultEntries(uid)); }} className="min-h-9 rounded-md border border-slate-300 px-3 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200">Close drill</button>
        </div>
      )}
    </section>
  );
}