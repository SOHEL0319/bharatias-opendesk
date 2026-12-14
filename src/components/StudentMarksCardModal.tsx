import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, CheckCircle2, Printer, X } from 'lucide-react';
import { getDayCurriculum } from '../data/curriculum730';
import { getRankForLevel, MASTER_RANK_META } from '../data/rankSystem';
import { AppUserState, StudentCadreProfile } from '../types/curriculum';
import {
  ACADEMIC_STAGE_LABELS,
  getAspirantInitials,
  resolveAspirantDisplayName,
} from '../utils/cadreProfile';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from '../utils/security';

interface StudentMarksCardModalProps {
  userState: AppUserState;
  aspirantName: string;
  email?: string;
  photoURL?: string;
  rollId: string;
  cadre?: StudentCadreProfile;
  onClose: () => void;
}

interface StoredMainsSubmission {
  dayNumber: number;
  evaluation?: {
    marksAwarded?: number;
    maxMarks?: number;
  };
}

function readLocalValue<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function formatAverageMainsScore(submissions: StoredMainsSubmission[]): string {
  const scored = submissions.filter(
    (submission) =>
      typeof submission.evaluation?.marksAwarded === 'number' &&
      typeof submission.evaluation.maxMarks === 'number' &&
      submission.evaluation.maxMarks > 0,
  );
  if (scored.length === 0) return '—';
  const averageOutOfTen =
    scored.reduce(
      (total, submission) =>
        total +
        ((submission.evaluation?.marksAwarded ?? 0) /
          (submission.evaluation?.maxMarks ?? 10)) *
          10,
      0,
    ) / scored.length;
  return `${averageOutOfTen.toFixed(1)}/10`;
}

export function StudentMarksCardModal({
  userState,
  aspirantName,
  email,
  photoURL,
  rollId,
  cadre,
  onClose,
}: StudentMarksCardModalProps) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const resolvedAspirantName = resolveAspirantDisplayName(aspirantName, email);
  const avatarInitials = getAspirantInitials(aspirantName, email);
  const safeAvatarUrl = sanitizeAssetUrl(photoURL) || sanitizeHttpsUrl(photoURL) || '';
  const showAvatarImage = Boolean(safeAvatarUrl) && failedAvatarUrl !== safeAvatarUrl;
  const storageRollId = rollId || 'local';
  const mainsSubmissions = readLocalValue<StoredMainsSubmission[]>(
    `bharatias_mains_submissions_v1_${storageRollId}`,
    [],
  );
  const readUnits = readLocalValue<Record<string, boolean>>(
    `bharatias_read_units_v1_${storageRollId}`,
    {},
  );
  const completedCount = Object.values(userState.dayProgress).filter((record) => record.completed).length;
  const attemptedLevels = Object.values(userState.dayProgress).filter((record) => record.attempts > 0);
  const overallAccuracy =
    attemptedLevels.length > 0
      ? attemptedLevels.reduce((total, record) => total + record.bestScorePercent, 0) /
        attemptedLevels.length
      : null;
  const currentLevelProgress = userState.dayProgress[userState.currentDay];
  const currentGateCleared = Boolean(
    currentLevelProgress?.completed || currentLevelProgress?.bestScorePercent >= 65,
  );
  const currentRank = userState.activeMasterLevel
    ? MASTER_RANK_META
    : getRankForLevel(userState.unlockedUpToDay);
  const generatedDate = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  const mainsCount = mainsSubmissions.filter(
    (submission) => typeof submission.evaluation?.marksAwarded === 'number',
  ).length;
  const levels = Object.entries(userState.dayProgress)
    .map(([level, progress]) => ({ level: Number(level), progress }))
    .filter(({ progress }) => progress.attempts > 0 || progress.completed)
    .sort((first, second) => first.level - second.level);

  const mainsByLevel = new Map<number, StoredMainsSubmission[]>();
  for (const submission of mainsSubmissions) {
    const records = mainsByLevel.get(submission.dayNumber) ?? [];
    records.push(submission);
    mainsByLevel.set(submission.dayNumber, records);
  }

  const readUnitCount = Object.values(readUnits).filter(Boolean).length;

  return createPortal(
    <div
      className="marks-card-backdrop fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-[#0F172A]/75 p-3 backdrop-blur-sm sm:p-5"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="marks-card-title"
        aria-modal="true"
        className="marks-card-modal-panel my-0 flex max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-[980px] flex-col overflow-y-auto rounded-lg bg-[#FAF9F6] shadow-2xl"
        role="dialog"
      >
        <div className="marks-card-actions sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <p className="text-sm font-bold text-[#0F172A]">Official Student Marks Card</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#0F172A] px-3.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              Print / Save Official PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close marks card"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="marks-card-print-root flex-1 p-4 sm:p-7">
          <article className="mx-auto max-w-[820px] border border-[#B45309]/50 bg-white shadow-sm">
            <header className="border-b-[5px] border-[#B45309] bg-[#0F172A] px-5 py-5 text-white sm:px-8 sm:py-7">
              <div className="mb-4 flex flex-col items-center text-center">
                <img
                  src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
                  alt="BharatIAS OpenDesk official seal"
                  className="h-16 w-16 rounded-lg object-contain"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
                <p className="font-mono-code mt-2 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  BHARATIAS OPENDESK
                </p>
              </div>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-mono-code text-[10px] font-bold uppercase text-amber-300 sm:text-xs">
                    BharatIAS OpenDesk — An Official Initiative by M.R.S. (MINDS REIMAGINING SOCIETY)
                  </p>
                  <h1 id="marks-card-title" className="font-editorial mt-3 text-2xl font-bold sm:text-3xl">
                    Official Student Marks Card
                  </h1>
                  <p className="mt-1 text-xs text-slate-300">Curriculum Progress & Assessment Record</p>
                </div>
                <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-amber-400/70 bg-white/5 text-amber-300">
                  <Award className="h-7 w-7" />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/15 pt-4 sm:grid-cols-4">
                <div className="col-span-2 flex min-w-0 items-center gap-3">
                  {showAvatarImage ? (
                    <img
                      src={safeAvatarUrl}
                      alt={resolvedAspirantName}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedAvatarUrl(safeAvatarUrl)}
                      className="h-10 w-10 shrink-0 rounded-full border border-amber-400/80 object-cover"
                    />
                  ) : (
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-amber-400/80 bg-[#1E293B] font-mono-code text-xs font-extrabold text-amber-300">
                      {avatarInitials}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase text-slate-400">Aspirant Name</p>
                    <p className="mt-0.5 truncate text-sm font-bold">{resolvedAspirantName}</p>
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase text-slate-400">Roll ID</p>
                  <p className="font-mono-code mt-0.5 truncate text-xs font-bold">{rollId || 'LOCAL'}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold uppercase text-slate-400">Generated Date</p>
                  <p className="mt-0.5 text-xs font-semibold">{generatedDate}</p>
                </div>
                <div className="col-span-2 flex items-center gap-2 sm:col-span-4">
                  <span className="text-[9px] font-bold uppercase text-slate-400">Current Rank Tier</span>
                  <span className="inline-flex items-center gap-1 border border-amber-400/70 bg-amber-300/10 px-2 py-1 font-mono-code text-[10px] font-extrabold text-amber-300">
                    <Award className="h-3 w-3" />
                    {currentRank.id === 'master' ? 'Master' : currentRank.name.replace(' Tier', '')}
                  </span>
                  <span className="ml-auto text-[10px] text-slate-300">
                    Study Streak: <strong className="text-white">{userState.studyStreakDays} days</strong>
                  </span>
                </div>

                {cadre && (
                  <>
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase text-slate-400">Academic Cadre</p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-white">
                        {ACADEMIC_STAGE_LABELS[cadre.academicStage]}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase text-slate-400">Institution Name</p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-white">
                        {cadre.institutionName || 'Not Specified'}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase text-slate-400">Home State</p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-white">
                        {cadre.homeState || 'Not Specified'}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold uppercase text-slate-400">Target UPSC Year</p>
                      <p className="font-mono-code mt-0.5 truncate text-xs font-bold text-amber-300">
                        CSE {cadre.targetAttemptYear}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </header>

            <div className="space-y-6 p-4 sm:p-7">
              <section aria-label="Executive summary">
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <KpiTile label="Levels Cleared" value={`${completedCount} / 730`} detail="Official curriculum levels" />
                  <KpiTile
                    label="Overall Prelims CBT Accuracy"
                    value={overallAccuracy === null ? '—' : `${overallAccuracy.toFixed(1)}%`}
                    detail={`${attemptedLevels.length} levels attempted`}
                  />
                  <KpiTile
                    label="Mains Answers Evaluated (Avg Score)"
                    value={formatAverageMainsScore(mainsSubmissions)}
                    detail={`${mainsCount} evaluated submissions; 10-mark equivalent`}
                  />
                  <KpiTile
                    label="Current Gate Status (≥ 65% Standard)"
                    value={currentGateCleared ? 'CLEARED' : 'PENDING'}
                    detail={`Level ${userState.currentDay} · best ${currentLevelProgress?.bestScorePercent ?? 0}%`}
                    status={currentGateCleared ? 'success' : 'pending'}
                  />
                </div>
              </section>

              <section>
                <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-[#0F172A] pb-2">
                  <div>
                    <h2 className="font-editorial text-base font-bold text-[#0F172A] sm:text-lg">
                      Level & Subject Marks Ledger
                    </h2>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Attempted or completed levels · {readUnitCount} reading units marked complete
                    </p>
                  </div>
                  <p className="font-mono-code text-[9px] font-bold uppercase text-[#B45309]">
                    {levels.length} ledger entr{levels.length === 1 ? 'y' : 'ies'}
                  </p>
                </div>

                {levels.length > 0 ? (
                  <div className="mt-3 overflow-x-auto">
                    <table className="marks-card-ledger w-full min-w-[760px] border-collapse text-left text-[10px]">
                      <thead>
                        <tr className="bg-[#0F172A] text-white">
                          <th className="w-14 px-2 py-2">Level #</th>
                          <th className="px-2 py-2">Topic & GS Paper</th>
                          <th className="w-24 px-2 py-2">Best Prelims</th>
                          <th className="w-16 px-2 py-2">Attempts</th>
                          <th className="w-24 px-2 py-2">Mains Rubric</th>
                          <th className="w-20 px-2 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {levels.map(({ level, progress }) => {
                          const curriculum = getDayCurriculum(level);
                          const submissions = mainsByLevel.get(level) ?? [];
                          const scored = submissions.filter(
                            (submission) => typeof submission.evaluation?.marksAwarded === 'number',
                          );
                          const mainsScore =
                            scored.length > 0
                              ? `${(
                                  scored.reduce(
                                    (total, submission) =>
                                      total +
                                      ((submission.evaluation?.marksAwarded ?? 0) /
                                        (submission.evaluation?.maxMarks ?? 10)) *
                                        10,
                                    0,
                                  ) / scored.length
                                ).toFixed(1)}/10`
                              : '—';
                          return (
                            <tr key={level} className="border-b border-slate-200 odd:bg-[#FAF9F6]">
                              <td className="font-mono-code px-2 py-2 font-bold text-[#0F172A]">{level}</td>
                              <td className="px-2 py-2">
                                <span className="block font-semibold text-slate-800">{curriculum.topicTitle}</span>
                                <span className="mt-0.5 block text-[9px] text-slate-500">
                                  {curriculum.subject} · {curriculum.gsPaper}
                                </span>
                              </td>
                              <td className="font-mono-code px-2 py-2 font-bold">
                                {progress.bestScorePercent.toFixed(1)}%
                              </td>
                              <td className="font-mono-code px-2 py-2">{progress.attempts}</td>
                              <td className="font-mono-code px-2 py-2">
                                {mainsScore}
                                {scored.length > 1 && <span className="block text-[8px] text-slate-500">{scored.length} submissions</span>}
                              </td>
                              <td className="px-2 py-2">
                                {progress.completed ? (
                                  <span className="inline-flex items-center gap-1 whitespace-nowrap border border-emerald-300 bg-emerald-50 px-1.5 py-1 text-[8px] font-extrabold text-emerald-800">
                                    <CheckCircle2 className="h-3 w-3" /> CLEARED ✓
                                  </span>
                                ) : (
                                  <span className="inline-flex border border-slate-300 bg-white px-1.5 py-1 text-[8px] font-extrabold text-slate-600">
                                    PENDING
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-4 border border-dashed border-slate-300 bg-[#FAF9F6] px-4 py-6 text-center text-xs text-slate-500">
                    No level assessments have been attempted yet. Your ledger will populate as you complete CBTs.
                  </p>
                )}
              </section>

              <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[9px] text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                  <img
                    src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
                    alt="M.R.S."
                    className="h-6 w-6 rounded object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none';
                    }}
                  />
                  An Initiative by M.R.S. — Minds Reimagining Society
                </span>
                <span>Generated {generatedDate} · Keep this record with your personal study files</span>
              </footer>
            </div>
          </article>
        </div>
      </section>
    </div>,
    document.body,
  );
}

function KpiTile({
  label,
  value,
  detail,
  status,
}: {
  label: string;
  value: string;
  detail: string;
  status?: 'success' | 'pending';
}) {
  return (
    <div className="min-w-0 border border-slate-200 border-l-[3px] border-l-[#B45309] bg-[#FAF9F6] p-2.5 sm:p-3.5">
      <p className="min-h-[2.4em] text-[9px] font-extrabold uppercase leading-snug text-slate-500 sm:text-[10px]">
        {label}
      </p>
      <p
        className={`mt-1 break-words font-mono-code text-base font-extrabold sm:text-xl ${
          status === 'success'
            ? 'text-emerald-700'
            : status === 'pending'
              ? 'text-[#B45309]'
              : 'text-[#0F172A]'
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-[9px] leading-snug text-slate-500">{detail}</p>
    </div>
  );
}