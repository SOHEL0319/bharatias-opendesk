import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  FileText,
  Landmark,
  Lightbulb,
  MessageCircleQuestion,
  Scale,
  Table2,
  Zap,
} from 'lucide-react';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { AcademyUnitEnrichment, RotationSubjectUnit } from '../types/curriculum';
import { PARTNER_ACTION_LABELS } from '../utils/specialMode';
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
  onAskMentor?: (sectionTitle: string) => void;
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
  onAskMentor,
}: AcademyThreeTierViewProps) {
  const partnerActive = useSpecialPartnerMode();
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

  const renderAskMentorBtn = (sectionTitle: string) =>
    onAskMentor ? (
      <button
        type="button"
        onClick={() => onAskMentor(sectionTitle)}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-50/80 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 transition-colors hover:bg-indigo-100 hover:text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
      >
        <MessageCircleQuestion className="h-3 w-3 shrink-0" strokeWidth={1.75} />
        <span>Ask Mentor</span>
      </button>
    ) : null;

  const surfaceCard = darkMode
    ? 'border-slate-800 bg-slate-900 text-slate-100'
    : 'border-slate-200/80 bg-white text-slate-900 shadow-xs';

  const nestedCard = darkMode
    ? 'border-slate-700/70 bg-slate-800/50 text-slate-200'
    : 'border-slate-200/80 bg-slate-50/80 text-slate-800';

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
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
            }`}
          >
            <BookOpen className="h-3 w-3" strokeWidth={1.75} />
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
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Prescribed Scope &amp; Learning Objectives
              </p>
              {renderAskMentorBtn(unit.freeBookChapter)}
            </div>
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
                        ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 line-through dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                        : `${nestedCard} hover:border-indigo-300`
                    }`}
                  >
                    <CheckCircle2
                      className={`mt-1 h-4 w-4 shrink-0 ${
                        checked ? 'text-emerald-600' : 'text-slate-400 dark:text-slate-600'
                      }`}
                      strokeWidth={1.75}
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
          className={`rounded-2xl border border-l-4 border-l-indigo-500 p-4 sm:p-6 dark:border-l-indigo-400 ${surfaceCard}`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <BookOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Core Concept &amp; Historical / Constitutional Context</span>
            </p>
            {renderAskMentorBtn('Core Concept & Historical / Constitutional Context')}
          </div>
          <p className={`font-editorial mt-3 break-words ${proseClass}`}>
            {coreConceptAndContext.definition}
          </p>
          <p className={`mt-3 break-words text-slate-700 dark:text-slate-300 ${compactClass}`}>
            <strong className="text-slate-900 dark:text-white">Origin &amp; Context: </strong>
            {coreConceptAndContext.background}
          </p>
          <div className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-sm leading-[1.7] text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <strong>Why UPSC Asks This: </strong>
            {coreConceptAndContext.whyItMatters}
          </div>
          <div
            className={`mt-3 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-[1.7] ${
              darkMode
                ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-100'
                : 'border-indigo-200/80 bg-indigo-50/60 text-slate-900'
            }`}
          >
            <Lightbulb className="mt-1 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
            <span>
              <strong>Mental Model: </strong>
              {coreConceptAndContext.analogy}
            </span>
          </div>
        </section>

        {/* 2. Structured Sub-Topics */}
        <section id={`${sectionIdPrefix}-subtopics`} className={`rounded-2xl border p-4 sm:p-6 ${surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Landmark className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Structured Sub-Topics &amp; Policy Anchors</span>
            </p>
            {renderAskMentorBtn('Structured Sub-Topics & Policy Anchors')}
          </div>
          <div className="mt-4 space-y-4">
            {structuredSubTopics.map((sub, idx) => (
              <div key={`${sub.heading}-${idx}`} className={`rounded-xl border p-4 ${nestedCard}`}>
                <h4 className="font-editorial text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                  {idx + 1}. {sub.heading}
                </h4>
                <p className={`mt-1.5 break-words text-slate-700 dark:text-slate-300 ${compactClass}`}>
                  {sub.overview}
                </p>
                <ul className="mt-3 space-y-2">
                  {sub.keyPoints.map((kp, kIdx) => (
                    <li key={kIdx} className="flex items-start gap-2.5 break-words text-sm leading-[1.75]">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span>
                        <strong className="text-slate-900 dark:text-indigo-300">{kp.lead}: </strong>
                        {kp.detail}
                      </span>
                    </li>
                  ))}
                </ul>
                {sub.references && sub.references.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-700">
                    {sub.references.map((ref) => (
                      <span
                        key={ref}
                        className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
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
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Table2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Exam Comparison Matrix</span>
            </p>
            {renderAskMentorBtn(comparisonTable.caption || 'Exam Comparison Matrix')}
          </div>
          <p className="font-editorial mt-1 text-sm font-bold">{comparisonTable.caption}</p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-700">
            <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-indigo-600 text-white dark:bg-indigo-700">
                  {comparisonTable.columns.map((col) => (
                    <th key={col} className="px-3.5 py-2.5 font-mono-code text-[11px] font-bold uppercase tracking-wide">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {comparisonTable.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      darkMode
                        ? rIdx % 2 === 0
                          ? 'bg-slate-900'
                          : 'bg-slate-800/50'
                        : rIdx % 2 === 0
                          ? 'bg-white'
                          : 'bg-slate-50/70'
                    }
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-3.5 py-2.5 align-top leading-relaxed ${
                          cIdx === 0 ? 'font-bold text-slate-900 dark:text-white' : ''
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
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <Compass className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Real-World Examples &amp; Case Studies</span>
            </p>
            {renderAskMentorBtn('Real-World Examples & Case Studies')}
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {realWorldExamples.map((ex, idx) => (
              <div
                key={idx}
                className={`flex flex-col justify-between rounded-xl border border-l-4 border-l-emerald-500 p-4 ${nestedCard}`}
              >
                <div>
                  <span className="inline-block rounded bg-emerald-50 px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    {ex.contextTag}
                  </span>
                  <h4 className="font-editorial mt-2 text-sm font-bold leading-snug text-slate-900 dark:text-white">
                    {ex.title}
                  </h4>
                  <p className="mt-1.5 text-sm leading-[1.7] text-slate-700 dark:text-slate-300">
                    {ex.narrative}
                  </p>
                </div>
                <p className="mt-3 border-t border-slate-200/80 pt-2 text-xs font-semibold text-emerald-700 dark:border-slate-700 dark:text-emerald-300">
                  Exam Takeaway: {ex.takeaway}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Prelims Trap Alert */}
        <section
          id={`${sectionIdPrefix}-trap`}
          className={`rounded-2xl border border-l-4 border-l-rose-500 p-4 sm:p-5 ${
            darkMode
              ? 'border-rose-900/70 bg-rose-950/20 text-slate-100'
              : 'border-rose-200 bg-rose-50/60 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>UPSC Prelims Trap Alert</span>
            </p>
            {renderAskMentorBtn('UPSC Prelims Trap Alert')}
          </div>
          <p className="mt-2 text-sm font-semibold leading-[1.75]">
            {prelimsTrapAlerts.primaryTrap}
          </p>
          <div className="mt-3 space-y-2">
            {prelimsTrapAlerts.confusionPairs.map((pair, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-rose-200/80 bg-white/90 px-3.5 py-2.5 text-sm leading-relaxed dark:border-rose-900/50 dark:bg-slate-900"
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
          className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-white sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-code flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-300">
              <Scale className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Mains Answer Hook · {mainsAngle.paperTag}</span>
            </p>
            <div className="flex items-center gap-2">
              <span className="rounded border border-indigo-400/40 bg-indigo-500/20 px-2 py-0.5 font-mono-code text-[10px] font-bold text-indigo-200">
                {mainsAngle.marksLabel}
              </span>
              {renderAskMentorBtn(`Mains Answer Hook (${mainsAngle.paperTag})`)}
            </div>
          </div>
          <p className="font-editorial mt-2.5 text-base font-semibold leading-snug text-white">
            {mainsAngle.questionPrompt}
          </p>
          <div className="mt-3 space-y-2 text-sm leading-[1.7] text-slate-200">
            <p>
              <strong className="text-indigo-300">Intro Hook: </strong>
              {mainsAngle.introHook}
            </p>
            <div>
              <strong className="text-indigo-300">Body Dimensions:</strong>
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
        accent: 'border-l-indigo-500',
        items: detailedNotes.definitions,
      },
      {
        id: `${sectionIdPrefix}-causes`,
        tag: '02 · ORIGIN & DRIVERS',
        title: 'Historical, Constitutional or Physical Drivers',
        accent: 'border-l-sky-500',
        items: detailedNotes.causesOrDrivers,
      },
      {
        id: `${sectionIdPrefix}-features`,
        tag: '03 · CORE FEATURES',
        title: 'Structural Mechanics & Key Provisions',
        accent: 'border-l-indigo-600',
        items: detailedNotes.coreFeatures,
      },
      {
        id: `${sectionIdPrefix}-sig`,
        tag: '04 · SIGNIFICANCE',
        title: 'Administrative & Exam Significance',
        accent: 'border-l-emerald-500',
        items: detailedNotes.significance,
      },
      {
        id: `${sectionIdPrefix}-chal`,
        tag: '05 · CHALLENGES',
        title: 'Structural Bottlenecks & Limitations',
        accent: 'border-l-rose-500',
        items: detailedNotes.challenges,
      },
      {
        id: `${sectionIdPrefix}-reforms`,
        tag: '06 · REFORMS & WAY FORWARD',
        title: 'Balanced Policy Recommendations',
        accent: 'border-l-teal-500',
        items: detailedNotes.reformsAndWayForward,
      },
      {
        id: `${sectionIdPrefix}-facts`,
        tag: '07 · FACTS, ARTICLES & DATES',
        title: 'Verbatim Articles, Acts, Committees & Milestones',
        accent: 'border-l-indigo-500',
        items: detailedNotes.keyFactsArticlesDates,
      },
    ];

    return (
      <div
        key={`detailed-${unit.unitId}`}
        className="anim-fade-up mx-auto w-full max-w-3xl space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            <FileText className="h-3 w-3" strokeWidth={1.75} />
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
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {sec.tag}
                </p>
                <h4 className="font-editorial mt-1 text-base font-bold">{sec.title}</h4>
              </div>
              {renderAskMentorBtn(`${sec.tag} — ${sec.title}`)}
            </div>
            <ul className="mt-2.5 space-y-2">
              {sec.items.map((item, idx) => (
                <li
                  key={idx}
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 break-words ${compactClass} ${nestedCard}`}
                >
                  <span className="font-mono-code mt-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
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
          className={`rounded-2xl border border-l-4 border-l-indigo-500 p-4 sm:p-5 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-indigo-50/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Exam Trap Reminder + Mains Hook
            </p>
            {renderAskMentorBtn('Exam Trap Reminder + Mains Hook')}
          </div>
          <p className="mt-1.5 text-sm leading-[1.7] font-semibold text-rose-700 dark:text-rose-300">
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
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
          <Zap className="h-3 w-3" strokeWidth={1.75} />
          <span>1-Minute Rapid Revision Sheet</span>
        </span>
        <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          High-Yield Recall Mode
        </span>
      </div>

      {/* 5–8 Key Takeaways */}
      <section id={`${sectionIdPrefix}-takeaways`} className={`rounded-2xl border p-4 sm:p-6 ${surfaceCard}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            High-Yield Key Takeaways ({shortNotes.keyTakeaways.length})
          </p>
          {renderAskMentorBtn('High-Yield Key Takeaways')}
        </div>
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
                    ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 line-through dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : `${nestedCard} hover:border-indigo-300`
                }`}
              >
                <CheckCircle2
                  className={`mt-1 h-4 w-4 shrink-0 ${
                    checked ? 'text-emerald-600' : 'text-slate-400 dark:text-slate-600'
                  }`}
                  strokeWidth={1.75}
                />
                <span>{bullet}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Must-Remember Facts & Articles */}
      <section id={`${sectionIdPrefix}-facts-short`} className={`rounded-2xl border border-l-4 border-l-indigo-500 p-4 sm:p-5 dark:border-l-indigo-400 ${surfaceCard}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Must-Remember Facts / Articles / Terms
          </p>
          {renderAskMentorBtn('Must-Remember Facts & Articles')}
        </div>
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
        className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-slate-100 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-indigo-400">
            1-Line Memory Hook / Acronym
          </p>
          {renderAskMentorBtn('1-Line Memory Hook')}
        </div>
        <p className="font-editorial mt-2 text-base font-bold leading-relaxed text-white sm:text-lg">
          {shortNotes.memoryHook}
        </p>
      </section>

      {/* One Quick Self-Check Question */}
      <section id={`${sectionIdPrefix}-selfcheck`} className={`rounded-2xl border p-4 sm:p-6 ${surfaceCard}`}>
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Instant 1-Question Self-Check
          </p>
          {renderAskMentorBtn('Instant 1-Question Self-Check')}
        </div>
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
                ? partnerActive
                  ? 'border-rose-300 bg-rose-50/80 text-rose-950 dark:border-rose-500/35 dark:bg-rose-950/30 dark:text-rose-100'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                : partnerActive
                  ? 'border-rose-200/80 bg-white text-slate-700 dark:border-rose-500/25 dark:bg-zinc-900/90 dark:text-zinc-200'
                  : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
            }`}
          >
            <strong>
              {isCorrect
                ? partnerActive
                  ? `${PARTNER_ACTION_LABELS.rightAnswerNote} `
                  : 'Correct! '
                : partnerActive
                  ? `${PARTNER_ACTION_LABELS.wrongAnswerNote} `
                  : 'Verify Concept: '}
            </strong>
            {sc.explanation}
          </div>
        )}
      </section>
    </div>
  );
}
