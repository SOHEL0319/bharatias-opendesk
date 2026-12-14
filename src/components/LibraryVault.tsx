import { useMemo, useState } from 'react';
import { BookMarked, CheckSquare, ExternalLink, Search, Square } from 'lucide-react';
import { LIBRARY_BOOKS, LibraryLayerCategory, LibraryPaperTag } from '../data/libraryBooks';
import { TopicOverride } from '../services/topicOverrideService';
import { sanitizeHttpsUrl } from '../utils/security';

interface LibraryVaultProps {
  bookChecklist: Record<string, boolean>;
  onToggleChapter: (chapterId: string) => void;
  darkMode: boolean;
  topicOverrides?: Record<string, TopicOverride>;
}

const LAYER_BADGE_MAP: Record<
  LibraryLayerCategory,
  { label: string; badgeClass: string }
> = {
  ncert: {
    label: 'NCERT 6–12',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  },
  standard: {
    label: 'Standard + Open Univ.',
    badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
  },
  compendium: {
    label: 'Official Compendium',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  },
};

export function LibraryVault({ bookChecklist, onToggleChapter, darkMode, topicOverrides = {} }: LibraryVaultProps) {
  const [layerFilter, setLayerFilter] = useState<'all' | LibraryLayerCategory>('all');
  const [paperFilter, setPaperFilter] = useState<'ALL' | LibraryPaperTag>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const allChaptersCount = useMemo(
    () => LIBRARY_BOOKS.reduce((sum, b) => sum + b.chapters.length, 0),
    []
  );
  const completedChaptersCount = useMemo(
    () =>
      LIBRARY_BOOKS.reduce(
        (sum, b) => sum + b.chapters.filter((c) => bookChecklist[c.id]).length,
        0
      ),
    [bookChecklist]
  );

  const layerCounts = useMemo(
    () => ({
      all: LIBRARY_BOOKS.length,
      ncert: LIBRARY_BOOKS.filter((b) => b.layer === 'ncert').length,
      standard: LIBRARY_BOOKS.filter((b) => b.layer === 'standard').length,
      compendium: LIBRARY_BOOKS.filter((b) => b.layer === 'compendium').length,
    }),
    []
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LIBRARY_BOOKS.filter((book) => {
      if (layerFilter !== 'all' && book.layer !== layerFilter) return false;
      if (paperFilter !== 'ALL' && book.gsPaper !== paperFilter) return false;
      if (!q) return true;
      return (
        book.subject.toLowerCase().includes(q) ||
        book.bookTitle.toLowerCase().includes(q) ||
        book.editionAndAuthor.toLowerCase().includes(q) ||
        book.upscRelevance.toLowerCase().includes(q) ||
        book.freeAlternative.toLowerCase().includes(q) ||
        book.chapters.some((c) => c.title.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q))
      );
    });
  }, [layerFilter, paperFilter, searchQuery]);

  const overridesWithBooks = Object.values(topicOverrides).filter(
    (override) => override.bookTitle || override.bookAuthor || override.bookChapter || override.bookUrl,
  );

  return (
    <div className="space-y-5">
      <section
        className={`rounded-2xl border p-5 ${
          darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <BookMarked className="h-3.5 w-3.5 shrink-0" />
              <span>100% Free Open-Access UPSC Curriculum — Zero Paid Books or Subscriptions Required</span>
            </span>
            <h2 className="font-editorial mt-2 text-2xl font-bold">
              NCERT Foundation (Classes 6–12) + Standard UPSC References
            </h2>
            <p className="mt-1 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Every General Studies paper pairs free official NCERT textbooks (`ncert.nic.in` / `ePathshala`), IGNOU eGyanKosh, NIOS, India Code Bare Acts, CCRT, MoEFCC, RBI, and Union Budget archives directly with your Level 1–730 checklists.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-center dark:border-emerald-900 dark:bg-emerald-950/30">
            <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
              Modules Completed
            </p>
            <p className="font-mono-code text-xl font-bold">
              {completedChaptersCount} / {allChaptersCount}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all' as const, label: `All Titles (${layerCounts.all})` },
                { id: 'ncert' as const, label: `NCERT 6–12 (${layerCounts.ncert})` },
                { id: 'standard' as const, label: `Standard & Open Univ. (${layerCounts.standard})` },
                { id: 'compendium' as const, label: `Official Compendiums (${layerCounts.compendium})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLayerFilter(tab.id)}
                  className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    layerFilter === tab.id
                      ? 'bg-[#0F172A] text-white dark:bg-[#B45309] dark:text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search book, author, GS paper or topic..."
                className={`min-h-[38px] w-full rounded-xl border pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#B45309] ${
                  darkMode
                    ? 'border-slate-700 bg-slate-950 text-slate-100'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Paper Filter:
            </span>
            {(['ALL', 'GS-I', 'GS-II', 'GS-III', 'GS-IV', 'CSAT', 'Compendium'] as const).map((paper) => (
              <button
                key={paper}
                type="button"
                onClick={() => setPaperFilter(paper)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  paperFilter === paper
                    ? 'bg-[#B45309] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {paper === 'ALL' ? 'All Papers' : paper === 'Compendium' ? 'Official Portals' : paper}
              </button>
            ))}
            <span className="ml-auto font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
              Showing {filteredBooks.length} of {LIBRARY_BOOKS.length} titles
            </span>
          </div>
        </div>
      </section>

      {overridesWithBooks.length > 0 && (
        <section className={`rounded-xl border p-4 sm:p-5 ${darkMode ? 'border-[#B45309]/50 bg-slate-900' : 'border-[#B45309]/40 bg-white shadow-xs'}`}>
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-2 dark:border-slate-700">
            <div>
              <p className="font-mono-code text-[9px] font-bold uppercase tracking-wider text-[#B45309]">Live Curriculum Updates</p>
              <h2 className="mt-0.5 text-sm font-extrabold text-[#0F172A] dark:text-white">Admin-Prescribed Topic References</h2>
            </div>
            <span className="font-mono-code text-[10px] font-bold text-slate-500">{overridesWithBooks.length} topics</span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {overridesWithBooks.map((override) => {
              const safeOverrideUrl = sanitizeHttpsUrl(override.bookUrl);
              return (
                <article key={override.overrideKey} className="min-w-0 border border-slate-200 bg-[#FAF9F6] p-3 dark:border-slate-700 dark:bg-slate-950">
                  <p className="line-clamp-2 text-xs font-bold text-[#0F172A] dark:text-white">{override.topicTitle}</p>
                  <p className="mt-0.5 font-mono-code text-[9px] uppercase text-[#B45309]">{override.levelId.replace('-', ' ')} · {override.topicId}</p>
                  {override.bookTitle && <p className="mt-2 text-[11px] font-semibold text-slate-800 dark:text-slate-200">{override.bookTitle}</p>}
                  {override.bookAuthor && <p className="mt-0.5 text-[10px] text-slate-600 dark:text-slate-400">{override.bookAuthor}</p>}
                  {override.bookChapter && <p className="mt-1 text-[10px] text-slate-600 dark:text-slate-400">{override.bookChapter}</p>}
                  {safeOverrideUrl && (
                    <a href={safeOverrideUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-[#B45309] underline underline-offset-2">
                      Open reference <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {filteredBooks.length === 0 ? (
        <div className={`rounded-2xl border p-8 text-center text-xs ${darkMode ? 'border-slate-700 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-500'}`}>
          No Open Library volumes match your active filters. Try clearing the search or selecting All Papers.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredBooks.map((book) => {
            const doneCount = book.chapters.filter((c) => bookChecklist[c.id]).length;
            const layerMeta = LAYER_BADGE_MAP[book.layer];
            const primaryUrl = sanitizeHttpsUrl(book.officialUrl);
            const secondaryUrl = sanitizeHttpsUrl(book.secondaryPortalUrl);

            return (
              <article
                key={book.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${layerMeta.badgeClass}`}>
                          {layerMeta.label}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {book.gsPaper} • {book.subject}
                        </span>
                        <span className="font-mono-code rounded-md border border-amber-300/70 bg-amber-50/70 px-2 py-0.5 text-[10px] font-bold text-[#B45309] dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                          {book.levelRange}
                        </span>
                      </div>
                      <h3 className="font-editorial mt-2 text-lg font-bold leading-snug">{book.bookTitle}</h3>
                      <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {book.editionAndAuthor}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {primaryUrl && (
                        <a
                          href={primaryUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-[#B45309] dark:hover:bg-amber-700"
                        >
                          <span>Official Source</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {secondaryUrl && book.secondaryPortalLabel && (
                        <a
                          href={secondaryUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <span>{book.secondaryPortalLabel}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl border border-amber-200/70 bg-[#FAF9F6] p-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    <p>
                      <strong className="text-[#B45309] dark:text-amber-400">UPSC Relevance:</strong> {book.upscRelevance}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <strong>Free Access:</strong> {book.freeAlternative}
                    </p>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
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
                          className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                            checked
                              ? 'border-emerald-300 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/30'
                              : darkMode
                                ? 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                                : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <div>
                            <p className={`text-xs font-bold ${checked ? 'line-through opacity-75' : ''}`}>
                              {ch.title}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                              {ch.summary}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
