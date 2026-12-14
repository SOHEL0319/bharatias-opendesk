import {
  MainsDimensionItem,
  RotationSubjectUnit,
  ShortNoteGlossaryItem,
  SubjectShortNotes,
  WeeklySubjectCategory,
} from '../../types/curriculum';
import { buildSingleVideoLinks } from '../youtubeCatalog';

export type CurriculumTierId = 'gold' | 'platinum' | 'diamond' | 'heroic';

export interface TierSliceSeed {
  unitId: string;
  tier: CurriculumTierId;
  subject: WeeklySubjectCategory;
  gsPaper: RotationSubjectUnit['gsPaper'];
  topicFocus: string;
  freeBookChapter: string;
  pageRange: string;
  pageCount: 5 | 6 | 7;
  subheadings: [string, string] | [string, string, string];
  chapterProgressNote: string;
  freeSourceUrl: string;
  youtubeTitle: string;
  youtubeChannel: string;
  youtubeVideoId: string;
  startSeconds: number;
  endSeconds: number;
  matchedQuestionIds: string[];
  plainEnglishSummary: string;
  everydayAnalogy: string;
  crispRevisionBullets: string[];
  prelimsTrapNote: string;
  keyTermsGlossary: ShortNoteGlossaryItem[];
  mainsDimensions?: MainsDimensionItem[];
  detailedOverview?: string[];
  anchors?: string[];
}

function buildTopicLockedMicroPageReading(seed: TierSliceSeed): string[] {
  const firstSub = seed.subheadings[0] ?? seed.topicFocus;
  const secondSub = seed.subheadings[1] ?? seed.subheadings[0] ?? seed.topicFocus;
  const thirdSub = seed.subheadings[2];

  const leadBullets = seed.crispRevisionBullets.slice(0, 2).join(' ');
  const mechanismBullets = seed.crispRevisionBullets.slice(2).join(' ');
  const glossarySentence = seed.keyTermsGlossary
    .map((g) => `${g.term} (${g.meaning.replace(/\.$/, '')})`)
    .join('; ');

  const tierFocusLine: Record<CurriculumTierId, string> = {
    gold: `NCERT Conceptual Base (${seed.pageCount} micro-pages, ${seed.pageRange}): Built for clear conceptual mastery from ${seed.freeBookChapter}.`,
    platinum: `Standard Reference Depth (${seed.pageCount} micro-pages, ${seed.pageRange}): Anchored in ${seed.freeBookChapter} for multi-statement Prelims and GS Mains precision.`,
    diamond: `Mains & Policy Evaluation (${seed.pageCount} micro-pages, ${seed.pageRange}): Synthesizes ${seed.freeBookChapter} for institutional critique and administrative application.`,
    heroic: `High-Yield Revision Matrix (${seed.pageCount} micro-pages, ${seed.pageRange}): Distills ${seed.freeBookChapter} into fast elimination rules for final Prelims/Mains consolidation.`,
  };

  const paragraph1 = `${firstSub}: Within ${seed.subject} (${seed.gsPaper}), "${seed.topicFocus}" hinges on two core pillars. ${leadBullets || seed.chapterProgressNote} ${tierFocusLine[seed.tier]}`;

  const paragraph2 = `${secondSub}: ${mechanismBullets || seed.chapterProgressNote} In exam writing, keep the exact distinctions among ${glossarySentence} explicit rather than paraphrasing loosely.`;

  const paragraph3 =
    seed.mainsDimensions && seed.mainsDimensions.length > 0
      ? `${thirdSub ? `${thirdSub} & Analytical Framing: ` : 'Analytical Dimensions & Exam Calibration: '}${seed.mainsDimensions
          .map((m) => `${m.dimension}: ${m.point}`)
          .join(' ')} High-alert elimination boundary: ${seed.prelimsTrapNote}`
      : `${thirdSub ? `${thirdSub} & Exam Calibration: ` : 'Concept Verification & Prelims Boundary: '}${seed.prelimsTrapNote} Pair these checkpoints with your ${seed.youtubeTitle} lecture notes (${seed.youtubeChannel}) before attempting the Level gate.`;

  return [paragraph1, paragraph2, paragraph3];
}

export function materializeTierUnit(seed: TierSliceSeed): RotationSubjectUnit {
  const yt = buildSingleVideoLinks(seed.youtubeVideoId, seed.startSeconds, seed.endSeconds);
  const detailedParagraphs =
    seed.detailedOverview && seed.detailedOverview.length > 0
      ? seed.detailedOverview
      : buildTopicLockedMicroPageReading(seed);

  const shortNotes: SubjectShortNotes = {
    plainEnglishSummary: seed.plainEnglishSummary,
    everydayAnalogy: seed.everydayAnalogy,
    crispRevisionBullets: seed.crispRevisionBullets,
    prelimsTrapNote: seed.prelimsTrapNote,
    keyTermsGlossary: seed.keyTermsGlossary,
    ...(seed.mainsDimensions ? { mainsDimensions: seed.mainsDimensions } : {}),
    detailedStudyNote: {
      overviewParagraphs: detailedParagraphs,
      statutoryOrEmpiricalAnchors:
        seed.anchors ?? seed.crispRevisionBullets.slice(0, 3),
      authoritativeCitation: `${seed.freeBookChapter} (${seed.pageRange})`,
    },
  };

  return {
    unitId: seed.unitId,
    tier: seed.tier,
    subject: seed.subject,
    gsPaper: seed.gsPaper,
    minutesAllocated: 60,
    topicFocus: seed.topicFocus,
    freeBookChapter: seed.freeBookChapter,
    pageRange: seed.pageRange,
    pageCount: seed.pageCount,
    subheadings: seed.subheadings,
    chapterProgressNote: seed.chapterProgressNote,
    freeSourceUrl: seed.freeSourceUrl,
    youtubeTitle: seed.youtubeTitle,
    youtubeChannel: seed.youtubeChannel,
    youtubeVideoId: yt.youtubeVideoId,
    startSeconds: yt.startSeconds,
    endSeconds: yt.endSeconds,
    youtubeUrl: yt.youtubeUrl,
    youtubeEmbedUrl: yt.youtubeEmbedUrl,
    matchedQuestionIds: seed.matchedQuestionIds,
    shortNotes,
  };
}
