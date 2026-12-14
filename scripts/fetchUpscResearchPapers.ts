// scripts/fetchUpscResearchPapers.ts
// Run with: node scripts/fetchUpscResearchPapers.ts

import fs from 'node:fs/promises';
import path from 'node:path';

export interface UpscPaperRecord {
  id: string;
  gsPaper: 'GS-I' | 'GS-II' | 'GS-III' | 'GS-IV';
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

const UPSC_QUERY_MATRIX: Array<{
  gsPaper: 'GS-I' | 'GS-II' | 'GS-III' | 'GS-IV';
  topicTag: string;
  searchQuery: string;
}> = [
  {
    gsPaper: 'GS-II',
    topicTag: 'Indian Federalism & Constitutional Governance',
    searchQuery: 'Indian federalism cooperative federalism constitutional governance Supreme Court India',
  },
  {
    gsPaper: 'GS-II',
    topicTag: 'Electoral Reforms & Parliamentary Democracy',
    searchQuery: 'Election Commission India electoral reforms anti-defection parliamentary democracy',
  },
  {
    gsPaper: 'GS-II',
    topicTag: 'India Foreign Policy & Indo-Pacific',
    searchQuery: 'India foreign policy Indo-Pacific Quad neighborhood first strategic autonomy',
  },
  {
    gsPaper: 'GS-III',
    topicTag: 'Indian Agriculture, MSP & Food Security',
    searchQuery: 'India Minimum Support Price agricultural reforms public distribution system food security',
  },
  {
    gsPaper: 'GS-III',
    topicTag: 'Monetary Policy, Inflation & Digital Public Infrastructure',
    searchQuery: 'Reserve Bank of India inflation targeting UPI digital public infrastructure financial inclusion',
  },
  {
    gsPaper: 'GS-III',
    topicTag: 'Climate Change, Western Ghats & Biodiversity',
    searchQuery: 'India climate change Panchamrit renewable energy Western Ghats biodiversity conservation',
  },
  {
    gsPaper: 'GS-I',
    topicTag: 'Indian Monsoon, Himalayan Glaciers & Urbanization',
    searchQuery: 'Indian summer monsoon variability Himalayan glacial lake outburst flood urbanization India',
  },
  {
    gsPaper: 'GS-IV',
    topicTag: 'Public Service Ethics, RTI & Anti-Corruption',
    searchQuery: 'India Right to Information administrative reforms civil service ethics governance accountability',
  },
];

function reconstructAbstract(invertedIndex?: Record<string, number[]>): string {
  if (!invertedIndex) return 'Open-access policy research paper indexed for UPSC Mains enrichment.';
  const words: string[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    for (const pos of positions) {
      words[pos] = word;
    }
  }
  const full = words.filter(Boolean).join(' ');
  if (!full) return 'Open-access policy research paper indexed for UPSC Mains enrichment.';
  return full.length > 420 ? `${full.slice(0, 417)}...` : full;
}

async function fetchFromOpenAlex() {
  const collected: UpscPaperRecord[] = [];
  const seenIds = new Set<string>();

  for (const item of UPSC_QUERY_MATRIX) {
    const url = new URL('https://api.openalex.org/works');
    url.searchParams.set('search', item.searchQuery);
    url.searchParams.set('filter', 'is_oa:true,from_publication_date:2018-01-01');
    url.searchParams.set('sort', 'cited_by_count:desc');
    url.searchParams.set('per-page', '6');
    url.searchParams.set('mailto', 'bharat-ias-opendesk@example.org');

    try {
      const res = await fetch(url.toString());
      if (!res.ok) {
        console.warn(`OpenAlex HTTP ${res.status} for ${item.topicTag}`);
        continue;
      }
      const data = (await res.json()) as { results?: Array<Record<string, any>> };

      for (const work of data.results || []) {
        const cleanId = String(work.id || '').replace('https://openalex.org/', '');
        if (!cleanId || seenIds.has(cleanId)) continue;
        seenIds.add(cleanId);

        collected.push({
          id: cleanId,
          gsPaper: item.gsPaper,
          topicTag: item.topicTag,
          title: work.title || 'Untitled Policy Study',
          authors: (work.authorships || [])
            .slice(0, 3)
            .map((a: any) => a.author?.display_name)
            .filter(Boolean),
          publicationYear: work.publication_year || 2024,
          journalOrSource:
            work.primary_location?.source?.display_name || 'Open Policy Repository',
          abstractSummary: reconstructAbstract(work.abstract_inverted_index),
          openAccessPdfUrl: work.open_access?.oa_url || work.primary_location?.pdf_url || null,
          doiUrl: work.doi || null,
          citationCount: work.cited_by_count || 0,
        });
      }
    } catch (err) {
      console.warn(`Failed query "${item.topicTag}":`, err);
    }
  }

  const outPath = path.resolve('src/data/generatedResearchPapers.json');
  await fs.writeFile(outPath, JSON.stringify(collected, null, 2), 'utf-8');
  console.log(`Saved ${collected.length} open-access UPSC research papers to ${outPath}`);
}

fetchFromOpenAlex();
