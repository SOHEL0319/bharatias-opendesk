import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  ExternalLink,
  Lightbulb,
  ListChecks,
  MessageCircleQuestion,
  Pencil,
  Sparkles,
  X,
  Youtube,
} from 'lucide-react';
import { AcademicStage, RotationSubjectUnit } from '../types/curriculum';
import { matchPyqs } from '../data/pyqMatcher';
import { SocraticDoubtTutor } from './SocraticDoubtTutor';
import { resolveDirectYouTubeWatchUrl, sanitizeHttpsUrl } from '../utils/security';

export interface SubjectFocusReaderModalProps {
  open: boolean;
  dayNumber: number;
  rankLabel: string;
  units: RotationSubjectUnit[];
  initialUnitIndex: number;
  initialMode: 'summary' | 'textbook';
  darkMode: boolean;
  readUnits: Record<string, boolean>;
  onToggleReadUnit: (unitKey: string) => void;
  checkedBullets: Record<string, boolean>;
  onToggleBullet: (bulletKey: string) => void;
  checkedSubheadings: Record<string, boolean>;
  onToggleSubheading: (subKey: string) => void;
  onDownloadNotes: (dayNumber: number, unit: RotationSubjectUnit) => void;
  onClose: () => void;
  isSchoolFoundationMode?: boolean;
  academicStage?: AcademicStage;
  isAdmin?: boolean;
  levelId?: string;
  onEditTopicOverride?: (selection: { levelId: string; topicId: string; topicTitle: string }) => void;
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
}: SubjectFocusReaderModalProps) {
  const isFoundationCadre = isSchoolFoundationMode || academicStage === 'class-10-12';
  const [unitIndex, setUnitIndex] = useState(initialUnitIndex);
  const [mode, setMode] = useState<'summary' | 'textbook'>(initialMode);
  const [fontStep, setFontStep] = useState<FontStep>(1);
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);
  const [showTutor, setShowTutor] = useState(false);
  const [notesDownloaded, setNotesDownloaded] = useState(false);

  const handleDownloadClick = () => {
    onDownloadNotes(dayNumber, unit);
    setNotesDownloaded(true);
    window.setTimeout(() => setNotesDownloaded(false), 3000);
  };
  const [coreConceptOpen, setCoreConceptOpen] = useState(true);
  const scrollPaneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setUnitIndex(Math.max(0, Math.min(units.length - 1, initialUnitIndex)));
      setMode(initialMode);
      setTabletDrawerOpen(false);
      setCoreConceptOpen(isFoundationCadre || initialMode === 'summary');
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
  }, [unitIndex, mode]);

  if (!open || units.length === 0) return null;

  const unit = units[unitIndex] ?? units[0];
  const sn = unit.shortNotes;
  const unitKey = `${dayNumber}-${unit.subject}`;
  const isUnitRead = Boolean(readUnits[unitKey]);
  const proseClass = PROSE_SIZE_CLASSES[fontStep];
  const compactClass = COMPACT_SIZE_CLASSES[fontStep];
  const matchedPyqs = matchPyqs(unit.topicFocus, unit.subject, unit.gsPaper);

  const hasDetailedStudy = Boolean(sn.detailedStudyNote && sn.detailedStudyNote.overviewParagraphs.length > 0);
  const hasMainsDimensions = Boolean(sn.mainsDimensions && sn.mainsDimensions.length > 0);

  const sections =
    mode === 'summary'
      ? [
          { id: 'sec-summary', label: 'Plain-English Summary' },
          { id: 'sec-analogy', label: 'Everyday Analogy' },
          ...(hasDetailedStudy ? [{ id: 'sec-detailed', label: 'Step-by-Step Study Note' }] : []),
          { id: 'sec-bullets', label: `High-Yield Bullets (${sn.crispRevisionBullets.length})` },
          ...(hasMainsDimensions
            ? [{ id: 'sec-mains', label: `Mains Dimensions (${sn.mainsDimensions?.length ?? 0})` }]
            : []),
          { id: 'sec-trap', label: '#1 UPSC Prelims Trap' },
          { id: 'sec-glossary', label: `Key Terms (${sn.keyTermsGlossary.length})` },
          { id: 'sec-citation', label: 'Official Source Citation' },
        ]
      : [
          { id: 'sec-chapter', label: '1. Chapter Scope & Subheadings' },
          ...(hasDetailedStudy ? [{ id: 'sec-detailed', label: '2. Full Textbook Exposition' }] : []),
          { id: 'sec-summary', label: '3. Core Conceptual Summary' },
          { id: 'sec-bullets', label: `4. High-Yield Facts (${sn.crispRevisionBullets.length})` },
          ...(hasMainsDimensions ? [{ id: 'sec-mains', label: '5. Mains & Policy Dimensions' }] : []),
          { id: 'sec-trap', label: '6. #1 UPSC Prelims Trap' },
          { id: 'sec-glossary', label: '7. Key Terms Glossary' },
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
      className={`fixed inset-0 z-[9999] flex flex-col overflow-hidden ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#FAF9F6] text-[#0F172A]'
      }`}
    >
      {/* ===================================================================== */}
      {/* 1. MOBILE STICKY TOP BAR (< 768px)                                    */}
      {/* ===================================================================== */}
      <header
        className={`sticky top-0 z-30 border-b px-3 py-2.5 md:hidden ${
          darkMode ? 'border-slate-800 bg-[#0F172A]' : 'border-slate-200 bg-white shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              darkMode
                ? 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                : 'border-slate-300 bg-[#FAF9F6] text-[#0F172A] hover:bg-slate-100'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#B45309]" />
            <span>Back to Level</span>
          </button>

          <div className="flex items-center gap-1.5">
            <div
              className={`inline-flex items-center rounded-lg border p-0.5 ${
                darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-[#FAF9F6]'
              }`}
            >
              <button
                type="button"
                onClick={decreaseFont}
                disabled={fontStep === 0}
                aria-label="Decrease font size"
                className="rounded px-2 py-1 font-mono-code text-[11px] font-bold disabled:opacity-40"
              >
                A-
              </button>
              <span className="h-3.5 w-px bg-slate-300 dark:bg-slate-700" />
              <button
                type="button"
                onClick={increaseFont}
                disabled={fontStep === 3}
                aria-label="Increase font size"
                className="rounded px-2 py-1 font-mono-code text-[11px] font-bold disabled:opacity-40"
              >
                A+
              </button>
            </div>
            <button
              type="button"
              onClick={handleDownloadClick}
              aria-label="Download notes"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#B45309] bg-[#B45309] px-2.5 text-white"
            >
              <Download className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile Mode Switcher */}
        <div
          className={`mt-2 grid grid-cols-2 gap-1 rounded-lg border p-1 ${
            darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-[#FAF9F6]'
          }`}
          role="tablist"
          aria-label="Mobile reading mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'summary'}
            onClick={() => setMode('summary')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-bold transition ${
              mode === 'summary'
                ? 'bg-[#0F172A] text-amber-300 dark:bg-[#B45309] dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#B45309] dark:text-amber-300" />
            <span>Summary &amp; Notes</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'textbook'}
            onClick={() => setMode('textbook')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-bold transition ${
              mode === 'textbook'
                ? 'bg-[#0F172A] text-amber-300 dark:bg-[#B45309] dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-[#B45309] dark:text-amber-300" />
            <span>Full Textbook</span>
          </button>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 2. TABLET & LAPTOP HEADER (>= 768px)                                  */}
      {/* ===================================================================== */}
      <header
        className={`hidden shrink-0 border-b px-5 py-3 md:block ${
          darkMode ? 'border-slate-800 bg-[#0F172A]' : 'border-slate-200 bg-white shadow-xs'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                darkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                  : 'border-slate-300 bg-[#FAF9F6] text-[#0F172A] hover:bg-slate-100'
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#B45309]" />
              <span>Back to Level {dayNumber}</span>
            </button>

            <span className="font-mono-code rounded-md bg-[#0F172A] px-2.5 py-1 text-[11px] font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
              UNIT 0{unitIndex + 1} / 0{units.length} • {unit.subject}
            </span>

            <span className="font-mono-code hidden rounded-md border border-amber-700/30 bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-bold text-[#B45309] xl:inline-block dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {rankLabel} • {unit.gsPaper}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Tablet Collapsible Section Jump Drawer Toggle (768px - 1024px) */}
            <button
              type="button"
              onClick={() => setTabletDrawerOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold lg:hidden ${
                darkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-200'
                  : 'border-slate-300 bg-[#FAF9F6] text-[#0F172A]'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5 text-[#B45309]" />
              <span>Sections</span>
              {tabletDrawerOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {/* Desktop/Tablet Mode Switcher */}
            <div
              className={`inline-flex items-center rounded-lg border p-0.5 ${
                darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-[#FAF9F6]'
              }`}
              role="tablist"
              aria-label="Desktop reading mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'summary'}
                onClick={() => setMode('summary')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'summary'
                    ? 'bg-[#0F172A] text-white shadow-xs dark:bg-[#B45309]'
                    : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#B45309] dark:text-amber-300" />
                <span>Summary &amp; Notes</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'textbook'}
                onClick={() => setMode('textbook')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'textbook'
                    ? 'bg-[#0F172A] text-white shadow-xs dark:bg-[#B45309]'
                    : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 text-[#B45309] dark:text-amber-300" />
                <span>Full Textbook</span>
              </button>
            </div>

            {/* Font Size A- / A+ */}
            <div
              className={`inline-flex items-center rounded-lg border p-0.5 ${
                darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-[#FAF9F6]'
              }`}
            >
              <button
                type="button"
                onClick={decreaseFont}
                disabled={fontStep === 0}
                aria-label="Decrease reading font size"
                className="rounded px-2 py-1 font-mono-code text-xs font-bold disabled:opacity-40"
              >
                A-
              </button>
              <span className="h-4 w-px bg-slate-300 dark:bg-slate-700" />
              <button
                type="button"
                onClick={increaseFont}
                disabled={fontStep === 3}
                aria-label="Increase reading font size"
                className="rounded px-2 py-1 font-mono-code text-xs font-bold disabled:opacity-40"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleReadUnit(unitKey)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                isUnitRead
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-300 bg-white text-[#0F172A] hover:border-[#B45309] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{isUnitRead ? 'Unit Read ✓' : 'Mark Unit Read ✓'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadClick}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#B45309] bg-[#B45309] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{notesDownloaded ? 'Saved Offline ✓' : 'Download Notes'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close reader modal"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tablet Collapsible Section Jump Drawer */}
        {tabletDrawerOpen && (
          <div
            className={`mx-auto mt-3 max-w-[68ch] rounded-xl border p-3 lg:hidden ${
              darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-[#FAF9F6]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
              <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309]">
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
                        ? 'bg-[#0F172A] text-amber-300 dark:bg-[#B45309] dark:text-white'
                        : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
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
                      ? 'border-slate-700 bg-slate-950 text-slate-200 hover:border-[#B45309]'
                      : 'border-slate-200 bg-white text-[#0F172A] hover:border-[#B45309]'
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
      {/*    - Mobile (<768px): Edge-to-edge full vertical sheet                */}
      {/*    - Tablet (768-1024px): Centered 68ch executive reading column      */}
      {/*    - Laptop (>1024px): 280px Sticky Left Outline + max-w-4xl Right    */}
      {/* ===================================================================== */}
      <div ref={scrollPaneRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl px-3 py-4 md:px-6 md:py-6 lg:flex lg:items-start lg:gap-8">
          {/* Laptop Sticky Left Outline & Key Terms Sidebar (280px, > 1024px) */}
          <aside className="hidden lg:sticky lg:top-6 lg:block lg:w-[280px] lg:shrink-0 lg:space-y-4">
            <div
              className={`rounded-xl border p-4 ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
              }`}
            >
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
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
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-bold transition ${
                        active
                          ? 'border-[#0F172A] bg-[#0F172A] text-amber-300 dark:border-[#B45309] dark:bg-[#B45309] dark:text-white'
                          : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A] hover:border-[#B45309]/60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                      }`}
                    >
                      <span className="truncate">
                        0{idx + 1}. {u.subject}
                      </span>
                      {uRead && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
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
                    className={`block w-full rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
                      darkMode
                        ? 'text-slate-300 hover:bg-slate-800 hover:text-amber-300'
                        : 'text-slate-700 hover:bg-[#FAF9F6] hover:text-[#0F172A]'
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Sticky Key Terms Quick Card inside Desktop Sidebar */}
            <div
              className={`rounded-xl border p-4 ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
              }`}
            >
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                Key Terms Quick-Ref
              </p>
              <dl className="mt-2.5 space-y-2">
                {sn.keyTermsGlossary.map((item) => (
                  <div
                    key={item.term}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] ${
                      darkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200/80 bg-[#FAF9F6]'
                    }`}
                  >
                    <dt className="font-bold text-[#0F172A] dark:text-amber-300">{item.term}</dt>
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
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-code rounded-md bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-bold uppercase text-amber-300 dark:bg-[#B45309] dark:text-white">
                  {unit.subject} • {unit.gsPaper}
                </span>
                {unit.tier && (
                  <span className="font-mono-code rounded-md border border-slate-300 bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300">
                    {unit.tier} Tier
                  </span>
                )}
                <span className="font-mono-code rounded-md border border-amber-700/30 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309] dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  {unit.pageRange} ({unit.pageCount} Pages)
                </span>
                <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {unit.chapterProgressNote}
                </span>
              </div>

              <h1 className="font-editorial mt-3 text-xl font-bold leading-snug text-[#0F172A] sm:text-2xl dark:text-white">
                {unit.topicFocus}
              </h1>

              <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                Prescribed Textbook:{' '}
                <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                  {unit.freeBookChapter}
                </span>{' '}
                <span className="font-mono-code text-[11px] text-[#B45309] dark:text-amber-300">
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
                className={`mt-4 rounded-xl border border-l-4 border-l-emerald-600 p-4 ${
                  darkMode
                    ? 'border-emerald-900 bg-emerald-950/30'
                    : 'border-emerald-200 bg-emerald-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Core Concept at a Glance (Plain-English Summary)
                  </p>
                  <button
                    type="button"
                    onClick={() => setCoreConceptOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-300 px-2 py-0.5 text-[10px] font-bold text-emerald-900 transition hover:border-emerald-600 dark:border-emerald-800 dark:text-emerald-200"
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
                    <p className="font-editorial mt-1.5 text-sm leading-relaxed text-[#0F172A] dark:text-slate-100">
                      {sn.plainEnglishSummary}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      <strong>Think of it this way:</strong> {sn.everydayAnalogy}
                    </p>
                  </>
                )}
              </section>

              {/* Quick Resource Actions Bar inside Title Card */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setMode(mode === 'summary' ? 'textbook' : 'summary')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#B45309] bg-[#B45309] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-800"
                >
                  {mode === 'summary' ? (
                    <>
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Switch to Full Reference Textbook</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Switch to Summary &amp; Notes</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowTutor(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F172A] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] transition hover:border-[#B45309] hover:text-[#B45309] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <MessageCircleQuestion className="h-3.5 w-3.5 text-[#B45309]" />
                  <span>Ask Your Mentor</span>
                </button>

                {isAdmin && onEditTopicOverride && (
                  <button
                    type="button"
                    onClick={() => onEditTopicOverride({ levelId, topicId: unit.unitId, topicTitle: unit.topicFocus })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#B45309]/50 bg-amber-50 px-3 py-1.5 text-xs font-bold text-[#0F172A] transition hover:border-[#B45309] dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
                  >
                    <Pencil className="h-3.5 w-3.5 text-[#B45309]" />
                    <span>Edit Video / Book</span>
                  </button>
                )}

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
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#1E293B] dark:bg-slate-800 dark:hover:bg-slate-700"
                    >
                      <Youtube className="h-3.5 w-3.5 text-amber-400" />
                      <span>Watch Concept Video</span>
                      <ExternalLink className="h-3 w-3 text-slate-300" />
                    </a>
                  ) : null;
                })()}

                <button
                  type="button"
                  onClick={handleDownloadClick}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    darkMode
                      ? 'border-slate-700 bg-slate-950 text-slate-200 hover:border-[#B45309]'
                      : 'border-slate-300 bg-[#FAF9F6] text-[#0F172A] hover:border-[#B45309]'
                  }`}
                >
                  <Download className="h-3.5 w-3.5 text-[#B45309]" />
                  <span>{notesDownloaded ? 'Saved Offline ✓' : 'Download Notes'}</span>
                </button>
              </div>
            </article>

            {/* BODY SECTIONS */}
            <div className="mt-5 space-y-5">
              {/* When Textbook Mode is Active -> 1. Chapter Scope & Subheading Checklist + 2. Full Exposition */}
              {mode === 'textbook' && (
                <section
                  id="sec-chapter"
                  className={`rounded-2xl border p-4 sm:p-6 ${
                    darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                  }`}
                >
                  <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                    1. Built-In Topic-Locked UPSC Chapter • {unit.minutesAllocated} Min Target
                  </p>
                  <h2 className="font-editorial mt-1 text-lg font-bold text-[#0F172A] dark:text-white">
                    {unit.freeBookChapter}
                  </h2>

                  <div id="sec-subheadings" className="mt-4 space-y-2">
                    <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Chapter Subheadings &amp; Learning Objectives
                    </p>
                    {unit.subheadings.map((sub, sIdx) => {
                      const subKey = `${dayNumber}-${unit.subject}-${sIdx}`;
                      const checked = Boolean(checkedSubheadings[subKey]);
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => onToggleSubheading(subKey)}
                          className={`flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${compactClass} ${
                            checked
                              ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 line-through dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300'
                              : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A] hover:border-[#B45309]/60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                          }`}
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              checked ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                          <span>{sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Textbook Mode: Full Textbook Exposition & Analogy Pull-Quote First */}
              {mode === 'textbook' && hasDetailedStudy && sn.detailedStudyNote && (
                <section
                  id="sec-detailed"
                  className={`rounded-2xl border p-4 sm:p-6 ${
                    darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                  }`}
                >
                  <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                    2. Comprehensive Textbook Exposition
                  </p>
                  <div className="mt-3 space-y-3.5">
                    {sn.detailedStudyNote.overviewParagraphs.map((para, pIdx) => (
                      <div key={pIdx} className="flex items-start gap-3">
                        <span className="font-mono-code mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
                          {pIdx + 1}
                        </span>
                        <p className={`font-editorial ${proseClass} text-[#0F172A] dark:text-slate-100`}>
                          {para}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Pull-Quote Intuition Box inside Textbook Chapter */}
                  <blockquote
                    className={`mt-4 rounded-xl border border-l-4 border-l-[#B45309] px-4 py-3 ${
                      darkMode
                        ? 'border-amber-900/70 bg-amber-950/25 text-slate-100'
                        : 'border-amber-200 bg-[#FAF9F6] text-[#0F172A]'
                    }`}
                  >
                    <p className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>Textbook Concept Pull-Quote</span>
                    </p>
                    <p className={`mt-1 italic ${compactClass} text-slate-700 dark:text-slate-200`}>
                      &ldquo;{sn.everydayAnalogy}&rdquo;
                    </p>
                  </blockquote>

                  {sn.detailedStudyNote.statutoryOrEmpiricalAnchors.length > 0 && (
                    <div className="mt-4 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Statutory &amp; Empirical Anchors
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {sn.detailedStudyNote.statutoryOrEmpiricalAnchors.map((anc) => (
                          <span
                            key={anc}
                            className={`font-mono-code rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                              darkMode
                                ? 'border-slate-700 bg-slate-950 text-amber-300'
                                : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A]'
                            }`}
                          >
                            {anc}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Plain-English Summary / Core Concept at a Glance */}
              <section
                id="sec-summary"
                className={`rounded-2xl border p-4 sm:p-6 ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                    {mode === 'summary'
                      ? '1. Core Concept at a Glance (Plain-English Summary)'
                      : '3. Core Concept at a Glance'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setCoreConceptOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-0.5 text-[10px] font-bold text-slate-600 transition hover:border-[#B45309] hover:text-[#B45309] dark:border-slate-700 dark:text-slate-300"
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
                  <p className={`font-editorial mt-2.5 ${proseClass} text-[#0F172A] dark:text-slate-100`}>
                    {sn.plainEnglishSummary}
                  </p>
                )}
              </section>

              {/* Everyday Analogy (Summary mode dedicated card) */}
              {mode === 'summary' && (
                <section
                  id="sec-analogy"
                  className={`rounded-2xl border border-l-4 border-l-[#B45309] p-4 sm:p-5 ${
                    darkMode
                      ? 'border-amber-900/70 bg-amber-950/25 text-slate-100'
                      : 'border-amber-200 bg-white text-[#0F172A] shadow-xs'
                  }`}
                >
                  <p className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                    <Lightbulb className="h-4 w-4" />
                    <span>2. Everyday Analogy</span>
                  </p>
                  <p className={`mt-2 ${compactClass} text-slate-700 dark:text-slate-200`}>
                    {sn.everydayAnalogy}
                  </p>
                </section>
              )}

              {/* Summary Mode: Step-by-Step Detailed Study Note */}
              {mode === 'summary' && hasDetailedStudy && sn.detailedStudyNote && (
                <section
                  id="sec-detailed"
                  className={`rounded-2xl border p-4 sm:p-6 ${
                    darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                  }`}
                >
                  <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                    Step-by-Step Detailed Study Note
                  </p>
                  <div className="mt-3 space-y-3">
                    {sn.detailedStudyNote.overviewParagraphs.map((para, pIdx) => (
                      <div key={pIdx} className="flex items-start gap-3">
                        <span className="font-mono-code mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
                          {pIdx + 1}
                        </span>
                        <p className={`font-editorial ${proseClass} text-[#0F172A] dark:text-slate-100`}>
                          {para}
                        </p>
                      </div>
                    ))}
                  </div>

                  {sn.detailedStudyNote.statutoryOrEmpiricalAnchors.length > 0 && (
                    <div className="mt-4 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Statutory &amp; Empirical Anchors
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {sn.detailedStudyNote.statutoryOrEmpiricalAnchors.map((anc) => (
                          <span
                            key={anc}
                            className={`font-mono-code rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                              darkMode
                                ? 'border-slate-700 bg-slate-950 text-amber-300'
                                : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A]'
                            }`}
                          >
                            {anc}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="mt-3 text-xs italic text-slate-500 dark:text-slate-400">
                    Authoritative Reference: {sn.detailedStudyNote.authoritativeCitation}
                  </p>
                </section>
              )}

              {/* High-Yield Revision Bullets */}
              <section
                id="sec-bullets"
                className={`rounded-2xl border p-4 sm:p-6 ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                }`}
              >
                <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                  High-Yield Exam Revision Bullets ({sn.crispRevisionBullets.length})
                </p>
                <div className="mt-3 space-y-2">
                  {sn.crispRevisionBullets.map((bullet, bIdx) => {
                    const bKey = `${dayNumber}-${unit.subject}-bullet-${bIdx}`;
                    const checked = Boolean(checkedBullets[bKey]);
                    return (
                      <button
                        key={bIdx}
                        type="button"
                        onClick={() => onToggleBullet(bKey)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${compactClass} ${
                          checked
                            ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 line-through dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300'
                            : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A] hover:border-[#B45309]/60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                        }`}
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            checked ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                        <span>{bullet}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Mains & Analytical Dimensions */}
              {hasMainsDimensions && sn.mainsDimensions && (
                <section
                  id="sec-mains"
                  className={`rounded-2xl border border-l-4 border-l-[#0F172A] p-4 sm:p-6 ${
                    darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                  }`}
                >
                  <p className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-amber-300">
                    Mains &amp; Analytical Dimensions ({sn.mainsDimensions.length})
                  </p>
                  <div className="mt-3 space-y-2.5">
                    {sn.mainsDimensions.map((dim) => (
                      <div
                        key={dim.dimension}
                        className={`rounded-xl border px-3.5 py-2.5 ${compactClass} ${
                          darkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200/80 bg-[#FAF9F6]'
                        }`}
                      >
                        <span className="font-bold text-[#0F172A] dark:text-amber-300">
                          {dim.dimension}:{' '}
                        </span>
                        <span className="text-slate-700 dark:text-slate-200">{dim.point}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* #1 UPSC Prelims Trap */}
              <section
                id="sec-trap"
                className={`rounded-2xl border border-l-4 border-l-[#B45309] p-4 sm:p-5 ${
                  darkMode
                    ? 'border-rose-900/70 bg-rose-950/25 text-slate-100'
                    : 'border-amber-300 bg-amber-50/80 text-[#0F172A]'
                }`}
              >
                <p className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  <span>#1 UPSC Prelims Trap</span>
                </p>
                <p className={`mt-2 font-medium ${compactClass} text-slate-800 dark:text-slate-200`}>
                  {sn.prelimsTrapNote}
                </p>
              </section>

              {/* Key Terms Glossary (always shown in main pane on Mobile & Tablet, also echoed smoothly below) */}
              <section
                id="sec-glossary"
                className={`rounded-2xl border p-4 sm:p-6 ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                }`}
              >
                <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Key Terms Glossary
                </p>
                <dl className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {sn.keyTermsGlossary.map((item) => (
                    <div
                      key={item.term}
                      className={`rounded-xl border px-3.5 py-2.5 ${compactClass} ${
                        darkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200/80 bg-[#FAF9F6]'
                      }`}
                    >
                      <dt className="font-bold text-[#0F172A] dark:text-amber-300">{item.term}</dt>
                      <dd className="mt-0.5 text-slate-600 dark:text-slate-300">{item.meaning}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* Official Primary Source & Standard Book Reference Citation Block */}
              <section
                id="sec-citation"
                className={`rounded-2xl border p-4 sm:p-5 ${
                  darkMode ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-[#F8FAFC]'
                }`}
              >
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                  Official Primary Source &amp; Standard Book Reference
                </p>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-0.5 text-xs text-slate-700 dark:text-slate-300">
                    <p className="font-bold text-[#0F172A] dark:text-white">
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
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono-code text-[11px] font-bold text-[#0F172A] transition hover:border-[#B45309] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>Verify Primary Portal</span>
                      <ExternalLink className="h-3 w-3 text-[#B45309]" />
                    </a>
                  )}
                </div>
              </section>

              <section
                className={`rounded-2xl border p-4 sm:p-5 ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                }`}
              >
                <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309]">
                  Past UPSC Questions on This Topic
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                  Year-tagged topic references are paraphrased for study. Verify original wording in the{' '}
                  <a href={sanitizeHttpsUrl('https://upsc.gov.in/archived-exam-documents/question-papers/') ?? undefined} target="_blank" rel="noreferrer" className="font-bold text-[#B45309] underline underline-offset-2">official UPSC question-paper archive</a>.
                </p>
                {matchedPyqs.length > 0 ? (
                  <div className="mt-3 space-y-2">
                    {matchedPyqs.map((pyq, index) => (
                      <details
                        key={`${pyq.year}-${pyq.stage}-${pyq.paper}-${index}`}
                        className="group border border-slate-200 bg-[#FAF9F6] px-3 py-2.5 dark:border-slate-700 dark:bg-slate-950"
                      >
                        <summary className="cursor-pointer list-none">
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-code border border-[#B45309]/30 bg-white px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#B45309]">
                              Asked in UPSC {pyq.stage} {pyq.year}
                            </span>
                            <span className="font-mono-code rounded bg-[#0F172A] px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
                              {pyq.paper}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-600 group-open:hidden">Show question approach</span>
                          </span>
                          <p className="mt-2 text-xs font-semibold leading-relaxed text-[#0F172A] dark:text-slate-100">{pyq.question}</p>
                        </summary>
                        <div className="mt-2 border-l-2 border-[#B45309] pl-3">
                          <p className="text-[9px] font-extrabold uppercase text-[#B45309]">Answer key / approach</p>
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

              {/* Desktop / Tablet Footer Navigation & Save Action */}
              <div
                className={`hidden items-center justify-between gap-3 rounded-2xl border p-4 md:flex ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
                }`}
              >
                <button
                  type="button"
                  disabled={unitIndex === 0}
                  onClick={() => setUnitIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-[#FAF9F6] px-3.5 py-2 text-xs font-bold text-[#0F172A] transition hover:border-[#B45309] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Prev Unit</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleReadUnit(unitKey)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                      isUnitRead
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#0F172A] text-amber-300 hover:bg-[#1E293B] dark:bg-[#B45309] dark:text-white'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isUnitRead ? 'Marked Read ✓' : 'Mark Unit Read ✓'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadClick}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#B45309] bg-[#B45309] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-amber-800"
                  >
                    <Download className="h-4 w-4" />
                    <span>{notesDownloaded ? 'Saved Offline ✓' : 'Download Notes'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={unitIndex >= units.length - 1}
                  onClick={() => setUnitIndex((i) => Math.min(units.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-[#FAF9F6] px-3.5 py-2 text-xs font-bold text-[#0F172A] transition hover:border-[#B45309] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <span>Next Unit</span>
                  <ChevronRight className="h-4 w-4" />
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
          darkMode ? 'border-slate-800 bg-[#0F172A]' : 'border-slate-200 bg-white shadow-sm'
        }`}
      >
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={unitIndex === 0}
            onClick={() => setUnitIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-[#FAF9F6] px-2 py-2 text-xs font-bold text-[#0F172A] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Prev Unit</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleReadUnit(unitKey)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-bold transition ${
              isUnitRead
                ? 'bg-emerald-600 text-white'
                : 'bg-[#0F172A] text-amber-300 dark:bg-[#B45309] dark:text-white'
            }`}
          >
            <span>{isUnitRead ? 'Unit Read ✓' : 'Mark Unit Read ✓'}</span>
          </button>

          <button
            type="button"
            disabled={unitIndex >= units.length - 1}
            onClick={() => setUnitIndex((i) => Math.min(units.length - 1, i + 1))}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-[#FAF9F6] px-2 py-2 text-xs font-bold text-[#0F172A] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <span>Next Unit</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>

      {showTutor && (
        <SocraticDoubtTutor
          dayNumber={dayNumber}
          unit={unit}
          isSchoolFoundationMode={isFoundationCadre}
          academicStage={academicStage}
          darkMode={darkMode}
          onClose={() => setShowTutor(false)}
        />
      )}
    </div>,
    document.body,
  );
}
