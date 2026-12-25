import { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CalendarCheck2,
  ExternalLink,
  FileText,
  Globe2,
  Info,
  Landmark,
  Quote,
  Search,
  Sparkles,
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
import { sanitizeHttpsUrl } from '../utils/security';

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

export function ResearchPapersHub({ highlightedPaperId, darkMode }: ResearchPapersHubProps) {
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState<'All' | PolicyDomain>('All');
  const [gsFilter, setGsFilter] = useState<string>('ALL');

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
        className={`min-w-0 rounded-2xl border p-4 sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white shadow-sm'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border border-[#C9A962]/50 bg-[#090A0E] px-3 py-1.5 text-xs font-bold break-words text-[#C9A962] sm:rounded-full">
              <Landmark className="h-3.5 w-3.5 shrink-0" />
              <span>
                Curated Core Foundations ({UPSC_POLICY_BRIEFS.length} Policy Briefs + {RESEARCH_PAPERS.length} Commission Digests) · Live Feeds ({OFFICIAL_POLICY_PORTALS.length} Portals)
              </span>
            </span>
            <h2 className="font-editorial mt-2.5 break-words text-xl font-bold sm:text-2xl">
              Research &amp; Policy Hub · Governance, Law &amp; National Security
            </h2>
            <p className="mt-1 break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Cleanly separates <strong className="text-[#0F172A] dark:text-[#C9A962]">Curated Core Foundations</strong> (statutory briefs &amp; commission digests) from <strong className="text-emerald-700 dark:text-emerald-300">Live Policy Feeds</strong> (direct official government portals &amp; open-access research).
            </p>
          </div>
        </div>

        {/* Source Attribution, Feed Mode & Verification Strip */}
        <div
          className={`mt-3 rounded-xl border p-3 text-xs ${
            darkMode
              ? 'border-[#23262E] bg-[#090A0E] text-slate-300'
              : 'border-slate-200 bg-[#FAF9F6] text-slate-700'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-[#C9A962]/40 bg-[#090A0E] px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#C9A962]">
              <CalendarCheck2 className="h-3 w-3" />
              <span>Static Curated Reference · Verified {POLICY_HUB_PROVENANCE.lastVerifiedDate}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                liveOpenAccessPapers.length > 0
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Info className="h-3 w-3" />
              <span>
                {liveOpenAccessPapers.length > 0
                  ? `Live-Fetched Cache: ${liveOpenAccessPapers.length} OpenAlex Papers`
                  : 'Live-Fetched Cache: 0 Papers (Curated Foundations + Live Official Portals Active)'}
              </span>
            </span>
          </div>
          <p className="mt-1.5 leading-relaxed text-[11px] text-slate-600 dark:text-slate-400">
            <strong>Source Attribution:</strong> {POLICY_HUB_PROVENANCE.sourceAttribution}
          </p>
        </div>

        {/* Category Filter Chips (.anim-fade-up) & Search */}
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="anim-fade-up flex flex-wrap gap-2">
              {POLICY_DOMAINS.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setDomainFilter(domain)}
                  className={`btn-luxury min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    domainFilter === domain
                      ? 'border border-[#C9A962] bg-[#090A0E] text-[#C9A962] shadow-xs'
                      : 'border border-slate-200 bg-[#FAF9F6] text-slate-700 hover:border-[#C9A962]/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {domain}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Act, scheme, portal or commission..."
                className={`min-h-[44px] w-full rounded-xl border pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] ${
                  darkMode
                    ? 'border-slate-700 bg-slate-950 text-slate-100'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              GS Paper:
            </span>
            {['ALL', 'GS-I', 'GS-II', 'GS-III', 'GS-IV'].map((gs) => (
              <button
                key={gs}
                type="button"
                onClick={() => setGsFilter(gs)}
                className={`btn-luxury min-h-[44px] rounded-xl px-3 py-1.5 text-xs font-bold ${
                  gsFilter === gs
                    ? 'bg-[#B45309] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {gs === 'ALL' ? 'All Papers' : gs}
              </button>
            ))}
            <span className="ml-auto font-mono-code text-xs text-slate-500 dark:text-slate-400">
              {totalMatches} matching resources
            </span>
          </div>
        </div>
      </section>

      {totalMatches === 0 && (
        <div className={`rounded-2xl border p-8 text-center text-xs ${darkMode ? 'border-slate-700 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-500'}`}>
          No policy portals, statutory briefs, or commission reports match your active filter. Reset domain or search query to inspect the full repository.
        </div>
      )}

      {/* 1. LIVE POLICY FEEDS — Verified Official Government & Statutory Portals */}
      {filteredPortals.length > 0 && (
        <div className="anim-fade-up space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <Globe2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Live Policy Feeds · Verified Official Portals ({filteredPortals.length})
            </h3>
            <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              Live External Portals
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredPortals.map((portal) => {
              const primaryUrl = sanitizeHttpsUrl(portal.primaryUrl);
              const secondaryUrl = sanitizeHttpsUrl(portal.secondaryUrl);
              return (
                <article
                  key={portal.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                    darkMode ? 'border-slate-800 bg-slate-900 hover:border-slate-700' : 'border-slate-200/70 bg-white hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="inline-block rounded bg-[#090A0E] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#C9A962]">
                        {portal.domain}
                      </span>
                      <span className="font-mono-code text-[9px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                        {portal.examRelevanceTag}
                      </span>
                    </div>
                    <h4 className="font-editorial mt-2 text-sm font-bold leading-snug">
                      {portal.name}
                    </h4>
                    <p className="mt-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {portal.coverage}
                    </p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {portal.upscUsageGuide}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    {primaryUrl && (
                      <a
                        href={primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-800 dark:bg-[#B45309] dark:hover:bg-amber-700"
                      >
                        <span>Visit Portal</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {secondaryUrl && portal.secondaryLabel && (
                      <a
                        href={secondaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <span>{portal.secondaryLabel}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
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
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#C9A962]">
              <FileText className="h-4 w-4 text-[#C9A962]" />
              Curated Core Foundations · Policy Briefs ({filteredBriefs.length})
            </h3>
            <span className="rounded-full border border-[#C9A962]/50 bg-[#090A0E] px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase text-[#C9A962]">
              Static Curated Briefs
            </span>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredBriefs.map((brief) => {
              const officialUrl = sanitizeHttpsUrl(brief.officialUrl);
              return (
                <article
                  key={brief.id}
                  className={`rounded-2xl border border-t-4 border-t-[#C9A962] p-5 ${
                    darkMode ? 'border-[#23262E] bg-[#0D1017] text-[#F5F2EB]' : 'border-slate-200 bg-white shadow-sm'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[#090A0E] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#C9A962]">
                        {brief.domain}
                      </span>
                      <span className="rounded border border-[#C9A962]/40 bg-amber-50/70 px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#92400E] dark:bg-[#141720] dark:text-[#C9A962]">
                        {brief.examRelevanceTag}
                      </span>
                      {brief.gsTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    {officialUrl && (
                      <a
                        href={officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] hover:underline dark:text-[#C9A962]"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  <h4 className="font-editorial mt-2.5 text-lg font-bold leading-snug">
                    {brief.title}
                  </h4>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {brief.ministryOrBody} · Curated {POLICY_HUB_PROVENANCE.lastVerifiedDate}
                  </p>

                  {/* Key Summary */}
                  <p className="mt-2.5 text-sm leading-[1.7] text-slate-700 dark:text-slate-200">
                    <strong>Key Summary: </strong>
                    {brief.keySummary}
                  </p>

                  {/* Constitutional / Legal Basis */}
                  <div className="mt-3 rounded-xl border border-slate-200 bg-[#FAF9F6] p-3 text-xs leading-relaxed dark:border-[#23262E] dark:bg-[#090A0E]">
                    <strong className="text-[#0F172A] dark:text-[#C9A962]">
                      Constitutional / Legal Basis:{' '}
                    </strong>
                    <span className="text-slate-700 dark:text-slate-300">
                      {brief.constitutionalOrStatutoryLinkage}
                    </span>
                  </div>

                  {/* Real-World Impact */}
                  <div className="mt-3 rounded-xl border border-l-4 border-l-teal-600 border-slate-200 bg-teal-50/50 p-3 text-xs leading-relaxed text-teal-950 dark:border-[#23262E] dark:bg-teal-950/20 dark:text-teal-200">
                    <strong>Real-World Impact: </strong>
                    {brief.realWorldImpact}
                  </div>

                  {/* Challenges & Way Forward */}
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3 text-xs leading-relaxed dark:border-rose-900/50 dark:bg-rose-950/20">
                      <p className="font-mono-code text-[10px] font-extrabold uppercase text-rose-700 dark:text-rose-300">
                        Challenges
                      </p>
                      <ul className="mt-1.5 space-y-1 text-slate-700 dark:text-rose-100">
                        {brief.challenges.map((ch, idx) => (
                          <li key={idx}>• {ch}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 text-xs leading-relaxed dark:border-emerald-900/50 dark:bg-emerald-950/20">
                      <p className="font-mono-code text-[10px] font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                        Way Forward
                      </p>
                      <ul className="mt-1.5 space-y-1 text-slate-700 dark:text-emerald-100">
                        {brief.wayForward.map((wf, idx) => (
                          <li key={idx}>• {wf}</li>
                        ))}
                      </ul>
                    </div>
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
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <BookOpenCheck className="h-4 w-4 text-[#B45309]" />
            Core Official Policy &amp; Commission Digests ({filteredGovtReports.length})
          </h3>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredGovtReports.map((paper) => {
              const isHighlighted = resolvedHighlightedId === paper.id;
              const officialPortalUrl = sanitizeHttpsUrl(paper.officialPortal);
              return (
                <article
                  key={paper.id}
                  id={`paper-${paper.id}`}
                  className={`rounded-2xl border p-5 transition ${
                    isHighlighted
                      ? 'border-[#B45309] ring-2 ring-[#B45309]/40'
                      : darkMode
                        ? 'border-slate-700 bg-slate-900'
                        : 'border-slate-200 bg-white shadow-sm'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-code rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white dark:bg-[#B45309] dark:text-white">
                        #{paper.number}
                      </span>
                      <span className="rounded bg-[#090A0E] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#C9A962]">
                        {paper.domain}
                      </span>
                      <span className="rounded border border-[#C9A962]/40 bg-amber-50/70 px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#92400E] dark:bg-[#141720] dark:text-[#C9A962]">
                        {paper.examRelevanceTag}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono-code text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        Curated Digest · Verified {RESEARCH_DIGEST_PROVENANCE.lastVerifiedDate}
                      </span>
                      {paper.gsTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    {officialPortalUrl && (
                      <a
                        href={officialPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] hover:underline dark:text-amber-400"
                      >
                        <span>Official Source</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  <h4 className="font-editorial mt-2 text-lg font-bold leading-snug">
                    {paper.title}
                  </h4>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {paper.issuingBody}
                  </p>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {paper.coreFocus}
                  </p>

                  <div className="mt-3">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Key Policy Recommendations
                    </h5>
                    <ul className="mt-1.5 space-y-1.5 text-xs leading-relaxed">
                      {paper.keyRecommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-3 rounded-xl bg-emerald-50/70 p-3 text-xs dark:bg-emerald-950/30">
                    <p className="flex items-center gap-1 font-bold text-emerald-800 dark:text-emerald-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Prelims Anchors
                    </p>
                    <ul className="mt-1 space-y-1 text-emerald-950 dark:text-emerald-200">
                      {paper.prelimsFacts.map((fact, idx) => (
                        <li key={idx}>• {fact}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-3 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 text-xs italic text-amber-950 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-200">
                    <Quote className="mb-1 h-3.5 w-3.5 text-amber-600" />
                    {paper.mainsQuoteOrKeyword}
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
            <Sparkles className="h-4 w-4 text-emerald-600" />
            Live-Fetched Open-Access Policy Research ({filteredLivePapers.length})
          </h3>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredLivePapers.map((item) => {
              const safeUrl = sanitizeHttpsUrl(item.openAccessPdfUrl || item.doiUrl);
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-4 ${
                    darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono-code text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      OpenAlex Cached · {item.gsPaper} · {item.publicationYear}
                    </span>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] hover:underline dark:text-amber-400"
                      >
                        <span>Open Paper</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                  <h4 className="font-editorial mt-2 text-base font-bold leading-snug">{item.title}</h4>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {item.journalOrSource} {item.authors.length > 0 ? `• ${item.authors.join(', ')}` : ''}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {item.abstractSummary}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
