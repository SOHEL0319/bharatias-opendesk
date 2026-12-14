import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Columns2,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Lightbulb,
  Lock,
  Newspaper,
  PlayCircle,
  Printer,
  Sparkles,
  X,
  Youtube,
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
import { QuizGateSection } from './QuizGateSection';
import { IndiaMacroWidget } from './IndiaMacroWidget';
import { SubjectFocusReaderModal } from './SubjectFocusReaderModal';
import { DailyMainsExamDesk } from './DailyMainsExamDesk';
import { LevelNavigatorBar } from './LevelNavigatorBar';
import { WeaknessRepairQueue } from './WeaknessRepairQueue';
import { IasPodcast, subscribeToPodcasts } from '../services/podcastAndPresenceService';
import { getTopicOverrideKey, subscribeTopicOverrides, TopicOverride } from '../services/topicOverrideService';
import {
  buildYouTubeEmbedUrl,
  sanitizeDownloadUrl,
  sanitizeHttpsUrl,
  sanitizeYouTubeEmbedUrl,
} from '../utils/security';

interface DailyWorkspaceProps {
  dayData: DayCurriculum;
  userState: AppUserState;
  aspirantRollId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  onSelectDay: (day: number) => void;
  onSelectMasterLevel?: (masterLevel: number | null) => void;
  onProceedToNextLevel?: (nextLevel: number) => void;
  onProceedToNextMasterLevel?: (nextMaster: number) => void;
  onMasterEvaluated?: (
    masterLevel: number,
    scorePercent: number,
    passed: boolean,
    terminatedByMalpractice?: boolean
  ) => void;
  onToggleSlot: (day: number, slot: 'slot1' | 'slot2' | 'slot3' | 'slot4') => void;
  onUpdateMicroNote: (day: number, text: string, subject?: string) => void;
  onUpdateMainsAnswer: (day: number, text: string, subject?: string) => void;
  onQuizEvaluated: (
    scorePercent: number,
    passed: boolean,
    nextUnlockedDay: number,
    weakConcepts: string[],
    details: {
      scoreOutOf30: number;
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
  onSelectDay,
  onSelectMasterLevel,
  onProceedToNextLevel,
  onProceedToNextMasterLevel,
  onMasterEvaluated,
  onToggleSlot,
  onUpdateMicroNote,
  onUpdateMainsAnswer,
  onQuizEvaluated,
  onOpenMapLayer,
  onOpenResearchPaper,
  onExamOpenChange,
  isSchoolFoundationMode = false,
  academicStage,
  isAdmin = false,
  onEditTopicOverride,
}: DailyWorkspaceProps) {
  const bulletsStorageKey = `bharatias_checked_bullets_v1_${aspirantRollId || 'local'}`;
  const subheadingsStorageKey = `bharatias_checked_subheadings_v1_${aspirantRollId || 'local'}`;
  const readUnitsStorageKey = `bharatias_read_units_v1_${aspirantRollId || 'local'}`;

  const [activePodcasts, setActivePodcasts] = useState<IasPodcast[]>([]);
  const [topicOverrides, setTopicOverrides] = useState<Record<string, TopicOverride>>({});
  const [showInlineYouTubeFrame, setShowInlineYouTubeFrame] = useState(false);
  const [examActive, setExamActive] = useState(false);
  const [focusReader, setFocusReader] = useState<{
    unitIndex: number;
    mode: 'summary' | 'textbook';
  } | null>(null);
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
  const [unitReaderModes, setUnitReaderModes] = useState<
    Record<string, 'summary' | 'textbook' | 'split'>
  >({});
  const [welcomeCelebration, setWelcomeCelebration] = useState<JustClearedCelebration | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToPodcasts(
      setActivePodcasts,
      (error) => console.warn('[BharatIAS podcasts] Live feed subscription failed.', error),
    );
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

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const printUnitNotes = (levelNum: number, unit: RotationSubjectUnit) => {
    const sn = unit.shortNotes;
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>BharatIAS OpenDesk — Level ${levelNum} ${escapeHtml(unit.subject)} Short Notes</title>
  <style>
    body { font-family: Georgia, serif; color: #0f172a; max-width: 780px; margin: 28px auto; padding: 0 20px; line-height: 1.55; }
    .meta { font-family: monospace; font-size: 12px; color: #b45309; font-weight: bold; text-transform: uppercase; }
    h1 { font-size: 20px; margin: 6px 0 4px; }
    .chapter { font-size: 13px; color: #334155; margin-bottom: 16px; }
    .box { border: 1px solid #cbd5e1; border-left: 4px solid #b45309; background: #faf9f6; padding: 12px 14px; margin: 12px 0; border-radius: 6px; }
    h2 { font-size: 13px; font-family: sans-serif; text-transform: uppercase; letter-spacing: 0.05em; color: #0f172a; margin: 14px 0 6px; }
    ul { margin: 6px 0; padding-left: 18px; }
    li { margin-bottom: 5px; font-size: 13px; }
    .gloss { font-size: 13px; margin-bottom: 5px; }
  </style>
</head>
<body>
  <div class="meta">BharatIAS OpenDesk • Level ${levelNum} • ${escapeHtml(unit.subject)} (${escapeHtml(unit.pageRange)})</div>
  <h1>${escapeHtml(unit.topicFocus)}</h1>
  <div class="chapter">${escapeHtml(unit.freeBookChapter)} (${escapeHtml(unit.chapterProgressNote)})</div>
  <h2>Plain-English Summary</h2>
  <p>${escapeHtml(sn.plainEnglishSummary)}</p>
  <div class="box"><strong>Everyday Analogy:</strong> ${escapeHtml(sn.everydayAnalogy)}</div>
  <h2>High-Yield Revision Bullets</h2>
  <ul>${sn.crispRevisionBullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
  <div class="box"><strong>#1 UPSC Prelims Trap:</strong> ${escapeHtml(sn.prelimsTrapNote)}</div>
  <h2>Key Terms Glossary</h2>
  ${sn.keyTermsGlossary.map((g) => `<div class="gloss"><strong>${escapeHtml(g.term)}:</strong> ${escapeHtml(g.meaning)}</div>`).join('')}
  ${
    sn.mainsDimensions && sn.mainsDimensions.length > 0
      ? `<h2>Mains Analytical Dimensions</h2><ul>${sn.mainsDimensions
          .map((m) => `<li><strong>${escapeHtml(m.dimension)}:</strong> ${escapeHtml(m.point)}</li>`)
          .join('')}</ul>`
      : ''
  }
  ${
    sn.detailedStudyNote
      ? `<h2>Detailed Academic Study Note</h2>${sn.detailedStudyNote.overviewParagraphs
          .map((p) => `<p>${escapeHtml(p)}</p>`)
          .join('')}<div class="box"><strong>Anchors:</strong> ${escapeHtml(
          sn.detailedStudyNote.statutoryOrEmpiricalAnchors.join(' • ')
        )}<br/><em>Source: ${escapeHtml(sn.detailedStudyNote.authoritativeCitation)}</em></div>`
      : ''
  }
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=860,height=720');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      popup.print();
    } else {
      window.print();
    }
  };

  const handleExamOpenChange = useCallback(
    (open: boolean) => {
      setExamActive(open);
      onExamOpenChange?.(open);
    },
    [onExamOpenChange]
  );
  const [activeVideo, setActiveVideo] = useState<{
    subject: string;
    title: string;
    channel: string;
    videoId: string;
    startSeconds: number;
    endSeconds: number;
    youtubeUrl: string;
    youtubeEmbedUrl: string;
  } | null>(null);

  useEffect(() => {
    setActiveVideo(null);
    setShowInlineYouTubeFrame(false);
    setUnitReaderModes({});
    setFocusReader(null);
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
  const mainsAnswer = userState.mainsAnswers[dayData.day] ?? '';
  const noteWordCount = countWords(microNote);
  const darkMode = userState.darkMode;
  const effectiveUnlockedDay = isAdmin ? 730 : userState.unlockedUpToDay;
  const effectiveUnlockedMaster = isAdmin ? 5 : userState.unlockedMasterLevel;
  const effectiveRotationSubjects = dayData.rotationSubjects.map((unit) => {
    const override = topicOverrides[getTopicOverrideKey(`day-${dayData.day}`, unit.unitId)];
    if (!override) return unit;
    return {
      ...unit,
      youtubeUrl: override.videoUrl,
      youtubeVideoId: override.videoId,
      youtubeEmbedUrl: override.videoId
        ? `https://www.youtube-nocookie.com/embed/${override.videoId}`
        : '',
      youtubeTitle: override.videoTitle,
      freeBookChapter: override.bookTitle,
      freeSourceUrl: override.bookUrl,
      chapterProgressNote: override.bookChapter,
      shortNotes: {
        ...unit.shortNotes,
        detailedStudyNote: {
          overviewParagraphs: unit.shortNotes.detailedStudyNote?.overviewParagraphs ?? [],
          statutoryOrEmpiricalAnchors: unit.shortNotes.detailedStudyNote?.statutoryOrEmpiricalAnchors ?? [],
          authoritativeCitation: override.bookAuthor,
        },
      },
    };
  });
  const activeMasterOverride = activeMasterLevel
    ? topicOverrides[getTopicOverrideKey(`master-${activeMasterLevel}`, `master-${activeMasterLevel}-full-syllabus`)]
    : undefined;

  const canGoNext = activeMasterLevel
    ? activeMasterLevel < effectiveUnlockedMaster
    : dayData.day < effectiveUnlockedDay;
  const completedDaysCount = Object.values(userState.dayProgress).filter((d) => d.completed).length;
  const totalCompletionPercent = ((completedDaysCount / 730) * 100).toFixed(1);

  const directYoutubeUrl = dayData.slots.visualVideoAndMap30m.youtubeUrl;
  const embedYoutubeUrl = dayData.slots.visualVideoAndMap30m.youtubeEmbedUrl;

  const handleDownloadMicroNote = () => {
    const content = `# BharatIAS OpenDesk — Level ${dayData.day} Micro-Note\nTopic: ${dayData.topicTitle}\nGS Paper: ${dayData.gsPaper} | Subject: ${dayData.subject}\nBook: ${dayData.slots.staticBook90m.bookTitle}\n\n## 1-Page Micro-Note\n${microNote}\n`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safeUrl = sanitizeDownloadUrl(url);
    if (!safeUrl) {
      URL.revokeObjectURL(url);
      console.error('[BharatIAS] Generated notes download URL failed safety validation.');
      return;
    }
    const a = document.createElement('a');
    a.href = safeUrl;
    a.download = `BharatIAS-Level-${dayData.day}-Notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {activePodcasts.length > 0 && (
        <section aria-label="IAS Officer podcast broadcasts" className="space-y-3">
          {activePodcasts.map((podcast) => (
            <article key={podcast.id} className="overflow-hidden rounded-xl border border-[#B45309]/40 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                <div className="min-w-0">
                  <p className="font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-[#B45309]">IAS Officer Podcast</p>
                  <h2 className="mt-0.5 truncate text-sm font-bold text-[#0F172A] dark:text-white">{podcast.title}</h2>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">With {podcast.speaker}</p>
                </div>
                {podcast.isLive && <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-700 px-2.5 py-1 font-mono-code text-[9px] font-extrabold uppercase text-white"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />Live now</span>}
              </div>
              <div className="aspect-video bg-[#0F172A] sm:aspect-[16/7] lg:aspect-[16/6]">
                <iframe
                  title={`${podcast.title} — ${podcast.speaker}`}
                  src={buildYouTubeEmbedUrl(podcast.videoId) ?? undefined}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                  allowFullScreen
                />
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Compact Sticky-Friendly Level Navigator & 5-Rank Progression Header */}
      <section
        className={`rounded-xl border border-l-4 ${activeRank.panelBorderClass} p-4 sm:p-5 ${
          examActive ? 'hidden' : ''
        } ${darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'}`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400 bg-emerald-50 px-2.5 py-1 font-mono-code text-[10px] font-extrabold uppercase tracking-wide text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  ADMIN ALL-ACCESS
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono-code text-xs font-extrabold ${
                  darkMode ? activeRank.darkBadgeClass : activeRank.badgeClass
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                <span>{activeRank.name.toUpperCase()}</span>
              </span>

              <span className="rounded-md bg-[#0F172A] px-2.5 py-1 font-mono-code text-xs font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
                {activeMasterLevel
                  ? `MASTER ${activeMasterLevel} / 5`
                  : `LEVEL ${String(dayData.day).padStart(3, '0')} / 730`}
              </span>
              {!activeMasterLevel && dayData.day <= 60 && (
                <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono-code text-[9px] font-extrabold tracking-wide text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                  NCERT FOUNDATION • CLASS 10+ READY
                </span>
              )}

              <span className="rounded-md border border-amber-700/30 bg-[#FAF9F6] px-2.5 py-1 text-xs font-bold text-[#B45309] dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                {activeExamSpec.examTypeLabel}
              </span>

              {!activeMasterLevel && (
                <span className="rounded-md border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 text-xs font-bold text-[#1E293B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {dayData.gsPaper} • {dayData.subject}
                </span>
              )}

              <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 font-mono-code text-[10px] font-extrabold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                100% Free Open-Access UPSC Curriculum — Zero Paid Books or Subscriptions Required
              </span>
            </div>

            <h2 className="font-editorial mt-2.5 text-xl font-bold tracking-tight sm:text-2xl">
              {activeMasterLevel ? activeExamSpec.title : dayData.topicTitle}
            </h2>
            <p className="mt-1 font-mono-code text-xs text-slate-500 dark:text-slate-400">
              UNLOCKED: LEVEL {effectiveUnlockedDay} • CLEARED: {completedDaysCount}/730 (
              {totalCompletionPercent}%) • PASS THRESHOLD: ≥{PASS_THRESHOLD_PERCENT}%
              {effectiveUnlockedMaster > 0 && ` • MASTER UNLOCKED: ${effectiveUnlockedMaster}/5`}
            </p>
          </div>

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

        {/* 5-Rank Progression Strip (Gold -> Platinum -> Diamond -> Heroic -> Master 1-5) */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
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
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono-code text-[10px] font-extrabold transition ${
                  isActiveTier
                    ? darkMode
                      ? `${tier.darkBadgeClass} ring-2 ring-amber-400/50`
                      : `${tier.badgeClass} ring-2 ring-[#0F172A]/25`
                    : isTierUnlocked
                      ? darkMode
                        ? 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-amber-500'
                        : 'border-slate-200 bg-[#FAF9F6] text-slate-700 hover:border-slate-400'
                      : 'cursor-not-allowed border-slate-200/70 bg-slate-100/70 text-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-600'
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

      {/* Dismissible Welcome-to-Next-Level Momentum Strip after clearing previous Level */}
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
              className={`rounded-xl border border-l-4 border-l-[#B45309] p-4 shadow-xs ${
                darkMode
                  ? 'border-amber-800/70 bg-amber-950/25 text-slate-100'
                  : 'border-amber-200 bg-gradient-to-r from-[#FFFBEB] via-white to-emerald-50/40 text-[#0F172A]'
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
      <QuizGateSection
        key={activeMasterLevel ? `master-${activeMasterLevel}` : `quiz-day-${dayData.day}`}
        dayNumber={dayData.day}
        masterLevel={activeMasterLevel}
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

      {activeMasterOverride && !examActive && (
        <section className="overflow-hidden rounded-xl border border-[#B45309]/40 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700">
            <p className="font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-[#B45309]">Live Master Topic Override</p>
            <h2 className="mt-0.5 text-sm font-bold text-[#0F172A] dark:text-white">{activeMasterOverride.topicTitle}</h2>
            {(activeMasterOverride.bookTitle || activeMasterOverride.bookAuthor || activeMasterOverride.bookChapter) && (
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {[activeMasterOverride.bookTitle, activeMasterOverride.bookAuthor, activeMasterOverride.bookChapter].filter(Boolean).join(' · ')}
                {sanitizeHttpsUrl(activeMasterOverride.bookUrl) && <> · <a href={sanitizeHttpsUrl(activeMasterOverride.bookUrl) ?? undefined} target="_blank" rel="noreferrer" className="font-bold text-[#B45309] underline">Reference</a></>}
              </p>
            )}
          </div>
          {activeMasterOverride.videoId && (
            <div className="aspect-video bg-[#0F172A] sm:aspect-[16/7]">
              <iframe title={`${activeMasterOverride.videoTitle || activeMasterOverride.topicTitle} lecture`} src={buildYouTubeEmbedUrl(activeMasterOverride.videoId) ?? undefined} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation" allowFullScreen />
            </div>
          )}
        </section>
      )}

      {!activeMasterLevel && (
      <div className={examActive ? 'hidden' : 'space-y-5'}>
      {/* 3-Subject Weekly Rotation Administrative Briefing Cards */}
      {effectiveRotationSubjects.length > 0 && (
        <section
          className={`rounded-xl border p-4 sm:p-5 ${
            darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#0F172A] px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-amber-300 dark:bg-[#B45309] dark:text-white">
                  CYCLE {String(dayData.weekNumber).padStart(2, '0')} •{' '}
                  {dayData.day % 7 === 0
                    ? 'EVERY 7TH LEVEL (Simulation)'
                    : dayData.day % 2 === 1
                      ? 'ODD LEVEL (Group A)'
                      : 'EVEN LEVEL (Group B)'}
                </span>
                <span className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 font-mono-code text-[11px] font-bold text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  LEVEL {dayData.day} BRIEFING CAP: {dayData.totalDailyPages} PAGES
                </span>
              </div>
              <h3 className="font-editorial mt-2 text-base font-bold text-[#0F172A] dark:text-white">
                Level {dayData.day} Administrative Reading Briefs (3 Subjects × 5–7 Pages Each)
              </h3>
            </div>
            <span className="font-mono-code text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {activeRank.shortLabel} TIER • GRADUATION MOCK: LEVEL {activeRank.graduationLevel} (250Q)
            </span>
          </div>

          <div className="mt-4 space-y-4">
            {effectiveRotationSubjects.map((unit, idx) => {
              const unitKey = `${dayData.day}-${unit.subject}`;
              const readerMode = unitReaderModes[unitKey] ?? 'summary';
              const sn = unit.shortNotes;
              const isUnitRead = Boolean(readUnits[unitKey]);

              const summaryContent = (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
                  {/* Left Col: Plain-English Summary + Everyday Analogy + Prelims Trap + Mains Dimensions */}
                  <div className="space-y-3 md:col-span-1 lg:col-span-7">
                    <div
                      className={`rounded-xl border p-4 ${
                        darkMode
                          ? 'border-slate-800 bg-slate-900'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        3-Minute Plain-English Summary
                      </p>
                      <p className="font-editorial mt-1.5 text-sm leading-relaxed text-[#0F172A] dark:text-slate-100">
                        {sn.plainEnglishSummary}
                      </p>
                    </div>

                    <div
                      className={`rounded-xl border border-l-4 border-l-[#B45309] p-3.5 ${
                        darkMode
                          ? 'border-amber-900/70 bg-amber-950/25 text-slate-100'
                          : 'border-amber-200 bg-[#FAF9F6] text-[#0F172A]'
                      }`}
                    >
                      <p className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                        <Lightbulb className="h-3.5 w-3.5" />
                        <span>Everyday Analogy</span>
                      </p>
                      <p className="mt-1 break-words text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {sn.everydayAnalogy}
                      </p>
                    </div>

                    <div
                      className={`rounded-xl border border-l-4 border-l-[#B45309] p-3.5 ${
                        darkMode
                          ? 'border-rose-900/70 bg-rose-950/25 text-slate-100'
                          : 'border-amber-300 bg-amber-50/70 text-[#0F172A]'
                      }`}
                    >
                      <p className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>#1 UPSC Prelims Trap</span>
                      </p>
                      <p className="mt-1 break-words text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-200">
                        {sn.prelimsTrapNote}
                      </p>
                    </div>

                    {sn.mainsDimensions && sn.mainsDimensions.length > 0 && (
                      <div
                        className={`rounded-xl border border-l-4 border-l-[#0F172A] p-3.5 ${
                          darkMode
                            ? 'border-slate-700 bg-slate-900 text-slate-100'
                            : 'border-slate-200 bg-white text-[#0F172A]'
                        }`}
                      >
                        <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-amber-300">
                          Mains &amp; Analytical Dimensions ({sn.mainsDimensions.length})
                        </p>
                        <ul className="mt-2 space-y-1.5">
                          {sn.mainsDimensions.map((dim) => (
                            <li
                              key={dim.dimension}
                              className={`rounded-lg border px-3 py-2 break-words text-sm leading-relaxed ${
                                darkMode
                                  ? 'border-slate-800 bg-slate-950 text-slate-200'
                                  : 'border-slate-200/80 bg-[#FAF9F6] text-slate-700'
                              }`}
                            >
                              <span className="font-bold text-[#0F172A] dark:text-amber-300">
                                {dim.dimension}:{' '}
                              </span>
                              <span>{dim.point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Right Col: Checkable Crisp Revision Bullets + Key Terms Glossary */}
                  <div className="space-y-3 md:col-span-1 lg:col-span-5">
                    <div
                      className={`rounded-xl border p-3.5 ${
                        darkMode
                          ? 'border-slate-800 bg-slate-900'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                        High-Yield Revision Bullets ({sn.crispRevisionBullets.length})
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {sn.crispRevisionBullets.map((bullet, bIdx) => {
                          const bKey = `${dayData.day}-${unit.subject}-bullet-${bIdx}`;
                          const checked = Boolean(checkedRevisionBullets[bKey]);
                          return (
                            <button
                              key={bIdx}
                              type="button"
                              onClick={() =>
                                setCheckedRevisionBullets((prev) => ({
                                  ...prev,
                                  [bKey]: !prev[bKey],
                                }))
                              }
                              className={`flex min-h-[44px] w-full items-start gap-2 rounded-lg border px-3 py-2 text-left break-words text-sm leading-relaxed transition ${
                                checked
                                  ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 line-through dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300'
                                  : 'border-slate-200/80 bg-[#FAF9F6] text-slate-700 hover:border-[#B45309]/50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200'
                              }`}
                            >
                              <CheckCircle2
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                  checked ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                              <span>{bullet}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={`rounded-xl border p-3.5 ${
                        darkMode
                          ? 'border-slate-800 bg-slate-900'
                          : 'border-slate-200 bg-[#FAF9F6]'
                      }`}
                    >
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Key Terms Glossary
                      </p>
                      <dl className="mt-2 space-y-1.5">
                        {sn.keyTermsGlossary.map((item) => (
                          <div
                            key={item.term}
                            className={`rounded-lg border px-3 py-2 break-words text-sm ${
                              darkMode
                                ? 'border-slate-800 bg-slate-950'
                                : 'border-slate-200/80 bg-white'
                            }`}
                          >
                            <dt className="font-bold text-[#0F172A] dark:text-amber-300">
                              {item.term}
                            </dt>
                            <dd className="mt-0.5 text-slate-600 dark:text-slate-300">
                              {item.meaning}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </div>
              );

              const textbookContent = (
                <div
                  className={`rounded-xl border p-4 ${
                    darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-400">
                        Assigned Textbook Chapter • {unit.pageRange} ({unit.pageCount} Pages)
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#0F172A] dark:text-white">
                        {unit.freeBookChapter} •{' '}
                        <span className="font-mono-code text-[#B45309] dark:text-amber-400">
                          {unit.chapterProgressNote}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFocusReader({ unitIndex: idx, mode: 'textbook' })}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#B45309] bg-[#B45309] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-amber-800"
                    >
                      <BookOpen className="h-3 w-3" />
                      <span>Open Full Free Text</span>
                    </button>
                  </div>

                  {/* Subheading Checklist */}
                  <div className="mt-3 space-y-1.5 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                    <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Subheading Checklist ({unit.minutesAllocated} Min)
                    </p>
                    {unit.subheadings.map((sub, sIdx) => {
                      const subKey = `${dayData.day}-${unit.subject}-${sIdx}`;
                      const checked = Boolean(checkedSubheadings[subKey]);
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() =>
                            setCheckedSubheadings((prev) => ({
                              ...prev,
                              [subKey]: !prev[subKey],
                            }))
                          }
                          className={`flex min-h-[44px] w-full items-start gap-2 rounded-lg border px-3 py-2 text-left break-words text-sm leading-relaxed transition ${
                            checked
                              ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 line-through dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300'
                              : 'border-slate-200/80 bg-[#FAF9F6] text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                          }`}
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              checked ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                          <span>{sub}</span>
                        </button>
                      );
                    })}
                  </div>

                  {sn.detailedStudyNote && (
                    <div className="mt-3 space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                        Detailed Academic Study Note
                      </p>
                      {sn.detailedStudyNote.overviewParagraphs.map((para, pIdx) => (
                        <p
                          key={pIdx}
                          className="font-editorial break-words text-sm leading-relaxed text-[#0F172A] dark:text-slate-200"
                        >
                          {para}
                        </p>
                      ))}
                      {sn.detailedStudyNote.statutoryOrEmpiricalAnchors.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {sn.detailedStudyNote.statutoryOrEmpiricalAnchors.map((anc) => (
                            <span
                              key={anc}
                              className={`font-mono-code rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                darkMode
                                  ? 'border-slate-700 bg-slate-950 text-amber-300'
                                  : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A]'
                              }`}
                            >
                              {anc}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="text-[10px] italic text-slate-500 dark:text-slate-400">
                        Reference: {sn.detailedStudyNote.authoritativeCitation}
                      </p>
                    </div>
                  )}
                </div>
              );

              return (
                <div
                  key={unit.subject}
                  className={`overflow-hidden rounded-xl border ${
                    darkMode
                      ? 'border-slate-800 bg-slate-950/60'
                      : 'border-slate-200 bg-[#FAF9F6]'
                  }`}
                >
                  {/* Briefing Card Top Strip + Dedicated Reader Launchers & Segmented Switcher */}
                  <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-amber-400">
                            0{idx + 1} • {unit.subject}
                          </span>
                          {unit.unitId === dayData.anchorUnitId && (
                            <span className="font-mono-code rounded-md bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300 dark:bg-[#B45309] dark:text-white">
                              Lead Focus • {unit.gsPaper}
                            </span>
                          )}
                          <span className="font-mono-code rounded-md border border-amber-700/30 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#B45309] dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            {unit.pageRange} • {unit.pageCount}P
                          </span>
                          {unit.tier && (
                            <span className="font-mono-code rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                              {unit.tier} Tier
                            </span>
                          )}
                          {isUnitRead && (
                            <span className="font-mono-code rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              Read ✓
                            </span>
                          )}
                          <span className="font-mono-code text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            {unit.chapterProgressNote}
                          </span>
                        </div>
                        <p className="font-editorial mt-1 text-base font-bold leading-snug text-[#0F172A] dark:text-white">
                          {unit.topicFocus}
                        </p>
                      </div>

                      {/* Header Distraction-Free Reader Launchers */}
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:shrink-0 lg:flex-wrap lg:items-center">
                        <button
                          type="button"
                          onClick={() => setFocusReader({ unitIndex: idx, mode: 'summary' })}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#1E293B] dark:border dark:border-[#B45309] dark:hover:bg-slate-800"
                        >
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                          <span>Open Summary &amp; Short Notes →</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFocusReader({ unitIndex: idx, mode: 'textbook' })}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs font-bold text-[#0F172A] transition hover:border-[#B45309] hover:bg-amber-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                          <span>Read Full Textbook</span>
                        </button>
                      </div>
                    </div>

                    {/* Inline Dual-View Segmented Switcher */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        className={`inline-flex flex-wrap items-center gap-1 rounded-lg border p-1 ${
                          darkMode
                            ? 'border-slate-700 bg-slate-950'
                            : 'border-slate-200 bg-[#FAF9F6]'
                        }`}
                        role="tablist"
                        aria-label={`${unit.subject} reader mode`}
                      >
                        {(
                          [
                            { id: 'summary', label: 'Easy Summary & Short Notes', icon: Sparkles },
                            { id: 'textbook', label: 'Full Textbook Reading', icon: BookOpen },
                            { id: 'split', label: 'Split / Print Notes', icon: Columns2 },
                          ] as const
                        ).map((tab) => {
                          const TabIcon = tab.icon;
                          const active = readerMode === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() =>
                                setUnitReaderModes((prev) => ({
                                  ...prev,
                                  [unitKey]: tab.id,
                                }))
                              }
                              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-bold transition ${
                                active
                                  ? 'bg-[#0F172A] text-amber-300 shadow-xs dark:bg-[#B45309] dark:text-white'
                                  : 'text-slate-600 hover:bg-white hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800'
                              }`}
                            >
                              <TabIcon className="h-3.5 w-3.5" />
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {readerMode === 'split' && (
                        <button
                          type="button"
                          onClick={() => printUnitNotes(dayData.day, unit)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#B45309] bg-[#B45309] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-amber-800"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Print Notes</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Card Body: Dual-View Reader */}
                  <div className="p-4">
                    {readerMode === 'summary' && summaryContent}
                    {readerMode === 'textbook' && textbookContent}
                    {readerMode === 'split' && (
                      <div className="space-y-4">
                        {textbookContent}
                        {summaryContent}
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="flex flex-col gap-2.5 border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
                      <button
                        type="button"
                        onClick={() => setFocusReader({ unitIndex: idx, mode: 'summary' })}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#1E293B] dark:border dark:border-[#B45309]"
                      >
                        <Sparkles className="h-3 w-3 shrink-0 text-[#B45309]" />
                        <span>Open Summary &amp; Short Notes →</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFocusReader({ unitIndex: idx, mode: 'textbook' })}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-[#FAF9F6] px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A] transition hover:border-[#B45309] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <BookOpen className="h-3 w-3 shrink-0 text-[#B45309]" />
                        <span>Read Full Textbook</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFocusReader({ unitIndex: idx, mode: 'textbook' })}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#B45309] bg-[#B45309] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-amber-800"
                      >
                        <BookOpen className="h-3 w-3 shrink-0" />
                        <span>Free Text</span>
                      </button>
                      <button
                        type="button"
                        disabled={!unit.youtubeVideoId}
                        onClick={() =>
                          setActiveVideo({
                            subject: unit.subject,
                            title: unit.youtubeTitle,
                            channel: unit.youtubeChannel,
                            videoId: unit.youtubeVideoId,
                            startSeconds: unit.startSeconds,
                            endSeconds: unit.endSeconds,
                            youtubeUrl: unit.youtubeUrl,
                            youtubeEmbedUrl: unit.youtubeEmbedUrl,
                          })
                        }
                        className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-45 ${
                          activeVideo?.videoId === unit.youtubeVideoId &&
                          activeVideo?.startSeconds === unit.startSeconds &&
                          activeVideo?.subject === unit.subject
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-[#0F172A] hover:bg-[#1E293B] dark:bg-slate-700 dark:hover:bg-slate-600'
                        }`}
                      >
                        <Youtube className="h-3 w-3 text-amber-400" />
                        <span>Watch Concept Video</span>
                      </button>
                    </div>
                    <p className="font-mono-code text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      {unit.youtubeChannel} · {formatVideoTime(unit.startSeconds)}–
                      {formatVideoTime(unit.endSeconds)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Docked Concept Lecture Viewer */}
          {activeVideo && (
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-700 bg-[#0F172A] shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-[#B45309] bg-[#B45309]/20 px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase text-amber-300">
                      DOCKED LECTURE • {activeVideo.subject}
                    </span>
                    <span className="text-xs font-semibold text-slate-300">
                      {activeVideo.channel}
                    </span>
                    <span className="rounded-md bg-[#1E293B] px-2 py-0.5 font-mono-code text-[10px] text-amber-300">
                      {formatVideoTime(activeVideo.startSeconds)}–
                      {formatVideoTime(activeVideo.endSeconds)}
                    </span>
                  </div>
                  <p className="font-editorial mt-1 truncate text-sm font-bold text-white">
                    {activeVideo.title}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={sanitizeHttpsUrl(activeVideo.youtubeUrl) ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#B45309] bg-[#B45309] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-800"
                  >
                    <Youtube className="h-3.5 w-3.5" />
                    <span>Open on YouTube</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveVideo(null)}
                    aria-label="Close inline concept video"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#1E293B] px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              </div>
              <iframe
                key={`${activeVideo.videoId}-${activeVideo.startSeconds}-${activeVideo.endSeconds}`}
                title={activeVideo.title}
                className="aspect-video w-full bg-black"
                src={
                  buildYouTubeEmbedUrl(activeVideo.videoId, {
                    start: activeVideo.startSeconds,
                    end: activeVideo.endSeconds,
                    autoplay: true,
                  }) ??
                  sanitizeYouTubeEmbedUrl(activeVideo.youtubeEmbedUrl) ??
                  undefined
                }
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
                sandbox="allow-scripts allow-same-origin allow-presentation"
                allowFullScreen
              />
              <div className="flex items-center justify-between bg-[#0F172A] px-4 py-2 text-[11px] text-slate-400">
                <span>
                  Creator restriction fallback: click &ldquo;Open on YouTube&rdquo; to play at exact timestamp.
                </span>
                <span className="font-mono-code text-slate-500">
                  VIDEO ID: {activeVideo.videoId} @ {activeVideo.startSeconds}S
                </span>
              </div>
            </div>
          )}
        </section>
      )}

      {/* World Bank Live India Economy Macro Card on Economy Study Days or Group B Rotation */}
      {(dayData.subject.toLowerCase().includes('econom') ||
        dayData.topicTitle.toLowerCase().includes('budget') ||
        dayData.topicTitle.toLowerCase().includes('gdp') ||
        dayData.rotationGroup === 'Group B (Tue/Thu/Sat)') && (
        <IndiaMacroWidget darkMode={darkMode} />
      )}

      {/* 12-Column Command Center Grid: Tablet 2-col, Desktop 12-col */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
        {/* SLOT 1 (45m): Editorial & Current Affairs */}
        <article
          className={`flex flex-col justify-between rounded-xl border p-5 lg:col-span-5 ${
            darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-2.5 py-1 font-mono-code text-[11px] font-bold text-white dark:bg-slate-800">
                <Newspaper className="h-3.5 w-3.5 text-amber-400" />
                SLOT 01 • 45 MIN • POLICY BRIEF
              </span>
              <button
                type="button"
                onClick={() => onToggleSlot(dayData.day, 'slot1')}
                className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  progress.slotChecks.slot1
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{progress.slotChecks.slot1 ? 'Completed' : 'Mark Done'}</span>
              </button>
            </div>

            <h3 className="font-editorial mt-3 text-lg font-bold leading-snug">
              {dayData.slots.editorial45m.headline}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {dayData.slots.editorial45m.brief}
            </p>

            <div className="mt-3 rounded-xl border border-sky-200/70 bg-sky-50/60 p-3 text-xs leading-relaxed text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
              <strong className="uppercase tracking-wider">PIB / PRS Policy Synthesis: </strong>
              {dayData.slots.editorial45m.pibPrsNote}
            </div>

            <div className="mt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                3 Mains-Ready Takeaways
              </h4>
              <ul className="mt-2 space-y-2">
                {dayData.slots.editorial45m.mainsTakeaways.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed sm:text-sm">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                      {idx + 1}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>

        {/* SLOT 2 (90m): Static Book Deep-Dive + 1-Page Micro-Note Editor */}
        <article
          className={`flex flex-col justify-between rounded-xl border p-5 lg:col-span-7 ${
            darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
          }`}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0F172A] px-2.5 py-1 font-mono-code text-[11px] font-bold text-white dark:bg-slate-800">
                <BookOpen className="h-3.5 w-3.5 text-amber-400" />
                SLOT 02 • 90 MIN • STATIC TEXT &amp; MICRO-NOTE
              </span>
              <button
                type="button"
                onClick={() => onToggleSlot(dayData.day, 'slot2')}
                className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  progress.slotChecks.slot2
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{progress.slotChecks.slot2 ? 'Completed' : 'Mark Done'}</span>
              </button>
            </div>

            <div className="mt-3 rounded-xl border border-amber-200/70 bg-amber-50/40 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{dayData.slots.staticBook90m.bookTitle}</p>
                  <p className="mt-0.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                    Target: {dayData.slots.staticBook90m.chapterAndPages}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const anchorIdx = Math.max(
                        0,
                        effectiveRotationSubjects.findIndex((u) => u.unitId === dayData.anchorUnitId)
                      );
                      setFocusReader({ unitIndex: anchorIdx, mode: 'textbook' });
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Open Free Book Source</span>
                  </button>
                  {dayData.slots.staticBook90m.researchPaperLinkId && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenResearchPaper(dayData.slots.staticBook90m.researchPaperLinkId!)
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Open Policy Digest</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {dayData.slots.staticBook90m.keyConcepts.map((concept, idx) => (
                  <span
                    key={idx}
                    className="rounded-md bg-white/90 px-2.5 py-1 text-xs text-slate-700 ring-1 ring-amber-200/80 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                  >
                    • {concept}
                  </span>
                ))}
              </div>
            </div>

            {/* 1-Page Micro-Note Editor */}
            <div className="mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`micronote-${dayData.day}`}
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  Built-In 1-Page Micro-Note Editor (Auto-Saved Offline)
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono-code text-xs text-slate-500 dark:text-slate-400">
                    {noteWordCount} words
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadMicroNote}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export .md</span>
                  </button>
                </div>
              </div>
              <textarea
                id={`micronote-${dayData.day}`}
                value={microNote}
                onChange={(e) => onUpdateMicroNote(dayData.day, e.target.value, dayData.subject)}
                rows={7}
                placeholder={`Write your Level ${dayData.day} crisp 1-page micro-notes here (Articles, definitions, Prelims exceptions, flowcharts)... Saved automatically in your browser!`}
                className={`mt-2 w-full rounded-xl border p-3.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  darkMode
                    ? 'border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500'
                    : 'border-slate-200 bg-stone-50/70 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>
          </div>
        </article>

        {/* SLOT 3 (30m): Compulsory Visual YouTube Video + Interactive Map Drill */}
        <article
          className={`rounded-xl border p-5 lg:col-span-12 ${
            darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'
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
                  {dayData.slots.visualVideoAndMap30m.channel}
                </span>
                <h3 className="mt-1 text-base font-bold leading-snug">
                  {dayData.slots.visualVideoAndMap30m.youtubeTitle}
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
              <button
                type="button"
                onClick={() => setShowInlineYouTubeFrame((v) => !v)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700"
              >
                <Youtube className="h-4 w-4" />
                <span>{showInlineYouTubeFrame ? 'Hide Inline Concept Video' : 'Watch Concept Video'}</span>
              </button>
              <a
                href={sanitizeHttpsUrl(directYoutubeUrl) ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
              >
                <span>Open on YouTube</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {showInlineYouTubeFrame && embedYoutubeUrl && (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-700 bg-black">
                <iframe
                  key={`${dayData.slots.visualVideoAndMap30m.youtubeVideoId}-${dayData.slots.visualVideoAndMap30m.startSeconds}-${dayData.slots.visualVideoAndMap30m.endSeconds}`}
                  title={dayData.slots.visualVideoAndMap30m.youtubeTitle}
                  className="aspect-video w-full"
                  src={
                    buildYouTubeEmbedUrl(dayData.slots.visualVideoAndMap30m.youtubeVideoId, {
                      start: dayData.slots.visualVideoAndMap30m.startSeconds,
                      end: dayData.slots.visualVideoAndMap30m.endSeconds,
                      autoplay: true,
                    }) ??
                    sanitizeYouTubeEmbedUrl(embedYoutubeUrl) ??
                    undefined
                  }
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-scripts allow-same-origin allow-presentation"
                  allowFullScreen
                />
                <div className="flex items-center justify-between bg-slate-900 px-3 py-1.5 text-[11px] text-slate-400">
                  <span>Embedding restricted by creator? Click &ldquo;Open on YouTube&rdquo; above.</span>
                  <span className="font-mono text-slate-500">
                    ID: {dayData.slots.visualVideoAndMap30m.youtubeVideoId} (
                    {formatVideoTime(dayData.slots.visualVideoAndMap30m.startSeconds)}–
                    {formatVideoTime(dayData.slots.visualVideoAndMap30m.endSeconds)})
                  </span>
                </div>
              </div>
            )}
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

      {/* Dedicated Daily UPSC Mains Exam & Handwritten Paper Evaluator */}
      <DailyMainsExamDesk
        dayData={dayData}
        aspirantRollId={aspirantRollId}
        typedAnswer={mainsAnswer}
        onUpdateTypedAnswer={onUpdateMainsAnswer}
        onSubmissionCompleted={() => {
          if (!progress.slotChecks.slot4) {
            onToggleSlot(dayData.day, 'slot4');
          }
        }}
        darkMode={darkMode}
      />
      </div>
      )}

      {activeMasterLevel && !examActive && (
        <section
          className={`rounded-xl border border-l-4 border-l-[#0F172A] p-5 ${
            darkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
          }`}
        >
          <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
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
                      ? 'border-[#0F172A] bg-[#FAF9F6] ring-2 ring-[#B45309]/40 dark:bg-slate-800'
                      : unlocked
                        ? 'border-slate-200 bg-white hover:border-[#B45309] dark:border-slate-700 dark:bg-slate-950'
                        : 'cursor-not-allowed border-slate-200 bg-slate-100/70 opacity-60 dark:border-slate-800 dark:bg-slate-950/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono-code text-[11px] font-bold">
                    <span>MASTER {m}</span>
                    {mProg?.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : !unlocked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#0F172A] dark:text-white">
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

      <WeaknessRepairQueue darkMode={darkMode} />

      {focusReader && effectiveRotationSubjects.length > 0 && (
        <SubjectFocusReaderModal
          open={Boolean(focusReader)}
          dayNumber={dayData.day}
          rankLabel={activeRank.shortLabel}
          units={effectiveRotationSubjects}
          initialUnitIndex={focusReader.unitIndex}
          initialMode={focusReader.mode}
          darkMode={darkMode}
          readUnits={readUnits}
          onToggleReadUnit={(uKey) =>
            setReadUnits((prev) => ({
              ...prev,
              [uKey]: !prev[uKey],
            }))
          }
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
          onPrintNotes={printUnitNotes}
          onOpenVideo={(unit) =>
            setActiveVideo({
              subject: unit.subject,
              title: unit.youtubeTitle,
              channel: unit.youtubeChannel,
              videoId: unit.youtubeVideoId,
              startSeconds: unit.startSeconds,
              endSeconds: unit.endSeconds,
              youtubeUrl: unit.youtubeUrl,
              youtubeEmbedUrl: unit.youtubeEmbedUrl,
            })
          }
          onClose={() => setFocusReader(null)}
          isSchoolFoundationMode={isSchoolFoundationMode}
          academicStage={academicStage}
          isAdmin={isAdmin}
          levelId={`day-${dayData.day}`}
          onEditTopicOverride={onEditTopicOverride}
        />
      )}
    </div>
  );
}
