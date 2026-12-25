import { QuizQuestion, RotationSubjectUnit, WeeklySubjectCategory } from '../../types/curriculum';
import { LevelExamSpec } from '../rankSystem';
import { getWeeklyRotationForDay } from '../weeklyRotationEngine';
import { POLITY_QUESTIONS } from './polityQuestions';
import { GEOGRAPHY_QUESTIONS } from './geographyQuestions';
import { HISTORY_CULTURE_QUESTIONS } from './historyCultureQuestions';
import { ECONOMY_ENV_ETHICS_QUESTIONS } from './economyEnvIrEthicsQuestions';
import { SCIENCE_SECURITY_SOCIAL_QUESTIONS } from './scienceSecuritySocialQuestions';
import { EXTRA_UPSC_QUESTIONS } from './extraUpscQuestions';
import { BANK_POLITY_HISTORY_GEO } from './bankPolityHistoryGeo';
import { BANK_ECON_ENV_SCI } from './bankEconEnvSci';

export type QuestionDomain =
  | 'polity-foundation'
  | 'polity-rights'
  | 'polity-executive-legislature'
  | 'polity-judiciary-federalism'
  | 'geography-physical'
  | 'geography-india'
  | 'history-ancient'
  | 'history-medieval-culture'
  | 'history-modern'
  | 'economy'
  | 'environment'
  | 'ir-security'
  | 'ethics-arc'
  | 'science-society'
  | 'csat-consolidation'
  | 'rotation-group-a'
  | 'rotation-group-b';

function inferSubjectCategory(q: QuizQuestion): WeeklySubjectCategory {
  if (q.subjectCategory) return q.subjectCategory;
  if (q.id === 'pol_law_1') return 'Science, IR & Ethics';
  if (q.id.startsWith('pol_') || q.id.startsWith('b_pol_') || q.id.startsWith('ext_pol_')) {
    return 'Indian Polity';
  }
  if (q.id.startsWith('geo_') || q.id.startsWith('b_geo_') || q.id.startsWith('ext_geo_')) {
    return 'Geography';
  }
  if (q.id.startsWith('his_') || q.id.startsWith('b_his_') || q.id.startsWith('ext_his_')) {
    return 'History & Culture';
  }
  if (q.id.startsWith('eco_') || q.id.startsWith('b_eco_') || q.id.startsWith('ext_eco_')) {
    return 'Indian Economy';
  }
  if (q.id.startsWith('env_') || q.id.startsWith('b_env_') || q.id.startsWith('ext_env_')) {
    return 'Environment & Ecology';
  }
  return 'Science, IR & Ethics';
}

const ALL_POOL: QuizQuestion[] = [
  ...POLITY_QUESTIONS,
  ...GEOGRAPHY_QUESTIONS,
  ...HISTORY_CULTURE_QUESTIONS,
  ...ECONOMY_ENV_ETHICS_QUESTIONS,
  ...SCIENCE_SECURITY_SOCIAL_QUESTIONS,
  ...EXTRA_UPSC_QUESTIONS,
  ...BANK_POLITY_HISTORY_GEO,
  ...BANK_ECON_ENV_SCI,
].map((q) => ({
  ...q,
  subjectCategory: inferSubjectCategory(q),
}));

const QUESTION_MAP = new Map<string, QuizQuestion>(ALL_POOL.map((q) => [q.id, q]));

function byIds(ids: string[]): QuizQuestion[] {
  return ids.map((id) => QUESTION_MAP.get(id)).filter((q): q is QuizQuestion => Boolean(q));
}

const SUBJECT_POOLS = new Map<WeeklySubjectCategory, QuizQuestion[]>();
(
  [
    'Indian Polity',
    'History & Culture',
    'Geography',
    'Indian Economy',
    'Environment & Ecology',
    'Science, IR & Ethics',
  ] as WeeklySubjectCategory[]
).forEach((subj) => {
  SUBJECT_POOLS.set(
    subj,
    ALL_POOL.filter((q) => q.subjectCategory === subj && !q.id.startsWith('csat_'))
  );
});

const GROUP_A_POOL: QuizQuestion[] = ALL_POOL.filter(
  (q) =>
    q.subjectCategory === 'Indian Polity' ||
    q.subjectCategory === 'History & Culture' ||
    q.subjectCategory === 'Geography'
);

const GROUP_B_POOL: QuizQuestion[] = ALL_POOL.filter(
  (q) =>
    q.subjectCategory === 'Indian Economy' ||
    q.subjectCategory === 'Environment & Ecology' ||
    q.subjectCategory === 'Science, IR & Ethics'
);

const DOMAIN_POOLS: Record<QuestionDomain, QuizQuestion[]> = {
  'polity-foundation': byIds([
    'pol_1', 'pol_2', 'pol_3', 'pol_4', 'pol_5', 'pol_6', 'pol_7', 'pol_24', 'pol_25', 'pol_29',
  ]),
  'polity-rights': byIds([
    'pol_6', 'pol_7', 'pol_8', 'pol_9', 'pol_10', 'pol_11', 'pol_12', 'pol_13', 'pol_14', 'pol_25',
  ]),
  'polity-executive-legislature': byIds([
    'pol_15', 'pol_16', 'pol_17', 'pol_18', 'pol_19', 'pol_20', 'pol_30', 'pol_1', 'pol_2', 'pol_24',
  ]),
  'polity-judiciary-federalism': byIds([
    'pol_21', 'pol_22', 'pol_23', 'pol_24', 'pol_26', 'pol_27', 'pol_28', 'pol_29', 'pol_11', 'pol_13',
  ]),
  'geography-physical': byIds([
    'geo_1', 'geo_2', 'geo_3', 'geo_4', 'geo_5', 'geo_6', 'geo_7', 'geo_8', 'geo_9', 'geo_20',
  ]),
  'geography-india': byIds([
    'geo_10', 'geo_11', 'geo_12', 'geo_13', 'geo_14', 'geo_15', 'geo_16', 'geo_17', 'geo_18', 'geo_19',
  ]),
  'history-ancient': byIds([
    'his_1', 'his_2', 'his_3', 'his_4', 'his_5', 'his_6', 'his_7', 'his_14', 'his_15', 'ext_his_3',
  ]),
  'history-medieval-culture': byIds([
    'his_7', 'his_8', 'his_9', 'his_14', 'his_15', 'ext_his_3', 'ext_his_5', 'his_5', 'his_6', 'his_4',
  ]),
  'history-modern': byIds([
    'his_10', 'his_11', 'his_12', 'his_13', 'ext_his_1', 'ext_his_2', 'ext_his_4', 'b_his_16', 'b_his_17', 'b_his_18',
  ]),
  economy: byIds([
    'eco_1', 'eco_2', 'eco_3', 'eco_4', 'eco_5', 'eco_6', 'eco_7', 'ext_eco_1', 'ext_eco_2', 'ext_eco_3',
  ]),
  environment: byIds([
    'env_1', 'env_2', 'env_3', 'env_4', 'ext_env_1', 'ext_env_2', 'ext_env_3', 'ext_env_4', 'ext_env_5', 'b_env_1',
  ]),
  'ir-security': byIds([
    'ir_1', 'ir_2', 'ext_ir_1', 'b_ir_1', 'sec_1', 'sec_2', 'pol_law_1', 'b_ir_2', 'b_ir_3', 'b_ir_4',
  ]),
  'ethics-arc': byIds([
    'eth_1', 'eth_2', 'eth_3', 'ext_eth_1', 'ext_eth_2', 'b_eth_1', 'b_eth_2', 'b_eth_3', 'b_eth_4', 'b_eth_5',
  ]),
  'science-society': byIds([
    'sci_1', 'sci_2', 'ext_sci_1', 'ext_sci_2', 'soc_1', 'soc_2', 'sec_1', 'b_sci_1', 'b_sci_2', 'b_sci_3',
  ]),
  'csat-consolidation': byIds([
    'csat_1', 'csat_2', 'pol_1', 'geo_10', 'his_1', 'eco_1', 'env_2', 'eth_1', 'ir_1', 'sci_1',
  ]),
  'rotation-group-a': GROUP_A_POOL,
  'rotation-group-b': GROUP_B_POOL,
};

// Broad subject/structural terms excluded from Pass-2 keyword matching so unrelated chapters cannot leak
const STOP_WORDS = new Set([
  'about', 'above', 'acts', 'after', 'along', 'among', 'ancient', 'article', 'articles', 'banking',
  'basic', 'basics', 'between', 'books', 'chapter', 'civil', 'class', 'climate', 'commission',
  'commissions', 'committee', 'committees', 'concept', 'concepts', 'conservation', 'constitution',
  'constitutional', 'council', 'councils', 'culture', 'current', 'development', 'doctrine', 'early',
  'ecological', 'ecology', 'economic', 'economy', 'energy', 'environment', 'environmental', 'ethics',
  'evolution', 'features', 'federal', 'federalism', 'financial', 'forest', 'framework',
  'fundamentals', 'general', 'geography', 'global', 'governance', 'government', 'growth', 'history',
  'human', 'india', 'indian', 'institutional', 'institutions', 'international', 'issues', 'justice',
  'legal', 'level', 'levels', 'limits', 'mains', 'major', 'management', 'market', 'markets',
  'matrix', 'mechanism', 'mechanisms', 'medieval', 'modern', 'movement', 'national', 'ncert',
  'notes', 'order', 'overview', 'pages', 'paper', 'parliament', 'parliamentary', 'parts',
  'philosophy', 'policy', 'political', 'polity', 'power', 'powers', 'prelims', 'principles',
  'process', 'protection', 'public', 'rapid', 'reform', 'reforms', 'regional', 'relations',
  'report', 'reports', 'resource', 'resources', 'revision', 'rights', 'rules', 'science', 'sector',
  'sectors', 'security', 'series', 'sheet', 'social', 'society', 'sources', 'species', 'state',
  'states', 'statutory', 'strategy', 'structure', 'study', 'studies', 'system', 'systems', 'terms',
  'their', 'theory', 'traditions', 'trends', 'under', 'union', 'versus', 'water', 'which',
  'while', 'world', 'zone', 'zones',
]);

// Concepts explicitly reserved for Platinum/Diamond+ unless explicitly listed in a Gold unit's matchedQuestionIds
const ADVANCED_TIER_QUESTION_IDS = new Set([
  'ext_eco_1', // IBC 2016
  'pol_law_1', // BNS 2023 & Law Commission 279
  'sec_1',     // DPDP Act 2023
  'b_env_32',  // Greenwashing & ESG
  'ext_pol_5', // BNS/BNSS/BSA 2023
  'ext_pol_2', // 2nd ARC Governance & Lokpal
  'ext_pol_3', // 106th Amendment 2023
]);

function normalizeStem(prompt: string): string {
  return prompt.toLowerCase().replace(/\s+/g, ' ').trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractTopicKeywords(unit: RotationSubjectUnit): string[] {
  const glossaryTerms = unit.shortNotes.keyTermsGlossary.map((g) => g.term).join(' ');
  const raw = `${unit.topicFocus} ${glossaryTerms}`.toLowerCase();
  const tokens = raw.split(/[^a-z0-9]+/).filter((w) => w.length >= 5 && !STOP_WORDS.has(w));
  return Array.from(new Set(tokens));
}

function isBankQuestionTopicLocked(
  q: QuizQuestion,
  unitKeywords: string[],
  levelNumber: number
): boolean {
  if (levelNumber <= 180 && ADVANCED_TIER_QUESTION_IDS.has(q.id)) {
    return false;
  }
  if (unitKeywords.length === 0) return false;

  const tagText = q.conceptTag.toLowerCase();
  const coreText = `${tagText} ${q.question}`.toLowerCase();

  let tagHits = 0;
  let coreHits = 0;
  for (const kw of unitKeywords) {
    const wordRe = new RegExp(`\\b${escapeRegExp(kw)}\\b`);
    if (wordRe.test(coreText)) {
      coreHits += 1;
      if (wordRe.test(tagText)) tagHits += 1;
    }
  }
  return coreHits >= 2 && tagHits >= 1;
}

function rotateOptions(
  correctText: string,
  distractors: [string, string, string],
  targetIndex: 0 | 1 | 2 | 3
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const arr: [string, string, string, string] = ['', '', '', ''];
  arr[targetIndex] = correctText;
  let dIdx = 0;
  for (let i = 0; i < 4; i++) {
    if (i !== targetIndex) {
      arr[i] = distractors[dIdx++];
    }
  }
  return { options: arr, correctIndex: targetIndex };
}

function ensureDistinctOptions(
  correctText: string,
  candidates: [string, string, string],
  fallbackTag: string
): [string, string, string] {
  const used = new Set([normalizeStem(correctText)]);
  const out: string[] = [];
  for (let i = 0; i < candidates.length; i++) {
    let opt = candidates[i].trim();
    if (!opt || used.has(normalizeStem(opt))) {
      opt = `${fallbackTag} — Alternate exclusion clause ${i + 1} (contradicts unit textbook rule)`;
    }
    used.add(normalizeStem(opt));
    out.push(opt);
  }
  return [out[0], out[1], out[2]];
}

/**
 * Generates non-repeating, strictly topic-locked UPSC Prelims MCQs anchored
 * directly in the exact unit's shortNotes (glossary, verified revision bullets,
 * Prelims trap notes, Mains dimensions, and subheadings).
 */
function buildTopicLockedUnitDrills(
  levelNumber: number,
  unitIdx: number,
  unit: RotationSubjectUnit,
  sameSubjectSeeds: QuizQuestion[],
  neededCount: number,
  variantTag = 'Lvl',
  drillOffset = 0,
  seenStems?: Set<string>
): QuizQuestion[] {
  if (neededCount <= 0) return [];
  const drills: QuizQuestion[] = [];
  const sh1 = unit.subheadings[0] ?? unit.topicFocus;
  const sh2 = unit.subheadings[1] ?? sh1;
  const bullets = unit.shortNotes.crispRevisionBullets;
  const glossary = unit.shortNotes.keyTermsGlossary;
  const trap = unit.shortNotes.prelimsTrapNote;
  const mains = unit.shortNotes.mainsDimensions ?? [];

  let cursor = drillOffset;
  let guard = 0;
  while (drills.length < neededCount && guard < neededCount * 6 + 32) {
    const seq = cursor++;
    guard++;

    const pattern = seq % 14;
    const cycle = Math.floor(seq / 14);
    const targetIdx = ((levelNumber + unitIdx + seq) % 4) as 0 | 1 | 2 | 3;
    const cycleSuffix = cycle > 0 ? ` [Consolidation Set ${cycle + 1}]` : '';

    let question = '';
    let explanation = '';
    let conceptTag = `${unit.subject}: ${unit.topicFocus}`;
    let correctText = '';
    let rawDistractors: [string, string, string] = ['', '', ''];

    if (pattern < 3 && glossary.length > 0) {
      // Glossary Concept Verification (3 distinct questions)
      const gIdx = pattern % glossary.length;
      const gItem = glossary[gIdx];
      const otherTerms = glossary.filter((_, idx) => idx !== gIdx);
      conceptTag = `${gItem.term} (${unit.topicFocus})`;
      question = `[Level ${levelNumber} • ${unit.subject}]${cycleSuffix} Under "${unit.topicFocus}" (${unit.freeBookChapter}), which option accurately defines the key term "${gItem.term}"?`;
      correctText = gItem.meaning;
      rawDistractors = [
        otherTerms[0]?.meaning ?? `Procedural exemption excluding ${sh1} from constitutional/empirical review.`,
        otherTerms[1]?.meaning ?? `Temporary administrative circular unrelated to ${sh2} in ${unit.gsPaper}.`,
        `Assertion that "${gItem.term}" applies strictly outside ${unit.subject} frameworks under ${unit.gsPaper}.`,
      ];
      explanation = `${gItem.term}: ${gItem.meaning} (Source: ${unit.freeBookChapter}, ${unit.pageRange}).`;
    } else if (pattern >= 3 && pattern <= 7 && bullets.length > 0) {
      // Revision Bullet Fact-Check & Two-Statement Synthesis (5 distinct questions)
      const bIdx = (pattern - 3) % bullets.length;
      const bulletA = bullets[bIdx];
      const bulletB = bullets[(bIdx + 1) % bullets.length] ?? bulletA;

      if (bIdx % 2 === 0 && bullets.length >= 2) {
        question = `[Level ${levelNumber} • ${unit.subject}]${cycleSuffix} With reference to "${unit.topicFocus}" (${unit.pageRange}), consider the following two statements anchored in ${unit.freeBookChapter}:\n1. ${bulletA}\n2. ${bulletB}\nWhich of the statements given above is/are correct?`;
        correctText = 'Both 1 and 2';
        rawDistractors = ['1 only', '2 only', 'Neither 1 nor 2'];
        explanation = `Both statements are verified directly inside ${unit.freeBookChapter} (${unit.pageRange}) under "${unit.topicFocus}".`;
      } else {
        question = `[Level ${levelNumber} • ${unit.subject}]${cycleSuffix} Regarding "${bIdx === 1 ? sh1 : sh2}" under "${unit.topicFocus}", which factual rule is corroborated by ${unit.freeBookChapter}?`;
        correctText = bulletA;
        rawDistractors = [
          `Contrary rule: "${sh1}" excludes statutory or empirical boundaries in ${unit.gsPaper}.`,
          `Unverified premise claiming "${sh2}" was replaced completely prior to current syllabus scope.`,
          `Blanket assertion removing all analytical distinctions covered across ${unit.pageRange}.`,
        ];
        explanation = `Verified Key Point (${unit.freeBookChapter}): ${bulletA}`;
      }
      conceptTag = `${unit.topicFocus} — Key Fact ${bIdx + 1}`;
    } else if (pattern === 8) {
      // Prelims Trap Elimination Question
      conceptTag = `Prelims Trap: ${unit.topicFocus}`;
      question = `[Level ${levelNumber} • ${unit.subject}]${cycleSuffix} UPSC Prelims Trap Elimination for "${unit.topicFocus}": Which caution correctly avoids the classic exam misconception?`;
      correctText = trap;
      rawDistractors = [
        `Treat "${sh1}" and "${sh2}" as completely identical without exceptions or qualifying provisos.`,
        `Read extreme qualifiers ("only", "never", "all") inside ${unit.topicFocus} statements as universally valid.`,
        `Ignore conceptual links between ${sh1} and ${unit.freeBookChapter} boundaries during elimination.`,
      ];
      explanation = `Prelims Trap Note (${unit.freeBookChapter}): ${trap}`;
    } else if (pattern === 9 && mains.length > 0) {
      // Mains Analytical Dimension Question
      const mItem = mains[cycle % mains.length];
      conceptTag = `${mItem.dimension} (${unit.topicFocus})`;
      question = `[Level ${levelNumber} • ${unit.gsPaper}]${cycleSuffix} In analysing "${mItem.dimension}" within "${unit.topicFocus}", which policy/conceptual takeaway matches ${unit.freeBookChapter}?`;
      correctText = mItem.point;
      rawDistractors = [
        `Treat ${mItem.dimension} purely as an isolated fact disconnected from ${sh1}.`,
        `Assume ${sh2} has zero bearing on ${unit.gsPaper} governance or empirical outcomes.`,
        `Discard empirical/statutory benchmarks noted in ${unit.freeBookChapter} when evaluating ${mItem.dimension}.`,
      ];
      explanation = `${mItem.dimension}: ${mItem.point} (${unit.freeBookChapter}).`;
    } else if (pattern === 10 && sameSubjectSeeds.length > 0) {
      const anchorQ = sameSubjectSeeds[(seq + cycle) % sameSubjectSeeds.length];
      const anchorCorrect = anchorQ.options[anchorQ.correctIndex];
      conceptTag = anchorQ.conceptTag;
      question = `[Level ${levelNumber} • ${unit.subject}]${cycleSuffix} In the context of "${anchorQ.conceptTag}" tied to "${unit.topicFocus}", which core statement holds true?`;
      correctText = anchorCorrect;
      rawDistractors = [
        `It excludes "${sh1}" from the conceptual framework of ${unit.subject}.`,
        `It operates strictly outside the boundaries described in ${unit.freeBookChapter}.`,
        `It is contradicted directly by standard ${unit.gsPaper} verification principles.`,
      ];
      explanation = `${anchorQ.explanation} (Topic-locked to Level ${levelNumber}: ${unit.topicFocus}).`;
    } else if (pattern === 11) {
      conceptTag = `Conceptual Synthesis: ${sh1}`;
      question = `[Level ${levelNumber} • ${unit.subject}]${cycleSuffix} Consider how "${sh1}" and "${sh2}" connect under "${unit.topicFocus}". Which approach best satisfies ${unit.gsPaper} evaluation?`;
      correctText = `Integrate ${sh1} directly with ${sh2} while testing statutory/conceptual limits noted in ${unit.freeBookChapter}`;
      rawDistractors = [
        `Separate "${sh1}" completely from "${unit.topicFocus}" syllabus boundaries`,
        `Treat "${unit.pageRange}" as obsolete background outside ${unit.subject}`,
        `Substitute unverified assumptions in place of ${unit.freeBookChapter} definitions`,
      ];
      explanation = `${unit.freeBookChapter} (${unit.pageRange}) explicitly bridges "${sh1}" and "${sh2}" under "${unit.topicFocus}".`;
    } else if (pattern === 12 && bullets.length >= 3) {
      const b1 = bullets[(cycle + 1) % bullets.length];
      const b2 = bullets[(cycle + 3) % bullets.length];
      conceptTag = `Multi-Point Check: ${unit.topicFocus}`;
      question = `[Level ${levelNumber} • ${unit.subject}]${cycleSuffix} Evaluate the following empirical/conceptual pairs from "${unit.topicFocus}" (${unit.freeBookChapter}):\nI. ${b1}\nII. ${b2}\nWhich conclusion holds true?`;
      correctText = 'Both I and II accurately reflect the unit’s verified UPSC study principles';
      rawDistractors = [
        'Statement I is valid, whereas Statement II contradicts standard NCERT/reference facts',
        'Statement II is valid, whereas Statement I belongs outside Indian/UPSC context',
        'Neither Statement I nor Statement II is supported in this curriculum unit',
      ];
      explanation = `Both verified checkpoints derive strictly from ${unit.topicFocus} in ${unit.freeBookChapter}.`;
    } else {
      const gFallback = glossary[(seq + cycle) % Math.max(1, glossary.length)];
      const bFallback = bullets[(seq + cycle) % Math.max(1, bullets.length)] ?? unit.shortNotes.plainEnglishSummary;
      conceptTag = gFallback ? `${gFallback.term} — ${unit.topicFocus}` : unit.topicFocus;
      question = `[Level ${levelNumber} • ${unit.subject}]${cycleSuffix} Within "${unit.topicFocus}" (${unit.pageRange}), what is the analytical takeaway connecting ${gFallback ? `"${gFallback.term}"` : `"${sh1}"`} to ${unit.gsPaper}?`;
      correctText = bFallback;
      rawDistractors = [
        `It applies only outside the conceptual perimeter of ${sh1} and ${sh2}.`,
        `It invalidates core definitions established in ${unit.freeBookChapter}.`,
        `It should be skipped during ${unit.subject} Prelims statement elimination.`,
      ];
      explanation = `From ${unit.freeBookChapter} (${unit.pageRange}): ${bFallback}`;
    }

    const stem = normalizeStem(question);
    if (seenStems?.has(stem)) {
      continue;
    }

    const distinctDistractors = ensureDistinctOptions(correctText, rawDistractors, unit.topicFocus);
    const rotated = rotateOptions(correctText, distinctDistractors, targetIdx);

    seenStems?.add(stem);
    drills.push({
      id: `lvl${levelNumber}_${variantTag}_u${unitIdx + 1}_d${seq + 1}`,
      question,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation,
      conceptTag,
      subjectCategory: unit.subject,
      levelNumber,
    });
  }

  return drills;
}

/**
 * Selects strictly 30 topic-locked UPSC MCQs for Level N across its 3 rotated micro-units:
 * - Q1..10: 10 questions strictly from Subject/Unit 1 of Level N
 * - Q11..20: 10 questions strictly from Subject/Unit 2 of Level N
 * - Q21..30: 10 questions strictly from Subject/Unit 3 of Level N
 * Zero cross-subject leaks, zero future-tier leaks, and zero duplicate stems.
 */
export function selectQuestionsForMicroUnits(
  levelNumber: number,
  rotationSubjects: RotationSubjectUnit[]
): QuizQuestion[] {
  const chosen: QuizQuestion[] = [];
  const globalSeenIds = new Set<string>();
  const globalSeenStems = new Set<string>();

  rotationSubjects.forEach((unit, uIdx) => {
    const unitQuestions: QuizQuestion[] = [];
    const unitKeywords = extractTopicKeywords(unit);

    // 1. Exact curated bank questions explicitly mapped to this micro-slice (strict same-subject filter)
    const priority = byIds(unit.matchedQuestionIds).filter(
      (q) => q.subjectCategory === unit.subject
    );
    for (const q of priority) {
      const stem = normalizeStem(q.question);
      if (!globalSeenIds.has(q.id) && !globalSeenStems.has(stem) && unitQuestions.length < 10) {
        globalSeenIds.add(q.id);
        globalSeenStems.add(stem);
        unitQuestions.push({ ...q, levelNumber });
      }
    }

    // 2. Additional bank questions ONLY if whole-word domain-locked to THIS unit & tier
    const subjPool = SUBJECT_POOLS.get(unit.subject) ?? [];
    for (const q of subjPool) {
      if (unitQuestions.length >= 10) break;
      const stem = normalizeStem(q.question);
      if (
        !globalSeenIds.has(q.id) &&
        !globalSeenStems.has(stem) &&
        isBankQuestionTopicLocked(q, unitKeywords, levelNumber)
      ) {
        globalSeenIds.add(q.id);
        globalSeenStems.add(stem);
        unitQuestions.push({ ...q, levelNumber });
      }
    }

    // 3. Top up strictly from non-repeating unit shortNotes / glossary / bullets / trap drills
    if (unitQuestions.length < 10) {
      const drills = buildTopicLockedUnitDrills(
        levelNumber,
        uIdx,
        unit,
        priority,
        10 - unitQuestions.length,
        'std',
        0,
        globalSeenStems
      );
      unitQuestions.push(...drills);
    }

    chosen.push(...unitQuestions.slice(0, 10));
  });

  return chosen.slice(0, 30).map((q, idx) => ({
    ...q,
    levelNumber,
    id: `lvl${levelNumber}_q${idx + 1}`,
  }));
}

export function selectTenQuestionsForDay(
  dayNumber: number,
  domain: QuestionDomain,
  priorityIds: string[] = []
): QuizQuestion[] {
  const pool = DOMAIN_POOLS[domain] ?? ALL_POOL;
  const priority = byIds(priorityIds);
  const combined: QuizQuestion[] = [];
  const seen = new Set<string>();

  for (const q of priority) {
    if (!seen.has(q.id)) {
      seen.add(q.id);
      combined.push({ ...q, levelNumber: dayNumber });
    }
  }

  const start = (dayNumber * 3) % pool.length;
  for (let i = 0; i < pool.length && combined.length < 10; i++) {
    const q = pool[(start + i) % pool.length];
    if (!seen.has(q.id)) {
      seen.add(q.id);
      combined.push({ ...q, levelNumber: dayNumber });
    }
  }

  return combined.slice(0, 10).map((q, idx) => ({
    ...q,
    levelNumber: dayNumber,
    id: `lvl${dayNumber}_q${idx + 1}`,
  }));
}

/**
 * Selects exactly `totalCount` strictly range-locked, duplicate-free UPSC MCQs
 * drawn exclusively from the micro-units studied across Levels [startLevel .. endLevel].
 */
export function selectCumulativeRangeQuestions(
  targetLevel: number,
  startLevel: number,
  endLevel: number,
  totalCount: number,
  modeTag = 'recap'
): QuizQuestion[] {
  const safeStart = Math.max(1, startLevel);
  const safeEnd = Math.max(safeStart, Math.min(730, endLevel));

  const subjectsOrder: WeeklySubjectCategory[] = [
    'Indian Polity',
    'History & Culture',
    'Geography',
    'Indian Economy',
    'Environment & Ecology',
    'Science, IR & Ethics',
  ];

  const baseQuota = Math.floor(totalCount / subjectsOrder.length);
  const remainder = totalCount % subjectsOrder.length;
  const quotas: Record<WeeklySubjectCategory, number> = {
    'Indian Polity': baseQuota + (remainder > 0 ? 1 : 0),
    'History & Culture': baseQuota + (remainder > 1 ? 1 : 0),
    Geography: baseQuota + (remainder > 2 ? 1 : 0),
    'Indian Economy': baseQuota + (remainder > 3 ? 1 : 0),
    'Environment & Ecology': baseQuota + (remainder > 4 ? 1 : 0),
    'Science, IR & Ethics': baseQuota,
  };

  const unitsBySubject = new Map<
    WeeklySubjectCategory,
    Array<{ sourceLevel: number; unitIdx: number; unit: RotationSubjectUnit }>
  >();
  subjectsOrder.forEach((s) => unitsBySubject.set(s, []));

  for (let lvl = safeStart; lvl <= safeEnd; lvl++) {
    const rot = getWeeklyRotationForDay(lvl);
    rot.rotationSubjects.forEach((unit, unitIdx) => {
      const bucket = unitsBySubject.get(unit.subject);
      if (bucket) {
        bucket.push({ sourceLevel: lvl, unitIdx, unit });
      }
    });
  }

  const selected: QuizQuestion[] = [];
  const globalSeenStems = new Set<string>();

  for (const subj of subjectsOrder) {
    const scopeUnits = unitsBySubject.get(subj) ?? [];
    const quota = quotas[subj];
    const subjQuestions: QuizQuestion[] = [];
    const usedBankIds = new Set<string>();

    // Pass 1: Curated bank questions explicitly matched to units in [startLevel..endLevel]
    scopeUnits.forEach(({ sourceLevel, unit }) => {
      const priority = byIds(unit.matchedQuestionIds).filter((q) => q.subjectCategory === subj);
      for (const q of priority) {
        const stem = normalizeStem(q.question);
        if (!usedBankIds.has(q.id) && !globalSeenStems.has(stem) && subjQuestions.length < quota) {
          usedBankIds.add(q.id);
          globalSeenStems.add(stem);
          subjQuestions.push({
            ...q,
            levelNumber: targetLevel,
            conceptTag: `${q.conceptTag} (Level ${sourceLevel})`,
          });
        }
      }
    });

    // Pass 2: Additional bank questions ONLY if domain-locked to units in [startLevel..endLevel]
    const subjPool = SUBJECT_POOLS.get(subj) ?? [];
    for (const { sourceLevel, unit } of scopeUnits) {
      if (subjQuestions.length >= quota) break;
      const kws = extractTopicKeywords(unit);
      for (const q of subjPool) {
        if (subjQuestions.length >= quota) break;
        const stem = normalizeStem(q.question);
        if (
          !usedBankIds.has(q.id) &&
          !globalSeenStems.has(stem) &&
          isBankQuestionTopicLocked(q, kws, sourceLevel)
        ) {
          usedBankIds.add(q.id);
          globalSeenStems.add(stem);
          subjQuestions.push({
            ...q,
            levelNumber: targetLevel,
            conceptTag: `${q.conceptTag} (Level ${sourceLevel})`,
          });
        }
      }
    }

    // Pass 3: Distribute remaining quota across the exact units in [startLevel..endLevel] with zero duplicate stems
    if (subjQuestions.length < quota && scopeUnits.length > 0) {
      let round = 0;
      while (subjQuestions.length < quota && round < 40) {
        let addedInRound = 0;
        for (const entry of scopeUnits) {
          if (subjQuestions.length >= quota) break;
          const seedQs = byIds(entry.unit.matchedQuestionIds).filter(
            (q) => q.subjectCategory === subj
          );
          const drill = buildTopicLockedUnitDrills(
            entry.sourceLevel,
            entry.unitIdx,
            entry.unit,
            seedQs,
            1,
            `${modeTag}_l${targetLevel}_r${round}`,
            round,
            globalSeenStems
          )[0];
          if (drill) {
            subjQuestions.push({
              ...drill,
              levelNumber: targetLevel,
            });
            addedInRound += 1;
          }
        }
        if (addedInRound === 0) break;
        round += 1;
      }
    }

    selected.push(...subjQuestions.slice(0, quota));
  }

  // Deterministic interleaved shuffle across all 6 subjects
  const rotated: QuizQuestion[] = [];
  const step = 11;
  const taken = new Set<number>();
  let cursor = (targetLevel * 7) % Math.max(1, selected.length);
  while (rotated.length < selected.length) {
    if (!taken.has(cursor)) {
      taken.add(cursor);
      rotated.push(selected[cursor]);
    }
    cursor = (cursor + step) % selected.length;
    if (taken.has(cursor) && rotated.length < selected.length) {
      for (let k = 0; k < selected.length; k++) {
        if (!taken.has(k)) {
          cursor = k;
          break;
        }
      }
    }
  }

  return rotated.slice(0, totalCount).map((q, idx) => ({
    ...q,
    levelNumber: targetLevel,
    id: `lvl${targetLevel}_${modeTag}_q${idx + 1}`,
  }));
}

/**
 * Generates progressive full-syllabus Master Rank examinations (Master 1 -> Master 5)
 * unlocked only after clearing Heroic Level 730.
 */
export function buildMasterRankQuestions(masterLevel: 1 | 2 | 3 | 4 | 5): QuizQuestion[] {
  const baseQuestions = selectCumulativeRangeQuestions(
    730 + masterLevel,
    1,
    730,
    100,
    `master${masterLevel}`
  );

  return baseQuestions.map((q, idx) => {
    const correctOpt = q.options[q.correctIndex] ?? q.options[0];
    const otherOpts = q.options.filter((_, oi) => oi !== q.correctIndex);
    const isMetaOrStatementQ =
      /\b(only|both\s+1|neither\s+1|statement|1,\s*2|1\s+and\s+2|none of the)\b/i.test(
        correctOpt
      ) || /\b(statement|consider the following)\b/i.test(q.question);

    if (masterLevel === 1) {
      return {
        ...q,
        id: `master1_q${idx + 1}`,
        question: `[Master I • Conceptual Synthesis] ${q.question}`,
      };
    }

    if (masterLevel === 2) {
      return {
        ...q,
        id: `master2_q${idx + 1}`,
        question: `[Master II • Analytical Reasoning] Analyze the institutional/conceptual scope carefully:\n${q.question}`,
      };
    }

    if (masterLevel === 3) {
      if (isMetaOrStatementQ) {
        return {
          ...q,
          id: `master3_q${idx + 1}`,
          question: `[Master III • Multi-Statement UPSC Pattern] ${q.question}`,
        };
      }
      const makeSingleTrue = idx % 2 === 1 && otherOpts.length >= 2;
      const targetIdx = ((idx + 3) % 4) as 0 | 1 | 2 | 3;
      const stmt1 = makeSingleTrue ? otherOpts[1] : correctOpt;
      const stmt2 = `Institutional application is anchored in ${q.subjectCategory ?? 'UPSC Core'} constitutional/empirical norms.`;
      const stmt3 = otherOpts[0] ?? 'It applies without any statutory proviso.';
      const rotated = rotateOptions(
        makeSingleTrue ? 'Only one' : 'Only two',
        makeSingleTrue
          ? ['Only two', 'All three', 'None']
          : ['Only one', 'All three', 'None'],
        targetIdx
      );
      return {
        ...q,
        id: `master3_q${idx + 1}`,
        question: `[Master III • Multi-Statement UPSC Pattern] #${idx + 1} With reference to ${q.conceptTag}, consider the following statements:\n1. ${stmt1}\n2. ${stmt2}\n3. ${stmt3}\nHow many of the statements given above are correct?`,
        options: rotated.options,
        correctIndex: rotated.correctIndex,
        explanation: makeSingleTrue
          ? `Only Statement 2 is valid; Statements 1 and 3 are distractors. Verified principle: "${correctOpt}". ${q.explanation}`
          : `Statements 1 ("${correctOpt}") and 2 are valid, whereas Statement 3 ("${stmt3}") is a UPSC distractor. ${q.explanation}`,
      };
    }

    if (masterLevel === 4) {
      return {
        ...q,
        id: `master4_q${idx + 1}`,
        question: `[Master IV • High-Difficulty Cross-Subject Integration] Evaluate statutory, economic & policy boundaries across domains:\n${q.question}`,
      };
    }

    // Master 5: Apex IAS Ranker Difficulty (Assertion-Reason / Boundary Evaluation)
    if (isMetaOrStatementQ) {
      return {
        ...q,
        id: `master5_q${idx + 1}`,
        question: `[Master V • Apex IAS Ranker Difficulty] ${q.question}`,
      };
    }
    const statement1Wrong = idx % 2 === 1 && otherOpts.length >= 1;
    const targetIdx = ((idx + 5) % 4) as 0 | 1 | 2 | 3;
    const statement1Text = statement1Wrong ? otherOpts[0] : correctOpt;
    const rotated = rotateOptions(
      statement1Wrong
        ? 'Statement-I is incorrect, but Statement-II is correct'
        : 'Both Statement-I and Statement-II are correct, and Statement-II explains Statement-I',
      statement1Wrong
        ? [
            'Both Statement-I and Statement-II are correct, and Statement-II explains Statement-I',
            'Both Statement-I and Statement-II are correct, but Statement-II is not the explanation of Statement-I',
            'Statement-I is correct, but Statement-II is incorrect',
          ]
        : [
            'Both Statement-I and Statement-II are correct, but Statement-II is not the explanation of Statement-I',
            'Statement-I is correct, but Statement-II is incorrect',
            'Statement-I is incorrect, but Statement-II is correct',
          ],
      targetIdx
    );
    return {
      ...q,
      id: `master5_q${idx + 1}`,
      question: `[Master V • Apex IAS Ranker Difficulty] #${idx + 1} Consider the following statements with respect to ${q.conceptTag}:\n• Statement-I: ${statement1Text}\n• Statement-II: ${q.subjectCategory ?? 'General Studies'} evaluates verified statutory and empirical boundaries for ${q.conceptTag}.\nWhich one of the following is correct in respect of the above statements?`,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
      explanation: `Apex Ranker Analysis (${q.conceptTag}): Verified principle is "${correctOpt}". ${q.explanation}`,
    };
  });
}

/**
 * Builds a strictly topic-locked 250-Question Weekly Mega Boss Exam for Level N (N = weekNumber * 7),
 * pulling ALL 250 MCQs exclusively from the micro-units studied in Levels (N-6) through (N-1).
 */
export function buildWeeklyMegaTestQuestions(weekNumber: number): QuizQuestion[] {
  const bossLevel = weekNumber * 7;
  return selectCumulativeRangeQuestions(bossLevel, bossLevel - 6, bossLevel - 1, 250, 'boss');
}

export function buildFullLength100QPrelimsMock(attemptSeed = 0): QuizQuestion[] {
  const quotas: Array<[WeeklySubjectCategory, number]> = [
    ['Indian Polity', 18],
    ['History & Culture', 17],
    ['Geography', 16],
    ['Indian Economy', 17],
    ['Environment & Ecology', 16],
    ['Science, IR & Ethics', 16],
  ];

  const picked: QuizQuestion[] = [];
  const seen = new Set<string>();

  for (const [subject, target] of quotas) {
    const pool = SUBJECT_POOLS.get(subject) ?? [];
    if (pool.length === 0) continue;
    const offset = attemptSeed % pool.length;
    let added = 0;
    for (let i = 0; i < pool.length && added < target; i += 1) {
      const q = pool[(offset + i) % pool.length];
      if (seen.has(q.id)) continue;
      seen.add(q.id);
      picked.push({
        ...q,
        id: `fullmock100_${picked.length + 1}_${q.id}`,
      });
      added += 1;
    }
  }

  // Top up from remaining ALL_POOL if any subject pool had fewer unique entries
  const nonCsatPool = ALL_POOL.filter((q) => !q.id.startsWith('csat_'));
  for (let i = 0; i < nonCsatPool.length && picked.length < 100; i += 1) {
    const q = nonCsatPool[(attemptSeed + i) % nonCsatPool.length];
    if (seen.has(q.id)) continue;
    seen.add(q.id);
    picked.push({
      ...q,
      id: `fullmock100_${picked.length + 1}_${q.id}`,
    });
  }

  if (picked.length < 100) {
    const extra = selectCumulativeRangeQuestions(
      730,
      1,
      730,
      100 - picked.length,
      `fullmock_${attemptSeed}`,
    );
    for (const q of extra) {
      picked.push({
        ...q,
        id: `fullmock100_${picked.length + 1}_${q.id}`,
      });
    }
  }

  return picked.slice(0, 100);
}

export function buildAssessmentQuestions(
  spec: LevelExamSpec,
  dailyQuestions: QuizQuestion[]
): QuizQuestion[] {
  if (spec.kind === 'MASTER_EXAM' && spec.masterLevel) {
    return buildMasterRankQuestions(spec.masterLevel);
  }
  if (spec.kind === 'TIER_PRELIMS_250Q') {
    return selectCumulativeRangeQuestions(
      spec.scopeEndLevel,
      spec.scopeStartLevel,
      spec.scopeEndLevel,
      250,
      `tier_${spec.rankTier.id}`
    );
  }
  if (spec.kind === 'RECAP_50_100Q') {
    return selectCumulativeRangeQuestions(
      spec.scopeEndLevel,
      spec.scopeStartLevel,
      spec.scopeEndLevel,
      100,
      'recap50'
    );
  }
  if (spec.kind === 'RECAP_10_50Q') {
    return selectCumulativeRangeQuestions(
      spec.scopeEndLevel,
      spec.scopeStartLevel,
      spec.scopeEndLevel,
      50,
      'recap10'
    );
  }
  return dailyQuestions;
}
