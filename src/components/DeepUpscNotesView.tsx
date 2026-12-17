import { useMemo } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  Compass,
  Landmark,
  Lightbulb,
  Scale,
  Sparkles,
} from 'lucide-react';
import { RotationSubjectUnit } from '../types/curriculum';
import { buildDeepUpscNotes } from '../utils/deepUpscNotes';

export interface DeepUpscNotesViewProps {
  dayNumber: number;
  unit: RotationSubjectUnit;
  darkMode: boolean;
  checkedBullets: Record<string, boolean>;
  onToggleBullet: (bulletKey: string) => void;
  proseClass?: string;
  sectionIdPrefix?: string;
}

export function DeepUpscNotesView({
  dayNumber,
  unit,
  darkMode,
  checkedBullets,
  onToggleBullet,
  proseClass = 'text-sm sm:text-base leading-relaxed',
  sectionIdPrefix = 'sec',
}: DeepUpscNotesViewProps) {
  const pack = useMemo(() => buildDeepUpscNotes(unit), [unit]);

  const cardBase = darkMode
    ? 'border-slate-800 bg-slate-900 text-slate-100'
    : 'border-slate-200 bg-white text-[#0F172A] shadow-xs';

  const subCardBase = darkMode
    ? 'border-slate-800 bg-slate-950 text-slate-200'
    : 'border-slate-200/80 bg-[#FAF9F6] text-slate-800';

  return (
    <div className="min-w-0 space-y-4">
      {/* 01 · Big Picture & Core Concept */}
      <section
        id={`${sectionIdPrefix}-01`}
        className={`rounded-2xl border border-l-4 border-l-emerald-600 p-4 sm:p-5 ${cardBase}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-code inline-flex h-6 items-center rounded bg-emerald-600 px-2 text-[10px] font-extrabold text-white">
            01
          </span>
          <h4 className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Big Picture &amp; Core Concept (3-Min Plain English)</span>
          </h4>
        </div>
        <p className={`font-editorial mt-2.5 break-words ${proseClass}`}>
          {pack.part01BigPicture.summary}
        </p>
        <p className="mt-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 break-words text-sm leading-relaxed text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <strong>Why It Matters for UPSC:</strong> {pack.part01BigPicture.whyItExists}
        </p>
      </section>

      {/* 02 · Everyday Analogy */}
      <section
        id={`${sectionIdPrefix}-02`}
        className={`rounded-2xl border border-l-4 border-l-[#B45309] p-4 sm:p-5 ${
          darkMode
            ? 'border-amber-900/70 bg-amber-950/25 text-slate-100'
            : 'border-amber-200 bg-[#FAF9F6] text-[#0F172A]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-code inline-flex h-6 items-center rounded bg-[#B45309] px-2 text-[10px] font-extrabold text-white">
            02
          </span>
          <h4 className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
            <span>Everyday Analogy</span>
          </h4>
        </div>
        <p className={`mt-2.5 break-words ${proseClass} text-slate-700 dark:text-slate-200`}>
          {pack.part02Analogy}
        </p>
      </section>

      {/* 03 · Deep Conceptual Breakdown (Sub-Topic Wise) */}
      <section
        id={`${sectionIdPrefix}-03`}
        className={`rounded-2xl border border-l-4 border-l-[#0F172A] p-4 sm:p-5 dark:border-l-amber-500 ${cardBase}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-code inline-flex h-6 items-center rounded bg-[#0F172A] px-2 text-[10px] font-extrabold text-amber-300 dark:bg-[#B45309] dark:text-white">
            03
          </span>
          <h4 className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-amber-300">
            <BookMarked className="h-3.5 w-3.5 shrink-0" />
            <span>Deep Conceptual Breakdown (Sub-Topic Wise)</span>
          </h4>
        </div>

        <div className="mt-3 space-y-3">
          {pack.part03ConceptualBreakdown.map((sub, sIdx) => (
            <div key={`${sub.heading}-${sIdx}`} className={`rounded-xl border p-3.5 ${subCardBase}`}>
              <p className="font-editorial break-words text-sm font-bold text-[#0F172A] sm:text-base dark:text-amber-300">
                {sIdx + 1}. {sub.heading}
              </p>
              <p className={`mt-1.5 break-words ${proseClass} text-slate-700 dark:text-slate-200`}>
                {sub.overview}
              </p>
              <ul className="mt-2.5 space-y-1.5">
                {sub.keyPoints.map((kp, kIdx) => (
                  <li
                    key={kIdx}
                    className="flex items-start gap-2 break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B45309]" />
                    <span>
                      <strong className="text-[#0F172A] dark:text-amber-300">{kp.lead}:</strong>{' '}
                      {kp.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 04 · Constitutional / Statutory / Historical Anchor */}
      <section
        id={`${sectionIdPrefix}-04`}
        className={`rounded-2xl border border-l-4 border-l-sky-700 p-4 sm:p-5 ${cardBase}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-code inline-flex h-6 items-center rounded bg-sky-700 px-2 text-[10px] font-extrabold text-white">
            04
          </span>
          <h4 className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-800 dark:text-sky-300">
            <Landmark className="h-3.5 w-3.5 shrink-0" />
            <span>Constitutional / Statutory / Historical Anchor</span>
          </h4>
        </div>

        <ul className="mt-3 space-y-2">
          {pack.part04ConstitutionalHistoricalAnchors.anchors.map((anchor) => (
            <li
              key={anchor}
              className={`rounded-xl border px-3.5 py-2.5 break-words text-sm leading-relaxed ${subCardBase}`}
            >
              {anchor}
            </li>
          ))}
        </ul>
        <p className="mt-2.5 text-xs italic text-slate-500 dark:text-slate-400">
          Verified Source Reference: {pack.part04ConstitutionalHistoricalAnchors.citation}
        </p>
      </section>

      {/* 05 · Real-World Indian Examples, Data & Case Studies */}
      <section
        id={`${sectionIdPrefix}-05`}
        className={`rounded-2xl border border-l-4 border-l-teal-700 p-4 sm:p-5 ${cardBase}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-code inline-flex h-6 items-center rounded bg-teal-700 px-2 text-[10px] font-extrabold text-white">
            05
          </span>
          <h4 className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-800 dark:text-teal-300">
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span>Real-World Indian Examples, Data &amp; Case Studies</span>
          </h4>
        </div>

        <ul className="mt-3 space-y-2">
          {pack.part05IndianExamplesAndCases.map((example, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 break-words text-sm leading-relaxed ${subCardBase}`}
            >
              <span className="font-mono-code mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700/15 text-[10px] font-bold text-teal-800 dark:text-teal-300">
                {idx + 1}
              </span>
              <span>{example}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 06 · Mains Analytical Framework (GS Answer Ready) */}
      <section
        id={`${sectionIdPrefix}-06`}
        className={`rounded-2xl border border-l-4 border-l-[#0F172A] p-4 sm:p-5 dark:border-l-amber-400 ${cardBase}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-code inline-flex h-6 items-center rounded bg-[#0F172A] px-2 text-[10px] font-extrabold text-amber-300 dark:bg-[#B45309] dark:text-white">
            06
          </span>
          <h4 className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-amber-300">
            <Scale className="h-3.5 w-3.5 shrink-0" />
            <span>Mains Analytical Framework (GS Answer Ready)</span>
          </h4>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/30">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              Arguments For / Significance
            </p>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-emerald-950 dark:text-emerald-100">
              {pack.part06MainsFramework.argumentsFor.map((item, idx) => (
                <li key={idx} className="break-words">
                  • {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-900 dark:bg-rose-950/30">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-rose-800 dark:text-rose-300">
              Key Challenges / Criticisms
            </p>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-rose-950 dark:text-rose-100">
              {pack.part06MainsFramework.challenges.map((item, idx) => (
                <li key={idx} className="break-words">
                  • {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 dark:border-sky-900 dark:bg-sky-950/30">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-sky-800 dark:text-sky-300">
              Way Forward / Reforms
            </p>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-sky-950 dark:text-sky-100">
              {pack.part06MainsFramework.wayForward.map((item, idx) => (
                <li key={idx} className="break-words">
                  • {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Sample Mains Practice Question */}
        <div
          className={`mt-3 rounded-xl border border-amber-300 bg-amber-50/70 p-3.5 dark:border-amber-800 dark:bg-amber-950/25`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
              Sample Mains Practice Question
            </p>
            <span className="rounded bg-[#0F172A] px-2 py-0.5 font-mono-code text-[10px] font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
              {pack.part06MainsFramework.practiceQuestion.marksLabel}
            </span>
          </div>
          <p className={`font-editorial mt-2 font-semibold break-words ${proseClass}`}>
            {pack.part06MainsFramework.practiceQuestion.prompt}
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs leading-relaxed text-slate-700 sm:grid-cols-3 dark:text-slate-200">
            <div className="rounded-lg border border-amber-200 bg-white/90 p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <strong className="text-[#B45309] dark:text-amber-300">Intro:</strong>{' '}
              {pack.part06MainsFramework.practiceQuestion.structureHint.intro}
            </div>
            <div className="rounded-lg border border-amber-200 bg-white/90 p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <strong className="text-[#B45309] dark:text-amber-300">Body:</strong>{' '}
              {pack.part06MainsFramework.practiceQuestion.structureHint.body}
            </div>
            <div className="rounded-lg border border-amber-200 bg-white/90 p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <strong className="text-[#B45309] dark:text-amber-300">Conclusion:</strong>{' '}
              {pack.part06MainsFramework.practiceQuestion.structureHint.conclusion}
            </div>
          </div>
        </div>
      </section>

      {/* 07 · Prelims High-Yield Pointers & Traps */}
      <section
        id={`${sectionIdPrefix}-07`}
        className={`rounded-2xl border border-l-4 border-l-rose-600 p-4 sm:p-5 ${
          darkMode
            ? 'border-rose-900/70 bg-rose-950/25 text-slate-100'
            : 'border-amber-300 bg-amber-50/80 text-[#0F172A]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-code inline-flex h-6 items-center rounded bg-rose-700 px-2 text-[10px] font-extrabold text-white">
            07
          </span>
          <h4 className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-800 dark:text-rose-300">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Prelims High-Yield Pointers &amp; Traps</span>
          </h4>
        </div>

        <p className={`mt-2.5 break-words font-semibold ${proseClass} text-slate-900 dark:text-white`}>
          #1 Prelims Option Trap: {pack.part07PrelimsPointersAndTraps.primaryTrap}
        </p>

        <ul className="mt-2.5 space-y-1.5">
          {pack.part07PrelimsPointersAndTraps.verificationChecks.map((chk, idx) => (
            <li
              key={idx}
              className="rounded-lg border border-amber-200/80 bg-white/85 px-3 py-2 break-words text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <strong>Statement Check {idx + 1}:</strong> {chk}
            </li>
          ))}
        </ul>
      </section>

      {/* 08 · Rapid Revision Summary & Glossary */}
      <section
        id={`${sectionIdPrefix}-08`}
        className={`rounded-2xl border border-l-4 border-l-indigo-700 p-4 sm:p-5 ${cardBase}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-code inline-flex h-6 items-center rounded bg-indigo-700 px-2 text-[10px] font-extrabold text-white">
            08
          </span>
          <h4 className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
            Rapid Revision Summary &amp; Glossary ({pack.part08RapidRevision.recallBullets.length} Recall Points)
          </h4>
        </div>

        <div className="mt-3 space-y-1.5">
          {pack.part08RapidRevision.recallBullets.map((bullet, bIdx) => {
            const bKey = `${dayNumber}-${unit.subject}-bullet-${bIdx}`;
            const checked = Boolean(checkedBullets[bKey]);
            return (
              <button
                key={bIdx}
                type="button"
                onClick={() => onToggleBullet(bKey)}
                className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left break-words text-sm leading-relaxed transition ${
                  checked
                    ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 line-through dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : `${subCardBase} hover:border-[#B45309]/60`
                }`}
              >
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    checked ? 'text-emerald-600' : 'text-slate-400 dark:text-slate-600'
                  }`}
                />
                <span>{bullet}</span>
              </button>
            );
          })}
        </div>

        {pack.part08RapidRevision.glossary.length > 0 && (
          <dl className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-200/80 pt-3.5 md:grid-cols-2 dark:border-slate-800">
            {pack.part08RapidRevision.glossary.map((item) => (
              <div key={item.term} className={`rounded-xl border px-3.5 py-2.5 break-words text-sm ${subCardBase}`}>
                <dt className="font-bold text-[#0F172A] dark:text-amber-300">{item.term}</dt>
                <dd className="mt-0.5 text-slate-600 dark:text-slate-300">{item.meaning}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </div>
  );
}
