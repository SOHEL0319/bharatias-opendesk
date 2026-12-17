import { RotationSubjectUnit } from '../types/curriculum';

export interface QuickPrelimsMcq {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  trapExplanation: string;
}

function rotateFour(
  correct: string,
  distractors: [string, string, string],
  targetIndex: 0 | 1 | 2 | 3,
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const options: [string, string, string, string] = ['', '', '', ''];
  options[targetIndex] = correct;
  let d = 0;
  for (let i = 0; i < 4; i += 1) {
    if (i !== targetIndex) {
      options[i] = distractors[d];
      d += 1;
    }
  }
  return { options, correctIndex: targetIndex };
}

/**
 * Generates 3 crisp, topic-locked statement-based Prelims MCQs directly from the
 * subject unit's verified revision bullets, glossary, and #1 Prelims Trap note.
 */
export function buildQuickPrelimsStatementMcqs(
  dayNumber: number,
  unit: RotationSubjectUnit,
): QuickPrelimsMcq[] {
  const sn = unit.shortNotes;
  const bullets = sn.crispRevisionBullets;
  const glossary = sn.keyTermsGlossary;
  const s1 = bullets[0] ?? sn.plainEnglishSummary;
  const s2 = bullets[1] ?? bullets[0] ?? sn.everydayAnalogy;
  const s3 = bullets[2] ?? s1;
  const s4 = bullets[3] ?? s2;

  const q1Rotate = rotateFour(
    'Both 1 and 2',
    ['1 only', '2 only', 'Neither 1 nor 2'],
    ((dayNumber + 1) % 4) as 0 | 1 | 2 | 3,
  );

  const mcqs: QuickPrelimsMcq[] = [
    {
      id: `qec-${dayNumber}-${unit.unitId}-1`,
      question: `Consider the following statements regarding "${unit.topicFocus}":\n1. ${s1}\n2. ${s2}\nWhich of the statements given above is/are correct?`,
      options: q1Rotate.options,
      correctIndex: q1Rotate.correctIndex,
      trapExplanation: `Prelims Trap: ${sn.prelimsTrapNote}`,
    },
  ];

  // Q2: Statement-based Prelims Elimination Check (Statement 1 verified rule, Statement 2 extreme/inverted distractor)
  const q2Target = ((dayNumber + 2) % 4) as 0 | 1 | 2 | 3;
  const q2Rotate = rotateFour(
    '1 only',
    ['2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
    q2Target,
  );
  mcqs.push({
    id: `qec-${dayNumber}-${unit.unitId}-2`,
    question: `With reference to "${unit.topicFocus}" in ${unit.subject} (${unit.gsPaper}), consider the following statements:\n1. ${s3}\n2. This principle operates purely outside constitutional, statutory, or empirical boundaries in India.\nWhich of the statements given above is/are correct?`,
    options: q2Rotate.options,
    correctIndex: q2Rotate.correctIndex,
    trapExplanation: `Prelims Trap: ${sn.prelimsTrapNote}`,
  });

  // Q3: Glossary / Statement Match
  if (glossary.length > 0) {
    const gItem = glossary[dayNumber % glossary.length];
    const otherMeanings = glossary
      .filter((g) => g.term !== gItem.term)
      .map((g) => g.meaning);
    const q3Rotate = rotateFour(
      gItem.meaning,
      [
        otherMeanings[0] ?? `Provision operating strictly outside ${unit.subject} boundaries.`,
        otherMeanings[1] ?? `Procedural clause excluding ${unit.topicFocus} from ${unit.gsPaper} review.`,
        `Temporary guideline disconnected from ${unit.freeBookChapter}.`,
      ],
      ((dayNumber + 3) % 4) as 0 | 1 | 2 | 3,
    );

    mcqs.push({
      id: `qec-${dayNumber}-${unit.unitId}-3`,
      question: `Consider "${gItem.term}" in the context of "${unit.topicFocus}". Which description accurately reflects its meaning?`,
      options: q3Rotate.options,
      correctIndex: q3Rotate.correctIndex,
      trapExplanation: `Prelims Trap: Distinguish "${gItem.term}" cleanly — ${gItem.meaning}`,
    });
  } else {
    const q3Rotate = rotateFour(
      '1 only',
      ['2 only', 'Both 1 and 2', 'Neither 1 nor 2'],
      ((dayNumber + 3) % 4) as 0 | 1 | 2 | 3,
    );
    mcqs.push({
      id: `qec-${dayNumber}-${unit.unitId}-3`,
      question: `Consider the following statements on "${unit.topicFocus}":\n1. ${s4}\n2. It operates completely outside the purview of ${unit.subject} (${unit.gsPaper}).\nWhich of the statements given above is/are correct?`,
      options: q3Rotate.options,
      correctIndex: q3Rotate.correctIndex,
      trapExplanation: `Prelims Trap: ${sn.prelimsTrapNote}`,
    });
  }

  return mcqs;
}
