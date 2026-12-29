import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Award,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Info,
  Maximize2,
  MinusCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { getWeeklyRotationForDay } from '../data/weeklyRotationEngine';
import { getDayCurriculum } from '../data/curriculum730';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { MalpracticeLogEntry, QuizQuestion } from '../types/curriculum';
import { recordIncorrectMcq } from '../services/mistakeVaultService';
import {
  getLevelCompletionGreeting,
  saveJustClearedCelebration,
} from '../utils/levelGreetings';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from '../utils/security';
import { getPartnerScoreBanner } from '../utils/specialMode';

export function enterBrowserFullscreen(): void {
  if (typeof document !== 'undefined' && !document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
}

export function exitBrowserFullscreen(): void {
  if (typeof document !== 'undefined' && document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  }
}

export interface ProctoringTelemetry {
  warningCount: number;
  malpracticeLogs: MalpracticeLogEntry[];
  terminatedByMalpractice: boolean;
}

export interface CbtSubjectScore {
  subject: string;
  correct: number;
  wrong?: number;
  unattempted?: number;
  total: number;
  netMarks?: number;
}

export interface CbtScorecardData {
  passed: boolean;
  terminatedByMalpractice?: boolean;
  warningCount?: number;
  malpracticeLogs?: MalpracticeLogEntry[];
  scoreDisplay: string;
  scoreNumerator: number;
  scoreDenominator: number;
  scorePercent?: number;
  passingScoreDisplay: string;
  attemptedDateLabel: string;
  timeTakenSec: number;
  subjectScores: CbtSubjectScore[];
  weakConcepts?: string[];
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
}

interface FullScreenCbtExamProps {
  examTitle: string;
  infoTooltip: string;
  aspirantRollId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  attemptNumber: number;
  questions: QuizQuestion[];
  subjectTabs: string[];
  allTabLabel: string;
  secondsLeft: number;
  answers: Record<number, number>;
  markedForReview: Record<number, boolean>;
  scorecard: CbtScorecardData | null;
  dayNumber: number;
  canProceedNextDay: boolean;
  isMegaExam?: boolean;
  masterLevel?: number | null;
  rankBadgeLabel?: string;
  examTypeLabel?: string;
  streakCount?: number;
  darkMode: boolean;
  onSelectAnswer: (questionIndex: number, optionIndex: number) => void;
  onToggleReview: (questionIndex: number) => void;
  onSubmitExam: (proctoring?: ProctoringTelemetry) => void;
  onRetakeExam: () => void;
  onBackToWorkspace: () => void;
  onAdvanceToNextDay: () => void;
  onProceedToNextLevel?: (nextLevel: number) => void;
  initialQuestionIndex?: number;
  initialSubjectTab?: string;
  initialVisitedQuestions?: Record<number, boolean>;
  restoredNotice?: string | null;
  onNavigationStateChange?: (state: {
    currentIdx: number;
    activeSubjectTab: string;
    visitedQuestions: Record<number, boolean>;
  }) => void;
}

function formatExamClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatModalDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}min ${secs}sec`;
}

export function FullScreenCbtExam({
  examTitle,
  infoTooltip,
  aspirantRollId,
  studentName,
  studentPhotoUrl,
  attemptNumber,
  questions,
  subjectTabs,
  allTabLabel,
  secondsLeft,
  answers,
  markedForReview,
  scorecard,
  dayNumber,
  canProceedNextDay,
  isMegaExam = false,
  masterLevel = null,
  rankBadgeLabel,
  examTypeLabel,
  streakCount = 1,
  darkMode,
  onSelectAnswer,
  onToggleReview,
  onSubmitExam,
  onRetakeExam,
  onBackToWorkspace,
  onAdvanceToNextDay,
  onProceedToNextLevel,
  initialQuestionIndex = 0,
  initialSubjectTab = 'ALL',
  initialVisitedQuestions,
  restoredNotice = null,
  onNavigationStateChange,
}: FullScreenCbtExamProps) {
  const [currentIdx, setCurrentIdx] = useState(() =>
    Math.max(0, Math.min(Math.max(0, questions.length - 1), initialQuestionIndex)),
  );
  const [activeSubjectTab, setActiveSubjectTab] = useState<'ALL' | string>(
    initialSubjectTab || 'ALL',
  );
  const [visitedQuestions, setVisitedQuestions] = useState<Record<number, boolean>>(
    () => initialVisitedQuestions ?? { 0: true },
  );
  const partnerActive = useSpecialPartnerMode();
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const safeStudentPhotoUrl =
    sanitizeAssetUrl(studentPhotoUrl) ?? sanitizeHttpsUrl(studentPhotoUrl);
  const showStudentPhoto = Boolean(safeStudentPhotoUrl) && failedPhotoUrl !== safeStudentPhotoUrl;
  const [showInfoTooltip, setShowInfoTooltip] = useState(false);
  const [showScorecardModal, setShowScorecardModal] = useState(false);

  // Proctoring & Anti-Cheating State
  const [warningCount, setWarningCount] = useState(0);
  const [malpracticeLogs, setMalpracticeLogs] = useState<MalpracticeLogEntry[]>([]);
  const [blockingViolation, setBlockingViolation] = useState<{
    count: number;
    type: string;
    message: string;
  } | null>(null);

  const warningCountRef = useRef(0);
  const malpracticeLogsRef = useRef<MalpracticeLogEntry[]>([]);
  const scorecardRef = useRef(scorecard);
  scorecardRef.current = scorecard;
  const capturedScorecardRef = useRef<CbtScorecardData | null>(null);
  const terminatedRef = useRef(false);
  const isSubmittedRef = useRef(false);
  const lastStrikeAtRef = useRef<Record<string, number>>({});
  const onSubmitExamRef = useRef(onSubmitExam);
  onSubmitExamRef.current = onSubmitExam;
  const onNavigationStateChangeRef = useRef(onNavigationStateChange);
  onNavigationStateChangeRef.current = onNavigationStateChange;

  useEffect(() => {
    if (!scorecard) {
      capturedScorecardRef.current = null;
      return;
    }
    if (capturedScorecardRef.current === scorecard) return;
    capturedScorecardRef.current = scorecard;

    const levelNumber = Math.max(1, Math.min(730, dayNumber));
    const levelPaper = getDayCurriculum(levelNumber).gsPaper;
    questions.forEach((question, questionIndex) => {
      const selectedIndex = answers[questionIndex];
      if (selectedIndex === undefined || selectedIndex === question.correctIndex) return;
      const questionLevel = question.levelNumber ?? levelNumber;
      const paper = getDayCurriculum(Math.max(1, Math.min(730, questionLevel))).gsPaper || levelPaper;
      recordIncorrectMcq({
        levelNumber: questionLevel,
        gsPaper: paper,
        topic: question.conceptTag || question.subjectCategory || `Level ${questionLevel}`,
        questionStem: question.question,
        options: [...question.options],
        correctIndex: question.correctIndex,
        selectedIndex,
        explanation: question.explanation,
      });
    });
  }, [scorecard, answers, questions, dayNumber]);

  // Force fullscreen on launch and exit only when unmounting
  useEffect(() => {
    enterBrowserFullscreen();
    return () => {
      exitBrowserFullscreen();
    };
  }, []);

  // Track visited questions as candidate navigates & notify draft persistence
  useEffect(() => {
    setVisitedQuestions((prev) => (prev[currentIdx] ? prev : { ...prev, [currentIdx]: true }));
  }, [currentIdx]);

  useEffect(() => {
    onNavigationStateChangeRef.current?.({
      currentIdx,
      activeSubjectTab,
      visitedQuestions,
    });
  }, [currentIdx, activeSubjectTab, visitedQuestions]);

  // Timeout auto-submit preserves accumulated proctoring warnings & malpractice logs
  useEffect(() => {
    if (secondsLeft === 0 && !scorecard && !isSubmittedRef.current && !terminatedRef.current) {
      isSubmittedRef.current = true;
      onSubmitExamRef.current({
        warningCount: warningCountRef.current,
        malpracticeLogs: malpracticeLogsRef.current,
        terminatedByMalpractice: false,
      });
    }
  }, [secondsLeft, scorecard]);

  // Open Evaluation Dossier Modal when submission completes
  useEffect(() => {
    if (scorecard) {
      isSubmittedRef.current = true;
      setBlockingViolation(null);
      setShowScorecardModal(true);
    } else {
      isSubmittedRef.current = false;
      setShowScorecardModal(false);
    }
  }, [scorecard]);

  const recordMalpracticeViolation = useCallback(
    (type: string, message: string, debounceKey: string, debounceMs = 800) => {
      if (isSubmittedRef.current || scorecardRef.current || terminatedRef.current) return;

      const now = Date.now();
      const last = lastStrikeAtRef.current[debounceKey] ?? 0;
      if (now - last < debounceMs) return;
      lastStrikeAtRef.current[debounceKey] = now;

      const entry: MalpracticeLogEntry = {
        type,
        timestamp: new Date().toISOString(),
      };
      const nextLogs = [...malpracticeLogsRef.current, entry];
      const nextCount = warningCountRef.current + 1;

      malpracticeLogsRef.current = nextLogs;
      warningCountRef.current = nextCount;
      setMalpracticeLogs(nextLogs);
      setWarningCount(nextCount);

      if (nextCount > 3) {
        terminatedRef.current = true;
        setBlockingViolation(null);
        onSubmitExamRef.current({
          warningCount: nextCount,
          malpracticeLogs: nextLogs,
          terminatedByMalpractice: true,
        });
        return;
      }

      setBlockingViolation({
        count: nextCount,
        type,
        message,
      });
    },
    []
  );

  // Strict 3-Strike Proctoring Listeners (active only while !scorecard)
  useEffect(() => {
    if (scorecard) return;

    const handleFullscreenChange = () => {
      if (scorecardRef.current || terminatedRef.current) return;
      if (!document.fullscreenElement) {
        recordMalpracticeViolation(
          'FULLSCREEN_EXIT',
          'You exited mandatory fullscreen mode during an active proctored exam.',
          'fullscreen',
          800
        );
      } else {
        setBlockingViolation((prev) => (prev?.type === 'FULLSCREEN_EXIT' ? null : prev));
      }
    };

    const initialDesktopWidth = typeof window !== 'undefined' ? window.innerWidth : 0;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        recordMalpracticeViolation(
          'TAB_SWITCH',
          'Tab switch or browser minimization detected.',
          'focus_loss',
          900
        );
      }
    };

    const handleWindowBlur = () => {
      const isCompactViewport = typeof window !== 'undefined' && window.innerWidth < 1024;
      if (isCompactViewport) {
        // Mobile/tablet OS notifications, virtual keyboards, or system sheets can fire transient blur events.
        // Only record a strike if the document actually stays hidden (> 1200ms).
        window.setTimeout(() => {
          if (document.visibilityState === 'hidden') {
            recordMalpracticeViolation(
              'WINDOW_BLUR',
              'App switched or minimized during proctored exam.',
              'focus_loss',
              900
            );
          }
        }, 1200);
        return;
      }

      recordMalpracticeViolation(
        'WINDOW_BLUR',
        'Window focus lost (tab switch, OS overlay, or extension popup detected).',
        'focus_loss',
        900
      );
    };

    const handleResize = () => {
      if (typeof window === 'undefined' || !window.screen?.width) return;
      // Only enforce desktop split-screen checks when the session started on a desktop viewport (>= 1024px)
      // and shrank by more than 20% of its initial width, avoiding false strikes from mobile keyboards or iPad resizing.
      if (initialDesktopWidth >= 1024 && window.innerWidth < initialDesktopWidth * 0.8) {
        recordMalpracticeViolation(
          'SPLIT_SCREEN_VIEWPORT',
          'Viewport width dropped below 80% of desktop window width (split-screen / AI sidebar detected).',
          'split_screen',
          2000
        );
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      recordMalpracticeViolation(
        'COPY_ATTEMPT',
        'Copying assessment content is strictly prohibited.',
        'shortcut_copy',
        1000
      );
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      recordMalpracticeViolation(
        'CONTEXT_MENU_ATTEMPT',
        'Right-click context menu is disabled during proctored exams.',
        'shortcut_copy',
        1000
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const keyLower = e.key.toLowerCase();
      const isInspectOrCopyShortcut =
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && ['c', 'v', 'i', 'j', 'u'].includes(keyLower));
      if (isInspectOrCopyShortcut) {
        e.preventDefault();
        recordMalpracticeViolation(
          'RESTRICTED_SHORTCUT',
          `Restricted keyboard shortcut (${e.key.toUpperCase()}) is blocked during the exam.`,
          'shortcut_copy',
          1000
        );
      }
    };

    const rootEl = document.getElementById('root');
    const bodyObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of Array.from(mutation.addedNodes)) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.id === 'root' || rootEl?.contains(node)) continue;
          if (['SCRIPT', 'LINK', 'STYLE', 'NOSCRIPT'].includes(node.tagName)) continue;

          const meta = `${node.id} ${node.className}`.toLowerCase();
          const isSuspiciousOverlay =
            node.tagName === 'IFRAME' ||
            Boolean(node.shadowRoot) ||
            node.style.position === 'fixed' ||
            Number(node.style.zIndex || 0) > 50 ||
            /(chatgpt|claude|gemini|copilot|grammarly|sider|monica|liner|harpa|merlin|extension)/.test(
              meta
            );

          if (isSuspiciousOverlay) {
            recordMalpracticeViolation(
              'EXTENSION_DOM_INJECTION',
              'Third-party browser extension overlay or iframe injection detected.',
              'extension_dom',
              1500
            );
            break;
          }
        }
      }
    });

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('resize', handleResize);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    bodyObserver.observe(document.body, { childList: true });

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
      bodyObserver.disconnect();
    };
  }, [scorecard, recordMalpracticeViolation]);

  const handleResumeAfterViolation = () => {
    enterBrowserFullscreen();
    setBlockingViolation(null);
  };

  const triggerManualSubmit = () => {
    isSubmittedRef.current = true;
    onSubmitExam({
      warningCount: warningCountRef.current,
      malpracticeLogs: malpracticeLogsRef.current,
      terminatedByMalpractice: false,
    });
  };

  const handleExitToWorkspace = () => {
    exitBrowserFullscreen();
    onBackToWorkspace();
  };

  const handleProceedNextDay = () => {
    exitBrowserFullscreen();
    const isMaster = Boolean(masterLevel && masterLevel >= 1 && masterLevel <= 5);
    const canAdvanceMaster = isMaster && masterLevel! < 5 && (scorecard?.passed || canProceedNextDay);
    const canAdvanceDay = !isMaster && dayNumber <= 730 && (scorecard?.passed || canProceedNextDay);

    if (canAdvanceMaster) {
      const nextMaster = masterLevel! + 1;
      if (scorecard?.passed) {
        saveJustClearedCelebration({
          justClearedLevel: 730 + masterLevel!,
          nextLevel: 730 + nextMaster,
          scorePercent: scorecardProgressPercent,
          isWeeklyBoss: true,
          masterLevel: masterLevel!,
          streakCount,
          timestamp: Date.now(),
        });
      }
      if (onProceedToNextLevel) {
        onProceedToNextLevel(730 + nextMaster);
      } else {
        onAdvanceToNextDay();
      }
      return;
    }

    if (canAdvanceDay) {
      const targetNextLevel = dayNumber + 1; // 731 unlocks Master Level 1 after clearing Level 730
      if (scorecard?.passed) {
        saveJustClearedCelebration({
          justClearedLevel: dayNumber,
          nextLevel: targetNextLevel,
          scorePercent: scorecardProgressPercent,
          isWeeklyBoss: Boolean(isMegaExam || dayNumber % 10 === 0 || dayNumber === 180 || dayNumber === 420 || dayNumber === 570 || dayNumber === 730),
          streakCount,
          timestamp: Date.now(),
        });
      }
      if (onProceedToNextLevel) {
        onProceedToNextLevel(targetNextLevel);
      } else {
        onAdvanceToNextDay();
      }
    } else {
      onBackToWorkspace();
    }
  };

  const handleRetake = () => {
    warningCountRef.current = 0;
    malpracticeLogsRef.current = [];
    terminatedRef.current = false;
    isSubmittedRef.current = false;
    lastStrikeAtRef.current = {};
    setWarningCount(0);
    setMalpracticeLogs([]);
    setBlockingViolation(null);
    setVisitedQuestions({ 0: true });
    setCurrentIdx(0);
    setActiveSubjectTab('ALL');
    setShowScorecardModal(false);
    enterBrowserFullscreen();
    onRetakeExam();
  };

  const activeQuestion = questions[currentIdx] ?? questions[0];

  // Official 4-State UPSC / NTA Question Counters
  const { answeredOnlyCount, reviewCount, notAnsweredCount, notVisitedCount, totalAttemptedCount } =
    useMemo(() => {
      let ansGreen = 0;
      let revPurple = 0;
      let notAnsRed = 0;
      let notVisSlate = 0;
      let totalAns = 0;

      for (let i = 0; i < questions.length; i++) {
        const hasAnswer = answers[i] !== undefined;
        const isRev = Boolean(markedForReview[i]);
        const isVisited = Boolean(visitedQuestions[i]);

        if (hasAnswer) totalAns += 1;

        if (isRev) {
          revPurple += 1;
        } else if (hasAnswer) {
          ansGreen += 1;
        } else if (isVisited) {
          notAnsRed += 1;
        } else {
          notVisSlate += 1;
        }
      }

      return {
        answeredOnlyCount: ansGreen,
        reviewCount: revPurple,
        notAnsweredCount: notAnsRed,
        notVisitedCount: notVisSlate,
        totalAttemptedCount: totalAns,
      };
    }, [questions.length, answers, markedForReview, visitedQuestions]);

  const attemptedPercent =
    questions.length > 0 ? Math.round((totalAttemptedCount / questions.length) * 100) : 0;

  const isSolutionReviewMode = Boolean(scorecard);
  const currentChosen = answers[currentIdx];
  const isCurrentCorrect =
    currentChosen !== undefined && activeQuestion && currentChosen === activeQuestion.correctIndex;

  const filteredEntries = useMemo(
    () =>
      questions
        .map((q, idx) => ({ q, idx }))
        .filter(({ q }) => activeSubjectTab === 'ALL' || q.subjectCategory === activeSubjectTab),
    [questions, activeSubjectTab]
  );

  const handleSubjectTabChange = (tab: 'ALL' | string) => {
    setActiveSubjectTab(tab);
    if (tab !== 'ALL') {
      const firstMatch = questions.findIndex((q) => q.subjectCategory === tab);
      if (firstMatch >= 0) {
        setCurrentIdx(firstMatch);
      }
    }
  };

  const moveToNextQuestion = () => {
    if (filteredEntries.length === 0) return;
    const pos = filteredEntries.findIndex((item) => item.idx === currentIdx);
    if (pos >= 0 && pos < filteredEntries.length - 1) {
      setCurrentIdx(filteredEntries[pos + 1].idx);
    } else if (currentIdx < questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
      if (activeSubjectTab !== 'ALL') {
        const nextSubj = questions[currentIdx + 1]?.subjectCategory;
        if (nextSubj) setActiveSubjectTab(nextSubj);
      }
    } else {
      // Loop back cleanly to Q1 so candidate can review before clicking Submit Assessment
      setCurrentIdx(filteredEntries[0].idx);
    }
  };

  const handlePrevQuestion = () => {
    const pos = filteredEntries.findIndex((item) => item.idx === currentIdx);
    if (pos > 0) {
      setCurrentIdx(filteredEntries[pos - 1].idx);
    } else if (currentIdx > 0) {
      setCurrentIdx(currentIdx - 1);
    }
  };

  const handleSaveAndNext = () => {
    moveToNextQuestion();
  };

  const handleMarkForReviewAndNext = () => {
    if (!markedForReview[currentIdx]) {
      onToggleReview(currentIdx);
    }
    moveToNextQuestion();
  };

  const handleEndPractice = () => {
    if (!scorecard) {
      triggerManualSubmit();
      return;
    }
    handleExitToWorkspace();
  };

  const studentInitials =
    studentName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'AS';

  const rawScorePercent = scorecard
    ? scorecard.scorePercent !== undefined
      ? scorecard.scorePercent
      : (scorecard.scoreNumerator / Math.max(1, scorecard.scoreDenominator)) * 100
    : 0;
  const scorecardProgressPercent = scorecard
    ? Math.max(
        0,
        Math.min(
          100,
          scorecard.passed
            ? Math.round(rawScorePercent)
            : Math.min(64, Math.floor(rawScorePercent)),
        ),
      )
    : 0;
  const reviewConcepts = Array.from(new Set([
    ...(scorecard?.weakConcepts ?? []),
    ...questions
      .filter((question, index) => answers[index] !== question.correctIndex)
      .map((question) => question.conceptTag || question.subjectCategory || ''),
  ].map((concept) => concept.trim()).filter(Boolean))).slice(0, 6);
  const reviewSubjects = scorecard?.subjectScores
    .filter((subject) => subject.total > 0 && subject.correct / subject.total < 0.65)
    .map((subject) => `${subject.subject} core concepts`) ?? [];
  const showGateReviewPrompt = Boolean(
    scorecard
      && (examTypeLabel === 'Level 30Q' || examTypeLabel === 'Daily 30Q')
      && questions.length === 30
      && !scorecard.passed
      && (scorecard.scoreNumerator / Math.max(1, scorecard.scoreDenominator)) * 100 < 65,
  );

  const hasNegativeMarking =
    isMegaExam ||
    Boolean(scorecard?.subjectScores.some((sb) => typeof sb.netMarks === 'number'));
  const upscNetMarks = scorecard
    ? hasNegativeMarking
      ? Number(scorecard.scoreNumerator.toFixed(2))
      : scorecard.correctCount
    : 0;

  const levelGreeting = useMemo(() => {
    if (!scorecard?.passed) return null;
    if (masterLevel && masterLevel >= 1 && masterLevel <= 5) {
      return getLevelCompletionGreeting({
        completedLevel: 730 + masterLevel,
        nextLevel: Math.min(735, 730 + masterLevel + 1),
        scorePercent: scorecardProgressPercent,
        isWeeklyBoss: true,
        masterLevel,
        streakCount,
      });
    }
    const nextLvl = dayNumber < 730 ? dayNumber + 1 : 731;
    const nextRot = dayNumber < 730 ? getWeeklyRotationForDay(nextLvl) : null;
    const nextLevelSubjects = nextRot
      ? nextRot.rotationSubjects.length > 0
        ? nextRot.rotationSubjects.map((u) => u.subject).join(' • ')
        : 'All-India Mixed Assessment'
      : 'Master Level 1 (Conceptual Synthesis Full-Syllabus Simulation)';

    return getLevelCompletionGreeting({
      completedLevel: dayNumber,
      nextLevel: nextLvl,
      scorePercent: scorecardProgressPercent,
      isWeeklyBoss: Boolean(
        isMegaExam || dayNumber === 180 || dayNumber === 420 || dayNumber === 570 || dayNumber === 730
      ),
      streakCount,
      nextLevelSubjects,
    });
  }, [scorecard?.passed, dayNumber, masterLevel, scorecardProgressPercent, isMegaExam, streakCount]);

  const examOverlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={examTitle}
      className={`anim-exam-curtain fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden select-none ${
        partnerActive ? 'partner-theme ' : ''
      }${
        darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* 1. Authentic Top UPSC/NTA CBT Header Bar (NO live score counter during active test) */}
      <header
        className={`shrink-0 z-30 border-b backdrop-blur-md ${
          darkMode
            ? 'border-slate-800 bg-slate-900/95'
            : 'border-slate-200 bg-white/95 shadow-xs'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Left: Back + Exam Title + Rules Tooltip */}
          <div className="relative flex items-center gap-2">
            {restoredNotice && !scorecard && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                {restoredNotice}
              </span>
            )}

            <button
              type="button"
              onClick={handleEndPractice}
              className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-bold text-[#0F172A] transition hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              <span className="max-w-[180px] truncate font-editorial sm:max-w-xs">
                {examTitle}
              </span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowInfoTooltip((v) => !v)}
                onMouseEnter={() => setShowInfoTooltip(true)}
                onMouseLeave={() => setShowInfoTooltip(false)}
                aria-label="Exam Instructions Tooltip"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Info className="h-4 w-4" />
              </button>

              {showInfoTooltip && (
                <div className="absolute left-0 top-9 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 shadow-lg sm:w-80 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  {infoTooltip}
                </div>
              )}
            </div>
          </div>

          {/* Center: QUESTIONS ATTEMPTED (X/N) | NOT VISITED / MARKED FOR REVIEW | Countdown | Warnings */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="relative px-2 py-1 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Questions Attempted
              </p>
              <p className="font-mono-code text-sm font-extrabold text-slate-900 dark:text-white">
                {totalAttemptedCount}/{questions.length}
              </p>
              <div className="mt-1 h-[2px] w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="anim-progress-sweep h-full bg-indigo-600 dark:bg-indigo-400"
                  style={{ width: `${attemptedPercent}%` }}
                />
              </div>
            </div>

            <div className="hidden h-8 w-px bg-slate-200 sm:block dark:bg-slate-700" aria-hidden="true" />

            <div className="px-2 py-1 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Not Visited / Marked
              </p>
              <p className="font-mono-code text-sm font-extrabold text-slate-900 dark:text-white">
                {notVisitedCount} <span className="text-slate-400">/</span>{' '}
                <span className="text-indigo-600 dark:text-indigo-400">{reviewCount}</span>
              </p>
            </div>

            <div className="hidden h-8 w-px bg-slate-200 sm:block dark:bg-slate-700" aria-hidden="true" />

            {!scorecard && (
              <div
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-extrabold ${
                  secondsLeft <= 120
                    ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'border-slate-200 bg-slate-50 text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                }`}
              >
                <Clock className="h-3.5 w-3.5 text-rose-500" />
                <span className="font-mono-code">{formatExamClock(secondsLeft)}</span>
              </div>
            )}

            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono-code text-xs font-extrabold ${
                warningCount === 0
                  ? 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  : warningCount >= 3
                    ? 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                    : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Warnings: {warningCount} / 3</span>
            </div>
          </div>

          {/* Right: Aspirant Roll ID + End Practice */}
          <div className="flex items-center gap-2.5">
            <span className="hidden rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono-code text-[11px] font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 sm:inline-block">
              {aspirantRollId}
            </span>

            {restoredNotice && !scorecard && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                {restoredNotice}
              </span>
            )}

            <button
              type="button"
              onClick={handleEndPractice}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-600 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
            >
              <XCircle className="h-4 w-4" />
              <span>End Practice</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Docked Two-Column UPSC / NTA CBT Workspace (Solution view collapsed until Review Solutions) */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        {scorecard && !showScorecardModal && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900">
            <span className="font-semibold text-[#0F172A] dark:text-slate-200">
              Solution Review Mode — Score:{' '}
              <strong className="font-mono-code">
                {scorecardProgressPercent}% ({scorecard.scoreDisplay})
              </strong>{' '}
              •{' '}
              {scorecard.terminatedByMalpractice
                ? 'TERMINATED — PROCTORING VIOLATION'
                : scorecard.passed
                  ? masterLevel
                    ? `MASTER LEVEL ${masterLevel} CLEARED`
                    : `LEVEL ${dayNumber} CLEARED`
                  : 'BELOW 65% CUTOFF'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowScorecardModal(true)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-bold text-[#0F172A] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Back to Result Dossier
              </button>
              {scorecard.passed && (!masterLevel || masterLevel < 5) ? (
                <button
                  type="button"
                  onClick={handleProceedNextDay}
                  className="rounded-xl bg-indigo-600 px-3.5 py-1.5 font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  {masterLevel
                    ? `Proceed to Master Level ${masterLevel + 1} →`
                    : dayNumber === 730
                      ? 'Proceed to Master Level 1 →'
                      : `Proceed to Level ${dayNumber + 1} →`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleExitToWorkspace}
                  className="rounded-xl bg-slate-100 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  {masterLevel ? `Return to Master Level ${masterLevel}` : `Return to Level ${dayNumber} Briefing`}
                </button>
              )}
            </div>
          </div>
        )}

        {!blockingViolation && (!scorecard || !showScorecardModal) && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,72fr)_minmax(280px,28fr)] lg:items-start">
            {/* LEFT COLUMN (72%): Paper White Question Workspace */}
            <section
              className={`flex flex-col justify-between rounded-xl border ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
              }`}
            >
              {/* Subject Section Tabs Strip */}
              <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
                <button
                  type="button"
                  onClick={() => handleSubjectTabChange('ALL')}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    activeSubjectTab === 'ALL'
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {allTabLabel}
                </button>
                {subjectTabs.map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => handleSubjectTabChange(subj)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      activeSubjectTab === subj
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>

              {/* Active Question Body */}
              {activeQuestion && (
                <div key={activeQuestion.id || currentIdx} className="anim-question-step p-5 sm:p-7">
                  {/* Question Metadata + Marking Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2">
                      {rankBadgeLabel && (
                        <span className="font-mono-code rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                          {rankBadgeLabel}
                        </span>
                      )}
                      {examTypeLabel && (
                        <span className="font-mono-code rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {examTypeLabel}
                        </span>
                      )}
                      <span className="font-mono-code rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white shadow-xs">
                        Question No. {currentIdx + 1} of {questions.length}
                      </span>
                      {activeQuestion.subjectCategory && (
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {activeQuestion.subjectCategory}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono-code rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        Marks: {isMegaExam ? '+1.0 / −0.33' : '+1.0 / 0'}
                      </span>
                      {!isSolutionReviewMode && markedForReview[currentIdx] && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-purple-100 px-2 py-1 text-[11px] font-bold text-purple-800 dark:bg-purple-950 dark:text-purple-200">
                          <Bookmark className="h-3 w-3" />
                          Review
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Crisp Multi-Statement Prelims Question Stem */}
                  <h2 className="mt-5 min-w-0 break-words whitespace-pre-line font-sans text-base font-semibold leading-[1.65] text-slate-900 dark:text-slate-100 sm:text-lg">
                    {activeQuestion.question}
                  </h2>

                  {/* 4 Full-Width Radio Option Rows (Always editable before final submission) */}
                  <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer Options">
                    {activeQuestion.options.map((opt, optIdx) => {
                      const isChosen = currentChosen === optIdx;
                      const isRightAnswer = activeQuestion.correctIndex === optIdx;
                      const letter = String.fromCharCode(65 + optIdx);

                      let rowStyle = darkMode
                        ? 'border-slate-700 bg-slate-950/50 hover:border-indigo-500 hover:bg-slate-800/70'
                        : 'border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50/40';

                      let radioCircleStyle = isChosen
                        ? 'border-indigo-600 bg-indigo-600'
                        : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900';

                      // Right/wrong colors appear ONLY after final exam submission
                      if (isSolutionReviewMode) {
                        if (isRightAnswer) {
                          rowStyle =
                            'border-emerald-500 bg-emerald-50/80 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-100';
                          radioCircleStyle = 'border-emerald-600 bg-emerald-600';
                        } else if (isChosen && !isRightAnswer) {
                          rowStyle =
                            'border-rose-400 bg-rose-50/80 text-rose-950 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-100';
                          radioCircleStyle = 'border-rose-600 bg-rose-600';
                        }
                      } else if (isChosen) {
                        rowStyle =
                          'border-indigo-600 bg-indigo-50/70 text-[#0F172A] ring-1 ring-indigo-600/30 dark:border-indigo-500 dark:bg-indigo-950/40 dark:text-slate-100';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          role="radio"
                          aria-checked={isChosen}
                          disabled={isSolutionReviewMode}
                          onClick={() => onSelectAnswer(currentIdx, optIdx)}
                          className={`select-pill flex min-h-[52px] w-full items-center gap-3.5 rounded-lg border px-4 py-3 text-left text-sm active:scale-[0.99] sm:text-base ${rowStyle}`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${radioCircleStyle}`}
                          >
                            {(isChosen || (isSolutionReviewMode && isRightAnswer)) && (
                              <span className="h-2 w-2 rounded-full bg-white" />
                            )}
                          </span>
                          <span className="font-mono-code text-xs font-bold text-slate-400">
                            {letter}.
                          </span>
                          <span className="min-w-0 flex-1 break-words leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Detailed Explanation visible ONLY after final submission */}
                  {isSolutionReviewMode && (
                    <div
                      className={`mt-6 rounded-lg border p-4 text-xs leading-relaxed sm:text-sm ${
                        isCurrentCorrect
                          ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100'
                          : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                      }`}
                    >
                      <div className="mb-1 flex items-center gap-1.5 font-bold">
                        {isCurrentCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-emerald-700 dark:text-emerald-300">
                              Correct Answer
                            </span>
                          </>
                        ) : currentChosen === undefined ? (
                          <span className="text-slate-600 dark:text-slate-300">
                            Unattempted — Concept Tag: {activeQuestion.conceptTag}
                          </span>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                            <span className="text-rose-700 dark:text-rose-300">
                              Incorrect (Right Option:{' '}
                              {String.fromCharCode(65 + activeQuestion.correctIndex)})
                            </span>
                          </>
                        )}
                      </div>
                      <p>{activeQuestion.explanation}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Fixed Bottom CBT Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50/80 px-4 py-3.5 sm:px-5 dark:border-slate-800 dark:bg-slate-950/60">
                <button
                  type="button"
                  onClick={handlePrevQuestion}
                  disabled={currentIdx === 0 && filteredEntries[0]?.idx === currentIdx}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {!isSolutionReviewMode && (
                    <button
                      type="button"
                      onClick={handleMarkForReviewAndNext}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-semibold text-purple-800 transition hover:bg-purple-100 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      <span>Mark for Review &amp; Next</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSaveAndNext}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                  >
                    <span>{isSolutionReviewMode ? 'Next Question' : 'Save & Next'}</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </section>

            {/* RIGHT COLUMN: Permanently Docked Candidate & Question Palette Panel (320px desktop) */}
            <aside
              className={`flex flex-col rounded-xl border lg:sticky lg:top-20 ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
              }`}
            >
              {/* Candidate Avatar & Aspirant Roll ID Header */}
              <div className={`flex items-center gap-3 rounded-t-xl border-b px-4 py-3 text-white ${
                partnerActive
                  ? 'border-rose-400/30 bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-indigo-600'
                  : 'border-indigo-500/20 bg-gradient-to-r from-indigo-600 to-indigo-700'
              }`}>
                {showStudentPhoto ? (
                  <img
                    src={safeStudentPhotoUrl ?? undefined}
                    alt={studentName}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedPhotoUrl(safeStudentPhotoUrl)}
                    className="h-9 w-9 rounded-lg object-cover ring-2 ring-white/30"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-white/15 font-mono-code text-xs font-bold text-white">
                    {studentInitials}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">{studentName}</p>
                  <p className="font-mono-code text-[11px] font-semibold text-indigo-100">
                    {aspirantRollId}
                  </p>
                </div>
              </div>

              {/* Official 4-State Legend */}
              <div className="grid grid-cols-2 gap-2 border-b border-slate-200 bg-slate-50/80 p-3 text-[11px] font-semibold dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-emerald-600 font-mono-code text-[10px] font-bold text-white">
                    {answeredOnlyCount}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">Answered</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-purple-600 font-mono-code text-[10px] font-bold text-white">
                    {reviewCount}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">Marked Review</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-rose-600 font-mono-code text-[10px] font-bold text-white">
                    {notAnsweredCount}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">Not Answered</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-200 font-mono-code text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {notVisitedCount}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">Not Visited</span>
                </div>
              </div>

              {/* Clickable Question Number Grid (1–30 or 1–250) */}
              <div className="p-3.5">
                <p className="mb-2.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Question Palette ({questions.length})
                </p>

                <div
                  className={`grid grid-cols-5 gap-2 ${
                    questions.length > 60 ? 'max-h-[320px] overflow-y-auto pr-1' : ''
                  }`}
                >
                  {questions.map((q, idx) => {
                    const hasAnswer = answers[idx] !== undefined;
                    const isRev = Boolean(markedForReview[idx]);
                    const isVisited = Boolean(visitedQuestions[idx]);
                    const isCurrent = idx === currentIdx;
                    const inSection =
                      activeSubjectTab === 'ALL' || q.subjectCategory === activeSubjectTab;

                    let paletteCls =
                      'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300';
                    if (isRev) {
                      paletteCls = 'bg-purple-600 text-white font-bold hover:bg-purple-700';
                    } else if (hasAnswer) {
                      paletteCls = 'bg-emerald-600 text-white font-bold hover:bg-emerald-700';
                    } else if (isVisited) {
                      paletteCls = 'bg-rose-600 text-white font-bold hover:bg-rose-700';
                    }

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setCurrentIdx(idx);
                          if (activeSubjectTab !== 'ALL' && q.subjectCategory !== activeSubjectTab) {
                            setActiveSubjectTab('ALL');
                          }
                        }}
                        className={`font-mono-code relative flex h-9 items-center justify-center rounded-md text-xs transition ${paletteCls} ${
                          isCurrent
                            ? 'ring-2 ring-indigo-600 ring-offset-2 dark:ring-indigo-400 dark:ring-offset-slate-900'
                            : ''
                        } ${!inSection ? 'opacity-45' : ''}`}
                      >
                        {idx + 1}
                        {isRev && hasAnswer && (
                          <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-emerald-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Full-Width Bottom Submit Assessment Button */}
              <div className="border-t border-slate-200 p-3.5 dark:border-slate-800">
                {!scorecard ? (
                  <button
                    type="button"
                    onClick={triggerManualSubmit}
                    className="btn-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>
                      Submit Assessment ({totalAttemptedCount}/{questions.length})
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowScorecardModal(true)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
                  >
                    <span>Open Evaluation Dossier</span>
                  </button>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
      </div>

      {/* Modern Exam Integrity Alert Overlay (hides question until fullscreen re-entered) */}
      {blockingViolation && !scorecard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
          role="alertdialog"
          aria-modal="true"
          aria-label="Exam Integrity Alert"
        >
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
            <div
              aria-hidden="true"
              className="h-1 w-full bg-gradient-to-r from-rose-500 to-rose-600"
            />
            <div className="p-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-4 ring-rose-50/70 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-500/10">
                  <ShieldAlert className="h-6 w-6" strokeWidth={1.75} />
                </div>
                <div>
                  <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                    Strike {blockingViolation.count} of 3
                  </span>
                  <h3 className="mt-1 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    Exam Integrity Alert
                  </h3>
                </div>
              </div>

              {/* 3-Segment Visual Strike Meter */}
              <div className="mt-4 grid grid-cols-3 gap-2" aria-label={`Proctoring strike ${blockingViolation.count} of 3`}>
                {[1, 2, 3].map((strikeStep) => (
                  <div
                    key={strikeStep}
                    className={`h-1.5 rounded-full transition-colors ${
                      strikeStep <= blockingViolation.count
                        ? 'bg-rose-500'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>

              <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                {blockingViolation.message}
              </p>

              <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Warning <strong>{blockingViolation.count} of 3</strong> recorded. Exceeding 3 strikes (&gt; 3 warnings) immediately terminates and submits your attempt.
              </p>

              <button
                type="button"
                onClick={handleResumeAfterViolation}
                className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99]"
              >
                <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Re-Enter Fullscreen &amp; Resume Exam</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPSC Evaluation Dossier Result Modal (Displayed immediately on Submit / Auto-Submit) */}
      {scorecard && showScorecardModal && (
        <div
          className="anim-backdrop-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="UPSC Evaluation Dossier Result"
        >
          <div className="anim-fade-up my-auto max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200/80 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
            <div
              aria-hidden="true"
              className={`h-1.5 w-full ${
                scorecard.passed
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-600'
                  : scorecard.terminatedByMalpractice
                    ? 'bg-gradient-to-r from-rose-500 to-rose-600'
                    : 'bg-gradient-to-r from-indigo-600 to-indigo-500'
              }`}
            />
            <div className="border-b border-slate-200/80 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  Attempt {String(Math.max(1, attemptNumber)).padStart(2, '0')} · Assessment Verdict
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {aspirantRollId}
                </span>
              </div>
              <p className="font-editorial mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                {examTitle}
              </p>
            </div>

            <div className="p-5">
              {scorecard.terminatedByMalpractice && (
                <div className="mb-3.5 rounded-lg border border-rose-400 bg-rose-600 px-3 py-2 text-center text-xs font-extrabold text-white">
                  Exam Terminated — Proctoring Malpractice Limit Exceeded (&gt; 3 Warnings)
                </div>
              )}

              {/* 1. Score & Verdict Header */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Assessment Verdict
                    </p>
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <span
                        className={`font-mono-code text-3xl font-extrabold ${
                          scorecard.passed
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {scorecardProgressPercent}%
                      </span>
                      <span className="font-mono-code text-sm font-bold text-slate-900 dark:text-white">
                        ({scorecard.scoreDisplay})
                      </span>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    {scorecard.terminatedByMalpractice ? (
                      <span className="inline-flex items-center rounded-md border border-rose-300 bg-rose-50 px-2.5 py-1 font-mono-code text-[10px] font-bold tracking-wider text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                        TERMINATED — PROCTORING VIOLATION
                      </span>
                    ) : scorecard.passed ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono-code text-[10px] font-bold tracking-wider text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        LEVEL {dayNumber} CLEARED
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 font-mono-code text-[10px] font-bold tracking-wider text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                        BELOW 65% CUTOFF — REATTEMPT REQUIRED
                      </span>
                    )}
                    <p className="mt-1.5 font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Pass Cut-Off: {scorecard.passingScoreDisplay} •{' '}
                      {formatModalDuration(scorecard.timeTakenSec)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className={`anim-progress-sweep h-full rounded-full ${
                      scorecard.passed ? 'bg-emerald-600' : 'bg-indigo-600'
                    }`}
                    style={{ width: `${scorecardProgressPercent}%` }}
                  />
                </div>

                {/* Correct / Incorrect / Unattempted / UPSC Net Marks */}
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-center shadow-2xs dark:border-slate-700/80 dark:bg-slate-900">
                    <span className="inline-flex items-center justify-center gap-1 font-mono-code text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                      <span>{scorecard.correctCount}</span>
                    </span>
                    <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Correct
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-center shadow-2xs dark:border-slate-700/80 dark:bg-slate-900">
                    <span className="inline-flex items-center justify-center gap-1 font-mono-code text-sm font-bold text-rose-600 dark:text-rose-400">
                      <XCircle className="h-3.5 w-3.5" />
                      <span>{scorecard.wrongCount}</span>
                    </span>
                    <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Incorrect
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-center shadow-2xs dark:border-slate-700/80 dark:bg-slate-900">
                    <span className="inline-flex items-center justify-center gap-1 font-mono-code text-sm font-bold text-slate-600 dark:text-slate-300">
                      <MinusCircle className="h-3.5 w-3.5" />
                      <span>{scorecard.unattemptedCount}</span>
                    </span>
                    <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Unattempted
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-center shadow-2xs dark:border-slate-700/80 dark:bg-slate-900">
                    <span className="font-mono-code text-sm font-bold text-slate-900 dark:text-white">
                      {upscNetMarks}/{scorecard.scoreDenominator}
                    </span>
                    <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {hasNegativeMarking ? 'Net (+1/−0.33)' : 'Score (+1.0 / 0)'}
                    </p>
                  </div>
                </div>
              </div>

              {partnerActive && !scorecard.terminatedByMalpractice && (
                <div className="mt-3.5 flex items-start gap-3 rounded-2xl border border-rose-300/60 bg-gradient-to-br from-rose-50/90 via-white to-pink-50/80 p-4 dark:border-rose-500/30 dark:from-rose-950/35 dark:via-zinc-900/90 dark:to-pink-950/25">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#ff4d8d] dark:bg-rose-500/20">
                    <Heart className="special-heartbeat-pulse h-4 w-4 fill-current" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                      For Mrs Naziya 💋
                    </p>
                    <p className="mt-0.5 text-sm font-medium leading-relaxed text-slate-800 dark:text-zinc-100">
                      {getPartnerScoreBanner(scorecardProgressPercent, scorecard.passed)}
                    </p>
                  </div>
                </div>
              )}

              {/* 2. Concise IAS Officer Dispatch */}
              {scorecard.passed && levelGreeting && (
                <div
                  className={`mt-3.5 rounded-xl border p-3.5 ${
                    levelGreeting.accentTone === 'emerald'
                      ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-950/30'
                      : 'border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/30 dark:bg-indigo-950/30'
                  }`}
                >
                  <div className="flex items-start gap-1.5">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    <span className="font-mono-code text-[10px] font-extrabold uppercase leading-snug tracking-wider text-indigo-700 dark:text-indigo-300">
                      {levelGreeting.badgeTitle}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold leading-snug text-slate-900 dark:text-white">
                    {levelGreeting.headline}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {levelGreeting.message}
                  </p>
                  <p className="mt-1.5 flex items-start gap-1 text-xs font-semibold text-slate-900 dark:text-indigo-200">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    <span>{levelGreeting.nextLevelHook}</span>
                  </p>
                </div>
              )}

              {/* 3. Compact Subject-Wise Accuracy Breakdown */}
              <div className="mt-3.5 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-3.5 py-2 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                  <span>Subject-Wise Accuracy Breakdown</span>
                  <span className="inline-flex items-center gap-1 font-normal">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    {scorecard.attemptedDateLabel}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 p-2 dark:divide-slate-800">
                  {scorecard.subjectScores.map((sb) => {
                    const subjPct =
                      sb.total > 0 ? Math.round((sb.correct / sb.total) * 100) : 0;
                    const barColor =
                      subjPct >= 65
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : subjPct >= 50
                          ? 'bg-indigo-500 dark:bg-indigo-400'
                          : 'bg-rose-500 dark:bg-rose-400';
                    const pillColor =
                      subjPct >= 65
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : subjPct >= 50
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                          : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300';

                    return (
                      <div key={sb.subject} className="px-2 py-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{sb.subject}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-code text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                              {sb.netMarks !== undefined
                                ? `${sb.netMarks}/${sb.total}`
                                : `${sb.correct}/${sb.total}`}
                            </span>
                            <span
                              className={`rounded-md border px-1.5 py-0.5 font-mono-code text-[10px] font-bold ${pillColor}`}
                            >
                              {subjPct}%
                            </span>
                          </div>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${barColor}`}
                            style={{ width: `${Math.max(4, subjPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {showGateReviewPrompt && (
                <section
                  className="mt-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-5 dark:border-indigo-500/30 dark:bg-indigo-500/10"
                  aria-live="polite"
                >
                  <h3 className="font-editorial text-sm font-bold text-slate-900 dark:text-white">
                    Review Micro-Notes &amp; Retake Gate
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Use Review Solutions, then revisit these concepts in today&apos;s three reading units before trying again:
                  </p>
                  {reviewConcepts.length > 0 ? (
                    <ul className="mt-2 list-inside list-disc space-y-1 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                      {reviewConcepts.map((concept) => <li key={concept}>{concept}</li>)}
                    </ul>
                  ) : reviewSubjects.length > 0 ? (
                    <ul className="mt-2 list-inside list-disc space-y-1 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                      {reviewSubjects.map((subject) => <li key={subject}>{subject}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                      Review all three unit summaries, everyday analogies, and the quiz explanations.
                    </p>
                  )}
                  <p className="mt-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Take your time—review is part of learning, and you can retake this gate when you feel ready.
                  </p>
                </section>
              )}

              {((scorecard.warningCount ?? warningCount) > 0 ||
                (scorecard.malpracticeLogs?.length ?? malpracticeLogs.length) > 0) && (
                <p className="mt-2.5 text-center font-mono-code text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  Proctoring Warnings Logged: {scorecard.warningCount ?? warningCount} / 3
                </p>
              )}

              {/* 4. Primary Navigation & Solution Inspection Row */}
              <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                {scorecard.passed ? (
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    {masterLevel && masterLevel >= 1 ? (
                      masterLevel < 5 ? (
                        <button
                          type="button"
                          onClick={handleProceedNextDay}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                        >
                          <span>Proceed to Master Level {masterLevel + 1} →</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleExitToWorkspace}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                        >
                          <span>Apex Master Rank Achieved — Return to Level Desk</span>
                        </button>
                      )
                    ) : dayNumber < 730 ? (
                      <button
                        type="button"
                        onClick={handleProceedNextDay}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                      >
                        <span>Proceed to Level {dayNumber + 1} →</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleProceedNextDay}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                      >
                        <span>Unlock &amp; Proceed to Master Level 1 →</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowScorecardModal(false)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>Review Solutions</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRetake}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Reattempt Quiz</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <button
                      type="button"
                      onClick={handleRetake}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Reattempt Level {dayNumber} Quiz</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExitToWorkspace}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      Return to Level {dayNumber} Briefing
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowScorecardModal(false)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>Review Solutions</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(examOverlay, document.body) : examOverlay;
}
