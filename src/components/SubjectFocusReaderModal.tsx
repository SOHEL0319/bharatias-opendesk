import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  ExternalLink,
  ListChecks,
  MessageCircleQuestion,
  Pencil,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import { AcademicStage, RotationSubjectUnit } from '../types/curriculum';
import { matchPyqs } from '../data/pyqMatcher';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { AcademyThreeTierView, AcademyReadingTab } from './AcademyThreeTierView';
import { SocraticDoubtTutor } from './SocraticDoubtTutor';
import { resolveDirectYouTubeWatchUrl, sanitizeHttpsUrl } from '../utils/security';

export interface SubjectFocusReaderModalProps {
  open: boolean;
  dayNumber: number;
  rankLabel: string;
  units: RotationSubjectUnit[];
  initialUnitIndex: number;
  initialMode: AcademyReadingTab | 'summary' | 'textbook';
  darkMode: boolean;
  readUnits: Record<string, boolean>;
  onToggleReadUnit: (unitKey: string) => void;
  checkedBullets: Record<string, boolean>;
  onToggleBullet: (bulletKey: string) => void;
  checkedSubheadings: Record<string, boolean>;
  onToggleSubheading: (subKey: string) => void;
  onDownloadNotes: (dayNumber: number, unit: RotationSubjectUnit, activeTab?: AcademyReadingTab) => void;
  onClose: () => void;
  isSchoolFoundationMode?: boolean;
  academicStage?: AcademicStage;
  isAdmin?: boolean;
  levelId?: string;
  onEditTopicOverride?: (selection: { levelId: string; topicId: string; topicTitle: string }) => void;
  uid?: string | null;
}

function normalizeInitialTab(mode: SubjectFocusReaderModalProps['initialMode']): AcademyReadingTab {
  if (mode === 'textbook' || mode === 'full-textbook') return 'full-textbook';
  if (mode === 'detailed-notes') return 'detailed-notes';
  return 'short-notes';
}

type FontStep = 0 | 1 | 2 | 3;

const PROSE_SIZE_CLASSES: Record<FontStep, string> = {
  0: 'text-[13px] leading-relaxed',
  1: 'text-[15px] leading-relaxed',
  2: 'text-[17px] leading-[1.75]',
  3: 'text-[19px] leading-[1.8]',
};

const COMPACT_SIZE_CLASSES: Record<FontStep, string> = {
  0: 'text-xs leading-relaxed',
  1: 'text-[13px] leading-relaxed',
  2: 'text-[15px] leading-relaxed',
  3: 'text-base leading-relaxed',
};

export function SubjectFocusReaderModal({
  open,
  dayNumber,
  rankLabel,
  units,
  initialUnitIndex,
  initialMode,
  darkMode,
  readUnits,
  onToggleReadUnit,
  checkedBullets,
  onToggleBullet,
  checkedSubheadings,
  onToggleSubheading,
  onDownloadNotes,
  onClose,
  isSchoolFoundationMode = false,
  academicStage,
  isAdmin = false,
  levelId = `day-${dayNumber}`,
  onEditTopicOverride,
  uid = null,
}: SubjectFocusReaderModalProps) {
  const partnerActive = useSpecialPartnerMode();
  const isFoundationCadre = isSchoolFoundationMode || academicStage === 'class-10-12';
  const [unitIndex, setUnitIndex] = useState(initialUnitIndex);
  const [activeTab, setActiveTab] = useState<AcademyReadingTab>(() => normalizeInitialTab(initialMode));
  const [fontStep, setFontStep] = useState<FontStep>(1);
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);
  const [showTutor, setShowTutor] = useState(false);
  const [tutorSectionFocus, setTutorSectionFocus] = useState<string | null>(null);
  const [notesDownloaded, setNotesDownloaded] = useState(false);

  const handleDownloadClick = () => {
    onDownloadNotes(dayNumber, unit, activeTab);
    setNotesDownloaded(true);
    window.setTimeout(() => setNotesDownloaded(false), 3000);
  };
  const [coreConceptOpen, setCoreConceptOpen] = useState(true);
  const scrollPaneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setUnitIndex(Math.max(0, Math.min(units.length - 1, initialUnitIndex)));
      setActiveTab(normalizeInitialTab(initialMode));
      setTabletDrawerOpen(false);
      setCoreConceptOpen(isFoundationCadre || normalizeInitialTab(initialMode) !== 'full-textbook');
    }
  }, [open, initialUnitIndex, initialMode, units.length, isFoundationCadre]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  useEffect(() => {
    scrollPaneRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [unitIndex, activeTab]);

  if (!open || units.length === 0) return null;

  const unit = units[unitIndex] ?? units[0];
  const sn = unit.shortNotes;
  const unitKey = `${dayNumber}-${unit.subject}`;
  const isUnitRead = Boolean(readUnits[unitKey]);
  const proseClass = PROSE_SIZE_CLASSES[fontStep];
  const compactClass = COMPACT_SIZE_CLASSES[fontStep];
  const matchedPyqs = matchPyqs(unit.topicFocus, unit.subject, unit.gsPaper);

  const sections =
    activeTab === 'full-textbook'
      ? [
          { id: 'sec-chapter', label: 'Prescribed Scope & Objectives' },
          { id: 'sec-core', label: 'Core Concept & Context' },
          { id: 'sec-subtopics', label: 'Structured Sub-Topics' },
          { id: 'sec-table', label: 'Comparison Matrix' },
          { id: 'sec-examples', label: 'Real-World Examples' },
          { id: 'sec-trap', label: 'UPSC Prelims Trap Alert' },
          { id: 'sec-mains', label: 'Mains Answer Hook' },
          { id: 'sec-citation', label: 'Official Source Citation' },
        ]
      : activeTab === 'detailed-notes'
        ? [
            { id: 'sec-def', label: '01 · Core Definitions' },
            { id: 'sec-causes', label: '02 · Drivers & Origin' },
            { id: 'sec-features', label: '03 · Structural Features' },
            { id: 'sec-sig', label: '04 · Exam Significance' },
            { id: 'sec-chal', label: '05 · Challenges & Gaps' },
            { id: 'sec-reforms', label: '06 · Reforms & Way Forward' },
            { id: 'sec-facts', label: '07 · Articles, Acts & Dates' },
            { id: 'sec-citation', label: 'Official Source Citation' },
          ]
        : [
            { id: 'sec-takeaways', label: 'High-Yield Key Takeaways' },
            { id: 'sec-facts-short', label: 'Must-Remember Facts' },
            { id: 'sec-hook', label: '1-Line Memory Hook' },
            { id: 'sec-selfcheck', label: 'Quick Self-Check Question' },
            { id: 'sec-citation', label: 'Official Source Citation' },
          ];

  const jumpToSection = (sectionId: string) => {
    setTabletDrawerOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const decreaseFont = () => setFontStep((prev) => (prev > 0 ? ((prev - 1) as FontStep) : 0));
  const increaseFont = () => setFontStep((prev) => (prev < 3 ? ((prev + 1) as FontStep) : 3));

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${unit.subject} Distraction-Free Study Reader`}
      className={`${darkMode ? 'dark ' : ''}${partnerActive ? 'partner-theme ' : ''}animate-page-enter fixed inset-0 z-[9999] flex h-dvh w-screen flex-col overflow-hidden ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* ===================================================================== */}
      {/* 1. MOBILE STICKY TOP BAR (< 768px)                                    */}
      {/* ===================================================================== */}
      <header
        className={`sticky top-0 z-30 border-b px-3 py-2.5 md:hidden ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`btn-press inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
              darkMode
                ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
            <span>Back to Level</span>
          </button>

          <div className="flex items-center gap-1.5">
            <div
              className={`inline-flex items-center rounded-xl border p-0.5 ${
                darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={decreaseFont}
                disabled={fontStep === 0}
                aria-label="Decrease font size"
                className="rounded-lg px-2 py-1 font-mono-code text-[11px] font-bold disabled:opacity-40"
              >
                A-
              </button>
              <span className="h-3.5 w-px bg-slate-300 dark:bg-slate-700" />
              <button
                type="button"
                onClick={increaseFont}
                disabled={fontStep === 3}
                aria-label="Increase font size"
                className="rounded-lg px-2 py-1 font-mono-code text-[11px] font-bold disabled:opacity-40"
              >
                A+
              </button>
            </div>
            <button
              type="button"
              onClick={handleDownloadClick}
              aria-label="Download notes"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-indigo-600 px-2.5 text-white shadow-xs hover:bg-indigo-700"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Mobile 3-Tier Mode Switcher */}
        <div
          className={`mt-2 grid grid-cols-3 gap-1 rounded-xl border p-1 ${
            darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-100'
          }`}
          role="tablist"
          aria-label="Mobile reading mode"
        >
          {(
            [
              { id: 'full-textbook', label: 'Full Textbook' },
              { id: 'detailed-notes', label: 'Detailed Notes' },
              { id: 'short-notes', label: 'Short Notes' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex min-h-[36px] items-center justify-center rounded-lg px-1.5 py-1 text-[11px] font-semibold transition ${
                activeTab === t.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 2. TABLET & LAPTOP HEADER (>= 768px)                                  */}
      {/* ===================================================================== */}
      <header
        className={`hidden shrink-0 border-b px-5 py-3 md:block ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white shadow-xs'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                darkMode
                  ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
              <span>Back to Level {dayNumber}</span>
            </button>

            <span className="font-mono-code rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              UNIT 0{unitIndex + 1} / 0{units.length} • {unit.subject}
            </span>

            <span className="font-mono-code hidden rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 xl:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {rankLabel} • {unit.gsPaper}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Tablet Collapsible Section Jump Drawer Toggle (768px - 1024px) */}
            <button
              type="button"
              onClick={() => setTabletDrawerOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold lg:hidden ${
                darkMode
                  ? 'border-slate-700 bg-slate-800 text-slate-200'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
              <span>Sections</span>
              {tabletDrawerOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {/* Desktop/Tablet 3-Tier Mode Switcher */}
            <div
              className={`inline-flex items-center rounded-xl border p-0.5 ${
                darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-100'
              }`}
              role="tablist"
              aria-label="Desktop reading mode"
            >
              {(
                [
                  { id: 'full-textbook', label: 'Full Textbook', icon: BookOpen },
                  { id: 'detailed-notes', label: 'Detailed Notes', icon: ListChecks },
                  { id: 'short-notes', label: 'Short Notes', icon: Zap },
                ] as const
              ).map((t) => {
                const TabIcon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <TabIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Font Size A- / A+ */}
            <div
              className={`inline-flex items-center rounded-xl border p-0.5 ${
                darkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={decreaseFont}
                disabled={fontStep === 0}
                aria-label="Decrease reading font size"
                className="rounded-lg px-2 py-1 font-mono-code text-xs font-bold disabled:opacity-40"
              >
                A-
              </button>
              <span className="h-4 w-px bg-slate-300 dark:bg-slate-700" />
              <button
                type="button"
                onClick={increaseFont}
                disabled={fontStep === 3}
                aria-label="Increase reading font size"
                className="rounded-lg px-2 py-1 font-mono-code text-xs font-bold disabled:opacity-40"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleReadUnit(unitKey)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                isUnitRead
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{isUnitRead ? 'Unit Read' : 'Mark Unit Read'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadClick}
              className="btn-primary-lift btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{notesDownloaded ? 'Downloaded' : 'Download'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close reader modal"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Tablet Collapsible Section Jump Drawer */}
        {tabletDrawerOpen && (
          <div
            className={`mx-auto mt-3 max-w-[68ch] rounded-xl border p-3 lg:hidden ${
              darkMode ? 'border-slate-700 bg-slate-800/60' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
              <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Jump to Section • {unit.subject}
              </span>
              <div className="flex items-center gap-1">
                {units.map((u, uIdx) => (
                  <button
                    key={u.unitId}
                    type="button"
                    onClick={() => {
                      setUnitIndex(uIdx);
                      setTabletDrawerOpen(false);
                    }}
                    className={`rounded-md px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                      uIdx === unitIndex
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    0{uIdx + 1} {u.subject.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => jumpToSection(sec.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    darkMode
                      ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-indigo-500'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* ===================================================================== */}
      {/* 3. RESPONSIVE READING WORKSPACE                                       */}
      {/* ===================================================================== */}
      <div ref={scrollPaneRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl px-3 py-4 md:px-6 md:py-6 lg:flex lg:items-start lg:gap-8">
          {/* Laptop Sticky Left Outline & Key Terms Sidebar (280px, > 1024px) */}
          <aside className="hidden lg:sticky lg:top-6 lg:block lg:w-[280px] lg:shrink-0 lg:space-y-4">
            <div
              className={`rounded-2xl border p-4 shadow-xs ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
              }`}
            >
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Level {dayNumber} Units
              </p>
              <div className="mt-2 space-y-1.5">
                {units.map((u, idx) => {
                  const active = idx === unitIndex;
                  const uRead = Boolean(readUnits[`${dayNumber}-${u.subject}`]);
                  return (
                    <button
                      key={u.unitId}
                      type="button"
                      onClick={() => setUnitIndex(idx)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200'
                      }`}
                    >
                      <span className="truncate">
                        0{idx + 1}. {u.subject}
                      </span>
                      {uRead && (
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? 'text-emerald-300' : 'text-emerald-500'
                          }`}
                          strokeWidth={1.75}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Section Outline
              </p>
              <nav className="mt-2 space-y-1" aria-label="Section outline">
                {sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => jumpToSection(sec.id)}
                    className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                      darkMode
                        ? 'text-slate-300 hover:bg-slate-800 hover:text-indigo-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-700'
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Sticky Key Terms Quick Card inside Desktop Sidebar */}
            <div
              className={`rounded-2xl border p-4 shadow-xs ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
              }`}
            >
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Key Terms Quick-Ref
              </p>
              <dl className="mt-2.5 space-y-2">
                {sn.keyTermsGlossary.map((item) => (
                  <div
                    key={item.term}
                    className={`rounded-xl border px-3 py-2 text-[11px] ${
                      darkMode ? 'border-slate-800 bg-slate-800/50' : 'border-slate-200/70 bg-slate-50/80'
                    }`}
                  >
                    <dt className="font-bold text-slate-900 dark:text-indigo-300">{item.term}</dt>
                    <dd className="mt-0.5 text-slate-600 dark:text-slate-300">{item.meaning}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>

          {/* Main Reading Pane: Edge-to-edge Mobile, 68ch Tablet, max-w-4xl Laptop */}
          <main className="mx-auto w-full min-w-0 md:max-w-[68ch] lg:mx-0 lg:max-w-4xl lg:flex-1">
            {/* Editorial Title Header Banner */}
            <article
              className={`rounded-2xl border p-4 sm:p-6 ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white shadow-xs'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-code rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {unit.subject} • {unit.gsPaper}
                </span>
                {unit.tier && (
                  <span className="font-mono-code rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {unit.tier} Tier
                  </span>
                )}
                <span className="font-mono-code rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {unit.pageRange} ({unit.pageCount} Pages)
                </span>
                <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {unit.chapterProgressNote}
                </span>
              </div>

              <h1 className="font-editorial mt-3 text-xl font-bold leading-snug text-slate-900 sm:text-2xl dark:text-white">
                {unit.topicFocus}
              </h1>

              <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                Prescribed Textbook:{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {unit.freeBookChapter}
                </span>{' '}
                <span className="font-mono-code text-[11px] text-indigo-600 dark:text-indigo-400">
                  ({unit.pageCount} micro-pages · {unit.pageRange})
                </span>
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Lecture Video:{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {unit.youtubeTitle}
                </span>{' '}
                · {unit.youtubeChannel}
              </p>

              <section
                aria-label="Core Concept at a Glance"
                className={`mt-4 rounded-xl border border-l-4 border-l-emerald-500 p-4 ${
                  darkMode
                    ? 'border-emerald-900/70 bg-emerald-950/25'
                    : 'border-emerald-200/80 bg-emerald-50/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Core Concept at a Glance (Plain-English Summary)
                  </p>
                  <button
                    type="button"
                    onClick={() => setCoreConceptOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white/80 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 transition hover:border-emerald-400 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200"
                  >
                    <span>{coreConceptOpen ? 'Hide' : 'Expand'}</span>
                    {coreConceptOpen ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>
                {coreConceptOpen && (
                  <>
                    <p className="font-editorial mt-1.5 text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                      {sn.plainEnglishSummary}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      <strong>Think of it this way:</strong> {sn.everydayAnalogy}
                    </p>
                  </>
                )}
              </section>

              {/* Single Compact Action Row inside Card Header (No Duplicate Mode Tabs or Download Notes) */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                {(() => {
                  const watchUrl = resolveDirectYouTubeWatchUrl(
                    unit.youtubeUrl,
                    unit.youtubeVideoId,
                    unit.startSeconds,
                  );
                  return watchUrl ? (
                    <a
                      href={watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                    >
                      <Youtube className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Watch Concept Video</span>
                      <ExternalLink className="h-3 w-3 opacity-80" strokeWidth={1.75} />
                    </a>
                  ) : null;
                })()}

                <button
                  type="button"
                  onClick={() => {
                    setTutorSectionFocus(null);
                    setShowTutor(true);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <MessageCircleQuestion className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                  <span>Ask Your Mentor</span>
                </button>

                {isAdmin && onEditTopicOverride && (
                  <button
                    type="button"
                    onClick={() => onEditTopicOverride({ levelId, topicId: unit.unitId, topicTitle: unit.topicFocus })}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Edit Video / Book</span>
                  </button>
                )}
              </div>
            </article>

            {/* BODY SECTIONS — Unified 3-Tier Top-Academy Renderer */}
            <div className="mt-5 space-y-5">
              <AcademyThreeTierView
                dayNumber={dayNumber}
                unit={unit}
                activeTab={activeTab}
                darkMode={darkMode}
                checkedBullets={checkedBullets}
                onToggleBullet={onToggleBullet}
                checkedSubheadings={checkedSubheadings}
                onToggleSubheading={onToggleSubheading}
                proseClass={proseClass}
                compactClass={compactClass}
                sectionIdPrefix="sec"
                onAskMentor={(sectionTitle) => {
                  setTutorSectionFocus(sectionTitle);
                  setShowTutor(true);
                }}
              />

              {/* Official Primary Source & Standard Book Reference Citation Block */}
              <section
                id="sec-citation"
                className={`rounded-2xl border p-4 sm:p-5 ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white shadow-xs'
                }`}
              >
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Official Primary Source &amp; Standard Book Reference
                </p>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-0.5 text-xs text-slate-700 dark:text-slate-300">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {sn.detailedStudyNote?.authoritativeCitation ?? `${unit.freeBookChapter} (${unit.pageRange})`}
                    </p>
                    <p className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                      Topic Lock: {unit.subject} · {unit.gsPaper} · {unit.chapterProgressNote}
                    </p>
                  </div>
                  {sanitizeHttpsUrl(unit.freeSourceUrl) && (
                    <a
                      href={sanitizeHttpsUrl(unit.freeSourceUrl) ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono-code text-[11px] font-semibold text-slate-700 transition hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>Verify Primary Portal</span>
                      <ExternalLink className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                    </a>
                  )}
                </div>
              </section>

              <section
                className={`rounded-2xl border p-4 sm:p-5 ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white shadow-xs'
                }`}
              >
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Past UPSC Questions on This Topic
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  Year-tagged topic references are paraphrased for study. Verify original wording in the{' '}
                  <a href={sanitizeHttpsUrl('https://upsc.gov.in/archived-exam-documents/question-papers/') ?? undefined} target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-600 underline underline-offset-2 dark:text-indigo-400">official UPSC question-paper archive</a>.
                </p>
                {matchedPyqs.length > 0 ? (
                  <div className="mt-3 space-y-2">
                    {matchedPyqs.map((pyq, index) => (
                      <details
                        key={`${pyq.year}-${pyq.stage}-${pyq.paper}-${index}`}
                        className="group rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800/50"
                      >
                        <summary className="cursor-pointer list-none">
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-code rounded border border-indigo-200 bg-white px-2 py-0.5 text-[9px] font-bold uppercase text-indigo-700 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-300">
                              Asked in UPSC {pyq.stage} {pyq.year}
                            </span>
                            <span className="font-mono-code rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                              {pyq.paper}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-600 group-open:hidden dark:text-slate-300">Show question approach</span>
                          </span>
                          <p className="mt-2 text-xs font-semibold leading-relaxed text-slate-900 dark:text-slate-100">{pyq.question}</p>
                        </summary>
                        <div className="mt-2 border-l-2 border-indigo-500 pl-3">
                          <p className="text-[9px] font-bold uppercase text-indigo-600 dark:text-indigo-400">Answer key / approach</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">{pyq.answerOrApproach}</p>
                          <p className="mt-1 text-[9px] italic text-slate-500">Topic-matched reference; prompt paraphrased for study use.</p>
                        </div>
                      </details>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">No close match in the curated topic index yet. Search the official UPSC papers for adjacent syllabus terms.</p>
                )}
              </section>

              {/* Desktop / Tablet Footer Navigation & Mark Read */}
              <div
                className={`hidden items-center justify-between gap-3 rounded-2xl border p-4 md:flex ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white shadow-xs'
                }`}
              >
                <button
                  type="button"
                  disabled={unitIndex === 0}
                  onClick={() => setUnitIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                  <span>Prev Unit</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleReadUnit(unitKey)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    isUnitRead
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>{isUnitRead ? 'Marked Read' : 'Mark Unit Read'}</span>
                </button>

                <button
                  type="button"
                  disabled={unitIndex >= units.length - 1}
                  onClick={() => setUnitIndex((i) => Math.min(units.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <span>Next Unit</span>
                  <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 4. MOBILE STICKY BOTTOM THUMB BAR (< 768px)                           */}
      {/* ===================================================================== */}
      <footer
        className={`sticky bottom-0 z-30 border-t px-3 py-2.5 md:hidden ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white shadow-sm'
        }`}
      >
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={unitIndex === 0}
            onClick={() => setUnitIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Prev Unit</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleReadUnit(unitKey)}
            className={`inline-flex items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition ${
              isUnitRead
                ? 'bg-emerald-600 text-white'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            <span>{isUnitRead ? 'Unit Read' : 'Mark Unit Read'}</span>
          </button>

          <button
            type="button"
            disabled={unitIndex >= units.length - 1}
            onClick={() => setUnitIndex((i) => Math.min(units.length - 1, i + 1))}
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <span>Next Unit</span>
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </footer>

      {showTutor && (
        <SocraticDoubtTutor
          dayNumber={dayNumber}
          unit={unit}
          isSchoolFoundationMode={isFoundationCadre}
          academicStage={academicStage}
          initialSectionFocus={tutorSectionFocus}
          darkMode={darkMode}
          uid={uid}
          onClose={() => {
            setShowTutor(false);
            setTutorSectionFocus(null);
          }}
        />
      )}
    </div>,
    document.body,
  );
}
