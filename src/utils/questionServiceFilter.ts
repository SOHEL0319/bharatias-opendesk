import { QuizQuestion } from '../types/curriculum';

export type TargetServiceFilter =
  | 'All'
  | 'UPSC Prelims'
  | 'State PSC'
  | 'IPS / SI / Police'
  | 'Mains GS I–IV';

export const TARGET_SERVICE_FILTERS: TargetServiceFilter[] = [
  'All',
  'UPSC Prelims',
  'State PSC',
  'IPS / SI / Police',
  'Mains GS I–IV',
];

const POLICE_SI_PATTERN =
  /\b(police|fir|arrest|detention|bail|bnss|bns|bsa|crpc|ipc|evidence|custod|security|border|cyber|naxal|lwe|afspa|uapa|pmla|article\s*20|article\s*22|writ|habeas|magistrate|penal|sedition|tribunal)\b/i;

const STATE_PSC_PATTERN =
  /\b(state|panchayat|municipal|governor|assembly|chief minister|73rd|74th|pesa|local|district|tehsil|river|soil|crop|census|art\.\s*3|art\.\s*356|commission)\b/i;

const MAINS_PATTERN =
  /\b(reform|governance|challenge|federalism|equity|sustainable|policy|critically|framework|ethical|neutrality|accountability|welfare|growth|development|integrity|transparency|2nd arc)\b/i;

export function classifyQuestionServiceTags(question: QuizQuestion): TargetServiceFilter[] {
  const tags: TargetServiceFilter[] = ['All', 'UPSC Prelims'];
  const haystack = `${question.question} ${question.explanation} ${question.conceptTag} ${question.subjectCategory ?? ''}`;

  if (
    POLICE_SI_PATTERN.test(haystack) ||
    question.subjectCategory === 'Indian Polity' ||
    question.subjectCategory === 'Science, IR & Ethics'
  ) {
    if (POLICE_SI_PATTERN.test(haystack)) {
      tags.push('IPS / SI / Police');
    }
  }

  if (
    STATE_PSC_PATTERN.test(haystack) ||
    question.subjectCategory === 'History & Culture' ||
    question.subjectCategory === 'Geography'
  ) {
    tags.push('State PSC');
  }

  if (
    MAINS_PATTERN.test(haystack) ||
    question.subjectCategory === 'Indian Economy' ||
    question.subjectCategory === 'Environment & Ecology'
  ) {
    tags.push('Mains GS I–IV');
  }

  return Array.from(new Set(tags));
}

export function getServiceFilterCounts(
  questions: QuizQuestion[],
): Record<TargetServiceFilter, number> {
  const counts: Record<TargetServiceFilter, number> = {
    All: questions.length,
    'UPSC Prelims': questions.length,
    'State PSC': 0,
    'IPS / SI / Police': 0,
    'Mains GS I–IV': 0,
  };

  for (const q of questions) {
    const qTags = classifyQuestionServiceTags(q);
    for (const t of qTags) {
      if (t !== 'All' && t !== 'UPSC Prelims') {
        counts[t] += 1;
      }
    }
  }

  return counts;
}
