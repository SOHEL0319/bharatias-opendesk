import { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CalendarCheck2,
  ChevronDown,
  ExternalLink,
  FileText,
  Globe2,
  Info,
  Landmark,
  Quote,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  OFFICIAL_POLICY_PORTALS,
  POLICY_DOMAINS,
  POLICY_HUB_PROVENANCE,
  PolicyDomain,
  UPSC_POLICY_BRIEFS,
} from '../data/policyHubData';
import { RESEARCH_DIGEST_PROVENANCE, RESEARCH_PAPERS } from '../data/researchPapers';
import rawGeneratedResearchPapers from '../data/generatedResearchPapers.json';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { sanitizeHttpsUrl } from '../utils/security';
import { PARTNER_VIEW_TITLES } from '../utils/specialMode';

interface GeneratedOpenAccessPaper {
  id: string;
  gsPaper: string;
  topicTag: string;
  title: string;
  authors: string[];
  publicationYear: number;
  journalOrSource: string;
  abstractSummary: string;
  openAccessPdfUrl: string | null;
  doiUrl: string | null;
  citationCount: number;
}

const PAPER_ID_ALIAS_MAP: Record<string, string> = {
  'sarkaria-commission': 'sarkaria-punchhi',
  'second-arc-ethics': 'arc-4',
};

interface ResearchPapersHubProps {
  highlightedPaperId?: string | null;
  darkMode: boolean;
}

function getDomainBadgeClass(domain: string): string {
  const lower = domain.toLowerCase();
  if (lower.includes('security') || lower.includes('polic')) {
    return 'border border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300';
  }
  if (lower.includes('economy') || lower.includes('financ')) {
    return 'border border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300';
  }
  if (lower.includes('environment') || lower.includes('ecolog')) {
    return 'border border-teal-200/80 bg-teal-50 text-teal-700 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300';
  }
  if (lower.includes('governance') || lower.includes('social')) {
    return 'border border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300';
  }
  return 'border border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300';
}

export function ResearchPapersHub({ highlightedPaperId }: ResearchPapersHubProps) {
  const partnerActive = useSpecialPartnerMode();
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<'All' | PolicyDomain>('All');
  const [gsFilter, setGsFilter] = useState<string>('ALL');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [expandedCardIds, setExpandedCardIds] = useState<Record<string, boolean>>({});

  const toggleCardDetails = (cardKey: string) => {
    setExpandedCardIds((prev) => ({
      ...prev,
      [cardKey]: !prev[cardKey],
    }));
  };

  const activeFilterCount = (domainFilter !== 'All' ? 1 : 0) + (gsFilter !== 'ALL' ? 1 : 0);

  const handleResetFilters = () => {
    setDomainFilter('All');
    setGsFilter('ALL');
  };

  const resolvedHighlightedId = highlightedPaperId
    ? PAPER_ID_ALIAS_MAP[highlightedPaperId] ?? highlightedPaperId
    : null;

  const filteredPortals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return OFFICIAL_POLICY_PORTALS.filter((portal) => {
      if (domainFilter !== 'All' && portal.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        portal.name.toLowerCase().includes(q) ||
        portal.domain.toLowerCase().includes(q) ||
        portal.examRelevanceTag.toLowerCase().includes(q) ||
        portal.coverage.toLowerCase().includes(q) ||
        portal.upscUsageGuide.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, search]);

  const filteredBriefs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return UPSC_POLICY_BRIEFS.filter((brief) => {
      if (domainFilter !== 'All' && brief.domain !== domainFilter) return false;
      if (gsFilter !== 'ALL' && !brief.gsTags.includes(gsFilter as 'GS-I' | 'GS-II' | 'GS-III' | 'GS-IV')) {
        return false;
      }
      if (!q) return true;
      return (
        brief.title.toLowerCase().includes(q) ||
        brief.domain.toLowerCase().includes(q) ||
        brief.examRelevanceTag.toLowerCase().includes(q) ||
        brief.ministryOrBody.toLowerCase().includes(q) ||
        brief.keySummary.toLowerCase().includes(q) ||
        brief.constitutionalOrStatutoryLinkage.toLowerCase().includes(q) ||
        brief.realWorldImpact.toLowerCase().includes(q) ||
        brief.challenges.some((c) => c.toLowerCase().includes(q)) ||
        brief.wayForward.some((w) => w.toLowerCase().includes(q))
      );
    });
  }, [domainFilter, gsFilter, search]);

  const filteredGovtReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return RESEARCH_PAPERS.filter((paper) => {
      if (domainFilter !== 'All' && paper.domain !== domainFilter) return false;
      if (gsFilter !== 'ALL' && !paper.gsTags.includes(gsFilter)) return false;
      if (!q) return true;
      return (
        paper.title.toLowerCase().includes(q) ||
        paper.domain.toLowerCase().includes(q) ||
        paper.examRelevanceTag.toLowerCase().includes(q) ||
        paper.issuingBody.toLowerCase().includes(q) ||
        paper.coreFocus.toLowerCase().includes(q) ||
        paper.keyRecommendations.some((r) => r.toLowerCase().includes(q)) ||
        paper.prelimsFacts.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [domainFilter, gsFilter, search]);

  const liveOpenAccessPapers = useMemo<GeneratedOpenAccessPaper[]>(() => {
    const rawList: unknown[] = Array.isArray(rawGeneratedResearchPapers)
      ? (rawGeneratedResearchPapers as unknown[])
      : [];
    return rawList.filter(
      (item: unknown): item is GeneratedOpenAccessPaper =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as GeneratedOpenAccessPaper).id === 'string' &&
        typeof (item as GeneratedOpenAccessPaper).title === 'string' &&
        typeof (item as GeneratedOpenAccessPaper).journalOrSource === 'string' &&
        typeof (item as GeneratedOpenAccessPaper).publicationYear === 'number',
    );
  }, []);

  const filteredLivePapers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return liveOpenAccessPapers.filter((paper) => {
      if (gsFilter !== 'ALL' && paper.gsPaper !== gsFilter) return false;
      if (!q) return true;
      return (
        paper.title.toLowerCase().includes(q) ||
        paper.topicTag.toLowerCase().includes(q) ||
        paper.journalOrSource.toLowerCase().includes(q) ||
        paper.abstractSummary.toLowerCase().includes(q)
      );
    });
  }, [gsFilter, liveOpenAccessPapers, search]);

  const totalMatches =
    filteredPortals.length +
    filteredBriefs.length +
    filteredGovtReports.length +
    filteredLivePapers.length;

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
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

        {/* Mobile Compact Header (< sm): Title + Resource Count Chip Only */}
        <div className="flex items-center justify-between gap-3 pt-0.5 sm:hidden">
          <div className="min-w-0">
            <p
              className={`font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
              }`}
            >
              {partnerActive ? 'For Mrs Naziya 💋' : 'Governance & Law'}
            </p>
            <h2 className="font-editorial mt-0.5 truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              {partnerActive ? PARTNER_VIEW_TITLES.research : 'Research & Policy Hub'}
            </h2>
          </div>
          <span className="shrink-0 rounded-xl border border-indigo-200/80 bg-indigo-50 px-3 py-1.5 font-mono-code text-xs font-bold tabular-nums text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            {totalMatches} / {UPSC_POLICY_BRIEFS.length + RESEARCH_PAPERS.length + OFFICIAL_POLICY_PORTALS.length + liveOpenAccessPapers.length}
          </span>
        </div>

        {/* Tablet/Desktop Header & Provenance Strip (sm+) */}
        <div className="hidden sm:block">
        <div className="flex flex-wrap items-start justify-between gap-3 pt-0.5">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Landmark className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Curated Core Foundations</span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg border border-indigo-200/70 bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
                {UPSC_POLICY_BRIEFS.length} Policy Briefs
              </span>
              <span className="inline-flex items-center rounded-lg border border-slate-200/80 bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {RESEARCH_PAPERS.length} Commission Digests
              </span>
              <span className="inline-flex items-center rounded-lg border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                {OFFICIAL_POLICY_PORTALS.length} Live Portals
              </span>
            </div>
            <h2 className="font-editorial mt-2.5 break-words text-xl font-bold leading-snug tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              {partnerActive
                ? `${PARTNER_VIEW_TITLES.research} · Governance, Law & National Security`
                : 'Research & Policy Hub · Governance, Law & National Security'}
            </h2>
            <p className="mt-1.5 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Cleanly separates <strong className="text-indigo-700 dark:text-indigo-300">Curated Core Foundations</strong> (statutory briefs &amp; commission digests) from <strong className="text-emerald-700 dark:text-emerald-300">Live Policy Feeds</strong> (direct official government portals &amp; open-access research).
            </p>
          </div>
        </div>

        {/* Source Attribution, Feed Mode & Verification Strip */}
        <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs text-slate-700 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200/80 bg-indigo-50 px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              <CalendarCheck2 className="h-3 w-3" strokeWidth={1.75} />
              <span>Static Curated Reference · Verified {POLICY_HUB_PROVENANCE.lastVerifiedDate}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                liveOpenAccessPapers.length > 0
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Info className="h-3 w-3" strokeWidth={1.75} />
              <span>
                {liveOpenAccessPapers.length > 0
                  ? `Live-Fetched Cache: ${liveOpenAccessPapers.length} OpenAlex Papers`
                  : 'Live-Fetched Cache: 0 Papers (Curated Foundations + Live Official Portals Active)'}
              </span>
            </span>
          </div>
          <p className="mt-2 leading-relaxed text-[11px] text-slate-600 dark:text-slate-400">
            <strong>Source Attribution:</strong> {POLICY_HUB_PROVENANCE.sourceAttribution}
          </p>
        </div>
        </div>

        {/* Compact Single-Row Search + Filter Icon + Collapsible Filter Panel */}
        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Act, scheme, or portal..."
                aria-label="Search Acts, schemes, portals, or committees"
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-500 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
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
              aria-label="Toggle domain and GS paper filters"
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
                  Domain
                </span>
                <div className="flex flex-wrap gap-2">
                  {POLICY_DOMAINS.map((domain) => (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => setDomainFilter(domain)}
                      className={`select-pill min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                        domainFilter === domain
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-600 dark:text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10'
                      }`}
                    >
                      {domain}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="block font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  GS Paper
                </span>
                <div className="flex flex-wrap gap-2">
                  {['ALL', 'GS-I', 'GS-II', 'GS-III', 'GS-IV'].map((gs) => (
                    <button
                      key={gs}
                      type="button"
                      onClick={() => setGsFilter(gs)}
                      className={`select-pill min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                        gsFilter === gs
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-600 dark:text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10'
                      }`}
                    >
                      {gs === 'ALL' ? 'All Papers' : gs}
                    </button>
                  ))}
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

          {/* Compact Resource Count + Active Filter Chips */}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {totalMatches} matching resources
            </span>

            {domainFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setDomainFilter('All')}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                <span>{domainFilter}</span>
                <X className="h-3 w-3 shrink-0" strokeWidth={2} />
              </button>
            )}

            {gsFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setGsFilter('ALL')}
                className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                <span>{gsFilter}</span>
                <X className="h-3 w-3 shrink-0" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      </section>

      {totalMatches === 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-xs text-slate-500 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No policy portals, statutory briefs, or commission reports match your active filter. Reset domain or search query to inspect the full repository.
        </div>
      )}

      {/* 1. LIVE POLICY FEEDS — Verified Official Government & Statutory Portals */}
      {filteredPortals.length > 0 && (
        <div className="anim-fade-up space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <Globe2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
              Live Policy Feeds · Verified Official Portals ({filteredPortals.length})
            </h3>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              Live External Portals
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredPortals.map((portal) => {
              const primaryUrl = sanitizeHttpsUrl(portal.primaryUrl);
              const secondaryUrl = sanitizeHttpsUrl(portal.secondaryUrl);
              const isExpanded = Boolean(expandedCardIds[`portal-${portal.id}`]);
              return (
                <article
                  key={portal.id}
                  className="flex h-full min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition-all duration-200 hover:border-indigo-300 hover:shadow-md sm:p-5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 font-mono-code text-[10px] font-bold ${getDomainBadgeClass(portal.domain)}`}
                      >
                        {portal.domain}
                      </span>
                      <span className="font-mono-code text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                        {portal.examRelevanceTag}
                      </span>
                    </div>
                    <h4 className="font-editorial mt-2.5 line-clamp-2 text-sm font-bold leading-snug text-slate-900 dark:text-white">
                      {portal.name}
                    </h4>
                    <div className={isExpanded ? 'block' : 'hidden sm:block'}>
                      <p className="mt-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        {portal.coverage}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {portal.upscUsageGuide}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3 sm:mt-auto sm:flex-wrap dark:border-slate-800">
                    {primaryUrl && (
                      <a
                        href={primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:min-h-[38px] sm:flex-none"
                      >
                        <span>Visit Portal</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      </a>
                    )}
                    {secondaryUrl && portal.secondaryLabel && (
                      <a
                        href={secondaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <span>{portal.secondaryLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleCardDetails(`portal-${portal.id}`)}
                      aria-expanded={isExpanded}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>{isExpanded ? 'Less' : 'Details'}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        strokeWidth={2}
                      />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. CURATED CORE FOUNDATIONS — Structured Policy Briefs */}
      {filteredBriefs.length > 0 && (
        <div className="anim-fade-up anim-stagger-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
              Curated Core Foundations · Policy Briefs ({filteredBriefs.length})
            </h3>
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              Static Curated Briefs
            </span>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredBriefs.map((brief) => {
              const officialUrl = sanitizeHttpsUrl(brief.officialUrl);
              const isExpanded = Boolean(expandedCardIds[`brief-${brief.id}`]);
              return (
                <article
                  key={brief.id}
                  className="flex h-full min-w-0 flex-col rounded-2xl border border-slate-200/80 border-t-4 border-t-indigo-600 bg-white p-4 shadow-xs transition-all duration-200 hover:border-indigo-300 hover:shadow-md sm:p-5 dark:border-slate-800 dark:border-t-indigo-500 dark:bg-slate-900 dark:hover:border-indigo-500/50"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-start">
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono-code text-[10px] font-bold ${getDomainBadgeClass(brief.domain)}`}
                      >
                        {brief.domain}
                      </span>
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {brief.gsTags[0] || brief.examRelevanceTag}
                      </span>
                      {brief.gsTags.slice(1).map((tag) => (
                        <span
                          key={tag}
                          className="hidden rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 sm:inline-block dark:bg-slate-800 dark:text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <h4 className="font-editorial mt-2.5 line-clamp-2 text-base font-bold leading-snug text-slate-900 sm:text-lg dark:text-white">
                      {brief.title}
                    </h4>

                    <div className={isExpanded ? 'block' : 'hidden sm:block'}>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {brief.ministryOrBody} · Curated {POLICY_HUB_PROVENANCE.lastVerifiedDate}
                      </p>

                      {/* Key Summary */}
                      <p className="mt-2.5 text-sm leading-[1.7] text-slate-700 dark:text-slate-200">
                        <strong>Key Summary: </strong>
                        {brief.keySummary}
                      </p>

                      {/* Constitutional / Legal Basis */}
                      <div className="mt-3 rounded-r-xl border-l-2 border-indigo-500 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed dark:bg-slate-800/60">
                        <strong className="text-indigo-700 dark:text-indigo-300">
                          Constitutional / Legal Basis:{' '}
                        </strong>
                        <span className="text-slate-700 dark:text-slate-300">
                          {brief.constitutionalOrStatutoryLinkage}
                        </span>
                      </div>

                      {/* Real-World Impact */}
                      <div className="mt-3 rounded-xl border border-l-4 border-l-teal-600 border-slate-200/80 bg-teal-50/50 p-3 text-xs leading-relaxed text-teal-950 dark:border-slate-800 dark:bg-teal-950/20 dark:text-teal-200">
                        <strong>Real-World Impact: </strong>
                        {brief.realWorldImpact}
                      </div>

                      {/* Challenges & Way Forward */}
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3 text-xs leading-relaxed dark:border-rose-900/50 dark:bg-rose-950/20">
                          <p className="font-mono-code text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300">
                            Challenges
                          </p>
                          <ul className="mt-1.5 space-y-1 text-slate-700 dark:text-rose-100">
                            {brief.challenges.map((ch, idx) => (
                              <li key={idx}>• {ch}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 text-xs leading-relaxed dark:border-emerald-900/50 dark:bg-emerald-950/20">
                          <p className="font-mono-code text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                            Way Forward
                          </p>
                          <ul className="mt-1.5 space-y-1 text-slate-700 dark:text-emerald-100">
                            {brief.wayForward.map((wf, idx) => (
                              <li key={idx}>• {wf}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3 sm:mt-auto sm:flex-wrap dark:border-slate-800">
                    {officialUrl && (
                      <a
                        href={officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:min-h-[38px] sm:flex-none"
                      >
                        <span>Visit Official Portal</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleCardDetails(`brief-${brief.id}`)}
                      aria-expanded={isExpanded}
                      className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${
                        officialUrl ? 'shrink-0' : 'flex-1'
                      }`}
                    >
                      <span>{isExpanded ? 'Hide Details' : 'Details'}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        strokeWidth={2}
                      />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Core Official Commission & Policy Digests */}
      {filteredGovtReports.length > 0 && (
        <div className="anim-fade-up anim-stagger-2 space-y-3">
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <BookOpenCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
            Core Official Policy &amp; Commission Digests ({filteredGovtReports.length})
          </h3>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredGovtReports.map((paper) => {
              const isHighlighted = resolvedHighlightedId === paper.id;
              const officialPortalUrl = sanitizeHttpsUrl(paper.officialPortal);
              const isExpanded = Boolean(expandedCardIds[`paper-${paper.id}`]);
              return (
                <article
                  key={paper.id}
                  id={`paper-${paper.id}`}
                  className={`flex h-full min-w-0 flex-col rounded-2xl border bg-white p-4 shadow-xs transition-all duration-200 hover:border-indigo-300 hover:shadow-md sm:p-5 dark:bg-slate-900 dark:hover:border-indigo-500/50 ${
                    isHighlighted
                      ? 'border-indigo-500 ring-2 ring-indigo-500/30 dark:border-indigo-400'
                      : 'border-slate-200/80 dark:border-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-start">
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono-code text-[10px] font-bold ${getDomainBadgeClass(paper.domain)}`}
                      >
                        {paper.domain}
                      </span>
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        #{paper.number} · {paper.gsTags[0] || paper.examRelevanceTag}
                      </span>
                      {paper.gsTags.slice(1).map((tag) => (
                        <span
                          key={tag}
                          className="hidden rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 sm:inline-block dark:bg-slate-800 dark:text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <h4 className="font-editorial mt-2.5 line-clamp-2 text-base font-bold leading-snug text-slate-900 sm:text-lg dark:text-white">
                      {paper.title}
                    </h4>

                    <div className={isExpanded ? 'block' : 'hidden sm:block'}>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {paper.issuingBody} · Curated {RESEARCH_DIGEST_PROVENANCE.lastVerifiedDate}
                      </p>

                      <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {paper.coreFocus}
                      </p>

                      <div className="mt-3">
                        <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Key Policy Recommendations
                        </h5>
                        <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed">
                          {paper.keyRecommendations.map((rec, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-3 rounded-xl bg-emerald-50/70 p-3 text-xs dark:bg-emerald-950/30">
                        <p className="flex items-center gap-1 font-bold text-emerald-800 dark:text-emerald-300">
                          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Prelims Anchors
                        </p>
                        <ul className="mt-1 space-y-1 text-emerald-950 dark:text-emerald-200">
                          {paper.prelimsFacts.map((fact, idx) => (
                            <li key={idx}>• {fact}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-3 rounded-r-xl border-l-2 border-indigo-500 bg-slate-50 p-3 text-xs italic text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                        <Quote className="mb-1 h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                        {paper.mainsQuoteOrKeyword}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3 sm:mt-auto sm:flex-wrap dark:border-slate-800">
                    {officialPortalUrl && (
                      <a
                        href={officialPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:min-h-[38px] sm:flex-none"
                      >
                        <span>Visit Official Source</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleCardDetails(`paper-${paper.id}`)}
                      aria-expanded={isExpanded}
                      className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 ${
                        officialPortalUrl ? 'shrink-0' : 'flex-1'
                      }`}
                    >
                      <span>{isExpanded ? 'Hide Details' : 'Details'}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        strokeWidth={2}
                      />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Optional Live-Fetched OpenAlex Papers (rendered ONLY when non-empty verified items exist) */}
      {filteredLivePapers.length > 0 && (
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Sparkles className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
            Live-Fetched Open-Access Policy Research ({filteredLivePapers.length})
          </h3>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredLivePapers.map((item) => {
              const safeUrl = sanitizeHttpsUrl(item.openAccessPdfUrl || item.doiUrl);
              return (
                <article
                  key={item.id}
                  className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                        OpenAlex Cached · {item.gsPaper} · {item.publicationYear}
                      </span>
                    </div>
                    <h4 className="font-editorial mt-2 text-base font-bold leading-snug text-slate-900 dark:text-white">
                      {item.title}
                    </h4>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {item.journalOrSource} {item.authors.length > 0 ? `• ${item.authors.join(', ')}` : ''}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {item.abstractSummary}
                    </p>
                  </div>
                  {safeUrl && (
                    <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                      >
                        <span>Open Paper</span>
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
