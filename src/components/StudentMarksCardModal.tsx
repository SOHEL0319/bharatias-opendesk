import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, CheckCircle2, Download, FileText, X } from 'lucide-react';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  COMPANY_NAME,
} from '../config/brandConfig';
import { getRankForLevel, MASTER_RANK_META } from '../data/rankSystem';
import { AppUserState, StudentCadreProfile } from '../types/curriculum';
import {
  ACADEMIC_STAGE_LABELS,
  getAspirantInitials,
  resolveAspirantDisplayName,
} from '../utils/cadreProfile';
import {
  buildScallopedSealPoints,
  FOUNDER_SIGNATURE_PATH,
  PRIMARY_LOGO_PATH,
} from '../utils/certificateGenerator';
import {
  buildBarcodeBars,
  buildMarksCardTranscriptData,
  downloadMarksCardPng,
  StoredMainsSubmission,
  triggerMarksCardHtmlDownload,
} from '../utils/marksCardGenerator';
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

function readLocalValue<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function EmbossedIvorySealSvg() {
  const rosettePoints = buildScallopedSealPoints(70, 70, 64, 58, 28);
  return (
    <svg
      viewBox="0 0 140 140"
      className="mx-auto h-24 w-24 sm:h-28 sm:w-28"
      aria-label="Embossed M.R.S. Official Seal"
    >
      <defs>
        <linearGradient id="ivoryGoldRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8C6A22" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#B58E35" />
        </linearGradient>
        <radialGradient id="ivoryGoldFaceGrad" cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#FDFBF5" />
          <stop offset="65%" stopColor="#F2E4BA" />
          <stop offset="100%" stopColor="#D4AF37" />
        </radialGradient>
        <path id="ivoryModalTopArc" d="M 22,70 A 48,48 0 1,1 118,70" />
        <path id="ivoryModalBotArc" d="M 118,70 A 48,48 0 1,1 22,70" />
      </defs>
      <polygon points={rosettePoints} fill="url(#ivoryGoldRingGrad)" stroke="#8C6A22" strokeWidth="1.2" />
      <circle cx="70" cy="70" r="55" fill="url(#ivoryGoldFaceGrad)" stroke="#8C6A22" strokeWidth="1.3" />
      <circle cx="70" cy="70" r="39" fill="none" stroke="#8C6A22" strokeWidth="1" strokeDasharray="2.5 2.5" />
      <circle cx="70" cy="70" r="35" fill="#0F1F3A" stroke="#D4AF37" strokeWidth="1.5" />
      <text
        fill="#0F1F3A"
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="6.1"
        fontWeight="800"
        letterSpacing="1.2"
      >
        <textPath href="#ivoryModalTopArc" startOffset="50%" textAnchor="middle">
          • M.R.S. MINDS REIMAGINING SOCIETY •
        </textPath>
      </text>
      <text
        fill="#0F1F3A"
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="6.1"
        fontWeight="800"
        letterSpacing="1.3"
      >
        <textPath href="#ivoryModalBotArc" startOffset="50%" textAnchor="middle">
          • BHARATIAS OPENDESK •
        </textPath>
      </text>
      <text
        x="70"
        y="66"
        textAnchor="middle"
        fill="#D4AF37"
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="8"
        fontWeight="800"
        letterSpacing="1.1"
      >
        OFFICIAL SEAL
      </text>
      <text
        x="70"
        y="80"
        textAnchor="middle"
        fill="#FCFBF7"
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="7.4"
        fontWeight="800"
        letterSpacing="1.4"
      >
        VERIFIED
      </text>
    </svg>
  );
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
  const [sigImgError, setSigImgError] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [downloadingHtml, setDownloadingHtml] = useState(false);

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

  const generatedDate = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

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

  const handleDownloadPng = async () => {
    setDownloadingPng(true);
    try {
      await downloadMarksCardPng(transcript);
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleDownloadHtml = async () => {
    setDownloadingHtml(true);
    try {
      await triggerMarksCardHtmlDownload(transcript);
    } finally {
      setDownloadingHtml(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-[#0F172A]/80 p-2 sm:p-5"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="marks-card-title"
        aria-modal="true"
        className="my-0 flex max-h-[92dvh] w-full max-w-[1000px] flex-col overflow-hidden rounded-2xl border border-[#C5A059]/60 bg-[#EDE7D6] shadow-2xl"
        role="dialog"
      >
        {/* Top Action Bar (Direct Downloads Only — No window.print) */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#C5A059]/40 bg-white px-3.5 py-2.5 sm:px-6">
          <div className="min-w-0">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#9A7633]">
              M.R.S. Official Academic Credential
            </p>
            <p className="truncate text-sm font-bold text-[#0F172A]">
              Student Marks Card &amp; Transcript
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button
              type="button"
              disabled={downloadingPng}
              onClick={() => {
                void handleDownloadPng();
              }}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-xs font-extrabold text-[#F5E6B3] transition hover:bg-slate-800 disabled:opacity-60 sm:flex-none"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>{downloadingPng ? 'Rendering PNG…' : 'Download Marks Card (PNG)'}</span>
            </button>

            <button
              type="button"
              disabled={downloadingHtml}
              onClick={() => {
                void handleDownloadHtml();
              }}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#C5A059] bg-[#FDFBF5] px-3.5 text-xs font-bold text-[#0F172A] transition hover:bg-[#F7F3E9] disabled:opacity-60 sm:flex-none"
            >
              <FileText className="h-4 w-4 shrink-0 text-[#9A7633]" />
              <span>{downloadingHtml ? 'Preparing…' : 'Download Transcript (HTML)'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close marks card"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Parchment-Ivory Transcript Sheet */}
        <div className="flex-1 overflow-y-auto p-2.5 sm:p-6">
          <article className="mx-auto max-w-[880px] border-[3px] border-[#C5A059] bg-[#FDFBF5] p-2 text-[#0F172A] shadow-lg sm:p-3">
            <div className="relative border border-[#C5A059] px-3.5 py-5 sm:px-8 sm:py-7">
              {/* Subtle Corner Guilloché Accents */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-2 top-2 h-4 w-4 border-l-2 border-t-2 border-[#C5A059]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 top-2 h-4 w-4 border-r-2 border-t-2 border-[#C5A059]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2 border-[#C5A059]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 right-2 h-4 w-4 border-b-2 border-r-2 border-[#C5A059]"
              />

              {/* Centered Single Website Logo Issuer Crest */}
              <header className="border-b border-[#C5A059] pb-4 text-center">
                <img
                  src={sanitizeAssetUrl(PRIMARY_LOGO_PATH) ?? undefined}
                  alt="IAS Open Desk"
                  className="mx-auto h-14 w-14 object-contain mix-blend-multiply sm:h-16 sm:w-16"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
                <p className="mt-2 font-mono-code text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#9A7633] sm:text-xs">
                  IAS OPEN DESK
                </p>
                <p className="mt-0.5 font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-slate-600">
                  {COMPANY_NAME}
                </p>
                <h1
                  id="marks-card-title"
                  className="font-editorial mt-2 text-xl font-bold text-[#0F172A] sm:text-3xl"
                >
                  Official Student Marks Card &amp; Transcript
                </h1>
              </header>

              {/* Aspirant & Enrollment Profile Block */}
              <section
                aria-label="Aspirant and enrollment profile"
                className="mt-4 rounded-xl border border-[#D9C395] bg-[#F7F3E9] p-3.5 sm:p-5"
              >
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {/* Left Profile Summary */}
                  <div className="flex min-w-0 items-center gap-3">
                    {showAvatarImage ? (
                      <img
                        src={safeAvatarUrl}
                        alt={resolvedAspirantName}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedAvatarUrl(safeAvatarUrl)}
                        className="h-12 w-12 shrink-0 rounded-full border-2 border-[#C5A059] object-cover"
                      />
                    ) : (
                      <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#C5A059] bg-[#0F172A] font-mono-code text-xs font-extrabold text-[#F5E6B3]">
                        {avatarInitials}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase tracking-wider text-stone-500">
                        Aspirant Name
                      </p>
                      <p className="font-editorial truncate text-base font-bold text-[#0F172A]">
                        {transcript.aspirantName}
                      </p>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#C5A059] bg-[#0F172A] px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-[#F5E6B3]">
                        <Award className="h-3 w-3 shrink-0" />
                        <span>{transcript.rankLabel}</span>
                      </span>
                    </div>
                  </div>

                  {/* Right Enrollment Metadata Grid */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase text-stone-500">
                        Roll ID
                      </p>
                      <p className="font-mono-code mt-0.5 truncate font-bold text-[#0F172A]">
                        {transcript.rollId}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase text-stone-500">
                        Target UPSC Year
                      </p>
                      <p className="font-mono-code mt-0.5 font-bold text-[#9A7633]">
                        CSE {transcript.targetUpscYear}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase text-stone-500">
                        Academic Cadre
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-[#0F172A]">
                        {transcript.academicCadre}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono-code text-[9px] font-bold uppercase text-stone-500">
                        Generated · Streak
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-[#0F172A]">
                        {transcript.generatedDate} · <strong>{transcript.studyStreakDays}d</strong>
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* 4 Executive KPI Cards */}
              <section aria-label="Executive summary" className="mt-4">
                <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                  <KpiTile
                    label="Levels Completed"
                    value={`${transcript.completedCount} / 730`}
                    detail={`${transcript.readUnitCount} reading units cleared`}
                  />
                  <KpiTile
                    label="Prelims CBT Accuracy"
                    value={transcript.overallAccuracyLabel}
                    detail={`${transcript.attemptedCount} levels attempted`}
                  />
                  <KpiTile
                    label="Mains Evaluation Score"
                    value={transcript.mainsAvgLabel}
                    detail={`${transcript.mainsEvaluatedCount} graded submissions`}
                  />
                  <KpiTile
                    label="Academic Gate Status"
                    value={transcript.gateStatus}
                    detail={transcript.gateDetail}
                    status={transcript.gateStatus}
                  />
                </div>
              </section>

              {/* Detailed Subject & Level Marks Ledger Table */}
              <section className="mt-5">
                <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 border-[#0F172A] pb-2">
                  <div>
                    <h2 className="font-editorial text-base font-bold text-[#0F172A] sm:text-lg">
                      Subject &amp; Assessment Marks Ledger
                    </h2>
                    <p className="text-[11px] text-slate-600">
                      Live aggregation across GS-I through GS-IV, Prelims Series, and Mains Drills
                    </p>
                  </div>
                  <span className="font-mono-code text-[10px] font-bold uppercase text-[#9A7633]">
                    8 Official Ledger Rows
                  </span>
                </div>

                <div className="mt-3 overflow-x-auto rounded-lg border border-[#D9C395]">
                  <table className="w-full min-w-[660px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-[#0F172A] text-[#F5E6B3]">
                        <th className="px-3 py-2.5 font-mono-code text-[10px] uppercase tracking-wider">
                          Subject / Track
                        </th>
                        <th className="px-3 py-2.5 font-mono-code text-[10px] uppercase tracking-wider">
                          Scope Completed
                        </th>
                        <th className="px-3 py-2.5 font-mono-code text-[10px] uppercase tracking-wider">
                          Attempts
                        </th>
                        <th className="px-3 py-2.5 font-mono-code text-[10px] uppercase tracking-wider">
                          Prelims Avg
                        </th>
                        <th className="px-3 py-2.5 font-mono-code text-[10px] uppercase tracking-wider">
                          Mains Rubric
                        </th>
                        <th className="px-3 py-2.5 font-mono-code text-[10px] uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {transcript.ledgerRows.map((row, idx) => (
                        <tr
                          key={row.subject}
                          className={
                            row.isSummary
                              ? 'border-t-2 border-[#C5A059] bg-[#0F172A] font-extrabold text-[#FDFBF5]'
                              : idx % 2 === 0
                                ? 'border-b border-[#E5DCC5] bg-[#FDFBF5]'
                                : 'border-b border-[#E5DCC5] bg-[#F7F3E9]'
                          }
                        >
                          <td
                            className={`px-3 py-2.5 font-semibold ${
                              row.isSummary ? 'text-[#F5E6B3]' : 'text-[#0F172A]'
                            }`}
                          >
                            {row.subject}
                          </td>
                          <td className="px-3 py-2.5">{row.unitsTracked}</td>
                          <td className="font-mono-code px-3 py-2.5">{row.attemptsLabel}</td>
                          <td className="font-mono-code px-3 py-2.5 font-bold">
                            {row.prelimsAvgLabel}
                          </td>
                          <td className="font-mono-code px-3 py-2.5 font-bold">
                            {row.mainsAvgLabel}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono-code text-[10px] font-extrabold ${
                                row.status === 'QUALIFIED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : row.status === 'IN PROGRESS'
                                    ? 'bg-amber-100 text-[#9A7633]'
                                    : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {row.status === 'QUALIFIED' && <CheckCircle2 className="h-3 w-3" />}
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
              <section className="mt-6 grid grid-cols-1 items-center gap-5 border-t-2 border-[#C5A059] pt-5 sm:grid-cols-3">
                {/* Left: Verification ID & Inline Barcode */}
                <div className="text-center sm:text-left">
                  <p className="font-mono-code text-[9px] font-bold uppercase tracking-wider text-stone-500">
                    Transcript Verification ID
                  </p>
                  <p className="font-mono-code mt-0.5 break-all text-xs font-extrabold text-[#0F172A]">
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

                {/* Center: Embossed M.R.S. Seal */}
                <div>
                  <EmbossedIvorySealSvg />
                </div>

                {/* Right: Founder Signature & Title (zero duplicate name on fallback) */}
                <div className="flex flex-col items-center sm:items-end">
                  <svg
                    width="0"
                    height="0"
                    style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
                    aria-hidden="true"
                  >
                    <defs>
                      <filter id="marks-sig-tint">
                        <feFlood floodColor="#0F1F3A" result="flood" />
                        <feComposite in="flood" in2="SourceAlpha" operator="in" />
                      </filter>
                    </defs>
                  </svg>
                  {!sigImgError && sanitizeAssetUrl(FOUNDER_SIGNATURE_PATH) ? (
                    <>
                      <div className="inline-flex min-w-[160px] items-end justify-center border-b border-[#9A7633] pb-1 sm:justify-end">
                        <img
                          src={sanitizeAssetUrl(FOUNDER_SIGNATURE_PATH) ?? undefined}
                          alt="NS Sohel Mahiniyaz signature"
                          onError={() => setSigImgError(true)}
                          style={{ filter: 'url(#marks-sig-tint)' }}
                          className="h-11 w-auto max-w-[190px] object-contain"
                        />
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#0F172A]">NS Sohel Mahiniyaz</p>
                    </>
                  ) : (
                    <div className="inline-flex min-w-[160px] items-end justify-center border-b border-[#9A7633] pb-1 sm:justify-end">
                      <span className="font-editorial text-lg font-bold italic text-[#0F172A]">
                        NS Sohel Mahiniyaz
                      </span>
                    </div>
                  )}
                  <p className="mt-0.5 text-[10px] font-medium text-slate-600">
                    Founder &amp; Academic Director, M.R.S.
                  </p>
                </div>
              </section>

              {/* Tagline & Philosophy Footer */}
              <footer className="mt-4 flex flex-col items-center justify-between gap-2 border-t border-[#D9C395] pt-3 font-mono-code text-[10px] text-[#78350F] sm:flex-row">
                <span className="italic">&ldquo;{BRAND_TAGLINE}&rdquo;</span>
                <span className="font-bold text-[#0F172A]">{BRAND_PHILOSOPHY}</span>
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
  status?: 'QUALIFIED' | 'IN PROGRESS' | 'PENDING';
}) {
  return (
    <div className="min-w-0 rounded-lg border border-[#D9C395] border-l-4 border-l-[#C5A059] bg-white p-2.5 sm:p-3.5">
      <p className="min-h-[2.2em] font-mono-code text-[9px] font-extrabold uppercase leading-snug text-slate-500 sm:text-[10px]">
        {label}
      </p>
      <p
        className={`mt-1 break-words font-mono-code text-base font-extrabold sm:text-xl ${
          status === 'QUALIFIED'
            ? 'text-emerald-700'
            : status === 'IN PROGRESS'
              ? 'text-[#B45309]'
              : 'text-[#0F172A]'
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
