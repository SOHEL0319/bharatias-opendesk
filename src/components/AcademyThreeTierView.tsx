import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  FileText,
  Landmark,
  Lightbulb,
  Scale,
  Sparkles,
  Table2,
  Zap,
} from 'lucide-react';
import { AcademyUnitEnrichment, RotationSubjectUnit } from '../types/curriculum';
import { buildDeepUpscNotes } from '../utils/deepUpscNotes';
import { getCachedAcademyEnrichment, loadAcademyEnrichmentForUnit } from '../utils/academyEnrichmentLoader';

export type AcademyReadingTab = 'full-textbook' | 'detailed-notes' | 'short-notes';

export interface AcademyThreeTierViewProps {
  dayNumber: number;
  unit: RotationSubjectUnit;
  activeTab: AcademyReadingTab;
  darkMode: boolean;
  checkedBullets?: Record<string, boolean>;
  onToggleBullet?: (bulletKey: string) => void;
  checkedSubheadings?: Record<string, boolean>;
  onToggleSubheading?: (subKey: string) => void;
  proseClass?: string;
  compactClass?: string;
  sectionIdPrefix?: string;
  showSubheadingChecklist?: boolean;
}

export function AcademyThreeTierView({
  dayNumber,
  unit,
  activeTab,
  darkMode,
  checkedBullets = {},
  onToggleBullet,
  checkedSubheadings = {},
  onToggleSubheading,
  proseClass = 'text-[15px] sm:text-[16px] leading-[1.75]',
  compactClass = 'text-[14px] leading-[1.7]',
  sectionIdPrefix = 'sec',
  showSubheadingChecklist = true,
}: AcademyThreeTierViewProps) {
  const [enrichment, setEnrichment] = useState<AcademyUnitEnrichment | undefined>(() =>
    getCachedAcademyEnrichment(unit.unitId),
  );
  const [selectedSelfCheckOption, setSelectedSelfCheckOption] = useState<number | null>(null);

  useEffect(() => {
    setSelectedSelfCheckOption(null);
    const cached = getCachedAcademyEnrichment(unit.unitId);
    if (cached) {
      setEnrichment(cached);
      return;
    }
    let cancelled = false;
    loadAcademyEnrichmentForUnit(unit.unitId).then((loaded) => {
      if (!cancelled) {
        setEnrichment(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [unit.unitId]);

  const pack = useMemo(() => buildDeepUpscNotes(unit, enrichment), [unit, enrichment]);
  const { fullTextbook, detailedNotes, shortNotes, isFlagshipEnriched } = pack.academyThreeTiers;

  const surfaceCard = darkMode
    ? 'border-[#23262E] bg-[#0D1017] text-[#F5F2EB]'
    : 'border-slate-200 bg-white text-[#0F172A] shadow-xs';

  const nestedCard = darkMode
    ? 'border-[#1E222B] bg-[#090A0E] text-slate-200'
    : 'border-slate-200/90 bg-[#FAF8F5] text-slate-800';

  if (activeTab === 'full-textbook') {
    const { coreConceptAndContext, structuredSubTopics, comparisonTable, realWorldExamples, prelimsTrapAlerts, mainsAngle, sourceCitation } =
      fullTextbook;

    return (
      <div
        key={`textbook-${unit.unitId}`}
        className="anim-fade-up mx-auto w-full max-w-3xl space-y-5"
      >
        {/* Flagship Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
              isFlagshipEnriched
                ? 'border-[#C9A962]/50 bg-[#090A0E] text-[#C9A962]'
                : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
            }`}
          >
            <BookOpen className="h-3 w-3" />
            <span>
              {isFlagshipEnriched ? 'Flagship Academy Chapter · Deep Read' : 'Structured UPSC Chapter · Deep Read'}
            </span>
          </span>
          <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {unit.pageRange} · {unit.minutesAllocated}m Target
          </span>
        </div>

        {/* Subheading Checklist (Optional in modal/drawer) */}
        {showSubheadingChecklist && unit.subheadings.length > 0 && (
          <section id={`${sectionIdPrefix}-chapter`} className={`rounded-2xl border p-4 sm:p-6 ${surfaceCard}`}>
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
              Prescribed Scope &amp; Learning Objectives
            </p>
            <h3 className="font-editorial mt-1 text-base font-bold sm:text-lg">
              {unit.freeBookChapter}
            </h3>
            <div className="mt-3 space-y-2">
              {unit.subheadings.map((sub, sIdx) => {
                const subKey = `${dayNumber}-${unit.subject}-${sIdx}`;
                const checked = Boolean(checkedSubheadings[subKey]);
                return (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => onToggleSubheading?.(subKey)}
                    className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left break-words transition ${compactClass} ${
                      checked
                        ? 'border-emerald-400 bg-emerald-50/70 text-emerald-900 line-through dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                        : `${nestedCard} hover:border-[#C9A962]`
                    }`}
                  >
                    <CheckCircle2
                      className={`mt-1 h-4 w-4 shrink-0 ${
                        checked ? 'text-emerald-600' : 'text-slate-400 dark:text-slate-600'
                      }`}
                    />
                    <span>{sub}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 1. Core Concept & Context */}
        <section
          id={`${sectionIdPrefix}-core`}
          className={`rounded-2xl border border-l-4 border-l-[#C9A962] p-4 sm:p-6 ${surfaceCard}`}
        >
          <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Core Concept &amp; Historical / Constitutional Context</span>
          </p>
          <p className={`font-editorial mt-3 break-words ${proseClass}`}>
            {coreConceptAndContext.definition}
          </p>
          <p className={`mt-3 break-words text-slate-700 dark:text-slate-300 ${compactClass}`}>
            <strong className="text-[#0F172A] dark:text-[#F5F2EB]">Origin &amp; Context: </strong>
            {coreConceptAndContext.background}
          </p>
          <div className="mt-3 rounded-xl border border-emerald-200/90 bg-emerald-50/70 px-4 py-3 text-sm leading-[1.7] text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <strong>Why UPSC Asks This: </strong>
            {coreConceptAndContext.whyItMatters}
          </div>
          <div
            className={`mt-3 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-[1.7] ${
              darkMode
                ? 'border-[#C9A962]/30 bg-[#090A0E] text-amber-100'
                : 'border-amber-200 bg-amber-50/60 text-[#0F172A]'
            }`}
          >
            <Lightbulb className="mt-1 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#C9A962]" />
            <span>
              <strong>Mental Model: </strong>
              {coreConceptAndContext.analogy}
            </span>
          </div>
        </section>

        {/* 2. Structured Sub-Topics */}
        <section id={`${sectionIdPrefix}-subtopics`} className={`rounded-2xl border p-4 sm:p-6 ${surfaceCard}`}>
          <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-[#C9A962]">
            <Landmark className="h-3.5 w-3.5 shrink-0" />
            <span>Structured Sub-Topics &amp; Policy Anchors</span>
          </p>
          <div className="mt-4 space-y-4">
            {structuredSubTopics.map((sub, idx) => (
              <div key={`${sub.heading}-${idx}`} className={`rounded-xl border p-4 ${nestedCard}`}>
                <h4 className="font-editorial text-base font-bold text-[#0F172A] sm:text-lg dark:text-[#F5F2EB]">
                  {idx + 1}. {sub.heading}
                </h4>
                <p className={`mt-1.5 break-words text-slate-700 dark:text-slate-300 ${compactClass}`}>
                  {sub.overview}
                </p>
                <ul className="mt-3 space-y-2">
                  {sub.keyPoints.map((kp, kIdx) => (
                    <li key={kIdx} className="flex items-start gap-2.5 break-words text-sm leading-[1.75]">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C9A962]" />
                      <span>
                        <strong className="text-[#0F172A] dark:text-[#C9A962]">{kp.lead}: </strong>
                        {kp.detail}
                      </span>
                    </li>
                  ))}
                </ul>
                {sub.references && sub.references.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-200/70 pt-2.5 dark:border-[#23262E]">
                    {sub.references.map((ref) => (
                      <span
                        key={ref}
                        className="rounded-md border border-[#C9A962]/40 bg-amber-50/50 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-[#92400E] dark:bg-[#141720] dark:text-[#C9A962]"
                      >
                        {ref}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 3. Comparison Table */}
        <section id={`${sectionIdPrefix}-table`} className={`rounded-2xl border p-4 sm:p-6 ${surfaceCard}`}>
          <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
            <Table2 className="h-3.5 w-3.5 shrink-0" />
            <span>Exam Comparison Matrix</span>
          </p>
          <p className="font-editorial mt-1 text-sm font-bold">{comparisonTable.caption}</p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-[#23262E]">
            <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#090A0E] text-[#C9A962]">
                  {comparisonTable.columns.map((col) => (
                    <th key={col} className="px-3.5 py-2.5 font-mono-code text-[11px] font-bold uppercase tracking-wide">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[#23262E]">
                {comparisonTable.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      darkMode
                        ? rIdx % 2 === 0
                          ? 'bg-[#0D1017]'
                          : 'bg-[#090A0E]'
                        : rIdx % 2 === 0
                          ? 'bg-white'
                          : 'bg-[#FAF8F5]'
                    }
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-3.5 py-2.5 align-top leading-relaxed ${
                          cIdx === 0 ? 'font-bold text-[#0F172A] dark:text-[#F5F2EB]' : ''
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Real-World Examples & Case Studies Callouts */}
        <section id={`${sectionIdPrefix}-examples`} className={`rounded-2xl border p-4 sm:p-6 ${surfaceCard}`}>
          <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-300">
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span>Real-World Examples &amp; Case Studies</span>
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {realWorldExamples.map((ex, idx) => (
              <div
                key={idx}
                className={`flex flex-col justify-between rounded-xl border border-l-4 border-l-teal-600 p-4 ${nestedCard}`}
              >
                <div>
                  <span className="inline-block rounded bg-teal-600/15 px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase text-teal-800 dark:text-teal-300">
                    {ex.contextTag}
                  </span>
                  <h4 className="font-editorial mt-2 text-sm font-bold leading-snug text-[#0F172A] dark:text-white">
                    {ex.title}
                  </h4>
                  <p className="mt-1.5 text-sm leading-[1.7] text-slate-700 dark:text-slate-300">
                    {ex.narrative}
                  </p>
                </div>
                <p className="mt-3 border-t border-slate-200/80 pt-2 text-xs font-semibold text-teal-800 dark:border-[#23262E] dark:text-teal-300">
                  Exam Takeaway: {ex.takeaway}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Prelims Trap Alert */}
        <section
          id={`${sectionIdPrefix}-trap`}
          className={`rounded-2xl border border-l-4 border-l-rose-600 p-4 sm:p-5 ${
            darkMode
              ? 'border-rose-900/70 bg-rose-950/20 text-slate-100'
              : 'border-rose-200 bg-rose-50/60 text-[#0F172A]'
          }`}
        >
          <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>UPSC Prelims Trap Alert</span>
          </p>
          <p className="mt-2 text-sm font-semibold leading-[1.75]">
            {prelimsTrapAlerts.primaryTrap}
          </p>
          <div className="mt-3 space-y-2">
            {prelimsTrapAlerts.confusionPairs.map((pair, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-rose-200/80 bg-white/90 px-3.5 py-2.5 text-sm leading-relaxed dark:border-rose-900/50 dark:bg-[#090A0E]"
              >
                <strong className="text-rose-800 dark:text-rose-300">{pair.confusionPair}: </strong>
                <span>{pair.realityCheck}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Mains Angle Callout */}
        <section
          id={`${sectionIdPrefix}-mains`}
          className={`rounded-2xl border border-[#C9A962]/50 p-4 sm:p-6 ${
            darkMode ? 'bg-[#090A0E] text-[#F5F2EB]' : 'bg-[#0F172A] text-white'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#C9A962]">
              <Scale className="h-3.5 w-3.5 shrink-0" />
              <span>Mains Answer Hook · {mainsAngle.paperTag}</span>
            </p>
            <span className="rounded border border-[#C9A962]/50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#C9A962]">
              {mainsAngle.marksLabel}
            </span>
          </div>
          <p className="font-editorial mt-2.5 text-base font-semibold leading-snug text-white">
            {mainsAngle.questionPrompt}
          </p>
          <div className="mt-3 space-y-2 text-sm leading-[1.7] text-slate-200">
            <p>
              <strong className="text-[#C9A962]">Intro Hook: </strong>
              {mainsAngle.introHook}
            </p>
            <div>
              <strong className="text-[#C9A962]">Body Dimensions:</strong>
              <ul className="mt-1 space-y-1 pl-4">
                {mainsAngle.bodyDimensions.map((dim, idx) => (
                  <li key={idx} className="list-disc">
                    {dim}
                  </li>
                ))}
              </ul>
            </div>
            <p>
              <strong className="text-emerald-300">Way Forward: </strong>
              {mainsAngle.wayForward}
            </p>
          </div>
          <p className="mt-3 border-t border-white/15 pt-2.5 font-mono-code text-[10px] text-slate-400">
            Source Reference: {sourceCitation}
          </p>
        </section>
      </div>
    );
  }

  if (activeTab === 'detailed-notes') {
    const detailedSections: Array<{
      id: string;
      tag: string;
      title: string;
      accent: string;
      items: string[];
    }> = [
      {
        id: `${sectionIdPrefix}-def`,
        tag: '01 · DEFINITIONS',
        title: 'Core Definitions & Conceptual Terms',
        accent: 'border-l-[#C9A962]',
        items: detailedNotes.definitions,
      },
      {
        id: `${sectionIdPrefix}-causes`,
        tag: '02 · ORIGIN & DRIVERS',
        title: 'Historical, Constitutional or Physical Drivers',
        accent: 'border-l-sky-600',
        items: detailedNotes.causesOrDrivers,
      },
      {
        id: `${sectionIdPrefix}-features`,
        tag: '03 · CORE FEATURES',
        title: 'Structural Mechanics & Key Provisions',
        accent: 'border-l-[#0F172A] dark:border-l-amber-400',
        items: detailedNotes.coreFeatures,
      },
      {
        id: `${sectionIdPrefix}-sig`,
        tag: '04 · SIGNIFICANCE',
        title: 'Administrative & Exam Significance',
        accent: 'border-l-emerald-600',
        items: detailedNotes.significance,
      },
      {
        id: `${sectionIdPrefix}-chal`,
        tag: '05 · CHALLENGES',
        title: 'Structural Bottlenecks & Limitations',
        accent: 'border-l-rose-600',
        items: detailedNotes.challenges,
      },
      {
        id: `${sectionIdPrefix}-reforms`,
        tag: '06 · REFORMS & WAY FORWARD',
        title: 'Balanced Policy Recommendations',
        accent: 'border-l-teal-600',
        items: detailedNotes.reformsAndWayForward,
      },
      {
        id: `${sectionIdPrefix}-facts`,
        tag: '07 · FACTS, ARTICLES & DATES',
        title: 'Verbatim Articles, Acts, Committees & Milestones',
        accent: 'border-l-indigo-600',
        items: detailedNotes.keyFactsArticlesDates,
      },
    ];

    return (
      <div
        key={`detailed-${unit.unitId}`}
        className="anim-fade-up mx-auto w-full max-w-3xl space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A962]/50 bg-[#090A0E] px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#C9A962]">
            <FileText className="h-3 w-3" />
            <span>Detailed Exam-Ready Notes · Structured Hierarchy</span>
          </span>
          <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {unit.subject} · {unit.gsPaper}
          </span>
        </div>

        {detailedSections.map((sec) => (
          <section
            key={sec.id}
            id={sec.id}
            className={`rounded-2xl border border-l-4 ${sec.accent} p-4 sm:p-5 ${surfaceCard}`}
          >
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
              {sec.tag}
            </p>
            <h4 className="font-editorial mt-1 text-base font-bold">{sec.title}</h4>
            <ul className="mt-2.5 space-y-2">
              {sec.items.map((item, idx) => (
                <li
                  key={idx}
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 break-words ${compactClass} ${nestedCard}`}
                >
                  <span className="font-mono-code mt-0.5 text-[11px] font-bold text-[#B45309] dark:text-[#C9A962]">
                    •
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {/* Quick Reference Prelims & Mains Link inside Detailed Notes */}
        <section
          id={`${sectionIdPrefix}-mains-hook`}
          className={`rounded-2xl border border-l-4 border-l-amber-600 p-4 sm:p-5 ${
            darkMode ? 'border-[#23262E] bg-[#090A0E]' : 'border-amber-200 bg-amber-50/50'
          }`}
        >
          <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
            Exam Trap Reminder + Mains Hook
          </p>
          <p className="mt-1.5 text-sm leading-[1.7] font-semibold text-rose-800 dark:text-rose-300">
            Trap: {fullTextbook.prelimsTrapAlerts.primaryTrap}
          </p>
          <p className="mt-2 text-sm leading-[1.7] text-slate-700 dark:text-slate-300">
            <strong>Mains Opening:</strong> {fullTextbook.mainsAngle.introHook}
          </p>
        </section>
      </div>
    );
  }

  // Tab 3 — Short Notes (1-Minute Rapid Revision)
  const sc = shortNotes.quickSelfCheck;
  const answered = selectedSelfCheckOption !== null;
  const isCorrect = answered && selectedSelfCheckOption === sc.correctIndex;

  return (
    <div
      key={`short-${unit.unitId}`}
      className="anim-fade-up mx-auto w-full max-w-3xl space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A962]/60 bg-[#090A0E] px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#C9A962]">
          <Zap className="h-3 w-3" />
          <span>1-Minute Rapid Revision Sheet</span>
        </span>
        <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          High-Yield Recall Mode
        </span>
      </div>

      {/* 5–8 Key Takeaways */}
      <section id={`${sectionIdPrefix}-takeaways`} className={`rounded-2xl border p-4 sm:p-6 ${surfaceCard}`}>
        <p className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
          High-Yield Key Takeaways ({shortNotes.keyTakeaways.length})
        </p>
        <div className="mt-3 space-y-2">
          {shortNotes.keyTakeaways.map((bullet, bIdx) => {
            const bKey = `${dayNumber}-${unit.subject}-bullet-${bIdx}`;
            const checked = Boolean(checkedBullets[bKey]);
            return (
              <button
                key={bIdx}
                type="button"
                onClick={() => onToggleBullet?.(bKey)}
                className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left break-words transition ${compactClass} ${
                  checked
                    ? 'border-emerald-400 bg-emerald-50/70 text-emerald-900 line-through dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : `${nestedCard} hover:border-[#C9A962]`
                }`}
              >
                <CheckCircle2
                  className={`mt-1 h-4 w-4 shrink-0 ${
                    checked ? 'text-emerald-600' : 'text-slate-400 dark:text-slate-600'
                  }`}
                />
                <span>{bullet}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Must-Remember Facts & Articles */}
      <section id={`${sectionIdPrefix}-facts-short`} className={`rounded-2xl border border-l-4 border-l-[#0F172A] p-4 sm:p-5 dark:border-l-[#C9A962] ${surfaceCard}`}>
        <p className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-[#C9A962]">
          Must-Remember Facts / Articles / Terms
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {shortNotes.mustRememberFacts.map((fact) => (
            <div
              key={fact}
              className={`rounded-xl border px-3.5 py-2.5 font-mono-code text-xs leading-relaxed ${nestedCard}`}
            >
              {fact}
            </div>
          ))}
        </div>
      </section>

      {/* 1-Line Memory Hook / Acronym */}
      <section
        id={`${sectionIdPrefix}-hook`}
        className="rounded-2xl border border-[#C9A962]/50 bg-[#090A0E] p-4 text-[#F5F2EB] sm:p-5"
      >
        <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-widest text-[#C9A962]">
          1-Line Memory Hook / Acronym
        </p>
        <p className="font-editorial mt-2 text-base font-bold leading-relaxed text-white sm:text-lg">
          {shortNotes.memoryHook}
        </p>
      </section>

      {/* One Quick Self-Check Question */}
      <section id={`${sectionIdPrefix}-selfcheck`} className={`rounded-2xl border p-4 sm:p-6 ${surfaceCard}`}>
        <p className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
          Instant 1-Question Self-Check
        </p>
        <p className={`font-editorial mt-2 font-semibold ${proseClass}`}>{sc.question}</p>
        <div className="mt-3 space-y-2">
          {sc.options.map((opt, idx) => {
            const isPicked = selectedSelfCheckOption === idx;
            const isOptionRight = idx === sc.correctIndex;
            let optStyle = nestedCard;
            if (answered) {
              if (isOptionRight) {
                optStyle =
                  'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200';
              } else if (isPicked) {
                optStyle =
                  'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedSelfCheckOption(idx)}
                className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm leading-relaxed transition ${optStyle}`}
              >
                <span className="font-mono-code mt-0.5 font-bold">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
        {answered && (
          <div
            className={`mt-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${
              isCorrect
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
            }`}
          >
            <strong>{isCorrect ? 'Correct! ' : 'Verify Concept: '}</strong>
            {sc.explanation}
          </div>
        )}
      </section>
    </div>
  );
}
