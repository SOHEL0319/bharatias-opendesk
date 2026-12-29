import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Download,
  ExternalLink,
  FilterX,
  Search,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import { LIBRARY_BOOKS, LibraryBookEntry, LibraryLayerCategory } from '../data/libraryBooks';
import type { LibraryBookThreeTierPackage } from '../data/libraryCorePillars';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { TopicOverride } from '../services/topicOverrideService';
import type { NotesExportTab } from '../utils/downloadNotes';
import { exportLibraryBookPdf } from '../utils/studyPdfExports';
import { sanitizeHttpsUrl } from '../utils/security';
import { PARTNER_VIEW_TITLES } from '../utils/specialMode';

interface LibraryVaultProps {
  bookChecklist: Record<string, boolean>;
  onToggleChapter: (chapterId: string) => void;
  darkMode: boolean;
  topicOverrides?: Record<string, TopicOverride>;
}

type LibraryPartId =
  | 'all'
  | 'pillar'
  | 'ncert'
  | 'gs1'
  | 'gs2'
  | 'gs3'
  | 'gs4'
  | 'csat_essay'
  | 'reports';

type LibraryTierId = 'all' | 'gold' | 'platinum' | 'diamond' | 'heroic';

const LAYER_BADGE_MAP: Record<LibraryLayerCategory, { label: string; badgeClass: string }> = {
  pillar: {
    label: 'Core Exam Pillar',
    badgeClass:
      'border border-indigo-200/70 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  ncert: {
    label: 'NCERT 6–12',
    badgeClass:
      'border border-sky-200/70 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300',
  },
  standard: {
    label: 'Standard + Open Univ.',
    badgeClass:
      'border border-violet-200/70 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300',
  },
  compendium: {
    label: 'Official Compendium',
    badgeClass:
      'border border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
};

const PART_QUICK_FILTERS: Array<{
  id: LibraryPartId;
  label: string;
  matches: (book: LibraryBookEntry) => boolean;
}> = [
  {
    id: 'all',
    label: 'All Free Resources',
    matches: () => true,
  },
  {
    id: 'pillar',
    label: 'Core Pillars (IAS / IPS / SI / PSC)',
    matches: (book) => book.layer === 'pillar',
  },
  {
    id: 'ncert',
    label: 'NCERT Foundation (Class 6–12)',
    matches: (book) => book.layer === 'ncert',
  },
  {
    id: 'gs1',
    label: 'GS-I (History, Art & Geography)',
    matches: (book) => book.gsPaper === 'GS-I',
  },
  {
    id: 'gs2',
    label: 'GS-II (Polity, Governance & IR)',
    matches: (book) => book.gsPaper === 'GS-II',
  },
  {
    id: 'gs3',
    label: 'GS-III (Economy, Environment & Sci-Tech)',
    matches: (book) => book.gsPaper === 'GS-III',
  },
  {
    id: 'gs4',
    label: 'GS-IV (Ethics & Case Studies)',
    matches: (book) => book.gsPaper === 'GS-IV',
  },
  {
    id: 'csat_essay',
    label: 'CSAT & Essay',
    matches: (book) => book.gsPaper === 'CSAT' || book.gsPaper === 'Essay',
  },
  {
    id: 'reports',
    label: 'Current Affairs & Govt Reports (PIB / PRS / Budget)',
    matches: (book) => book.gsPaper === 'Compendium',
  },
];

const TIER_FILTERS: Array<{ id: LibraryTierId; label: string; min: number; max: number }> = [
  { id: 'all', label: 'All Tiers', min: 1, max: 730 },
  { id: 'gold', label: 'Gold (Lv 1–180)', min: 1, max: 180 },
  { id: 'platinum', label: 'Platinum (Lv 181–420)', min: 181, max: 420 },
  { id: 'diamond', label: 'Diamond (Lv 421–570)', min: 421, max: 570 },
  { id: 'heroic', label: 'Heroic (Lv 571–730)', min: 571, max: 730 },
];

function parseLevelRangeBounds(levelRange: string): [number, number] {
  const match = levelRange.match(/(\d+)\s*[–-]\s*(\d+)/);
  if (!match) return [1, 730];
  const min = Number(match[1]);
  const max = Number(match[2]);
  return [Math.min(min, max), Math.max(min, max)];
}

function matchesTierRange(levelRange: string, tierId: LibraryTierId): boolean {
  if (tierId === 'all') return true;
  const tier = TIER_FILTERS.find((t) => t.id === tierId);
  if (!tier) return true;
  const [start, end] = parseLevelRangeBounds(levelRange);
  return start <= tier.max && end >= tier.min;
}

export function LibraryVault({
  bookChecklist,
  onToggleChapter,
  darkMode,
  topicOverrides = {},
}: LibraryVaultProps) {
  const partnerActive = useSpecialPartnerMode();
  const [partFilter, setPartFilter] = useState<LibraryPartId>('all');
  const [tierFilter, setTierFilter] = useState<LibraryTierId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [expandedBookIds, setExpandedBookIds] = useState<Record<string, boolean>>({});
  const [readerBook, setReaderBook] = useState<LibraryBookEntry | null>(null);
  const [readerTab, setReaderTab] = useState<NotesExportTab>('full-textbook');
  const [pillarPackage, setPillarPackage] = useState<LibraryBookThreeTierPackage | null>(null);
  const [shortCheckSelection, setShortCheckSelection] = useState<number | null>(null);
  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const handleDownloadBookNotes = async (
    book: LibraryBookEntry,
    tab: NotesExportTab = 'full-textbook',
  ) => {
    let loadedPillar = pillarPackage && pillarPackage.bookId === book.id ? pillarPackage : undefined;
    if (!loadedPillar && book.tierNotesId) {
      try {
        const mod = await import('../data/libraryCorePillars');
        loadedPillar = mod.LIBRARY_CORE_THREE_TIERS[book.tierNotesId];
      } catch {
        // fallback gracefully to standard chapters
      }
    }
    await exportLibraryBookPdf(book, tab, loadedPillar);
    setDownloadToast('PDF downloaded');
    window.setTimeout(() => {
      setDownloadToast((curr) => (curr === 'PDF downloaded' ? null : curr));
    }, 3000);
  };

  useEffect(() => {
    setShortCheckSelection(null);
    if (!readerBook?.tierNotesId) {
      setPillarPackage(null);
      return;
    }
    let cancelled = false;
    import('../data/libraryCorePillars')
      .then((mod) => {
        if (!cancelled) {
          setPillarPackage(mod.LIBRARY_CORE_THREE_TIERS[readerBook.tierNotesId!] ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) setPillarPackage(null);
      });
    return () => {
      cancelled = true;
    };
  }, [readerBook]);

  useEffect(() => {
    if (!readerBook) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setReaderBook(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [readerBook]);

  const allChaptersCount = useMemo(
    () => LIBRARY_BOOKS.reduce((sum, b) => sum + b.chapters.length, 0),
    [],
  );
  const completedChaptersCount = useMemo(
    () =>
      LIBRARY_BOOKS.reduce(
        (sum, b) => sum + b.chapters.filter((c) => bookChecklist[c.id]).length,
        0,
      ),
    [bookChecklist],
  );

  const partCounts = useMemo(() => {
    const counts: Record<LibraryPartId, number> = {
      all: LIBRARY_BOOKS.length,
      pillar: 0,
      ncert: 0,
      gs1: 0,
      gs2: 0,
      gs3: 0,
      gs4: 0,
      csat_essay: 0,
      reports: 0,
    };
    for (const part of PART_QUICK_FILTERS) {
      counts[part.id] = LIBRARY_BOOKS.filter(part.matches).length;
    }
    return counts;
  }, []);

  const hasActiveFilters =
    partFilter !== 'all' || tierFilter !== 'all' || searchQuery.trim().length > 0;
  const activeFilterCount = (partFilter !== 'all' ? 1 : 0) + (tierFilter !== 'all' ? 1 : 0);
  const activePartMeta = PART_QUICK_FILTERS.find((p) => p.id === partFilter);
  const activeTierMeta = TIER_FILTERS.find((t) => t.id === tierFilter);

  const filteredBooks = useMemo(() => {
    const activePart = PART_QUICK_FILTERS.find((p) => p.id === partFilter) ?? PART_QUICK_FILTERS[0];
    const q = searchQuery.trim().toLowerCase();
    const levelNumberMatch = q.match(/^(?:level|lvl|lv)?\s*(\d{1,3})$/i);
    const queriedLevel = levelNumberMatch ? Number(levelNumberMatch[1]) : null;

    return LIBRARY_BOOKS.filter((book) => {
      if (!activePart.matches(book)) return false;
      if (!matchesTierRange(book.levelRange, tierFilter)) return false;
      if (!q) return true;

      if (queriedLevel !== null && queriedLevel >= 1 && queriedLevel <= 730) {
        const [minLv, maxLv] = parseLevelRangeBounds(book.levelRange);
        if (queriedLevel >= minLv && queriedLevel <= maxLv) return true;
      }

      return (
        book.subject.toLowerCase().includes(q) ||
        book.examRelevanceTag.toLowerCase().includes(q) ||
        book.gsPaper.toLowerCase().includes(q) ||
        book.levelRange.toLowerCase().includes(q) ||
        book.bookTitle.toLowerCase().includes(q) ||
        book.editionAndAuthor.toLowerCase().includes(q) ||
        book.upscRelevance.toLowerCase().includes(q) ||
        book.freeAlternative.toLowerCase().includes(q) ||
        book.chapters.some(
          (c) => c.title.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q),
        )
      );
    });
  }, [partFilter, tierFilter, searchQuery]);

  const overridesWithBooks = Object.values(topicOverrides).filter(
    (override) =>
      override.bookTitle || override.bookAuthor || override.bookChapter || override.bookUrl,
  );

  const handleSelectPart = (id: LibraryPartId) => {
    setPartFilter(id);
  };

  const handleResetFilters = () => {
    setPartFilter('all');
    setTierFilter('all');
  };

  const handleClearFilters = () => {
    setPartFilter('all');
    setTierFilter('all');
    setSearchQuery('');
  };

  const handleToggleWholeBook = (book: LibraryBookEntry) => {
    const allDone = book.chapters.every((c) => Boolean(bookChecklist[c.id]));
    for (const ch of book.chapters) {
      const checked = Boolean(bookChecklist[ch.id]);
      if (allDone ? checked : !checked) {
        onToggleChapter(ch.id);
      }
    }
  };

  const completedPercent =
    allChaptersCount > 0 ? Math.round((completedChaptersCount / allChaptersCount) * 100) : 0;

  return (
    <div className="min-w-0 space-y-5 overflow-x-hidden">
      {/* Header + 100% Free Access Guarantee + Quick-Select Controls */}
      <section
        className={`relative min-w-0 overflow-hidden border p-5 shadow-sm sm:p-6 ${
          partnerActive
            ? 'partner-glass-card rounded-3xl bg-white dark:bg-zinc-950/90'
            : 'rounded-2xl border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${
            partnerActive
              ? 'bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-[#38bdf8]'
              : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-500'
          }`}
        />

        {/* Mobile Compact Header Row (< sm): Title + Progress Chip Only */}
        <div className="flex items-center justify-between gap-3 pt-1 sm:hidden">
          <div className="min-w-0">
            <p
              className={`font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
              }`}
            >
              {partnerActive ? 'For Mrs Naziya 💋' : 'Free Open-Access UPSC'}
            </p>
            <h2 className="font-editorial mt-0.5 truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {partnerActive ? PARTNER_VIEW_TITLES.library : 'Open Library'}
            </h2>
          </div>
          <span className="shrink-0 rounded-xl border border-indigo-200/80 bg-indigo-50 px-3 py-1.5 font-mono-code text-xs font-bold tabular-nums text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            {completedChaptersCount} / {allChaptersCount}
          </span>
        </div>

        {/* Tablet/Desktop Header Row (sm+) */}
        <div className="hidden flex-col gap-4 pt-1 sm:flex sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3 py-1 text-xs font-semibold leading-snug break-words text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              <BookMarked className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span className="min-w-0 break-words">
                100% Free Open-Access UPSC Curriculum — Zero Paid Books or Subscriptions Required
              </span>
            </span>
            <h2 className="font-editorial mt-3 break-words text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              {partnerActive
                ? `${PARTNER_VIEW_TITLES.library} · NCERTs & UPSC Classics`
                : 'NCERT Foundation (Classes 6–12) + Standard UPSC References'}
            </h2>
            <p className="mt-1.5 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Jump straight to any UPSC paper, NCERT module, or government archive below—every resource includes built-in revision notes and free official links.
            </p>
          </div>

          <div className="min-w-[180px] shrink-0 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-center dark:border-indigo-500/30 dark:bg-indigo-500/10">
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Modules Completed
            </p>
            <p className="font-mono-code mt-0.5 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {completedChaptersCount} / {allChaptersCount}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-400"
                style={{ width: `${completedPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Compact Single-Row Search + Filter Icon + Collapsible Filter Panel */}
        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search book, topic, or level..."
                aria-label="Search Open Library books, topics, or levels"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-500 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFilterOpen((prev) => !prev)}
              aria-expanded={isFilterOpen}
              aria-label="Toggle category and tier filters"
              className={`btn-press select-pill relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                isFilterOpen || activeFilterCount > 0
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-indigo-500/10'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
              {activeFilterCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-indigo-600 px-1 font-mono-code text-[10px] font-bold text-white shadow-xs">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Collapsible Filter Panel */}
          {isFilterOpen && (
            <div className="animate-modal-enter mt-3 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-lg dark:border-slate-800 dark:bg-slate-900">
              <div className="space-y-2">
                <span className="block font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Category
                </span>
                <div className="flex flex-wrap gap-2">
                  {PART_QUICK_FILTERS.map((part) => {
                    const active = partFilter === part.id;
                    return (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() => handleSelectPart(part.id)}
                        className={`select-pill inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3 py-1.5 text-left text-xs font-semibold break-words ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-600 dark:text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10'
                        }`}
                      >
                        <span className="break-words">{part.label}</span>
                        <span
                          className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono-code text-[10px] font-bold tabular-nums ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {partCounts[part.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="block font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tier Stage
                </span>
                <div className="flex flex-wrap gap-2">
                  {TIER_FILTERS.map((tier) => {
                    const active = tierFilter === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setTierFilter(tier.id)}
                        className={`select-pill inline-flex min-h-[38px] items-center rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-600 dark:text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10'
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  disabled={activeFilterCount === 0}
                  className="btn-press rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={() => setIsFilterOpen(false)}
                  className="btn-press rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                >
                  Apply / Done
                </button>
              </div>
            </div>
          )}

          {/* Compact Active-Filter Summary Strip */}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Showing {filteredBooks.length} of {LIBRARY_BOOKS.length} volumes
            </span>

            {partFilter !== 'all' && activePartMeta && (
              <button
                type="button"
                onClick={() => setPartFilter('all')}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                <span className="max-w-[200px] truncate">{activePartMeta.label}</span>
                <X className="h-3 w-3 shrink-0" strokeWidth={2} />
              </button>
            )}

            {tierFilter !== 'all' && activeTierMeta && (
              <button
                type="button"
                onClick={() => setTierFilter('all')}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                <span>{activeTierMeta.label}</span>
                <X className="h-3 w-3 shrink-0" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      </section>

      {overridesWithBooks.length > 0 && (
        <section className="min-w-0 rounded-2xl border border-indigo-200/80 bg-white p-4 shadow-xs dark:border-indigo-500/30 dark:bg-slate-900 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-2.5 dark:border-slate-800">
            <div className="min-w-0">
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Live Curriculum Updates
              </p>
              <h2 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                Admin-Prescribed Topic References
              </h2>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              {overridesWithBooks.length} topics
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {overridesWithBooks.map((override) => {
              const safeOverrideUrl = sanitizeHttpsUrl(override.bookUrl);
              return (
                <article
                  key={override.overrideKey}
                  className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950"
                >
                  <p className="break-words text-sm font-bold text-slate-900 dark:text-white">
                    {override.topicTitle}
                  </p>
                  <p className="mt-0.5 font-mono-code text-[10px] uppercase text-indigo-600 dark:text-indigo-400">
                    {override.levelId.replace('-', ' ')} · {override.topicId}
                  </p>
                  {override.bookTitle && (
                    <p className="mt-2 break-words text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {override.bookTitle}
                    </p>
                  )}
                  {override.bookAuthor && (
                    <p className="mt-0.5 break-words text-xs text-slate-600 dark:text-slate-400">
                      {override.bookAuthor}
                    </p>
                  )}
                  {override.bookChapter && (
                    <p className="mt-1 break-words text-xs text-slate-600 dark:text-slate-400">
                      {override.bookChapter}
                    </p>
                  )}
                  {safeOverrideUrl && (
                    <a
                      href={safeOverrideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Open reference <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Results Container */}
      <div id="library-results" ref={resultsRef} className="min-w-0 scroll-mt-4">
        {filteredBooks.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No Open Library volumes match your active filters.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try clearing your search or resetting the Part and Tier filters to view all free UPSC volumes.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <FilterX className="h-4 w-4" strokeWidth={1.75} />
                <span>Clear Filters &amp; Show All ({LIBRARY_BOOKS.length})</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredBooks.map((book) => {
              const doneCount = book.chapters.filter((c) => bookChecklist[c.id]).length;
              const isAllDone = book.chapters.length > 0 && doneCount === book.chapters.length;
              const layerMeta = LAYER_BADGE_MAP[book.layer];
              const primaryUrl = sanitizeHttpsUrl(book.officialUrl);
              const secondaryUrl = sanitizeHttpsUrl(book.secondaryPortalUrl);
              const isCardExpanded = Boolean(expandedBookIds[book.id]);

              return (
                <article
                  key={book.id}
                  className={`flex h-full min-w-0 flex-col border p-4 shadow-xs transition-all duration-200 hover:shadow-md sm:p-5 ${
                    partnerActive
                      ? 'partner-glass-card rounded-3xl hover:border-rose-300 dark:hover:border-rose-500/40'
                      : 'rounded-2xl border-slate-200/80 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50'
                  }`}
                >
                  <div className="min-w-0 space-y-3">
                    {/* Top Badges Row: Strictly 2 compact pills on mobile; full stack on sm+ */}
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-start">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                            partnerActive
                              ? 'border border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                              : layerMeta.badgeClass
                          }`}
                        >
                          {layerMeta.label}
                        </span>
                        <span
                          className={`font-mono-code rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                            partnerActive
                              ? 'border-rose-200/75 bg-pink-50/80 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                              : 'border-indigo-200/70 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                          }`}
                        >
                          {book.gsPaper} · {book.levelRange}
                        </span>
                        <span className="hidden rounded-md border border-slate-200/80 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 sm:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {book.examRelevanceTag}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-editorial line-clamp-2 break-words text-base font-bold leading-snug text-slate-900 dark:text-white sm:text-lg">
                          {book.bookTitle}
                        </h3>
                        <p className={`${isCardExpanded ? 'block' : 'hidden sm:block'} mt-0.5 break-words text-xs font-medium text-slate-500 dark:text-slate-400`}>
                          {book.editionAndAuthor}
                        </p>
                      </div>
                    </div>

                    {/* Details Block: Hidden on mobile unless Details toggle is expanded; always visible on sm+ */}
                    <div className={isCardExpanded ? 'space-y-3' : 'hidden sm:block sm:space-y-3'}>
                      {/* UPSC Relevance & Free Access Box */}
                      <div className="rounded-r-xl border-l-2 border-indigo-500 bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                        <p className="break-words">
                          <strong className="text-indigo-700 dark:text-indigo-300">
                            UPSC Relevance:
                          </strong>{' '}
                          {book.upscRelevance}
                        </p>
                        <p className="mt-1.5 break-words text-slate-500 dark:text-slate-400">
                          <strong className="text-slate-700 dark:text-slate-200">Free Access:</strong>{' '}
                          {book.freeAlternative}
                        </p>
                      </div>

                      {/* Interactive Chapter Checklist */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                          <span>Chapter &amp; Concept Checklist</span>
                          <span className="font-mono-code">
                            {doneCount}/{book.chapters.length} Done
                          </span>
                        </div>
                        {book.chapters.map((ch) => {
                          const checked = Boolean(bookChecklist[ch.id]);
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => onToggleChapter(ch.id)}
                              className={`flex min-h-[44px] w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                                checked
                                  ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                                  : 'border-slate-200/80 bg-slate-50/50 hover:border-indigo-200 hover:bg-indigo-50/30 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-indigo-500/40'
                              }`}
                            >
                              {checked ? (
                                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                              ) : (
                                <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.75} />
                              )}
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`break-words text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100 ${
                                    checked ? 'line-through opacity-70' : ''
                                  }`}
                                >
                                  {ch.title}
                                </p>
                                <p className="mt-0.5 break-words text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                                  {ch.summary}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Mobile-only extra actions inside Details drawer */}
                      <div className="flex flex-wrap gap-2 sm:hidden">
                        <button
                          type="button"
                          onClick={() => void handleDownloadBookNotes(book, 'full-textbook')}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Download className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                          <span>Download</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleWholeBook(book)}
                          className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            isAllDone
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                          <span>{isAllDone ? 'Completed ✓' : 'Mark Done'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Single-row bottom bar on mobile; full footer on sm+ */}
                  <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3 sm:mt-auto sm:flex-wrap sm:pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setReaderTab('full-textbook');
                        setReaderBook(book);
                      }}
                      className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition sm:min-h-[40px] sm:flex-none ${
                        partnerActive
                          ? 'partner-hero-cta rounded-2xl'
                          : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                      }`}
                    >
                      <BookOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      <span>Read Notes</span>
                    </button>

                    {primaryUrl && (
                      <a
                        href={primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:min-h-[40px] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedBookIds((prev) => ({
                          ...prev,
                          [book.id]: !prev[book.id],
                        }))
                      }
                      aria-expanded={isCardExpanded}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>{isCardExpanded ? 'Less' : 'Details'}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${isCardExpanded ? 'rotate-180' : ''}`}
                        strokeWidth={2}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDownloadBookNotes(book, 'full-textbook')}
                      className="btn-press hidden min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Download className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                      <span>Download</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleWholeBook(book)}
                      className={`hidden min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:inline-flex ${
                        isAllDone
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      <span>{isAllDone ? 'Completed ✓' : 'Mark Completed'}</span>
                    </button>

                    {secondaryUrl && book.secondaryPortalLabel && (
                      <a
                        href={secondaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <span>{book.secondaryPortalLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Built-In Responsive Chapter Notes & Resource Preview Modal */}
      {readerBook &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${readerBook.bookTitle} Free Chapter Notes`}
            className={`fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm ${
              darkMode ? 'dark' : ''
            }`}
            onClick={() => setReaderBook(null)}
          >
            <div
              className="relative max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-3xl overflow-y-auto rounded-2xl border border-slate-200/80 bg-slate-50 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sticky Modal Header */}
              <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {readerBook.gsPaper} · {readerBook.levelRange}
                    </span>
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                      100% Free Open Notes
                    </span>
                  </div>
                  <h3 className="font-editorial mt-1.5 break-words text-base font-bold leading-snug text-slate-900 dark:text-white sm:text-xl">
                    {readerBook.bookTitle}
                  </h3>
                  <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">
                    {readerBook.editionAndAuthor}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Close reader modal"
                  onClick={() => setReaderBook(null)}
                  className="inline-flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>

              {/* Modal Body — 3-Tier Reading Experience (max-w-3xl mx-auto) */}
              <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
                {/* 3-Tab Tier Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="Book study tier tabs"
                    className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
                  >
                    {(
                      [
                        { id: 'full-textbook', label: 'Full Textbook' },
                        { id: 'detailed-notes', label: 'Detailed Notes' },
                        { id: 'short-notes', label: 'Short Notes' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={readerTab === tab.id}
                        onClick={() => setReaderTab(tab.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          readerTab === tab.id
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDownloadBookNotes(readerBook, readerTab)}
                    className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Download className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                    <span>Download</span>
                  </button>
                </div>

                {readerTab === 'short-notes' ? (
                  <div key={`${readerBook.id}-short`} className="anim-fade-up space-y-4">
                    <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 text-white shadow-sm">
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-indigo-300">
                        {pillarPackage ? '1-Line Memory Hook' : '1-Minute Rapid Revision Hook'}
                      </p>
                      <p className="font-editorial mt-1.5 text-base font-bold leading-relaxed text-white">
                        {pillarPackage
                          ? pillarPackage.shortNotes.memoryHook
                          : `${readerBook.bookTitle}: ${readerBook.upscRelevance}`}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                      <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        High-Yield Takeaways ({pillarPackage ? pillarPackage.shortNotes.keyTakeaways.length : readerBook.chapters.length})
                      </p>
                      {pillarPackage ? (
                        <ul className="mt-3 space-y-2 text-sm leading-[1.75]">
                          {pillarPackage.shortNotes.keyTakeaways.map((t, idx) => (
                            <li key={idx} className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                              <span className="font-mono-code text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                                0{idx + 1}.
                              </span>
                              <span>{t}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <ul className="mt-3 space-y-2 text-sm leading-[1.75]">
                          {readerBook.chapters.map((ch, idx) => (
                            <li key={ch.id} className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                              <span className="font-mono-code text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                                0{idx + 1}.
                              </span>
                              <span>
                                <strong>{ch.title}: </strong>
                                {ch.summary}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {pillarPackage && (
                      <>
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                          <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-indigo-300">
                            Must-Remember Articles, Statutes &amp; Facts
                          </p>
                          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {pillarPackage.shortNotes.mustRememberArticlesOrFacts.map((fact) => (
                              <div key={fact} className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 font-mono-code text-xs dark:border-slate-800 dark:bg-slate-950">
                                {fact}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                          <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                            Quick Self-Check Question
                          </p>
                          <p className="font-editorial mt-2 text-sm font-bold leading-relaxed sm:text-base">
                            {pillarPackage.shortNotes.quickSelfCheck.question}
                          </p>
                          <div className="mt-2.5 space-y-2">
                            {pillarPackage.shortNotes.quickSelfCheck.options.map((opt, idx) => {
                              const answered = shortCheckSelection !== null;
                              const isRight = idx === pillarPackage.shortNotes.quickSelfCheck.correctIndex;
                              const isPicked = idx === shortCheckSelection;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setShortCheckSelection(idx)}
                                  className={`flex min-h-[44px] w-full items-start gap-2 rounded-xl border px-3 py-2 text-left text-xs leading-relaxed sm:text-sm ${
                                    answered
                                      ? isRight
                                        ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200'
                                        : isPicked
                                          ? 'border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-950/40 dark:text-rose-200'
                                          : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
                                      : 'border-slate-200 bg-slate-50 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950'
                                  }`}
                                >
                                  <span className="font-mono-code font-bold">{String.fromCharCode(65 + idx)}.</span>
                                  <span>{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                          {shortCheckSelection !== null && (
                            <p className="mt-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
                              <strong>Explanation: </strong>
                              {pillarPackage.shortNotes.quickSelfCheck.explanation}
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <div key={`${readerBook.id}-${readerTab}`} className="anim-fade-up space-y-4">
                    <div className="rounded-2xl border border-l-4 border-l-indigo-600 border-slate-200/80 bg-white p-4 text-sm leading-[1.75] sm:text-base dark:border-slate-800 dark:bg-slate-900">
                      <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        {readerTab === 'full-textbook'
                          ? 'Core Examination Context & Real-World Utility'
                          : 'Detailed Syllabus Mapping & Exam Hierarchy'}
                      </p>
                      <p className="mt-1.5 break-words">
                        {pillarPackage && readerTab === 'full-textbook'
                          ? pillarPackage.fullTextbook.coreConcept
                          : readerBook.upscRelevance}
                      </p>
                      <p className="mt-2 break-words text-sm text-slate-600 dark:text-slate-400">
                        <strong>Free Official Access:</strong> {readerBook.freeAlternative}
                      </p>
                    </div>

                    {pillarPackage && readerTab === 'full-textbook' && (
                      <>
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                          <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-indigo-300">
                            Constitutional &amp; Statutory Anchors
                          </p>
                          <ul className="mt-2 space-y-1.5 text-sm leading-[1.7]">
                            {pillarPackage.fullTextbook.constitutionalOrLegalAnchors.map((anc) => (
                              <li key={anc} className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
                                {anc}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-2xl border border-l-4 border-l-teal-600 border-slate-200/80 bg-teal-50/50 p-4 text-sm leading-[1.75] dark:border-slate-800 dark:bg-teal-950/20">
                          <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                            Real-World Indian Case Study
                          </p>
                          <p className="mt-1.5">{pillarPackage.fullTextbook.realWorldIndianCase}</p>
                        </div>

                        <div className="space-y-3">
                          {pillarPackage.fullTextbook.structuredModules.map((mod, mIdx) => (
                            <div key={mIdx} className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                              <h5 className="font-editorial text-base font-bold">
                                {mIdx + 1}. {mod.heading}
                              </h5>
                              <p className="mt-1 text-sm leading-[1.7] text-slate-600 dark:text-slate-300">
                                {mod.explanation}
                              </p>
                              <ul className="mt-2 space-y-1.5 text-sm leading-[1.7]">
                                {mod.keyPoints.map((kp, kIdx) => (
                                  <li key={kIdx} className="flex items-start gap-2">
                                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                                    <span>{kp}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {pillarPackage && readerTab === 'detailed-notes' && (
                      <div className="space-y-3">
                        {(
                          [
                            ['01 · Definitions & Scope', pillarPackage.detailedNotes.definitionsAndScope],
                            ['02 · Key Provisions & Mechanisms', pillarPackage.detailedNotes.keyProvisionsAndMechanisms],
                            ['03 · Significance & Governance Impact', pillarPackage.detailedNotes.significanceAndImpact],
                            ['04 · Challenges & Way Forward', pillarPackage.detailedNotes.challengesAndWayForward],
                          ] as const
                        ).map(([heading, items]) => (
                          <div key={heading} className="rounded-2xl border border-l-4 border-l-indigo-600 border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                            <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                              {heading}
                            </p>
                            <ul className="mt-2 space-y-1.5 text-sm leading-[1.7]">
                              {items.map((item, idx) => (
                                <li key={idx}>• {item}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-mono-code text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-indigo-300">
                          {readerTab === 'full-textbook'
                            ? `Structured Chapters (${readerBook.chapters.length} Units)`
                            : `Detailed Revision Hierarchy (${readerBook.chapters.length} Units)`}
                        </h4>
                        <button
                          type="button"
                          onClick={() => handleToggleWholeBook(readerBook)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                          <span>
                            {readerBook.chapters.every((c) => bookChecklist[c.id])
                              ? 'Completed ✓ (Unmark All)'
                              : 'Mark All Chapters Completed'}
                          </span>
                        </button>
                      </div>

                      {readerBook.chapters.map((ch, idx) => {
                        const checked = Boolean(bookChecklist[ch.id]);
                        return (
                          <article
                            key={ch.id}
                            className={`rounded-2xl border p-4 transition ${
                              checked
                                ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/30'
                                : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
                            }`}
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0 flex-1">
                                <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                                  Unit 0{idx + 1} · {readerBook.gsPaper}
                                </p>
                                <h5 className="font-editorial mt-0.5 break-words text-base font-bold text-slate-900 dark:text-white">
                                  {ch.title}
                                </h5>
                                <p className="mt-1.5 break-words text-sm leading-[1.75] text-slate-700 sm:text-[15px] dark:text-slate-300">
                                  {ch.summary}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => onToggleChapter(ch.id)}
                                className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                                  checked
                                    ? 'border-emerald-500 bg-emerald-600 text-white'
                                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {checked ? (
                                  <CheckSquare className="h-4 w-4" strokeWidth={1.75} />
                                ) : (
                                  <Square className="h-4 w-4" strokeWidth={1.75} />
                                )}
                                <span>{checked ? 'Done' : 'Mark Done'}</span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Official Source Links Footer */}
                <div className="flex flex-col gap-2 border-t border-slate-200/80 pt-4 sm:flex-row sm:flex-wrap dark:border-slate-800">
                  {sanitizeHttpsUrl(readerBook.officialUrl) && (
                    <a
                      href={sanitizeHttpsUrl(readerBook.officialUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:w-auto"
                    >
                      <span>Open Official Resource</span>
                      <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
                    </a>
                  )}
                  {sanitizeHttpsUrl(readerBook.secondaryPortalUrl) &&
                    readerBook.secondaryPortalLabel && (
                      <a
                        href={sanitizeHttpsUrl(readerBook.secondaryPortalUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <span>Open {readerBook.secondaryPortalLabel}</span>
                        <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
                      </a>
                    )}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {downloadToast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-[9999] inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 font-mono-code text-xs font-semibold text-emerald-700 shadow-lg dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
          <span className="max-w-[calc(100vw-5rem)] truncate">{downloadToast}</span>
        </div>
      )}
    </div>
  );
}
