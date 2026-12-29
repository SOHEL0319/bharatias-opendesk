import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Heart,
  Lock,
  Mail,
  MailOpen,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { AcademyReadingTab, AcademyThreeTierView } from '../components/AcademyThreeTierView';
import { QuizGateSection } from '../components/QuizGateSection';
import { triggerSpecialHeartBurst } from '../components/SpecialAtmosphere';
import { AppUserState, DayCurriculum, MalpracticeLogEntry, RotationSubjectUnit } from '../types/curriculum';
import { getDefaultDayProgress, PASS_THRESHOLD_PERCENT } from '../utils/unlockGate';
import { exportLevelUnitPdf } from '../utils/studyPdfExports';
import {
  getDailyCoupleGreeting,
  getScratchNoteForLevel,
  getUnit3EnvelopeForLevel,
} from './coupleRewards';
import { CoupleScratchNoteCard } from './CoupleScratchNoteCard';
import { CouplePortalState } from './coupleStorage';

const SocraticDoubtTutor = lazy(() =>
  import('../components/SocraticDoubtTutor').then((m) => ({
    default: m.SocraticDoubtTutor,
  })),
);

interface CoupleStudyViewProps {
  dayData: DayCurriculum;
  userState: AppUserState;
  coupleState: CouplePortalState;
  uid: string;
  aspirantRollId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  darkMode: boolean;
  onSelectDay: (day: number) => void;
  onUnitCompleted: (day: number, unit: RotationSubjectUnit) => void;
  onScratchRevealed: (levelNumber: number, tag: string, note: string) => void;
  onEnvelopeOpened: (levelNumber: number, title: string, message: string) => void;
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
    },
  ) => void;
  onProceedToNextLevel: (nextLevel: number) => void;
  onExamOpenChange: (open: boolean) => void;
}

export function CoupleStudyView({
  dayData,
  userState,
  coupleState,
  uid,
  aspirantRollId,
  studentName,
  studentPhotoUrl,
  darkMode,
  onSelectDay,
  onUnitCompleted,
  onScratchRevealed,
  onEnvelopeOpened,
  onQuizEvaluated,
  onProceedToNextLevel,
  onExamOpenChange,
}: CoupleStudyViewProps) {
  const storageScope = uid || aspirantRollId || 'couple';
  const readStorageKey = `bharatias_couple_units_done_v1_${storageScope}`;

  const [completedUnitsMap, setCompletedUnitsMap] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(readStorageKey);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(readStorageKey, JSON.stringify(completedUnitsMap));
    } catch {
    }
  }, [readStorageKey, completedUnitsMap]);

  const units = useMemo(() => dayData.rotationSubjects.slice(0, 3), [dayData.rotationSubjects]);
  const [expandedUnitIdx, setExpandedUnitIdx] = useState<number | null>(0);
  const [unitTabs, setUnitTabs] = useState<Record<string, AcademyReadingTab>>({});
  const [checkedBullets, setCheckedBullets] = useState<Record<string, boolean>>({});
  const [checkedSubheadings, setCheckedSubheadings] = useState<Record<string, boolean>>({});
  const [mentorUnit, setMentorUnit] = useState<{
    unit: RotationSubjectUnit;
    sectionTitle?: string;
  } | null>(null);
  const quizRef = useRef<HTMLDivElement | null>(null);

  const dayProgress = userState.dayProgress[dayData.day] ?? getDefaultDayProgress();
  const levelAlreadyCleared = Boolean(dayProgress.completed);

  const isUnitDone = (idx: number): boolean => {
    const unit = units[idx];
    if (!unit) return false;
    const key = `${dayData.day}-${unit.unitId}`;
    return Boolean(completedUnitsMap[key]) || levelAlreadyCleared;
  };

  const unit1Done = isUnitDone(0);
  const unit2Done = isUnitDone(1);
  const unit3Done = isUnitDone(2);

  const isUnitUnlocked = (idx: number): boolean => {
    if (levelAlreadyCleared || idx === 0) return true;
    if (idx === 1) return unit1Done;
    if (idx === 2) return unit2Done;
    return false;
  };

  const completedCount = [unit1Done, unit2Done, unit3Done].filter(Boolean).length;
  const progressPct = units.length > 0 ? Math.round((completedCount / units.length) * 100) : 0;
  const quizUnlocked = completedCount >= units.length && units.length > 0;

  useEffect(() => {
    if (!unit1Done) {
      setExpandedUnitIdx(0);
    } else if (!unit2Done) {
      setExpandedUnitIdx(1);
    } else if (!unit3Done) {
      setExpandedUnitIdx(2);
    } else {
      setExpandedUnitIdx(null);
    }
  }, [dayData.day]);

  const greetingText = useMemo(() => getDailyCoupleGreeting(dayData.day), [dayData.day]);
  const scratchData = useMemo(() => getScratchNoteForLevel(dayData.day), [dayData.day]);
  const envelopeData = useMemo(() => getUnit3EnvelopeForLevel(dayData.day), [dayData.day]);

  const isScratchRevealed = Boolean(coupleState.scratchedLevels[dayData.day]);
  const isEnvelopeOpened = Boolean(coupleState.openedEnvelopes[dayData.day]);

  const handleCompleteUnit = (idx: number) => {
    const unit = units[idx];
    if (!unit) return;
    const key = `${dayData.day}-${unit.unitId}`;
    const already = Boolean(completedUnitsMap[key]);
    if (!already) {
      setCompletedUnitsMap((prev) => ({ ...prev, [key]: true }));
      onUnitCompleted(dayData.day, unit);
    }

    if (idx === 0) {
      triggerSpecialHeartBurst({
        kind: 'unit',
        message: "One down, my love — you're glowing already",
      });
      setExpandedUnitIdx(1);
    } else if (idx === 1) {
      triggerSpecialHeartBurst({
        kind: 'unit',
        message: 'Two down — scratch your mini surprise below!',
      });
      setExpandedUnitIdx(2);
    } else if (idx === 2) {
      triggerSpecialHeartBurst({
        kind: 'unit',
        message: 'All 3 units done — your envelope & Prelims Gate are open!',
      });
      setExpandedUnitIdx(null);
      window.setTimeout(() => {
        quizRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 260);
    }
  };

  const cardSurface = darkMode
    ? 'border-white/10 bg-zinc-900/75 text-zinc-100 backdrop-blur-xl'
    : 'border-rose-200/80 bg-white/85 text-slate-900 shadow-sm backdrop-blur-xl';

  return (
    <div className="mx-auto w-full max-w-3xl space-y-3.5 pb-36 md:space-y-4 md:pb-12">
      <div
        className={`rounded-2xl border p-4 backdrop-blur-xl ${
          darkMode
            ? 'border-[#ff4d8d]/35 bg-[#09090b]/85 text-zinc-100 ring-1 ring-[#38bdf8]/20'
            : 'border-rose-200 bg-gradient-to-r from-rose-50/90 via-white/95 to-sky-50/90 text-slate-900 shadow-xs'
        }`}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ff4d8d]/15 text-[#ff4d8d]">
            <Heart className="special-heartbeat-pulse h-4 w-4 fill-current" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#ff4d8d]">
              Daily Note For You
            </p>
            <p className="mt-1 text-sm leading-relaxed">{greetingText}</p>
          </div>
        </div>
      </div>

      <section className={`relative overflow-hidden rounded-3xl border p-4 sm:p-5 ${cardSurface}`}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ff4d8d] via-fuchsia-400 to-[#38bdf8]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[#ff4d8d]/35 bg-[#ff4d8d]/15 px-3 py-0.5 font-mono-code text-[11px] font-bold text-[#ff4d8d]">
              Level {dayData.day} / 730
            </span>
            {levelAlreadyCleared && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-400">
                <CheckCircle2 className="h-3 w-3" />
                <span>Cleared</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={dayData.day <= 1}
              onClick={() => onSelectDay(Math.max(1, dayData.day - 1))}
              aria-label="Previous level"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-current/15 bg-current/5 transition hover:bg-current/10 disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={dayData.day >= userState.unlockedUpToDay}
              onClick={() => onSelectDay(Math.min(userState.unlockedUpToDay, dayData.day + 1))}
              aria-label="Next unlocked level"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-current/15 bg-current/5 transition hover:bg-current/10 disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <h2 className="mt-2.5 truncate text-lg font-bold tracking-tight sm:text-xl">
          {dayData.topicTitle}
        </h2>

        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className={darkMode ? 'text-zinc-300' : 'text-slate-600'}>
              {completedCount} of {units.length} Reading Units Complete
            </span>
            <span className="font-mono-code font-bold text-[#ff4d8d]">{progressPct}%</span>
          </div>
          <div
            className={`h-2 w-full overflow-hidden rounded-full ${
              darkMode ? 'bg-zinc-800' : 'bg-rose-100'
            }`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] transition-[width] duration-500 ease-out"
              style={{ width: `${Math.max(6, progressPct)}%` }}
            />
          </div>
        </div>
      </section>

      <div className="space-y-3">
        {units.map((unit, idx) => {
          const unlocked = isUnitUnlocked(idx);
          const done = isUnitDone(idx);
          const isExpanded = unlocked && expandedUnitIdx === idx;
          const unitKey = `${dayData.day}-${unit.unitId}`;
          const activeTab: AcademyReadingTab = unitTabs[unitKey] ?? 'detailed-notes';

          return (
            <div key={unit.unitId} className="space-y-3">
              <section
                className={`overflow-hidden rounded-2xl border transition-all ${cardSurface} ${
                  done
                    ? 'border-emerald-400/35'
                    : isExpanded
                      ? 'border-[#ff4d8d]/45 ring-1 ring-[#ff4d8d]/20'
                      : ''
                }`}
              >
                <button
                  type="button"
                  disabled={!unlocked}
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedUnitIdx((prev) => (prev === idx ? null : idx))}
                  className={`flex min-h-[60px] w-full items-center justify-between gap-3 p-4 text-left transition ${
                    !unlocked ? 'cursor-not-allowed opacity-65' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono-code text-xs font-bold ${
                        done
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : unlocked
                            ? 'bg-gradient-to-br from-[#ff4d8d]/25 to-[#38bdf8]/20 text-[#ff4d8d]'
                            : 'bg-zinc-800/70 text-zinc-400'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : unlocked ? (
                        `0${idx + 1}`
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#38bdf8]">
                          Unit 0{idx + 1} · {unit.subject}
                        </span>
                        <span className="text-[10px] opacity-70">· {unit.minutesAllocated}m</span>
                      </div>
                      <p className="mt-0.5 truncate text-sm font-bold sm:text-base">
                        {unit.topicFocus}
                      </p>
                      {!unlocked && (
                        <p className="mt-0.5 text-[11px] opacity-75">
                          Complete Unit 0{idx} to unlock this reading unit
                        </p>
                      )}
                    </div>
                  </div>

                  {unlocked && (
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180 text-[#ff4d8d]' : 'opacity-65'
                      }`}
                    />
                  )}
                </button>

                <div className="anim-accordion" data-open={isExpanded ? 'true' : 'false'}>
                  <div className="anim-accordion-inner">
                    <div
                      className={`space-y-4 border-t p-4 ${
                        darkMode ? 'border-white/10' : 'border-rose-100'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div
                          role="tablist"
                          className={`inline-flex flex-wrap gap-1 rounded-xl border p-1 ${
                            darkMode ? 'border-white/10 bg-[#09090b]' : 'border-rose-200 bg-rose-50/70'
                          }`}
                        >
                          {(
                            [
                              { id: 'detailed-notes', label: 'Detailed Notes', icon: FileText },
                              { id: 'short-notes', label: 'Short Notes', icon: Zap },
                              { id: 'full-textbook', label: 'Full Textbook', icon: BookOpen },
                            ] as const
                          ).map((tab) => {
                            const Icon = tab.icon;
                            const active = activeTab === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() =>
                                  setUnitTabs((prev) => ({ ...prev, [unitKey]: tab.id }))
                                }
                                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                                  active
                                    ? 'bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] text-white'
                                    : 'opacity-75 hover:opacity-100'
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{tab.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setMentorUnit({ unit })}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#ff4d8d]/40 bg-[#ff4d8d]/15 px-3 text-xs font-semibold text-[#ff4d8d] transition hover:bg-[#ff4d8d]/25"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Ask Mentor</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void exportLevelUnitPdf(dayData.day, unit, activeTab)}
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                              darkMode
                                ? 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
                                : 'border-rose-200 bg-rose-50 text-slate-700 hover:bg-rose-100'
                            }`}
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </div>

                      <div
                        className={`rounded-2xl border p-3.5 sm:p-4 ${
                          darkMode ? 'border-white/10 bg-[#09090b]/70' : 'border-rose-100 bg-white'
                        }`}
                      >
                        <AcademyThreeTierView
                          dayNumber={dayData.day}
                          unit={unit}
                          activeTab={activeTab}
                          darkMode={darkMode}
                          checkedBullets={checkedBullets}
                          onToggleBullet={(k) =>
                            setCheckedBullets((prev) => ({ ...prev, [k]: !prev[k] }))
                          }
                          checkedSubheadings={checkedSubheadings}
                          onToggleSubheading={(k) =>
                            setCheckedSubheadings((prev) => ({ ...prev, [k]: !prev[k] }))
                          }
                          onAskMentor={(sectionTitle) => setMentorUnit({ unit, sectionTitle })}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCompleteUnit(idx)}
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95 active:scale-[0.98]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          {done
                            ? idx < 2
                              ? `Unit 0${idx + 1} Done · Open Unit 0${idx + 2}`
                              : 'All Units Done · Jump to Quiz'
                            : idx === 0
                              ? 'Complete Unit 01 & Unlock Unit 02'
                              : idx === 1
                                ? 'Complete Unit 02 & Unlock Surprise'
                                : 'Complete Unit 03 & Unlock Quiz'}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {idx === 1 && unit2Done && (
                <CoupleScratchNoteCard
                  levelNumber={dayData.day}
                  tag={scratchData.tag}
                  note={scratchData.note}
                  alreadyRevealed={isScratchRevealed}
                  darkMode={darkMode}
                  onRevealed={() =>
                    onScratchRevealed(dayData.day, scratchData.tag, scratchData.note)
                  }
                />
              )}

              {idx === 2 && unit3Done && (
                <div
                  className={`animate-modal-enter overflow-hidden rounded-2xl border backdrop-blur-xl ${
                    darkMode
                      ? 'border-[#38bdf8]/40 bg-zinc-900/90 text-zinc-100'
                      : 'border-sky-200 bg-white/90 text-slate-900 shadow-sm'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!isEnvelopeOpened) {
                        onEnvelopeOpened(dayData.day, envelopeData.title, envelopeData.message);
                        triggerSpecialHeartBurst({
                          kind: 'hug',
                          message: 'Envelope saved to Our Notes',
                        });
                      }
                    }}
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-white/[0.04]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#38bdf8]/35 bg-[#38bdf8]/15 text-[#38bdf8]">
                        {isEnvelopeOpened ? (
                          <MailOpen className="h-5 w-5" />
                        ) : (
                          <Mail className="h-5 w-5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#38bdf8]">
                          Unit 03 Unlocked Envelope
                        </p>
                        <p className="truncate text-sm font-bold">{envelopeData.title}</p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full border border-[#ff4d8d]/40 bg-[#ff4d8d]/15 px-3 py-1 text-[11px] font-semibold text-[#ff4d8d]">
                      {isEnvelopeOpened ? 'Opened' : 'Tap to Open'}
                    </span>
                  </button>

                  {isEnvelopeOpened && (
                    <div
                      className={`border-t px-4 py-3.5 text-sm leading-relaxed ${
                        darkMode ? 'border-white/10 text-zinc-200' : 'border-sky-100 text-slate-700'
                      }`}
                    >
                      {envelopeData.message}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div ref={quizRef} className="scroll-mt-20">
        {quizUnlocked ? (
          <div className="rounded-3xl p-0.5 bg-gradient-to-r from-[#ff4d8d]/50 via-fuchsia-500/40 to-[#38bdf8]/50 shadow-lg">
            <div className="rounded-[22px] overflow-hidden">
              <QuizGateSection
                key={`couple-quiz-${dayData.day}`}
                dayNumber={dayData.day}
                uid={uid}
                aspirantRollId={aspirantRollId}
                studentName={studentName}
                studentPhotoUrl={studentPhotoUrl}
                attemptsCount={dayProgress.attempts}
                questions={dayData.quizQuestions}
                rotationSubjects={units}
                unlockedUpToDay={userState.unlockedUpToDay}
                bestScorePercent={dayProgress.bestScorePercent}
                alreadyCompleted={dayProgress.completed}
                onQuizEvaluated={onQuizEvaluated}
                onAdvanceToDay={onSelectDay}
                onProceedToNextLevel={onProceedToNextLevel}
                onExamOpenChange={onExamOpenChange}
                streakCount={userState.studyStreakDays}
                darkMode={darkMode}
              />
            </div>
          </div>
        ) : (
          <section className={`rounded-2xl border p-5 text-center ${cardSurface}`}>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ff4d8d]/30 bg-[#ff4d8d]/10 text-[#ff4d8d]">
              <Trophy className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-bold">Prelims Gate Quiz</h3>
            <p className="mt-1 text-xs leading-relaxed opacity-75">
              Complete Units 01–03 above ({completedCount} / {units.length} finished) to unlock today’s {PASS_THRESHOLD_PERCENT}% Prelims Gate &amp; romantic reward trophy.
            </p>
          </section>
        )}
      </div>

      {mentorUnit && (
        <Suspense fallback={null}>
          <SocraticDoubtTutor
            uid={uid}
            dayNumber={dayData.day}
            unit={mentorUnit.unit}
            isSchoolFoundationMode={false}
            initialSectionFocus={mentorUnit.sectionTitle ?? null}
            darkMode={darkMode}
            onClose={() => setMentorUnit(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
