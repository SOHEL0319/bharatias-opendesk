export type MapLayerId =
  | 'india-political'
  | 'india-physical'
  | 'world-geopolitics'
  | 'india-historical-1947'
  | 'historical-ivc'
  | 'historical-maurya'
  | 'historical-gupta'
  | 'historical-mughal'
  | 'historical-freedom';

export type WeeklySubjectCategory =
  | 'Indian Polity'
  | 'History & Culture'
  | 'Geography'
  | 'Indian Economy'
  | 'Environment & Ecology'
  | 'Science, IR & Ethics';

export interface ShortNoteGlossaryItem {
  term: string;
  meaning: string;
}

export interface MainsDimensionItem {
  dimension: string;
  point: string;
}

export interface DetailedStudyNote {
  overviewParagraphs: string[];
  statutoryOrEmpiricalAnchors: string[];
  authoritativeCitation: string;
}

export interface AcademyComparisonTable {
  caption: string;
  columns: string[];
  rows: string[][];
}

export interface AcademyRealWorldExample {
  title: string;
  contextTag: string;
  narrative: string;
  takeaway: string;
}

export interface AcademySelfCheckQuestion {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface AcademyUnitEnrichment {
  coreContext?: {
    definition: string;
    background: string;
    whyItMatters: string;
  };
  structuredSubtopics?: Array<{
    title: string;
    explanation: string;
    keyPoints: Array<{ lead: string; detail: string }>;
    references: string[];
  }>;
  comparisonTable?: AcademyComparisonTable;
  realWorldExamples?: AcademyRealWorldExample[];
  prelimsTrapAlerts?: Array<{
    confusionPair: string;
    realityCheck: string;
  }>;
  mainsAngle?: {
    paperTag: string;
    marksLabel: '10 Marks · 150 Words' | '15 Marks · 250 Words';
    questionPrompt: string;
    introHook: string;
    bodyDimensions: string[];
    wayForward: string;
  };
  detailedHierarchy?: {
    definitions: string[];
    causesOrDrivers: string[];
    coreFeatures: string[];
    significance: string[];
    challenges: string[];
    reformsAndWayForward: string[];
    keyFactsArticlesDates: string[];
  };
  shortNotesCard?: {
    keyTakeaways: string[];
    mustRememberFacts: string[];
    memoryHook: string;
    quickSelfCheck: AcademySelfCheckQuestion;
  };
}

export interface SubjectShortNotes {
  plainEnglishSummary: string;
  everydayAnalogy: string;
  crispRevisionBullets: string[];
  prelimsTrapNote: string;
  keyTermsGlossary: ShortNoteGlossaryItem[];
  mainsDimensions?: MainsDimensionItem[];
  detailedStudyNote?: DetailedStudyNote;
  academyEnrichment?: AcademyUnitEnrichment;
}

export interface RotationSubjectUnit {
  unitId: string;
  tier?: 'gold' | 'platinum' | 'diamond' | 'heroic';
  subject: WeeklySubjectCategory;
  gsPaper: 'GS-I' | 'GS-II' | 'GS-III' | 'GS-IV' | 'CSAT';
  minutesAllocated: number;
  topicFocus: string;
  freeBookChapter: string;
  pageRange: string;
  pageCount: number; // Strictly 5-7 pages per subject
  subheadings: [string, string] | [string, string, string]; // Strictly 2-3 subheadings
  chapterProgressNote: string; // e.g., "Part 1 of 4 • Ch. 1 (24 pp)"
  freeSourceUrl: string;
  youtubeTitle: string;
  youtubeChannel: string;
  youtubeVideoId: string;
  startSeconds: number;
  endSeconds: number;
  youtubeUrl: string; // Direct single YouTube watch URL
  youtubeEmbedUrl: string; // Direct single YouTube embed URL (?rel=0&start=...&end=...)
  matchedQuestionIds: string[];
  shortNotes: SubjectShortNotes;
}

export type SubjectStudyModule = RotationSubjectUnit;

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  conceptTag: string;
  subjectCategory?: WeeklySubjectCategory;
  levelNumber?: number;
}

export interface VideoCheckpoint {
  time: string;
  label: string;
}

export interface DayCurriculum {
  day: number;
  weekNumber: number;
  rankTierId?: 'gold' | 'platinum' | 'diamond' | 'heroic';
  rotationGroup: 'Group A (Mon/Wed/Fri)' | 'Group B (Tue/Thu/Sat)' | 'Sunday Mega Test';
  assignedUnitIds: [string, string, string];
  anchorUnitId: string;
  rotationSubjects: RotationSubjectUnit[];
  totalDailyPages: number; // Strictly 15-20 pages across the 3 subjects (0 on Sunday Mega Test)
  phase: 1 | 2 | 3 | 4;
  phaseName: string;
  gsPaper: 'GS-I' | 'GS-II' | 'GS-III' | 'GS-IV' | 'CSAT' | 'Optional' | 'Consolidation';
  subject: string;
  topicTitle: string;
  isSundayConsolidation: boolean;
  targetMinutes: number;
  slots: {
    editorial45m: {
      headline: string;
      brief: string;
      pibPrsNote: string;
      mainsTakeaways: [string, string, string];
    };
    staticBook90m: {
      bookTitle: string;
      chapterAndPages: string;
      freeSourceLabel: string;
      freeSourceUrl: string;
      keyConcepts: string[];
      researchPaperLinkId?: string;
    };
    visualVideoAndMap30m: {
      youtubeTitle: string;
      channel: string;
      youtubeVideoId: string;
      startSeconds: number;
      endSeconds: number;
      youtubeUrl: string; // Direct single YouTube watch URL
      youtubeEmbedUrl: string; // Direct single YouTube embed URL (?rel=0&start=...&end=...)
      whyVisual: string;
      checkpoints: VideoCheckpoint[];
      mapLayer: MapLayerId;
      mapTask: string;
    };
    quizAndMains15m: {
      passThresholdPercent: number;
      mainsPrompt: string;
      mainsApproachHints: string[];
    };
  };
  quizQuestions: QuizQuestion[];
}

export type CanonicalLevelRecord = DayCurriculum;

export interface DayProgressRecord {
  completed: boolean;
  bestScorePercent: number;
  lastScorePercent: number;
  attempts: number;
  completedAt?: string;
  slotChecks: {
    slot1: boolean;
    slot2: boolean;
    slot3: boolean;
    slot4: boolean;
  };
}

export interface MalpracticeLogEntry {
  type: string;
  timestamp: string;
}

export interface WeeklyMockRecord {
  weekNumber: number;
  scoreOutOf250: number;
  accuracyPercent: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  passed: boolean;
  attemptedAt: string;
  warningCount?: number;
  malpracticeLogs?: MalpracticeLogEntry[];
  terminatedByMalpractice?: boolean;
}

export type AcademicStage = 'class-10-12' | 'ug-early' | 'ug-final';
export type ExamMedium = 'English' | 'Hindi' | 'Regional';
export type DailyTargetHours = 2 | 3 | 4.5 | 6;

export interface StudentCadreProfile {
  displayName?: string; // 2-80 chars editable candidate full name
  academicStage: AcademicStage;
  institutionName: string; // max 120
  streamOrClass?: string; // max 60
  homeState: string; // max 60
  district?: string; // max 60
  targetAttemptYear: string; // '2027'..'2032'
  optionalSubject: string; // max 80
  examMedium: ExamMedium;
  dailyTargetHours: DailyTargetHours;
  careerGoalNote?: string; // max 140
  profileUpdatedAt?: string; // ISO timestamp
}

export interface AppUserState {
  currentDay: number;
  unlockedUpToDay: number;
  unlockedMasterLevel: number; // 0 until Level 730 (Heroic) cleared; then 1..5
  activeMasterLevel: number | null; // 1..5 when actively viewing/attempting Master Rank
  dayProgress: Record<number, DayProgressRecord>;
  masterProgress: Record<number, DayProgressRecord>;
  weeklyMocks: Record<number, WeeklyMockRecord>;
  microNotes: Record<number, string>;
  mainsAnswers: Record<number, string>;
  bookChecklist: Record<string, boolean>;
  studyStreakDays: number;
  totalMinutesLogged: number;
  darkMode: boolean;
}
