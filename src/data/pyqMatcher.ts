export type PyqStage = 'Prelims' | 'Mains';

export interface PyqReference {
  year: number;
  stage: PyqStage;
  paper: 'GS-I' | 'GS-II' | 'GS-III' | 'GS-IV';
  keywords: string[];
  question: string;
  answerOrApproach: string;
}

// Topic-accurate paraphrases and original answer approaches; not verbatim paper reproduction.
export const UPSC_PYQ_REFERENCES: PyqReference[] = [
  {
    year: 2023,
    stage: 'Prelims',
    paper: 'GS-II',
    keywords: ['money bill', 'article 110', 'rajya sabha', 'parliament', 'finance bill'],
    question: 'Topic reference: Money Bill certification, the Speaker’s role, and the Rajya Sabha’s limited recommendation window.',
    answerOrApproach: 'Distinguish Article 110’s subject-matter test from ordinary financial legislation; note the Lok Sabha’s final authority and the fourteen-day recommendation period.',
  },
  {
    year: 2022,
    stage: 'Mains',
    paper: 'GS-II',
    keywords: ['money bill', 'article 110', 'rajya sabha', 'federalism', 'parliament'],
    question: 'Topic reference: Examine how the Money Bill route affects bicameral scrutiny and parliamentary accountability.',
    answerOrApproach: 'Frame the constitutional process, scrutiny concerns, judicial review debate, and reforms that protect both legislative efficiency and bicameralism.',
  },
  {
    year: 2019,
    stage: 'Prelims',
    paper: 'GS-II',
    keywords: ['fundamental rights', 'article 14', 'article 21', 'constitution', 'equality'],
    question: 'Topic reference: Scope and limits of equality and personal liberty under fundamental rights.',
    answerOrApproach: 'Test the exact constitutional text, permissible classification, procedure established by law, and the rights’ evolving interpretation.',
  },
  {
    year: 2016,
    stage: 'Mains',
    paper: 'GS-II',
    keywords: ['governor', 'article 200', 'federalism', 'state legislature', 'assent'],
    question: 'Topic reference: Governor’s options on a State Bill and the implications for federal relations.',
    answerOrApproach: 'Map the constitutional choices, explain limits on indefinite inaction, and assess cooperative-federal safeguards and accountability.',
  },
  {
    year: 2021,
    stage: 'Prelims',
    paper: 'GS-III',
    keywords: ['inflation', 'monetary policy', 'repo rate', 'economy', 'rbi'],
    question: 'Topic reference: Monetary-policy transmission and the relationship between policy rates, liquidity, and inflation.',
    answerOrApproach: 'Separate policy rate changes from bank lending rates; account for liquidity, expectations, transmission lags, and supply-side inflation.',
  },
  {
    year: 2018,
    stage: 'Mains',
    paper: 'GS-III',
    keywords: ['climate change', 'biodiversity', 'environment', 'adaptation', 'mitigation'],
    question: 'Topic reference: Integrate climate mitigation with adaptation and biodiversity-sensitive development.',
    answerOrApproach: 'Structure the answer around co-benefits, vulnerable communities, nature-based solutions, finance, and measurable implementation.',
  },
  {
    year: 2020,
    stage: 'Mains',
    paper: 'GS-IV',
    keywords: ['ethics', 'integrity', 'probity', 'conflict of interest', 'public service'],
    question: 'Topic reference: Resolve a public-service conflict involving personal interest, transparency, and institutional duty.',
    answerOrApproach: 'Identify stakeholders and values, state the lawful and impartial course, disclose conflicts, document decisions, and prevent recurrence.',
  },
  {
    year: 2015,
    stage: 'Prelims',
    paper: 'GS-I',
    keywords: ['monsoon', 'indian geography', 'jet stream', 'el nino', 'rainfall'],
    question: 'Topic reference: Factors influencing the onset, distribution, and variability of the Indian monsoon.',
    answerOrApproach: 'Connect land-sea heating, circulation, ocean-atmosphere oscillations, and regional relief; avoid single-cause explanations.',
  },
  {
    year: 2006,
    stage: 'Mains',
    paper: 'GS-I',
    keywords: ['indus valley', 'harappan', 'urbanisation', 'history', 'archaeology'],
    question: 'Topic reference: Assess the defining features and regional variation of Harappan urban settlements.',
    answerOrApproach: 'Use planned settlement, drainage, craft-production, trade, and regional diversity; distinguish evidence from speculative claims.',
  },
];

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function matchPyqs(topic: string, subject: string, paper: string): PyqReference[] {
  const topicText = normalize(`${topic} ${subject}`);
  const topicTokens = new Set(topicText.split(' '));
  const genericTokens = new Set([
    'indian',
    'india',
    'gs',
    'and',
    'for',
    'the',
    'with',
    'from',
    'into',
    'policy',
    'bill',
    'state',
    'law',
    'act',
    'public',
    'system',
    'report',
    'reform',
  ]);
  return UPSC_PYQ_REFERENCES
    .map((item) => ({
      item,
      score: item.keywords.reduce((score, keyword) => {
        const normalizedKeyword = normalize(keyword);
        if (!normalizedKeyword) return score;
        const phrasePattern = new RegExp(`(?:^|\\s)${normalizedKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|$)`);
        if (phrasePattern.test(topicText)) return score + 3;
        const keywordTokens = normalizedKeyword
          .split(' ')
          .filter((token) => token.length > 4 && !genericTokens.has(token));
        return score + (keywordTokens.some((token) => topicTokens.has(token)) ? 1 : 0);
      }, 0),
    }))
    .filter(({ score }) => score >= 1)
    .sort(
      (first, second) =>
        second.score + Number(second.item.paper === paper) * 0.25 -
        (first.score + Number(first.item.paper === paper) * 0.25) ||
        second.item.year - first.item.year,
    )
    .slice(0, 4)
    .map(({ item }) => item);
}