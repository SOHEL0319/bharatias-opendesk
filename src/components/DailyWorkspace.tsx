import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Maximize2,
  Newspaper,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import { getLevelExamSpec, getRankForLevel, RANK_TIERS, MASTER_RANK_META } from '../data/rankSystem';
import {
  AppUserState,
  DayCurriculum,
  MalpracticeLogEntry,
  MapLayerId,
  RotationSubjectUnit,
  WeeklyMockRecord,
} from '../types/curriculum';
import {
  clearJustClearedCelebration,
  getLevelCompletionGreeting,
  JustClearedCelebration,
  readJustClearedCelebration,
} from '../utils/levelGreetings';
import { getDefaultDayProgress, PASS_THRESHOLD_PERCENT } from '../utils/unlockGate';
import { useOptionalAppHistory } from '../hooks/useAppHistory';
import type { NotesExportTab } from '../utils/downloadNotes';
import { exportLevelUnitPdf, exportMicroNotePdf } from '../utils/studyPdfExports';
import { loadAcademyEnrichmentForUnit } from '../utils/academyEnrichmentLoader';
import { isBookmarked, toggleBookmark } from '../utils/bookmarksStore';
import { recordStudyActivity } from '../utils/studyStreak';
import {
  loadReaderDraft,
  saveReaderDraft,
} from '../utils/sessionResumeStore';
import { QuizGateSection } from './QuizGateSection';
import { IndiaMacroWidget } from './IndiaMacroWidget';
import { AcademyThreeTierView, AcademyReadingTab } from './AcademyThreeTierView';
import { SubjectQuickExamCheck } from './SubjectQuickExamCheck';
import { LevelNavigatorBar } from './LevelNavigatorBar';

const SubjectFocusReaderModal = lazy(() =>
  import('./SubjectFocusReaderModal').then((m) => ({
    default: m.SubjectFocusReaderModal,
  })),
);

const FlashcardsReviewModal = lazy(() =>
  import('./FlashcardsReviewModal').then((m) => ({
    default: m.FlashcardsReviewModal,
  })),
);

const SocraticDoubtTutor = lazy(() =>
  import('./SocraticDoubtTutor').then((m) => ({
    default: m.SocraticDoubtTutor,
  })),
);
import { WeaknessRepairQueue } from './WeaknessRepairQueue';
import {
  IasPodcast,
  LiveAnnouncement,
  subscribeToLiveAnnouncement,
  subscribeToPodcasts,
} from '../services/podcastAndPresenceService';
import { getTopicOverrideKey, subscribeTopicOverrides, TopicOverride } from '../services/topicOverrideService';
import {
  advanceRevisionInterval,
  getDueRevisions,
  getSpacedRevisionStorageKey,
  loadSpacedRevisionMap,
  recordSubjectRevisionCompletion,
  removeSubjectRevisionRecord,
  saveSpacedRevisionMap,
  SubjectRevisionRecord,
} from '../utils/spacedRevision';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeWatchUrl,
  resolveDirectYouTubeWatchUrl,
  sanitizeHttpsUrl,
} from '../utils/security';

interface DailyWorkspaceProps {
  dayData: DayCurriculum;
  userState: AppUserState;
  aspirantRollId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  uid?: string | null;
  onSelectDay: (day: number) => void;
  onSelectMasterLevel?: (masterLevel: number | null) => void;
  onProceedToNextLevel?: (nextLevel: number) => void;
  onProceedToNextMasterLevel?: (nextMaster: number) => void;
  onMasterEvaluated?: (
    masterLevel: number,
    scorePercent: number,
    passed: boolean,
    terminatedByMalpractice?: boolean,
    exactPercent?: number
  ) => void;
  onToggleSlot: (day: number, slot: 'slot1' | 'slot2' | 'slot3' | 'slot4') => void;
  onSubjectRevisionSynced?: (
    day: number,
    revisionKey: string,
    isCompleted: boolean,
    isRevisionReview?: boolean,
  ) => void;
  onUpdateMicroNote: (day: number, text: string, subject?: string) => void;
  onUpdateMainsAnswer: (day: number, text: string, subject?: string) => void;
  onQuizEvaluated: (
    scorePercent: number,
    passed: boolean,
    nextUnlockedDay: number,
    weakConcepts: string[],
    details: {
      scoreOutOf30: number;
      correctCount?: number;
      totalQuestions?: number;
      exactPercent?: number;
      subjectScores: Array<{ subject: string; correct: number; total: number }>;
      timeTakenSec: number;
      warningCount?: number;
      malpracticeLogs?: MalpracticeLogEntry[];
      terminatedByMalpractice?: boolean;
    }
  ) => void;
  onMegaTestSubmitted: (
    dayNumber: number,
    record: WeeklyMockRecord & {
      totalQuestions?: number;
      timeTakenSec?: number;
      subjectBreakdown?: unknown;
    }
  ) => void;
  onAddStudyMinutes?: (minutes: number) => void;
  onOpenMapLayer: (layer: MapLayerId, taskPrompt: string) => void;
  onOpenResearchPaper: (paperId: string) => void;
  onOpenCertificates?: () => void;
  onExamOpenChange?: (open: boolean) => void;
  isSchoolFoundationMode?: boolean;
  academicStage?: import('../types/curriculum').AcademicStage;
  isAdmin?: boolean;
  onEditTopicOverride?: (selection: { levelId: string; topicId: string; topicTitle: string }) => void;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function getSubjectPillClasses(subject: string): string {
  switch (subject) {
    case 'Indian Polity':
      return 'border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300';
    case 'History & Culture':
      return 'border-amber-200/80 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300';
    case 'Geography':
      return 'border-teal-200/80 bg-teal-50 text-teal-700 dark:border-teal-800/70 dark:bg-teal-950/50 dark:text-teal-300';
    case 'Indian Economy':
      return 'border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300';
    case 'Environment & Ecology':
      return 'border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300';
    default:
      return 'border-violet-200/80 bg-violet-50 text-violet-700 dark:border-violet-800/70 dark:bg-violet-950/50 dark:text-violet-300';
  }
}

function formatVideoTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
}

export function DailyWorkspace({
  dayData,
  userState,
  aspirantRollId,
  studentName,
  studentPhotoUrl,
  uid = null,
  onSelectDay,
  onSelectMasterLevel,
  onProceedToNextLevel,
  onProceedToNextMasterLevel,
  onMasterEvaluated,
  onToggleSlot,
  onSubjectRevisionSynced,
  onUpdateMicroNote,
  onUpdateMainsAnswer: _onUpdateMainsAnswer,
  onQuizEvaluated,
  onOpenMapLayer,
  onOpenResearchPaper,
  onOpenCertificates: _onOpenCertificates,
  onExamOpenChange,
  isSchoolFoundationMode = false,
  academicStage,
  isAdmin = false,
  onEditTopicOverride,
}: DailyWorkspaceProps) {
  const bulletsStorageKey = `bharatias_checked_bullets_v1_${aspirantRollId || 'local'}`;
  const subheadingsStorageKey = `bharatias_checked_subheadings_v1_${aspirantRollId || 'local'}`;
  const readUnitsStorageKey = `bharatias_read_units_v1_${aspirantRollId || 'local'}`;
  const spacedRevisionStorageKey = getSpacedRevisionStorageKey(aspirantRollId || 'local');

  const [activePodcasts, setActivePodcasts] = useState<IasPodcast[]>([]);
  const [expandedPodcastId, setExpandedPodcastId] = useState<string | null>(null);
  const {
    shouldRender: renderPodcastModal,
    isClosing: podcastModalClosing,
    requestClose: requestClosePodcastModal,
  } = useAnimatedPresence(Boolean(expandedPodcastId), 180);

  const expandedPodcast = useMemo(
    () => activePodcasts.find((p) => p.id === expandedPodcastId) ?? null,
    [activePodcasts, expandedPodcastId],
  );

  const closePodcastModal = useCallback(() => {
    requestClosePodcastModal(() => setExpandedPodcastId(null));
  }, [requestClosePodcastModal]);

  useEffect(() => {
    if (!expandedPodcastId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePodcastModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedPodcastId, closePodcastModal]);
  const [topicOverrides, setTopicOverrides] = useState<Record<string, TopicOverride>>({});
  const [viewedVideos, setViewedVideos] = useState<Record<string, boolean>>({});
  const [examActive, setExamActive] = useState(false);
  const [focusReader, setFocusReader] = useState<{
    unitIndex: number;
    mode: AcademyReadingTab | 'summary' | 'textbook';
  } | null>(() => {
    const saved = loadReaderDraft(uid, dayData.day);
    return saved
      ? {
          unitIndex: saved.unitIndex,
          mode: saved.mode as AcademyReadingTab | 'summary' | 'textbook',
        }
      : null;
  });
  const [readUnits, setReadUnits] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(readUnitsStorageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [checkedSubheadings, setCheckedSubheadings] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(subheadingsStorageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [checkedRevisionBullets, setCheckedRevisionBullets] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(bulletsStorageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [unitReaderModes, setUnitReaderModes] = useState<Record<string, AcademyReadingTab>>({});
  const [expandedUnitKey, setExpandedUnitKey] = useState<string | null>(null);
  const [spacedRevisions, setSpacedRevisions] = useState<Record<string, SubjectRevisionRecord>>(() =>
    loadSpacedRevisionMap(spacedRevisionStorageKey),
  );
  const [showAllDueRevisions, setShowAllDueRevisions] = useState(false);
  const [welcomeCelebration, setWelcomeCelebration] = useState<JustClearedCelebration | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState<LiveAnnouncement | null>(null);
  const [dismissedAnnouncementIso, setDismissedAnnouncementIso] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToPodcasts(
      setActivePodcasts,
      (error) => console.warn('[BharatIAS podcasts] Live feed subscription failed.', error),
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToLiveAnnouncement(setLiveAnnouncement);
    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeTopicOverrides(
      setTopicOverrides,
      (error) => console.warn('[BharatIAS topic overrides] Live subscription failed.', error),
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(bulletsStorageKey, JSON.stringify(checkedRevisionBullets));
    } catch {
      // ignore storage quota errors
    }
  }, [bulletsStorageKey, checkedRevisionBullets]);

  useEffect(() => {
    try {
      localStorage.setItem(subheadingsStorageKey, JSON.stringify(checkedSubheadings));
    } catch {
      // ignore storage quota errors
    }
  }, [subheadingsStorageKey, checkedSubheadings]);

  useEffect(() => {
    try {
      localStorage.setItem(readUnitsStorageKey, JSON.stringify(readUnits));
    } catch {
      // ignore storage quota errors
    }
  }, [readUnitsStorageKey, readUnits]);

  useEffect(() => {
    saveSpacedRevisionMap(spacedRevisionStorageKey, spacedRevisions);
  }, [spacedRevisionStorageKey, spacedRevisions]);

  const dueRevisions = useMemo(
    () => getDueRevisions(spacedRevisions, userState.dayProgress),
    [spacedRevisions, userState.dayProgress],
  );

  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const [showFlashcards, setShowFlashcards] = useState(false);
  const [mentorTarget, setMentorTarget] = useState<{
    unit: RotationSubjectUnit;
    sectionTitle?: string | null;
  } | null>(null);
  const [showLevelInfo, setShowLevelInfo] = useState(false);
  const [showMobileDeepTools, setShowMobileDeepTools] = useState(false);
  const [showMobileRevisions, setShowMobileRevisions] = useState(false);
  const [bookmarkTick, setBookmarkTick] = useState(0);
  const quizGateRef = useRef<HTMLDivElement | null>(null);
  const bookmarkScope = uid || aspirantRollId || 'local';
  const appHistory = useOptionalAppHistory();

  useEffect(() => {
    if (!appHistory) return;
    const u2 = appHistory.registerModalHandler('flashcards', () => setShowFlashcards(false));
    const u3 = appHistory.registerModalHandler('focus_reader', () => setFocusReader(null));
    const u4 = appHistory.registerModalHandler('unit_mentor', () => setMentorTarget(null));
    return () => {
      u2();
      u3();
      u4();
    };
  }, [appHistory]);

  const openFocusReader = (next: {
    unitIndex: number;
    mode: AcademyReadingTab | 'summary' | 'textbook';
  }) => {
    setFocusReader(next);
    saveReaderDraft(uid, {
      dayNumber: dayData.day,
      unitIndex: next.unitIndex,
      mode: next.mode,
    });
    appHistory?.openModal('focus_reader', () => {
      setFocusReader(null);
      saveReaderDraft(uid, null);
    });
  };

  const openUnitMentor = (unit: RotationSubjectUnit, sectionTitle?: string) => {
    setMentorTarget({ unit, sectionTitle: sectionTitle ?? null });
    appHistory?.openModal('unit_mentor', () => setMentorTarget(null));
  };

  const downloadUnitNotes = async (
    levelNum: number,
    unit: RotationSubjectUnit,
    activeTab: NotesExportTab = 'full-textbook',
  ) => {
    const enrichment = await loadAcademyEnrichmentForUnit(unit.unitId);
    await exportLevelUnitPdf(levelNum, unit, activeTab, enrichment);
    setDownloadToast('PDF downloaded');
    window.setTimeout(() => {
      setDownloadToast((curr) => (curr === 'PDF downloaded' ? null : curr));
    }, 3000);
  };

  const handleExamOpenChange = useCallback(
    (open: boolean) => {
      setExamActive(open);
      onExamOpenChange?.(open);
    },
    [onExamOpenChange]
  );

  useEffect(() => {
    setUnitReaderModes({});
    setExpandedUnitKey(null);
    setShowMobileDeepTools(false);
    const savedReader = loadReaderDraft(uid, dayData.day);
    setFocusReader(
      savedReader
        ? {
            unitIndex: savedReader.unitIndex,
            mode: savedReader.mode as AcademyReadingTab | 'summary' | 'textbook',
          }
        : null,
    );
    const saved = readJustClearedCelebration();
    const activeLvlKey = userState.activeMasterLevel
      ? 730 + userState.activeMasterLevel
      : dayData.day;
    if (saved && saved.nextLevel === activeLvlKey) {
      setWelcomeCelebration(saved);
    } else {
      setWelcomeCelebration(null);
    }
  }, [dayData.day, userState.activeMasterLevel]);

  const activeMasterLevel = userState.activeMasterLevel ?? null;
  const activeRank = activeMasterLevel
    ? MASTER_RANK_META
    : getRankForLevel(dayData.day);
  const activeExamSpec = getLevelExamSpec(dayData.day, activeMasterLevel);

  const progress =
    activeMasterLevel && activeMasterLevel >= 1
      ? userState.masterProgress[activeMasterLevel] ?? getDefaultDayProgress()
      : userState.dayProgress[dayData.day] ?? getDefaultDayProgress();
  const microNote = userState.microNotes[dayData.day] ?? '';
  const noteWordCount = countWords(microNote);
  const darkMode = userState.darkMode;
  const effectiveUnlockedDay = isAdmin ? 730 : userState.unlockedUpToDay;
  const effectiveUnlockedMaster = isAdmin ? 5 : userState.unlockedMasterLevel;
  const effectiveRotationSubjects = dayData.rotationSubjects.map((unit) => {
    const override = topicOverrides[getTopicOverrideKey(`day-${dayData.day}`, unit.unitId)];
    if (!override) return unit;
    const nextVideoId = override.videoId?.trim() || unit.youtubeVideoId;
    const nextVideoUrl = override.videoUrl?.trim() || unit.youtubeUrl;
    const videoReplaced =
      Boolean(override.videoUrl?.trim()) &&
      (nextVideoId !== unit.youtubeVideoId || nextVideoUrl !== unit.youtubeUrl);
    return {
      ...unit,
      youtubeUrl: nextVideoUrl,
      youtubeVideoId: nextVideoId,
      youtubeEmbedUrl: nextVideoId
        ? `https://www.youtube-nocookie.com/embed/${nextVideoId}`
        : unit.youtubeEmbedUrl,
      youtubeTitle: override.videoTitle?.trim() || unit.youtubeTitle,
      startSeconds: videoReplaced ? 0 : unit.startSeconds,
      freeBookChapter: override.bookTitle?.trim() || unit.freeBookChapter,
      freeSourceUrl: override.bookUrl?.trim() || unit.freeSourceUrl,
      chapterProgressNote: override.bookChapter?.trim() || unit.chapterProgressNote,
      shortNotes: {
        ...unit.shortNotes,
        detailedStudyNote: {
          overviewParagraphs: unit.shortNotes.detailedStudyNote?.overviewParagraphs ?? [],
          statutoryOrEmpiricalAnchors: unit.shortNotes.detailedStudyNote?.statutoryOrEmpiricalAnchors ?? [],
          authoritativeCitation:
            override.bookAuthor?.trim() ||
            unit.shortNotes.detailedStudyNote?.authoritativeCitation ||
            '',
        },
      },
    };
  });
  const effectiveAnchorUnit =
    effectiveRotationSubjects.find((u) => u.unitId === dayData.anchorUnitId) ??
    effectiveRotationSubjects[0];
  const activeMasterOverride = activeMasterLevel
    ? topicOverrides[getTopicOverrideKey(`master-${activeMasterLevel}`, `master-${activeMasterLevel}-full-syllabus`)]
    : undefined;

  const canGoNext = activeMasterLevel
    ? activeMasterLevel < effectiveUnlockedMaster
    : dayData.day < effectiveUnlockedDay;
  const completedDaysCount = Object.values(userState.dayProgress).filter((d) => d.completed).length;
  const totalCompletionPercent = ((completedDaysCount / 730) * 100).toFixed(1);

  const slot3YoutubeHref = resolveDirectYouTubeWatchUrl(
    effectiveAnchorUnit?.youtubeUrl ?? dayData.slots.visualVideoAndMap30m.youtubeUrl,
    effectiveAnchorUnit?.youtubeVideoId ?? dayData.slots.visualVideoAndMap30m.youtubeVideoId,
    effectiveAnchorUnit?.startSeconds ?? dayData.slots.visualVideoAndMap30m.startSeconds,
  );

  const isRotationUnitDone = useCallback(
    (unit: RotationSubjectUnit) => {
      const unitKey = `${dayData.day}-${unit.subject}`;
      const isUnitRead = Boolean(readUnits[unitKey]);
      const allSubheadingsChecked =
        unit.subheadings.length > 0 &&
        unit.subheadings.every((_, sIdx) =>
          Boolean(checkedSubheadings[`${dayData.day}-${unit.subject}-${sIdx}`]),
        );
      return isUnitRead || allSubheadingsChecked;
    },
    [dayData.day, readUnits, checkedSubheadings],
  );

  const completedRotationUnitsCount = effectiveRotationSubjects.filter(isRotationUnitDone).length;
  const totalRotationUnitsCount = effectiveRotationSubjects.length;
  const firstIncompleteUnitIndex = effectiveRotationSubjects.findIndex(
    (unit) => !isRotationUnitDone(unit),
  );
  const scrollToQuizGate = () => {
    quizGateRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDownloadMicroNote = async () => {
    try {
      await exportMicroNotePdf(dayData, microNote);
      setDownloadToast('Study Note PDF downloaded');
      window.setTimeout(() => {
        setDownloadToast((curr) => (curr === 'Study Note PDF downloaded' ? null : curr));
      }, 3000);
    } catch {
      console.error('[BharatIAS] Unable to generate Study Note PDF.');
    }
  };

  return (
    <div className="space-y-5">
      {activePodcasts.length > 0 && (
        <section aria-label="IAS Officer podcast broadcasts" className="space-y-4">
          {activePodcasts.map((podcast) => {
            const embedSrc = buildYouTubeEmbedUrl(podcast.videoId, {
              noRelated: true,
              modestbranding: true,
              playsinline: true,
            });
            const watchHref = buildYouTubeWatchUrl(podcast.videoId);

            return (
              <article
                key={podcast.id}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Top Royal-Indigo-to-Rose Accent Bar */}
                <div
                  aria-hidden="true"
                  className="h-1 w-full bg-gradient-to-r from-indigo-600 via-violet-500 to-rose-500"
                />

                {/* Clean Executive Header Bar */}
                <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
                  <div className="min-w-0 flex-1">
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      IAS Officer Podcast
                    </span>
                    <h2 className="mt-0.5 truncate text-base font-bold leading-tight text-slate-900 dark:text-white sm:text-lg">
                      {podcast.title}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      With {podcast.speaker}
                    </p>
                  </div>

                  {podcast.isLive && (
                    <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-rose-200/80 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-400">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-rose-500 motion-safe:animate-pulse"
                      />
                      <span>LIVE</span>
                    </span>
                  )}
                </div>

                {/* Responsive 16:9 Theater Video Frame (Zero Cropping) */}
                <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
                  <iframe
                    title={`${podcast.title} — ${podcast.speaker}`}
                    src={embedSrc ?? undefined}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    sandbox="allow-scripts allow-same-origin allow-presentation"
                    allowFullScreen
                  />
                </div>

                {/* Slim Mobile & Desktop Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 bg-slate-50/70 px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-800/40">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tap fullscreen for best mobile view.
                  </p>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedPodcastId(podcast.id)}
                      className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                    >
                      <Maximize2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span>Expand</span>
                    </button>

                    {watchHref && (
                      <a
                        href={watchHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        <span>Open on YouTube</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Full-Screen Podcast Theater Modal */}
      {renderPodcastModal &&
        expandedPodcast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${expandedPodcast.title} Theater View`}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closePodcastModal();
            }}
            className={`${darkMode ? 'dark ' : ''}${
              podcastModalClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
            } fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/90 p-2 backdrop-blur-sm sm:p-6`}
          >
            <div
              className={`${
                podcastModalClosing ? 'animate-modal-exit' : 'animate-modal-enter'
              } flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 text-white shadow-2xl`}
            >
              <div
                aria-hidden="true"
                className="h-1 w-full bg-gradient-to-r from-indigo-600 via-violet-500 to-rose-500"
              />
              <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">
                      IAS Officer Podcast
                    </span>
                    {expandedPodcast.isLive && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500 motion-safe:animate-pulse" />
                        <span>LIVE</span>
                      </span>
                    )}
                  </div>
                  <h3 className="mt-0.5 truncate text-sm font-bold text-white sm:text-base">
                    {expandedPodcast.title} · With {expandedPodcast.speaker}
                  </h3>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {buildYouTubeWatchUrl(expandedPodcast.videoId) && (
                    <a
                      href={buildYouTubeWatchUrl(expandedPodcast.videoId)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press hidden min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:border-slate-600 hover:bg-slate-700 sm:inline-flex"
                    >
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Open on YouTube</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={closePodcastModal}
                    aria-label="Close podcast theater"
                    className="btn-press inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-600 hover:bg-slate-700"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </header>

              <div className="relative aspect-video w-full bg-black">
                <iframe
                  title={`${expandedPodcast.title} — ${expandedPodcast.speaker} Theater`}
                  src={
                    buildYouTubeEmbedUrl(expandedPodcast.videoId, {
                      noRelated: true,
                      modestbranding: true,
                      playsinline: true,
                    }) ?? undefined
                  }
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                  allowFullScreen
                />
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Compact Due for Revision Strip (Collapsible on mobile < lg, visible on lg+) */}
      {!examActive && dueRevisions.length > 0 && (
        <section
          aria-label="Spaced Revision Reminders"
          className={`min-w-0 rounded-2xl border p-3.5 sm:px-5 sm:py-4 ${
            darkMode
              ? 'border-amber-800/70 bg-amber-950/25 text-slate-100'
              : 'border-amber-200 bg-amber-50/70 text-[#0F172A]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B45309] px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-white">
                <CalendarClock className="h-3 w-3 shrink-0" />
                <span>Due for Revision</span>
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {dueRevisions.length} {dueRevisions.length === 1 ? 'subject' : 'subjects'} due
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMobileRevisions((prev) => !prev)}
                aria-expanded={showMobileRevisions}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 text-xs font-semibold text-[#B45309] transition hover:bg-amber-50 lg:hidden dark:border-amber-800 dark:bg-slate-900 dark:text-amber-300"
              >
                <span>{showMobileRevisions ? 'Hide' : 'Review'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${showMobileRevisions ? 'rotate-180' : ''}`}
                  strokeWidth={2}
                />
              </button>

              {dueRevisions.length > 2 && (
                <button
                  type="button"
                  onClick={() => setShowAllDueRevisions((prev) => !prev)}
                  className="hidden min-h-[36px] items-center rounded-lg border border-amber-300 bg-white px-2.5 text-xs font-semibold text-[#B45309] transition hover:bg-amber-50 lg:inline-flex dark:border-amber-800 dark:bg-slate-900 dark:text-amber-300"
                >
                  {showAllDueRevisions ? 'Show Top 2' : `Show All (${dueRevisions.length})`}
                </button>
              )}
            </div>
          </div>

          <div className={`${showMobileRevisions ? 'mt-2.5 block' : 'hidden lg:mt-2.5 lg:block'} space-y-2`}>
            {(showAllDueRevisions ? dueRevisions : dueRevisions.slice(0, 2)).map((item) => (
              <div
                key={item.record.key}
                className={`flex min-w-0 flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                  darkMode
                    ? 'border-slate-800 bg-slate-900/90'
                    : 'border-amber-200/80 bg-white'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[#0F172A] px-2 py-0.5 font-mono-code text-[10px] font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
                      Level {item.record.dayNumber} · {item.record.subject}
                    </span>
                    <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#B45309] dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      Day {item.dueIntervalDays} Review ({item.daysSinceLastReview}d elapsed)
                    </span>
                  </div>
                  <p className="mt-1 break-words text-xs font-semibold text-slate-800 sm:text-sm dark:text-slate-100">
                    {item.record.topicFocus}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {item.record.dayNumber !== dayData.day && (
                    <button
                      type="button"
                      onClick={() => onSelectDay(item.record.dayNumber)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-[#0F172A] transition hover:border-slate-400 sm:flex-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      Open Level
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSpacedRevisions((prev) =>
                        advanceRevisionInterval(prev, item.record.key, item.record),
                      );
                      onSubjectRevisionSynced?.(
                        item.record.dayNumber,
                        `${item.record.dayNumber}_${item.record.subject}_rev`,
                        true,
                        true,
                      );
                    }}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-700 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-800 sm:flex-none"
                  >
                    <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>Mark Revised</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PW-Inspired Clean Level Card & Coursera Mobile Module Hierarchy */}
      <div
        key={activeMasterLevel ? `master-${activeMasterLevel}` : `day-${dayData.day}`}
        className="anim-level-enter space-y-4 lg:space-y-5"
      >
      {/* Mobile (< lg): Coursera-Style Slim Level Header Card + Numbered Module Cards */}
      {!examActive && (
        <div className="space-y-3 lg:hidden">
          <section
            className={`relative overflow-hidden rounded-2xl border p-4 shadow-sm ${
              darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
            }`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500"
            />

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {activeMasterLevel ? `Master ${activeMasterLevel}` : `Level ${dayData.day}`}
                </span>
                <span className="truncate font-mono-code text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                  {activeRank.shortLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowLevelInfo((prev) => !prev)}
                aria-expanded={showLevelInfo}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <span>Level Overview</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${showLevelInfo ? 'rotate-180' : ''}`}
                  strokeWidth={2}
                />
              </button>
            </div>

            <h2 className="font-editorial mt-2 truncate text-lg font-bold leading-snug text-slate-900 dark:text-white">
              {activeMasterLevel ? activeExamSpec.title : dayData.topicTitle}
            </h2>

            <div className="mt-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  {activeMasterLevel
                    ? `${activeExamSpec.questionCount}Q Full-Syllabus Simulation`
                    : `${completedRotationUnitsCount} / ${totalRotationUnitsCount} Units Complete`}
                </span>
                <span className="font-mono-code font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {activeMasterLevel
                    ? `${progress.bestScorePercent || 0}%`
                    : `${totalRotationUnitsCount > 0 ? Math.round((completedRotationUnitsCount / totalRotationUnitsCount) * 100) : 0}%`}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500 transition-[width] duration-500 ease-out"
                  style={{
                    width: `${
                      activeMasterLevel
                        ? Math.max(8, progress.bestScorePercent || 0)
                        : totalRotationUnitsCount > 0
                          ? Math.max(6, Math.round((completedRotationUnitsCount / totalRotationUnitsCount) * 100))
                          : 6
                    }%`,
                  }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!activeMasterLevel && firstIncompleteUnitIndex !== -1 && totalRotationUnitsCount > 0) {
                  openFocusReader({ unitIndex: firstIncompleteUnitIndex, mode: 'detailed-notes' });
                } else {
                  scrollToQuizGate();
                }
              }}
              className="btn-primary-lift btn-press mt-3.5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              <span>
                {!activeMasterLevel && firstIncompleteUnitIndex !== -1 && totalRotationUnitsCount > 0
                  ? 'Resume Reading'
                  : 'Start Level Quiz'}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} />
            </button>

            {/* Expandable "Level Overview" Accordion (Closed by default on mobile) */}
            <div className="anim-accordion" data-open={showLevelInfo ? 'true' : 'false'}>
              <div className="anim-accordion-inner">
                <div className="mt-3 space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {activeRank.name} Tier
                    </span>
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono-code text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      {activeExamSpec.questionCount}Q • ≥{PASS_THRESHOLD_PERCENT}% Pass
                    </span>
                    {!activeMasterLevel && dayData.day <= 60 && (
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                        NCERT Foundation
                      </span>
                    )}
                  </div>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                    {activeMasterLevel
                      ? activeExamSpec.topicScopeSummary
                      : `${dayData.gsPaper} • ${dayData.subject} — Complete the ${totalRotationUnitsCount} core reading briefs below and clear the ${activeExamSpec.questionCount}-question Prelims Gate at ${PASS_THRESHOLD_PERCENT}%+ to unlock Level ${Math.min(730, dayData.day + 1)}.`}
                  </p>
                  <p className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Campaign Progress: {completedDaysCount}/730 Cleared ({totalCompletionPercent}%)
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Numbered Coursera Lesson Stack (01..03 Units + 04 Gate Quiz) */}
          {!activeMasterLevel && totalRotationUnitsCount > 0 && (
            <div className="space-y-2.5">
              {effectiveRotationSubjects.map((unit, idx) => {
                const isUnitComplete = isRotationUnitDone(unit);
                const moduleNum = `0${idx + 1}`;
                return (
                  <button
                    key={unit.unitId}
                    type="button"
                    onClick={() => openFocusReader({ unitIndex: idx, mode: 'detailed-notes' })}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition active:scale-[0.99] ${
                      isUnitComplete
                        ? 'border-emerald-200/80 bg-white dark:border-emerald-800/60 dark:bg-slate-900'
                        : 'border-slate-200/80 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isUnitComplete
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                          : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                      }`}
                    >
                      {isUnitComplete ? (
                        <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                      ) : (
                        <BookOpen className="h-4 w-4" strokeWidth={2} />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {moduleNum} · {unit.topicFocus}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${getSubjectPillClasses(
                            unit.subject,
                          )}`}
                        >
                          {unit.subject}
                        </span>
                        <span className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                          {unit.minutesAllocated}m
                        </span>
                      </div>
                    </div>

                    <span className="shrink-0">
                      {isUnitComplete ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" strokeWidth={2} />
                      ) : (
                        <PlayCircle className="h-5 w-5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                      )}
                    </span>
                  </button>
                );
              })}

              {/* 04 · Prelims Gate Quiz Card */}
              <button
                type="button"
                onClick={scrollToQuizGate}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-2xl border border-indigo-200/80 bg-white px-4 py-3.5 text-left transition hover:border-indigo-400 active:scale-[0.99] dark:border-indigo-500/30 dark:bg-slate-900"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    progress.completed
                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                      : 'bg-indigo-600 text-white'
                  }`}
                >
                  {progress.completed ? (
                    <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                  ) : (
                    <Zap className="h-4 w-4" strokeWidth={2} />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    04 · Prelims Gate ({activeExamSpec.questionCount} Questions)
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                        progress.completed
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : isAdmin || dayData.day <= effectiveUnlockedDay
                            ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                            : 'border border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {progress.completed
                        ? `Cleared · ${progress.bestScorePercent}%`
                        : isAdmin || dayData.day <= effectiveUnlockedDay
                          ? 'Unlocked'
                          : 'Locked'}
                    </span>
                    <span className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                      {PASS_THRESHOLD_PERCENT}% Pass
                    </span>
                  </div>
                </div>

                <ArrowRight className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={2} />
              </button>

              {/* Collapsible Drawer Toggle for Video Lecture, Policy Brief & Micro-Notes */}
              <button
                type="button"
                onClick={() => setShowMobileDeepTools((prev) => !prev)}
                aria-expanded={showMobileDeepTools}
                className="flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              >
                <span className="truncate">
                  Video Lecture, Policy Brief &amp; Micro-Notes
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                    showMobileDeepTools ? 'rotate-180' : ''
                  }`}
                  strokeWidth={2}
                />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Desktop (lg+): Full Executive Level Header Card */}
      <section
        className={`relative hidden overflow-hidden rounded-2xl border p-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6 lg:block ${
          examActive ? '!hidden' : ''
        } ${darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500"
        />
        {/* Clean Single-Line Breadcrumb + Level Badge + Info Toggle */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <p className="min-w-0 truncate font-mono-code text-[11px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
            {activeMasterLevel
              ? 'MASTER RANK • CAPSTONE'
              : `${dayData.gsPaper} • ${dayData.subject}`}
          </p>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              {activeMasterLevel
                ? `MASTER ${activeMasterLevel}/5`
                : `LVL ${String(dayData.day).padStart(3, '0')}/730`}
            </span>
            <button
              type="button"
              onClick={() => setShowLevelInfo((prev) => !prev)}
              aria-expanded={showLevelInfo}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold transition-transform active:scale-[0.97] ${
                darkMode
                  ? 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
              }`}
            >
              <span>Level Info</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-200 ${showLevelInfo ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="font-editorial text-xl font-bold leading-snug tracking-tight sm:text-2xl">
              {activeMasterLevel ? activeExamSpec.title : dayData.topicTitle}
            </h2>

            {/* Single-Line Animated Progress Bar + Concise Metadata */}
            <div className="mt-3 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500 transition-[width] duration-500 ease-out"
                  style={{
                    width: `${Math.min(100, Math.max(4, Number(totalCompletionPercent) || 0))}%`,
                  }}
                />
              </div>
              <p className="shrink-0 font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {activeExamSpec.questionCount}Q •{' '}
                {!activeMasterLevel && dayData.day <= 60
                  ? 'NCERT Foundation'
                  : activeExamSpec.examTypeLabel}{' '}
                • {completedDaysCount}/730 ({totalCompletionPercent}%)
              </p>
            </div>

            {/* Collapsible Level Info Accordion (Secondary Rank, Access & Threshold Badges) */}
            <div className="anim-accordion" data-open={showLevelInfo ? 'true' : 'false'}>
              <div className="anim-accordion-inner">
                <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                  <div className="flex flex-wrap items-center gap-2">
                    {isAdmin && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wide text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        ADMIN ALL-ACCESS
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 font-mono-code text-[11px] font-extrabold ${
                        darkMode ? activeRank.darkBadgeClass : activeRank.badgeClass
                      }`}
                    >
                      <Award className="h-3 w-3" />
                      <span>{activeRank.name.toUpperCase()} TIER</span>
                    </span>
                    {!activeMasterLevel && dayData.day <= 60 && (
                      <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[9px] font-extrabold tracking-wide text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                        NCERT FOUNDATION • CLASS 10+ READY
                      </span>
                    )}
                    <span className="rounded-md border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {activeExamSpec.examTypeLabel}
                    </span>
                  </div>
                  <p className="mt-2 font-mono-code text-[11px] text-slate-600 dark:text-slate-400">
                    UNLOCKED: LEVEL {effectiveUnlockedDay} • CLEARED: {completedDaysCount}/730 (
                    {totalCompletionPercent}%) • PASS THRESHOLD: ≥{PASS_THRESHOLD_PERCENT}%
                    {effectiveUnlockedMaster > 0 && ` • MASTER UNLOCKED: ${effectiveUnlockedMaster}/5`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="hidden md:block">
            <LevelNavigatorBar
              dayData={dayData}
              activeMasterLevel={activeMasterLevel}
              activeRank={activeRank}
              effectiveUnlockedDay={effectiveUnlockedDay}
              effectiveUnlockedMaster={effectiveUnlockedMaster}
              userState={userState}
              isAdmin={isAdmin}
              darkMode={darkMode}
              canGoNext={canGoNext}
              onSelectDay={onSelectDay}
              onSelectMasterLevel={onSelectMasterLevel}
            />
          </div>
        </div>

        {/* Horizontal Scrollable 5-Rank Tier Chips */}
        <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto border-t border-slate-100 pt-3 pb-1 dark:border-slate-800">
          {[...RANK_TIERS, MASTER_RANK_META].map((tier) => {
            const isActiveTier = activeRank.id === tier.id;
            const isMasterLocked = tier.id === 'master' && effectiveUnlockedMaster === 0;
            const isTierUnlocked =
              tier.id === 'master'
                ? effectiveUnlockedMaster > 0
                : isAdmin || effectiveUnlockedDay >= tier.minLevel;

            return (
              <button
                key={tier.id}
                type="button"
                disabled={!isTierUnlocked}
                onClick={() => {
                  if (tier.id === 'master') {
                    onSelectMasterLevel?.(effectiveUnlockedMaster || 1);
                  } else {
                    onSelectMasterLevel?.(null);
                    onSelectDay(
                      Math.min(effectiveUnlockedDay, Math.max(tier.minLevel, tier.minLevel))
                    );
                  }
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono-code text-[11px] font-bold transition-all active:scale-[0.98] ${
                  isActiveTier
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                    : isTierUnlocked
                      ? 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/60'
                      : 'cursor-not-allowed border-slate-200/70 bg-slate-100/80 text-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-600'
                }`}
              >
                {isMasterLocked && <Lock className="h-3 w-3" />}
                <span>{tier.name}</span>
                <span className="opacity-75">({tier.levelRangeLabel})</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Founder Broadcast Banner (when active & not dismissed) */}
      {liveAnnouncement?.active &&
        liveAnnouncement.updatedAtIso !== dismissedAnnouncementIso && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-4 py-3 text-xs text-indigo-950 shadow-xs dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-100"
          >
            <div className="min-w-0">
              <span className="mr-2 inline-flex items-center rounded-md bg-indigo-600 px-2 py-0.5 font-mono-code text-[9px] font-bold uppercase text-white">
                LIVE NOTICE
              </span>
              <span className="font-medium leading-relaxed">{liveAnnouncement.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setDismissedAnnouncementIso(liveAnnouncement.updatedAtIso)}
              aria-label="Dismiss announcement"
              className="shrink-0 rounded-lg p-1 text-indigo-600 hover:bg-indigo-100 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

      {/* Dismissible Welcome-to-Next-Level Momentum Strip after clearing previous Level (Desktop lg+) */}
      {!examActive &&
        welcomeCelebration &&
        welcomeCelebration.nextLevel ===
          (activeMasterLevel ? 730 + activeMasterLevel : dayData.day) &&
        (() => {
          const greeting = getLevelCompletionGreeting({
            completedLevel: welcomeCelebration.justClearedLevel,
            nextLevel: activeMasterLevel ? 730 + activeMasterLevel : dayData.day,
            scorePercent: welcomeCelebration.scorePercent,
            isWeeklyBoss: welcomeCelebration.isWeeklyBoss,
            masterLevel: welcomeCelebration.masterLevel,
            streakCount: welcomeCelebration.streakCount,
            nextLevelSubjects:
              effectiveRotationSubjects.map((u) => u.subject).join(' • ') || dayData.subject,
          });
          return (
            <section
              className={`hidden rounded-2xl border p-4 shadow-sm sm:p-5 lg:block ${
                darkMode
                  ? 'border-slate-800 bg-slate-900 text-slate-100'
                  : 'border-slate-200/70 bg-white text-[#0F172A]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-amber-400 dark:bg-[#B45309] dark:text-white">
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#0F172A] px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-amber-300 dark:bg-[#B45309] dark:text-white">
                        {activeMasterLevel
                          ? `Master Level ${activeMasterLevel} Active`
                          : `Level ${dayData.day} • Cadre Briefing Active`}
                      </span>
                      <span className="font-mono-code text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        {greeting.badgeTitle}
                      </span>
                    </div>
                    <p className="font-editorial mt-1 text-sm font-bold">{greeting.headline}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      {greeting.message}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {greeting.nextLevelHook}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss welcome banner"
                  onClick={() => {
                    clearJustClearedCelebration();
                    setWelcomeCelebration(null);
                  }}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </section>
          );
        })()}

      {/* Single Unified Assessment Gate Card (Daily 30Q / 10-Level Recap / 50-Level Recap / 250Q Tier Mock / Master 1-5) */}
      <div id="daily-quiz-gate" ref={quizGateRef} className="scroll-mt-4">
      <QuizGateSection
        key={activeMasterLevel ? `master-${activeMasterLevel}` : `quiz-day-${dayData.day}`}
        dayNumber={dayData.day}
        masterLevel={activeMasterLevel}
        uid={uid}
        aspirantRollId={aspirantRollId}
        studentName={studentName}
        studentPhotoUrl={studentPhotoUrl}
        attemptsCount={progress.attempts}
        questions={dayData.quizQuestions}
        rotationSubjects={effectiveRotationSubjects}
        unlockedUpToDay={userState.unlockedUpToDay}
        unlockedMasterLevel={userState.unlockedMasterLevel}
        bestScorePercent={progress.bestScorePercent}
        alreadyCompleted={progress.completed}
        onQuizEvaluated={onQuizEvaluated}
        onMasterEvaluated={onMasterEvaluated}
        onAdvanceToDay={onSelectDay}
        onProceedToNextLevel={(nextLevel) => {
          if (nextLevel > 730 && activeMasterLevel && onProceedToNextMasterLevel) {
            onProceedToNextMasterLevel(nextLevel - 730);
          } else if (onProceedToNextLevel) {
            onProceedToNextLevel(nextLevel);
          } else {
            onSelectDay(nextLevel);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onExamOpenChange={handleExamOpenChange}
        streakCount={userState.studyStreakDays}
        darkMode={darkMode}
      />
      </div>

      {activeMasterOverride && !examActive && (
        <section className="overflow-hidden rounded-xl border border-[#B45309]/40 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700">
            <p className="font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-[#B45309]">Live Master Topic Override</p>
            <h2 className="mt-0.5 text-sm font-bold text-[#0F172A] dark:text-white">{activeMasterOverride.topicTitle}</h2>
            {(activeMasterOverride.bookTitle || activeMasterOverride.bookAuthor || activeMasterOverride.bookChapter) && (
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {[activeMasterOverride.bookTitle, activeMasterOverride.bookAuthor, activeMasterOverride.bookChapter].filter(Boolean).join(' · ')}
                {sanitizeHttpsUrl(activeMasterOverride.bookUrl) && <> · <a href={sanitizeHttpsUrl(activeMasterOverride.bookUrl) ?? undefined} target="_blank" rel="noopener noreferrer" className="font-bold text-[#B45309] underline">Reference</a></>}
              </p>
            )}
          </div>
          {(activeMasterOverride.videoUrl || activeMasterOverride.videoId) && (
            <div className="px-4 py-3">
              {(() => {
                const masterWatchHref = resolveDirectYouTubeWatchUrl(
                  activeMasterOverride.videoUrl,
                  activeMasterOverride.videoId,
                );
                return masterWatchHref ? (
                  <a
                    href={masterWatchHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#1E293B] dark:bg-[#B45309] dark:hover:bg-amber-700"
                  >
                    <Youtube className="h-4 w-4 text-amber-300 dark:text-white" />
                    <span>
                      Watch Concept Video{activeMasterOverride.videoTitle ? ` · ${activeMasterOverride.videoTitle}` : ''}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null;
              })()}
            </div>
          )}
        </section>
      )}

      {!activeMasterLevel && (
      <div className={examActive ? 'hidden' : showMobileDeepTools ? 'space-y-5' : 'hidden space-y-5 lg:block'}>
      {/* 3-Subject Weekly Rotation Administrative Briefing Cards */}
      {effectiveRotationSubjects.length > 0 && (() => {
        const isSubjectUnitComplete = (unit: RotationSubjectUnit) => {
          const unitKey = `${dayData.day}-${unit.subject}`;
          const isUnitRead = Boolean(readUnits[unitKey]);
          const allSubheadingsChecked =
            unit.subheadings.length > 0 &&
            unit.subheadings.every((_, sIdx) =>
              Boolean(checkedSubheadings[`${dayData.day}-${unit.subject}-${sIdx}`]),
            );
          return isUnitRead || allSubheadingsChecked;
        };

        const completedSubjectsCount = effectiveRotationSubjects.filter(isSubjectUnitComplete).length;
        const totalSubjectsCount = effectiveRotationSubjects.length;
        const allSubjectsComplete =
          totalSubjectsCount > 0 && completedSubjectsCount === totalSubjectsCount;

        return (
        <section
          className={`rounded-2xl border p-4 sm:p-6 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/90 bg-white shadow-xs'
          }`}
        >
          <div className="mb-5 flex flex-col gap-3 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-slate-200 bg-slate-100/80 px-3 py-0.5 font-mono-code text-[11px] font-medium tracking-wide text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  CYCLE {String(dayData.weekNumber).padStart(2, '0')} ·{' '}
                  {dayData.day === 180 || dayData.day === 420 || dayData.day === 570 || dayData.day === 730
                    ? 'TIER GRADUATION (250Q Mock)'
                    : dayData.day % 50 === 0
                      ? '50-LEVEL RECAP (100Q)'
                      : dayData.day % 10 === 0
                        ? '10-LEVEL RECAP (50Q)'
                        : dayData.day % 2 === 1
                          ? 'ODD LEVEL (Group A)'
                          : 'EVEN LEVEL (Group B)'}
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-100/80 px-3 py-0.5 font-mono-code text-[11px] font-medium tracking-wide text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  LEVEL {dayData.day} BRIEFING CAP: {dayData.totalDailyPages} PAGES
                </span>
              </div>
              <h3 className="font-editorial mt-2.5 text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
                Level {dayData.day} Administrative Reading Briefs (3 Subjects × 5–7 Pages Each)
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:flex-col sm:items-end">
              <span className="font-mono-code text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
                {activeRank.shortLabel} TIER · GRADUATION MOCK: LEVEL {activeRank.graduationLevel} (250Q)
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono-code text-[11px] font-semibold transition-colors ${
                  allSubjectsComplete
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {allSubjectsComplete && <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />}
                <span>
                  {completedSubjectsCount} / {totalSubjectsCount} Completed
                </span>
              </span>
            </div>
          </div>

          <div>
            {effectiveRotationSubjects.map((unit, idx) => {
              const unitKey = `${dayData.day}-${unit.subject}`;
              const isExpanded = expandedUnitKey === unitKey;
              const isLastUnit = idx === effectiveRotationSubjects.length - 1;
              const readerMode: AcademyReadingTab = unitReaderModes[unitKey] ?? 'detailed-notes';
              const isUnitRead = Boolean(readUnits[unitKey]);
              const isUnitComplete = isSubjectUnitComplete(unit);
              const prevUnitComplete =
                idx > 0 ? isSubjectUnitComplete(effectiveRotationSubjects[idx - 1]) : false;
              const nextUnit = !isLastUnit ? effectiveRotationSubjects[idx + 1] : null;

              const toggleExpanded = () => {
                setExpandedUnitKey((prev) => {
                  const next = prev === unitKey ? null : unitKey;
                  if (next) {
                    appHistory?.openPanel(`unit:${next}`, () => setExpandedUnitKey(null));
                  } else if (prev) {
                    appHistory?.closePanel(`unit:${prev}`);
                  }
                  return next;
                });
              };

              const markUnitComplete = (value: boolean) => {
                setReadUnits((prev) => ({
                  ...prev,
                  [unitKey]: value,
                }));
                if (value) {
                  setSpacedRevisions((prev) =>
                    recordSubjectRevisionCompletion(prev, dayData.day, unit),
                  );
                  recordStudyActivity(uid || aspirantRollId, 'reading');
                } else {
                  setSpacedRevisions((prev) =>
                    removeSubjectRevisionRecord(prev, dayData.day, unit.subject),
                  );
                }
                onSubjectRevisionSynced?.(
                  dayData.day,
                  `${dayData.day}_${unit.unitId}`,
                  value,
                  false,
                );
              };

              const unitWatchHref = resolveDirectYouTubeWatchUrl(
                unit.youtubeUrl,
                unit.youtubeVideoId,
                unit.startSeconds,
              );
              const videoViewedKey = `${dayData.day}-${unit.unitId}`;
              const wasViewed = Boolean(viewedVideos[videoViewedKey]);

              return (
                <div key={unit.subject} className="flex items-stretch gap-3 sm:gap-4">
                  {/* Left Timeline Rail + Status Node */}
                  <div className="flex w-9 shrink-0 flex-col items-center">
                    <div
                      className={`h-5 w-0.5 transition-colors sm:h-6 ${
                        idx === 0
                          ? 'bg-transparent'
                          : prevUnitComplete
                            ? 'bg-emerald-500/70'
                            : 'bg-slate-200/90 dark:bg-slate-700'
                      }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 font-mono-code text-xs font-extrabold shadow-xs transition-all ${
                        isUnitComplete
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : isExpanded
                            ? 'border-slate-900 bg-slate-900 text-white dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-300'
                            : 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      {isUnitComplete ? <Check className="h-4 w-4" /> : `0${idx + 1}`}
                    </span>
                    <div
                      className={`w-0.5 flex-1 transition-colors ${
                        isLastUnit
                          ? 'bg-transparent'
                          : isUnitComplete
                            ? 'bg-emerald-500/70'
                            : 'bg-slate-200/90 dark:bg-slate-700'
                      }`}
                    />
                  </div>

                  {/* Timeline Accordion Card */}
                  <div
                    className={`min-w-0 flex-1 overflow-hidden rounded-2xl border transition-all ${
                      !isLastUnit ? 'mb-3.5' : ''
                    } ${
                      isExpanded
                        ? darkMode
                          ? 'border-indigo-500/40 bg-slate-900 shadow-md'
                          : 'border-indigo-200 bg-white shadow-md'
                        : isUnitComplete
                          ? darkMode
                            ? 'border-emerald-800/70 bg-emerald-950/20 hover:border-emerald-700 hover:shadow-sm'
                            : 'border-emerald-200 bg-emerald-50/20 hover:border-emerald-300 hover:shadow-sm'
                          : darkMode
                            ? 'border-slate-800 bg-slate-900 hover:border-slate-700 hover:shadow-sm'
                            : 'border-slate-200/80 bg-white hover:border-indigo-200 hover:shadow-sm'
                    }`}
                  >
                    {/* Collapsed / Clickable Summary Trigger */}
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={toggleExpanded}
                      className={`group w-full p-4 text-left transition-colors sm:p-5 ${
                        isUnitComplete && !isExpanded
                          ? darkMode
                            ? 'bg-emerald-950/20 hover:bg-emerald-950/35'
                            : 'bg-emerald-50/20 hover:bg-emerald-50/40'
                          : darkMode
                            ? 'bg-slate-900 hover:bg-slate-900/80'
                            : 'bg-white hover:bg-slate-50/70'
                      }`}
                    >
                      {/* Top Metadata Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${getSubjectPillClasses(
                              unit.subject,
                            )}`}
                          >
                            0{idx + 1} · {unit.subject}
                          </span>
                          <span className="font-mono-code text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {unit.gsPaper}
                          </span>
                          {unit.unitId === dayData.anchorUnitId && (
                            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                              Lead Focus
                            </span>
                          )}
                        </div>

                        <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
                          {unit.pageRange} · {unit.pageCount}P · {unit.minutesAllocated}m
                        </span>
                      </div>

                      {/* Bottom Row: Bold Title + Refined Show Details Button */}
                      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="font-editorial min-w-0 flex-1 break-words text-[15px] font-semibold leading-snug text-slate-900 sm:text-[17px] dark:text-white">
                          {unit.topicFocus}
                        </p>
                        <span
                          className={`inline-flex min-h-[42px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors sm:w-auto sm:text-sm ${
                            isExpanded
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 group-hover:border-indigo-600 group-hover:bg-indigo-600 group-hover:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <span>{isExpanded ? 'Hide Details' : 'Show Details'}</span>
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                      </div>
                    </button>

                    {/* Expandable Details Drawer */}
                    <div
                      className="anim-accordion"
                      data-open={isExpanded ? 'true' : 'false'}
                      aria-hidden={!isExpanded}
                    >
                      <div className="anim-accordion-inner">
                        <div className="border-t border-slate-200/80 dark:border-slate-800">
                        {/* Single-Row Deduplicated Toolbar: Left 3-Tier Switcher | Right Video + Download + Save */}
                        <div className="space-y-2.5 bg-slate-50/60 px-3.5 py-3 sm:px-5 dark:bg-slate-900/90">
                          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                            {/* Left: Segmented 3-Tier Pill Toggle + Full Screen Expand */}
                            <div className="flex flex-wrap items-center gap-2">
                              <div
                                className={`inline-flex w-full flex-wrap items-center gap-1 rounded-xl border p-1 sm:w-auto ${
                                  darkMode
                                    ? 'border-slate-700 bg-slate-800'
                                    : 'border-slate-200 bg-white'
                                }`}
                                role="tablist"
                                aria-label={`${unit.subject} reader mode`}
                              >
                                {(
                                  [
                                    { id: 'full-textbook', label: 'Full Textbook', icon: BookOpen },
                                    { id: 'detailed-notes', label: 'Detailed Notes', icon: FileText },
                                    { id: 'short-notes', label: 'Short Notes', icon: Zap },
                                  ] as const
                                ).map((tab) => {
                                  const TabIcon = tab.icon;
                                  const active =
                                    tab.id !== 'full-textbook' && readerMode === tab.id;
                                  return (
                                    <button
                                      key={tab.id}
                                      type="button"
                                      role="tab"
                                      aria-selected={active}
                                      onClick={() => {
                                        if (tab.id === 'full-textbook') {
                                          openFocusReader({ unitIndex: idx, mode: 'full-textbook' });
                                          return;
                                        }
                                        setUnitReaderModes((prev) => ({
                                          ...prev,
                                          [unitKey]: tab.id,
                                        }));
                                      }}
                                      className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:flex-none ${
                                        active
                                          ? 'bg-indigo-600 text-white shadow-xs'
                                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700'
                                      }`}
                                    >
                                      <TabIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                                      <span>{tab.label}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              <button
                                type="button"
                                onClick={() => openFocusReader({ unitIndex: idx, mode: readerMode })}
                                title="Open in full-screen reader"
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              >
                                <Maximize2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                                <span>Full Screen</span>
                              </button>
                            </div>

                            {/* Right: Ask AI Mentor, Watch Video, Download Notes (.txt), Save Bookmark */}
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openUnitMentor(unit)}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 active:scale-[0.98] dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                              >
                                <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                                <span>Ask AI Mentor</span>
                              </button>

                              {unitWatchHref ? (
                                <a
                                  href={unitWatchHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() =>
                                    setViewedVideos((prev) => ({
                                      ...prev,
                                      [videoViewedKey]: true,
                                    }))
                                  }
                                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                                    wasViewed
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                  }`}
                                >
                                  <Youtube className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                                  <span>Watch Video</span>
                                  {wasViewed && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />}
                                  <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" strokeWidth={1.75} />
                                </a>
                              ) : (
                                <span className="inline-flex min-h-[38px] cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                                  <Youtube className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  <span>Video Unavailable</span>
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => void downloadUnitNotes(dayData.day, unit, readerMode)}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                <Download className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                                <span>Download Notes</span>
                              </button>

                              <button
                                type="button"
                                data-bt={bookmarkTick}
                                onClick={() => {
                                  toggleBookmark(bookmarkScope, {
                                    id: `unit_${dayData.day}_${unit.unitId}`,
                                    kind: 'reading',
                                    title: unit.topicFocus,
                                    subtitle: `Level ${dayData.day} · ${unit.subject} (${unit.gsPaper})`,
                                    detail: unit.shortNotes.plainEnglishSummary,
                                    levelNumber: dayData.day,
                                    tag: unit.subject,
                                  });
                                  setBookmarkTick((t) => t + 1);
                                }}
                                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${
                                  isBookmarked(bookmarkScope, `unit_${dayData.day}_${unit.unitId}`)
                                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                }`}
                              >
                                <Bookmark className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                                <span>
                                  {isBookmarked(bookmarkScope, `unit_${dayData.day}_${unit.unitId}`)
                                    ? 'Saved'
                                    : 'Save'}
                                </span>
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                              <span>Deep 3-Tier Verified</span>
                            </span>
                            <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              {unit.chapterProgressNote}
                              {unit.tier ? ` · ${unit.tier} Tier` : ''}
                            </span>
                          </div>
                        </div>

                        {/* Reader Body */}
                        <div className="bg-white p-3.5 sm:p-5 dark:bg-slate-900">
                          <AcademyThreeTierView
                            dayNumber={dayData.day}
                            unit={unit}
                            activeTab={readerMode}
                            darkMode={darkMode}
                            checkedBullets={checkedRevisionBullets}
                            onToggleBullet={(bKey) =>
                              setCheckedRevisionBullets((prev) => ({
                                ...prev,
                                [bKey]: !prev[bKey],
                              }))
                            }
                            checkedSubheadings={checkedSubheadings}
                            onToggleSubheading={(sKey) =>
                              setCheckedSubheadings((prev) => ({
                                ...prev,
                                [sKey]: !prev[sKey],
                              }))
                            }
                            sectionIdPrefix={`ws-${idx}`}
                            onAskMentor={(sectionTitle) => openUnitMentor(unit, sectionTitle)}
                          />
                        </div>

                        {/* Interactive Quick Exam Check (Prelims Statement MCQs + Mains Self-Evaluation) */}
                        <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4">
                          <SubjectQuickExamCheck
                            dayNumber={dayData.day}
                            unit={unit}
                            aspirantRollId={aspirantRollId}
                            darkMode={darkMode}
                          />
                        </div>

                        {/* Bottom Bar: Video Meta + Mark Complete / Next Subject Shortcut */}
                        <div className="flex flex-col gap-2.5 border-t border-slate-200 bg-white px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 dark:border-slate-800 dark:bg-slate-900">
                          <p className="font-mono-code text-[10px] font-medium text-slate-500 dark:text-slate-400">
                            {unit.youtubeChannel} · {formatVideoTime(unit.startSeconds)}–
                            {formatVideoTime(unit.endSeconds)}
                          </p>

                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <button
                              type="button"
                              onClick={() => markUnitComplete(!isUnitRead)}
                              className={`inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:w-auto ${
                                isUnitComplete
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                              }`}
                            >
                              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                              <span>{isUnitComplete ? 'Completed' : 'Mark Subject Complete'}</span>
                            </button>

                            {nextUnit ? (
                              <button
                                type="button"
                                onClick={() => {
                                  markUnitComplete(true);
                                  setExpandedUnitKey(`${dayData.day}-${nextUnit.subject}`);
                                }}
                                className="btn-luxury btn-gold-sweep btn-icon-nudge inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 sm:w-auto"
                              >
                                <span>Mark Complete &amp; Next: {nextUnit.subject}</span>
                                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  markUnitComplete(true);
                                  setExpandedUnitKey(null);
                                }}
                                className="btn-luxury btn-gold-sweep inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 sm:w-auto"
                              >
                                <Check className="h-3.5 w-3.5 shrink-0" />
                                <span>Mark Complete &amp; Done</span>
                              </button>
                            )}
                          </div>
                        </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        );
      })()}

      {/* World Bank Live India Economy Macro Card on Economy Study Days or Group B Rotation */}
      {(dayData.subject.toLowerCase().includes('econom') ||
        dayData.topicTitle.toLowerCase().includes('budget') ||
        dayData.topicTitle.toLowerCase().includes('gdp') ||
        dayData.rotationGroup === 'Group B (Tue/Thu/Sat)') && (
        <IndiaMacroWidget darkMode={darkMode} />
      )}

      {/* 2-Column Study Grid on Desktop (lg:grid-cols-2), Stacked Clean Cards on Mobile */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* SLOT 01: Policy Brief */}
        <article
          className={`flex flex-col justify-between space-y-4 rounded-2xl border p-4 shadow-xs transition-all sm:p-5 lg:p-6 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
          }`}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-mono-code text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Newspaper className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                <span>SLOT 01 · 45 MIN</span>
              </span>
              <button
                type="button"
                onClick={() => onToggleSlot(dayData.day, 'slot1')}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition active:scale-[0.98] ${
                  progress.slotChecks.slot1
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{progress.slotChecks.slot1 ? 'Done' : 'Mark Done'}</span>
              </button>
            </div>

            <div>
              <h3 className="font-editorial text-lg font-bold leading-snug text-[#0F172A] dark:text-white sm:text-xl">
                {dayData.slots.editorial45m.headline}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {dayData.slots.editorial45m.brief}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/60 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-700/60 dark:bg-slate-800/50 dark:text-slate-200">
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                PIB / PRS Policy Synthesis
              </p>
              <p className="mt-1">{dayData.slots.editorial45m.pibPrsNote}</p>
            </div>

            <div>
              <h4 className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                3 Mains-Ready Takeaways
              </h4>
              <ul className="mt-2.5 space-y-2.5">
                {dayData.slots.editorial45m.mainsTakeaways.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-mono-code text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {idx + 1}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>

        {/* SLOT 02: Static Text & Micro-Note */}
        <article
          className={`flex flex-col justify-between space-y-4 rounded-2xl border p-4 shadow-xs transition-all sm:p-5 lg:p-6 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
          }`}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-mono-code text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <BookOpen className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                <span>SLOT 02 · 90 MIN</span>
              </span>
              <button
                type="button"
                onClick={() => onToggleSlot(dayData.day, 'slot2')}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition active:scale-[0.98] ${
                  progress.slotChecks.slot2
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{progress.slotChecks.slot2 ? 'Done' : 'Mark Done'}</span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200/60 bg-slate-50 p-3.5 dark:border-slate-700/60 dark:bg-slate-800/50">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-lg font-bold leading-snug text-[#0F172A] dark:text-white sm:text-xl">
                    {effectiveAnchorUnit?.freeBookChapter || dayData.slots.staticBook90m.bookTitle}
                  </p>
                  <p className="mt-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                    Target:{' '}
                    {effectiveAnchorUnit?.chapterProgressNote ||
                      dayData.slots.staticBook90m.chapterAndPages}
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const anchorIdx = Math.max(
                        0,
                        effectiveRotationSubjects.findIndex((u) => u.unitId === dayData.anchorUnitId)
                      );
                      openFocusReader({ unitIndex: anchorIdx, mode: 'textbook' });
                    }}
                    className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.98] sm:w-auto"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span>Open Free Book Source</span>
                  </button>
                  {dayData.slots.staticBook90m.researchPaperLinkId && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenResearchPaper(dayData.slots.staticBook90m.researchPaperLinkId!)
                      }
                      className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 active:scale-[0.98] dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 sm:w-auto"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span>Open Policy Digest</span>
                    </button>
                  )}
                </div>
              </div>

              <ul className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-3 dark:border-slate-700/60">
                {dayData.slots.staticBook90m.keyConcepts.map((concept, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                  >
                    <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" strokeWidth={1.75} />
                    <span>{concept}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Built-in 1-Page Micro-Note Editor */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`micronote-${dayData.day}`}
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  <FileText className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                  <span>1-Page Micro-Note Editor (Auto-Saved)</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono-code text-xs text-slate-500 dark:text-slate-400">
                    {noteWordCount} words
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void handleDownloadMicroNote();
                    }}
                    className="btn-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Download</span>
                  </button>
                </div>
              </div>
              <textarea
                id={`micronote-${dayData.day}`}
                value={microNote}
                onChange={(e) => onUpdateMicroNote(dayData.day, e.target.value, dayData.subject)}
                rows={7}
                placeholder={`Write your Level ${dayData.day} crisp 1-page micro-notes here (Articles, definitions, Prelims exceptions, flowcharts)... Saved automatically in your browser!`}
                className={`mt-2 w-full rounded-xl border p-3.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/30 ${
                  darkMode
                    ? 'border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500'
                    : 'border-slate-200 bg-slate-50/70 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>
          </div>
        </article>

        {/* SLOT 03: Visual Lecture & Atlas Drill */}
        <article
          className={`space-y-4 rounded-2xl border p-4 shadow-xs sm:p-5 lg:col-span-2 lg:p-6 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-2.5 py-1 font-mono-code text-[11px] font-bold text-white dark:bg-slate-800">
              <Youtube className="h-3.5 w-3.5 text-amber-400" />
              SLOT 03 • 30 MIN • LECTURE &amp; ATLAS DRILL
            </span>
            <button
              type="button"
              onClick={() => onToggleSlot(dayData.day, 'slot3')}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                progress.slotChecks.slot3
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{progress.slotChecks.slot3 ? 'Completed' : 'Mark Done'}</span>
            </button>
          </div>

          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-950 p-4 text-white dark:border-slate-700">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                  {effectiveAnchorUnit?.youtubeChannel || dayData.slots.visualVideoAndMap30m.channel}
                </span>
                <h3 className="mt-1 text-base font-bold leading-snug">
                  {effectiveAnchorUnit?.youtubeTitle || dayData.slots.visualVideoAndMap30m.youtubeTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {dayData.slots.visualVideoAndMap30m.whyVisual}
                </p>
              </div>
              <PlayCircle className="h-10 w-10 shrink-0 text-rose-500" />
            </div>

            {/* Timestamped Concept Checkpoints */}
            <div className="mt-3.5 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Timestamped Concept Checkpoints
              </p>
              {dayData.slots.visualVideoAndMap30m.checkpoints.map((cp, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 rounded-lg bg-slate-900/90 px-3 py-1.5 text-xs"
                >
                  <span className="font-mono-code rounded bg-rose-500/20 px-1.5 py-0.5 font-semibold text-rose-300">
                    {cp.time}
                  </span>
                  <span className="text-slate-200">{cp.label}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {slot3YoutubeHref && (
                <a
                  href={slot3YoutubeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (!progress.slotChecks.slot3) {
                      onToggleSlot(dayData.day, 'slot3');
                    }
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 sm:w-auto"
                >
                  <Youtube className="h-4 w-4 shrink-0" />
                  <span>Watch Concept Video</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              )}
            </div>
          </div>

          {/* Interactive Visual Map Task */}
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Interactive Visual Map Drill
                </p>
                <p className="mt-1 text-sm font-medium">{dayData.slots.visualVideoAndMap30m.mapTask}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenMapLayer(
                    dayData.slots.visualVideoAndMap30m.mapLayer,
                    dayData.slots.visualVideoAndMap30m.mapTask
                  )
                }
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Compass className="h-4 w-4" />
                <span>Open Visual Maps Studio</span>
              </button>
            </div>
          </div>
        </article>
      </div>
      </div>
      )}

      {activeMasterLevel && !examActive && (
        <section
          className={`rounded-2xl border border-l-4 border-l-indigo-600 p-5 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white shadow-sm'
          }`}
        >
          <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            MASTER RANK PROGRESSION • 5 APEX FULL-SYLLABUS TIERS
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {[1, 2, 3, 4, 5].map((m) => {
              const unlocked = m <= effectiveUnlockedMaster;
              const isCurrent = m === activeMasterLevel;
              const mProg = userState.masterProgress[m];
              const complexityNames = [
                'Moderate / Conceptual',
                'Analytical Reasoning',
                'Multi-Statement Pattern',
                'Cross-Subject High Difficulty',
                'Apex IAS Ranker',
              ];
              return (
                <button
                  key={m}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectMasterLevel?.(m)}
                  className={`rounded-xl border p-3 text-left transition ${
                    isCurrent
                      ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/15'
                      : unlocked
                        ? 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-950'
                        : 'cursor-not-allowed border-slate-200 bg-slate-100/70 opacity-60 dark:border-slate-800 dark:bg-slate-950/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono-code text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                    <span>MASTER {m}</span>
                    {mProg?.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : !unlocked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white">
                    {complexityNames[m - 1]}
                  </p>
                  {mProg?.completed && (
                    <p className="mt-1 font-mono-code text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Best: {mProg.bestScorePercent}%
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <WeaknessRepairQueue
        darkMode={darkMode}
        uid={uid}
        onOpenFlashcards={() => {
          setShowFlashcards(true);
          appHistory?.openModal('flashcards', () => setShowFlashcards(false));
        }}
      />
      </div>

      {/* Thumb-Friendly Sticky Mobile Level Switcher Dock (above Bottom Nav) */}
      {!examActive && (
        <div
          className={`md:hidden sticky bottom-[76px] z-20 rounded-2xl border p-2 shadow-lg backdrop-blur-md ${
            darkMode
              ? 'border-slate-800/80 bg-slate-900/95'
              : 'border-slate-200/80 bg-white/95'
          }`}
        >
          <LevelNavigatorBar
            dayData={dayData}
            activeMasterLevel={activeMasterLevel}
            activeRank={activeRank}
            effectiveUnlockedDay={effectiveUnlockedDay}
            effectiveUnlockedMaster={effectiveUnlockedMaster}
            userState={userState}
            isAdmin={isAdmin}
            darkMode={darkMode}
            canGoNext={canGoNext}
            onSelectDay={onSelectDay}
            onSelectMasterLevel={onSelectMasterLevel}
            dropUp
          />
        </div>
      )}

      {showFlashcards && (
        <Suspense fallback={null}>
          <FlashcardsReviewModal
            open={showFlashcards}
            levelNumber={dayData.day}
            units={effectiveRotationSubjects}
            uid={uid}
            aspirantRollId={aspirantRollId}
            onClose={() => {
              setShowFlashcards(false);
              appHistory?.closeModal('flashcards');
            }}
          />
        </Suspense>
      )}

      {focusReader && effectiveRotationSubjects.length > 0 && (
        <Suspense fallback={null}>
        <SubjectFocusReaderModal
          open={Boolean(focusReader)}
          dayNumber={dayData.day}
          rankLabel={activeRank.shortLabel}
          units={effectiveRotationSubjects}
          initialUnitIndex={focusReader.unitIndex}
          initialMode={focusReader.mode}
          darkMode={darkMode}
          uid={uid}
          readUnits={readUnits}
          onToggleReadUnit={(uKey) => {
            const nextValue = !readUnits[uKey];
            setReadUnits((prev) => ({
              ...prev,
              [uKey]: nextValue,
            }));
            const matchedUnit = effectiveRotationSubjects.find(
              (u) => `${dayData.day}-${u.subject}` === uKey,
            );
            if (matchedUnit) {
              if (nextValue) {
                setSpacedRevisions((prev) =>
                  recordSubjectRevisionCompletion(prev, dayData.day, matchedUnit),
                );
                recordStudyActivity(uid || aspirantRollId, 'reading');
              } else {
                setSpacedRevisions((prev) =>
                  removeSubjectRevisionRecord(prev, dayData.day, matchedUnit.subject),
                );
              }
              onSubjectRevisionSynced?.(
                dayData.day,
                `${dayData.day}_${matchedUnit.unitId}`,
                nextValue,
                false,
              );
            }
          }}
          checkedBullets={checkedRevisionBullets}
          onToggleBullet={(bKey) =>
            setCheckedRevisionBullets((prev) => ({
              ...prev,
              [bKey]: !prev[bKey],
            }))
          }
          checkedSubheadings={checkedSubheadings}
          onToggleSubheading={(sKey) =>
            setCheckedSubheadings((prev) => ({
              ...prev,
              [sKey]: !prev[sKey],
            }))
          }
          onDownloadNotes={(lvl, u, tab) => {
            void downloadUnitNotes(lvl, u, tab);
          }}
          onClose={() => {
            setFocusReader(null);
            saveReaderDraft(uid, null);
            appHistory?.closeModal('focus_reader');
          }}
          isSchoolFoundationMode={isSchoolFoundationMode}
          academicStage={academicStage}
          isAdmin={isAdmin}
          levelId={`day-${dayData.day}`}
          onEditTopicOverride={onEditTopicOverride}
        />
        </Suspense>
      )}

      {mentorTarget && (
        <Suspense fallback={null}>
          <SocraticDoubtTutor
            dayNumber={dayData.day}
            unit={mentorTarget.unit}
            isSchoolFoundationMode={isSchoolFoundationMode}
            academicStage={academicStage}
            initialSectionFocus={mentorTarget.sectionTitle ?? null}
            darkMode={darkMode}
            uid={uid}
            onClose={() => {
              setMentorTarget(null);
              appHistory?.closeModal('unit_mentor');
            }}
          />
        </Suspense>
      )}

      {downloadToast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-4 right-4 z-[9998] inline-flex items-center gap-2 rounded-xl border border-emerald-400 bg-[#0F172A] px-4 py-2.5 font-mono-code text-xs font-bold text-emerald-300 shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="max-w-[calc(100vw-5rem)] truncate">{downloadToast}</span>
        </div>
      )}
    </div>
  );
}
