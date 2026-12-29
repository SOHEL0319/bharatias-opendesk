import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { Award, CheckCircle2, Download, Heart, X } from 'lucide-react';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  COMPANY_NAME,
} from '../config/brandConfig';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import { getRankForLevel, MASTER_RANK_META } from '../data/rankSystem';
import { AppUserState, StudentCadreProfile } from '../types/curriculum';
import {
  ACADEMIC_STAGE_LABELS,
  getAspirantInitials,
  resolveAspirantDisplayName,
} from '../utils/cadreProfile';
import { PRIMARY_LOGO_PATH } from '../utils/certificateGenerator';
import {
  buildBarcodeBars,
  buildMarksCardTranscriptData,
  downloadMarksCardPdf,
  StoredMainsSubmission,
} from '../utils/marksCardGenerator';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from '../utils/security';
import { PARTNER_ACTION_LABELS } from '../utils/specialMode';

interface StudentMarksCardModalProps {
  userState: AppUserState;
  aspirantName: string;
  email?: string;
  photoURL?: string;
  rollId: string;
  cadre?: StudentCadreProfile;
  onClose: () => void;
}

function readLocalValue<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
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
  const partnerActive = useSpecialPartnerMode();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const { isClosing, requestClose } = useAnimatedPresence(true, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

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

  const currentRank = userState.activeMasterLevel
    ? MASTER_RANK_META
    : getRankForLevel(userState.unlockedUpToDay);
  const rankDisplay =
    currentRank.id === 'master' ? 'Master Rank' : currentRank.name;

  const generatedDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(new Date()),
    [],
  );

  const transcript = useMemo(
    () =>
      buildMarksCardTranscriptData({
        userState,
        readUnits,
        mainsSubmissions,
        aspirantName: resolvedAspirantName,
        rollId: rollId || 'LOCAL',
        rankLabel: rankDisplay,
        academicCadre: cadre ? ACADEMIC_STAGE_LABELS[cadre.academicStage] : 'General Studies Cadre',
        targetUpscYear: cadre?.targetAttemptYear || '2027',
        institutionName: cadre?.institutionName || 'Not Specified',
        homeState: cadre?.homeState || 'India',
        generatedDate,
      }),
    [
      userState,
      readUnits,
      mainsSubmissions,
      resolvedAspirantName,
      rollId,
      rankDisplay,
      cadre,
      generatedDate,
    ],
  );

  const barcodeBars = useMemo(
    () => buildBarcodeBars(transcript.verificationId),
    [transcript.verificationId],
  );
  const barcodeWidth =
    barcodeBars.length > 0
      ? barcodeBars[barcodeBars.length - 1].x + barcodeBars[barcodeBars.length - 1].w + 4
      : 160;

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadMarksCardPdf(transcript);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return createPortal(
    <div
      className={`${isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'} ${
        partnerActive ? 'partner-theme ' : ''
      }fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-2 backdrop-blur-sm sm:p-5`}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        aria-labelledby="marks-card-title"
        aria-modal="true"
        className={`${isClosing ? 'animate-modal-exit' : 'animate-modal-enter'} my-0 flex max-h-[92dvh] w-full max-w-[1000px] flex-col overflow-hidden shadow-2xl ${
          partnerActive
            ? 'rounded-3xl border border-rose-200/75 bg-[#fff9fb] dark:border-rose-500/25 dark:bg-slate-950'
            : 'rounded-2xl border border-slate-200/80 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
        }`}
        role="dialog"
      >
        <div
          className={`sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 ${
            partnerActive
              ? 'border-rose-200/70 bg-white/95 dark:border-rose-500/20 dark:bg-slate-900'
              : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
              alt="M.R.S. — Minds Reimagining Society"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
              className="h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-black object-contain p-0.5 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
            />
            <div className="min-w-0">
              <p
                className={`font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                  partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {partnerActive ? PARTNER_ACTION_LABELS.alwaysCheeringSeal : 'BharatIAS OpenDesk · M.R.S. Official Academic Credential'}
              </p>
              <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {partnerActive ? PARTNER_ACTION_LABELS.marksCard : 'Student Marks Card & Transcript'}
              </p>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={() => {
                void handleDownloadPdf();
              }}
              className={`btn-primary-lift btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-4 text-xs font-semibold text-white shadow-xs disabled:opacity-60 sm:flex-none ${
                partnerActive
                  ? 'partner-hero-cta rounded-full'
                  : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {partnerActive && downloadingPdf ? (
                <PartnerHeartbeatLoader compact label="Preparing…" />
              ) : (
                <>
                  <Download className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{downloadingPdf ? 'Preparing…' : 'Download'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close marks card"
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center border transition ${
                partnerActive
                  ? 'rounded-full border-rose-200/80 bg-white text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-slate-800 dark:text-rose-300'
                  : 'rounded-xl border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Scrollable Official Academic Credential Sheet */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6">
          <article className="mx-auto max-w-[880px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white text-slate-900 shadow-lg">
            {/* Top Executive Indigo-to-Emerald Accent Bar */}
            <div
              aria-hidden="true"
              className={`h-1.5 w-full ${
                partnerActive
                  ? 'bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-amber-400'
                  : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500'
              }`}
            />

            <div className="px-4 py-6 sm:px-8 sm:py-8">
              {/* Centered Institutional Issuer Crest */}
              <header className="border-b border-slate-200 pb-5 text-center">
                <img
                  src={sanitizeAssetUrl(PRIMARY_LOGO_PATH) ?? undefined}
                  alt="BharatIAS OpenDesk"
                  className="mx-auto h-14 w-14 rounded-full object-cover ring-2 ring-indigo-100 sm:h-16 sm:w-16"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
                <p
                  className={`mt-2.5 font-mono-code text-[10px] font-bold uppercase tracking-[0.2em] sm:text-xs ${
                    partnerActive ? 'text-rose-600' : 'text-indigo-600'
                  }`}
                >
                  {partnerActive ? 'ALWAYS CHEERING FOR YOU · MRS NAZIYA 💋' : 'BHARATIAS OPENDESK'}
                </p>
                <p className="mt-0.5 font-mono-code text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  {COMPANY_NAME}
                </p>
                <h1
                  id="marks-card-title"
                  className="font-editorial mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                >
                  {partnerActive ? PARTNER_ACTION_LABELS.marksCard : 'Official Student Marks Card & Transcript'}
                </h1>
                {partnerActive && (
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700">
                    <Heart className="special-heartbeat-pulse h-3 w-3 fill-[#ff4d8d] text-[#ff4d8d]" />
                    <span>Every point earned with grace and steady dedication</span>
                  </span>
                )}
              </header>

              <section
                aria-label="Aspirant and enrollment profile"
                className={`mt-5 rounded-2xl border p-4 sm:p-5 ${
                  partnerActive
                    ? 'border-rose-200/75 bg-rose-50/45'
                    : 'border-slate-200/80 bg-slate-50/80'
                }`}
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex min-w-0 items-center gap-3.5">
                    {showAvatarImage ? (
                      <img
                        src={safeAvatarUrl}
                        alt={resolvedAspirantName}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedAvatarUrl(safeAvatarUrl)}
                        className={`h-12 w-12 shrink-0 rounded-full border-2 object-cover ${
                          partnerActive ? 'border-rose-200' : 'border-indigo-200'
                        }`}
                      />
                    ) : (
                      <span
                        className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 font-mono-code text-xs font-bold text-white ${
                          partnerActive
                            ? 'border-rose-200 bg-gradient-to-br from-[#ff4d8d] to-[#f472b6]'
                            : 'border-indigo-200 bg-indigo-600'
                        }`}
                      >
                        {avatarInitials}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase tracking-wider text-slate-500">
                        Aspirant Name
                      </p>
                      <p className="font-editorial truncate text-base font-bold text-slate-900">
                        {transcript.aspirantName}
                      </p>
                      <span
                        className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold ${
                          partnerActive
                            ? 'border-rose-200/80 bg-rose-50 text-rose-700'
                            : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        <Award className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                        <span>{transcript.rankLabel}</span>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500">
                        Roll ID
                      </p>
                      <p className="font-mono-code mt-0.5 truncate font-bold text-slate-900">
                        {transcript.rollId}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500">
                        Target UPSC Year
                      </p>
                      <p
                        className={`font-mono-code mt-0.5 font-bold ${
                          partnerActive ? 'text-rose-600' : 'text-indigo-600'
                        }`}
                      >
                        CSE {transcript.targetUpscYear}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500">
                        Academic Cadre
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-slate-900">
                        {transcript.academicCadre}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase text-slate-500">
                        Generated · Streak
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-slate-900">
                        {transcript.generatedDate} · <strong>{transcript.studyStreakDays}d</strong>
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              <section aria-label="Executive summary" className="mt-5">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <KpiTile
                    label="Levels Completed"
                    value={`${transcript.completedCount} / 730`}
                    detail={`${transcript.readUnitCount} reading units cleared`}
                    partnerActive={partnerActive}
                  />
                  <KpiTile
                    label="Prelims CBT Accuracy"
                    value={transcript.overallAccuracyLabel}
                    detail={`${transcript.attemptedCount} levels attempted`}
                    partnerActive={partnerActive}
                  />
                  <KpiTile
                    label="Mains Evaluation Score"
                    value={transcript.mainsAvgLabel}
                    detail={`${transcript.mainsEvaluatedCount} graded submissions`}
                    partnerActive={partnerActive}
                  />
                  <KpiTile
                    label="Academic Gate Status"
                    value={transcript.gateStatus}
                    detail={transcript.gateDetail}
                    status={transcript.gateStatus}
                    partnerActive={partnerActive}
                  />
                </div>
              </section>

              <section className="mt-6">
                <div
                  className={`flex flex-wrap items-end justify-between gap-2 border-b pb-2.5 ${
                    partnerActive ? 'border-rose-200/75' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <h2 className="font-editorial text-base font-bold text-slate-900 sm:text-lg">
                      Subject &amp; Assessment Marks Ledger
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Live aggregation across GS-I through GS-IV, Prelims Series, and Mains Drills
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase ${
                      partnerActive
                        ? 'border border-rose-200/80 bg-rose-50 text-rose-700'
                        : 'bg-indigo-50 text-indigo-700'
                    }`}
                  >
                    8 Official Ledger Rows
                  </span>
                </div>

                <div
                  className={`mt-3 overflow-x-auto rounded-2xl border ${
                    partnerActive
                      ? 'border-rose-200/80 shadow-[0_6px_22px_rgba(244,114,182,0.08)]'
                      : 'border-slate-200'
                  }`}
                >
                  <table className="w-full min-w-[660px] border-collapse text-left text-xs">
                    <thead>
                      <tr
                        className={
                          partnerActive
                            ? 'bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-[#f472b6] text-white [&>th:first-child]:rounded-tl-2xl [&>th:last-child]:rounded-tr-2xl'
                            : 'bg-slate-900 text-slate-100'
                        }
                      >
                        <th className="px-3.5 py-3 font-mono-code text-[10px] uppercase tracking-wider">
                          Subject / Track
                        </th>
                        <th className="px-3.5 py-3 font-mono-code text-[10px] uppercase tracking-wider">
                          Scope Completed
                        </th>
                        <th className="px-3.5 py-3 font-mono-code text-[10px] uppercase tracking-wider">
                          Attempts
                        </th>
                        <th className="px-3.5 py-3 font-mono-code text-[10px] uppercase tracking-wider">
                          Prelims Avg
                        </th>
                        <th className="px-3.5 py-3 font-mono-code text-[10px] uppercase tracking-wider">
                          Mains Rubric
                        </th>
                        <th className="px-3.5 py-3 font-mono-code text-[10px] uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {transcript.ledgerRows.map((row, idx) => (
                        <tr
                          key={row.subject}
                          className={
                            partnerActive
                              ? row.isSummary
                                ? 'border-t-2 border-rose-400 bg-rose-50/90 font-bold text-slate-900'
                                : 'border-b border-rose-100/90 odd:bg-rose-50/30 even:bg-white transition-colors hover:bg-rose-50/65'
                              : row.isSummary
                                ? 'border-t-2 border-indigo-600 bg-indigo-50/90 font-bold text-slate-900'
                                : idx % 2 === 0
                                  ? 'border-b border-slate-200/80 bg-white'
                                  : 'border-b border-slate-200/80 bg-slate-50/70'
                          }
                        >
                          <td
                            className={`px-3.5 py-2.5 font-semibold ${
                              row.isSummary
                                ? partnerActive
                                  ? 'text-rose-700'
                                  : 'text-indigo-700'
                                : 'text-slate-900'
                            }`}
                          >
                            {row.subject}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-700">{row.unitsTracked}</td>
                          <td className="font-mono-code px-3.5 py-2.5 text-slate-700">
                            {row.attemptsLabel}
                          </td>
                          <td className="font-mono-code px-3.5 py-2.5 font-bold text-slate-900">
                            {row.prelimsAvgLabel}
                          </td>
                          <td className="font-mono-code px-3.5 py-2.5 font-bold text-slate-900">
                            {row.mainsAvgLabel}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-code text-[10px] font-bold ${
                                row.status === 'QUALIFIED'
                                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : row.status === 'IN PROGRESS'
                                    ? partnerActive
                                      ? 'border border-rose-200 bg-rose-50 text-rose-700'
                                      : 'border border-indigo-200 bg-indigo-50 text-indigo-700'
                                    : partnerActive
                                      ? 'border border-rose-200/70 bg-rose-50/50 text-rose-600/85'
                                      : 'border border-slate-200 bg-slate-100 text-slate-600'
                              }`}
                            >
                              {row.status === 'QUALIFIED' && (
                                <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                              )}
                              <span>{row.status}</span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Official Endorsement & Verification Strip */}
              <section className="mt-6 grid grid-cols-1 items-center gap-5 border-t border-slate-200 pt-5 sm:grid-cols-3">
                {/* Left: Verification ID & Inline Barcode */}
                <div className="text-center sm:text-left">
                  <p className="font-mono-code text-[9px] font-bold uppercase tracking-wider text-slate-500">
                    Transcript Verification ID
                  </p>
                  <p className="font-mono-code mt-0.5 break-all text-xs font-extrabold text-slate-900">
                    {transcript.verificationId}
                  </p>
                  <svg
                    viewBox={`0 0 ${barcodeWidth} 28`}
                    className="mx-auto mt-2 h-7 w-44 sm:mx-0"
                    aria-label="Transcript verification barcode"
                  >
                    {barcodeBars.map((b, bIdx) => (
                      <rect key={bIdx} x={b.x} y={0} width={b.w} height={26} fill="#0F172A" />
                    ))}
                  </svg>
                </div>

                {/* Center: Institutional M.R.S. & BharatIAS Seal */}
                <div className="flex flex-col items-center justify-center gap-1.5">
                  <div className="inline-flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-2">
                    <img
                      src={sanitizeAssetUrl(PRIMARY_LOGO_PATH) ?? undefined}
                      alt="BharatIAS OpenDesk"
                      className="h-9 w-9 rounded-full object-cover ring-1 ring-indigo-200"
                    />
                    <span className="h-6 w-px bg-slate-200" />
                    <img
                      src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
                      alt="M.R.S. — Minds Reimagining Society"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none';
                      }}
                      className="h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-black object-contain p-0.5"
                    />
                  </div>
                  <p
                    className={`font-mono-code text-[9px] font-bold uppercase tracking-widest ${
                      partnerActive ? 'text-rose-600' : 'text-indigo-600'
                    }`}
                  >
                    Official M.R.S. Seal · Verified
                  </p>
                </div>

                <div className="flex flex-col items-center sm:items-end">
                  <div
                    className={`inline-flex min-w-[180px] items-end justify-center border-b pb-1 sm:justify-end ${
                      partnerActive ? 'border-rose-300' : 'border-indigo-300'
                    }`}
                  >
                    <span className="font-editorial text-xl font-bold italic text-slate-900">
                      NS Sohel Mahiniyaz
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] font-medium text-slate-500">
                    Founder &amp; Academic Director, M.R.S.
                  </p>
                </div>
              </section>

              {/* Tagline & Philosophy Footer */}
              <footer className="mt-4 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-3 font-mono-code text-[10px] text-slate-500 sm:flex-row">
                <span className="italic">&ldquo;{BRAND_TAGLINE}&rdquo;</span>
                <span className="font-bold text-slate-800">{BRAND_PHILOSOPHY}</span>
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
  partnerActive = false,
}: {
  label: string;
  value: string;
  detail: string;
  status?: 'QUALIFIED' | 'IN PROGRESS' | 'PENDING';
  partnerActive?: boolean;
}) {
  return (
    <div
      className={`min-w-0 rounded-2xl border border-l-4 p-3 sm:p-4 ${
        partnerActive
          ? 'border-rose-200/75 border-l-rose-400 bg-gradient-to-br from-white to-rose-50/45 shadow-[0_4px_16px_rgba(244,114,182,0.08)]'
          : 'border-slate-200/80 border-l-indigo-600 bg-white shadow-xs'
      }`}
    >
      <p className="min-h-[2.2em] font-mono-code text-[9px] font-bold uppercase leading-snug text-slate-500 sm:text-[10px]">
        {label}
      </p>
      <p
        className={`mt-1 break-words font-mono-code text-base font-extrabold sm:text-xl ${
          status === 'QUALIFIED'
            ? 'text-emerald-700'
            : status === 'IN PROGRESS'
              ? partnerActive
                ? 'text-rose-700'
                : 'text-indigo-700'
              : partnerActive
                ? 'text-rose-950'
                : 'text-slate-900'
        }`}
      >
        {value}
      </p>
      <p className="mt-1 break-words text-[9px] leading-snug text-slate-500 sm:text-[10px]">
        {detail}
      </p>
    </div>
  );
}
