import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  Eye,
  FileText,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  COMPANY_NAME,
} from '../config/brandConfig';
import { AppUserState } from '../types/curriculum';
import {
  buildAchievementShareText,
  buildScallopedSealPoints,
  CertificateTierId,
  computeRankCertificates,
  CORNER_FILIGREE_ACCENT_PATHS,
  CORNER_FILIGREE_PRIMARY_PATHS,
  CORNER_FILIGREE_SIZE,
  downloadCertificatePng,
  FALLBACK_LOGO_PATH,
  FOUNDER_SIGNATURE_PATH,
  PRIMARY_LOGO_PATH,
  RankCertificateRecord,
  triggerCertificateHtmlDownload,
} from '../utils/certificateGenerator';
import { sanitizeAssetUrl } from '../utils/security';

export interface CertificateModalProps {
  open: boolean;
  userState: AppUserState;
  studentName: string;
  rollId: string;
  isAdmin?: boolean;
  darkMode: boolean;
  onClose: () => void;
}

function OrnateCornerFiligreeSvg({
  position,
  primaryHex,
  lightHex,
}: {
  position: 'tl' | 'tr' | 'bl' | 'br';
  primaryHex: string;
  lightHex: string;
}) {
  const transforms: Record<'tl' | 'tr' | 'bl' | 'br', string> = {
    tl: '',
    tr: `translate(${CORNER_FILIGREE_SIZE}, 0) scale(-1, 1)`,
    bl: `translate(0, ${CORNER_FILIGREE_SIZE}) scale(1, -1)`,
    br: `translate(${CORNER_FILIGREE_SIZE}, ${CORNER_FILIGREE_SIZE}) scale(-1, -1)`,
  };
  const posClasses: Record<'tl' | 'tr' | 'bl' | 'br', string> = {
    tl: 'left-1.5 top-1.5',
    tr: 'right-1.5 top-1.5',
    bl: 'bottom-1.5 left-1.5',
    br: 'bottom-1.5 right-1.5',
  };

  return (
    <svg
      viewBox={`0 0 ${CORNER_FILIGREE_SIZE} ${CORNER_FILIGREE_SIZE}`}
      className={`pointer-events-none absolute h-10 w-10 opacity-90 sm:h-14 sm:w-14 ${posClasses[position]}`}
      aria-hidden="true"
    >
      <g transform={transforms[position]} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {CORNER_FILIGREE_PRIMARY_PATHS.map((d, idx) => (
          <path key={`p-${idx}`} d={d} stroke={lightHex} strokeWidth="1.35" />
        ))}
        {CORNER_FILIGREE_ACCENT_PATHS.map((d, idx) => (
          <path key={`a-${idx}`} d={d} stroke={primaryHex} strokeWidth="1.15" />
        ))}
        <circle cx="14" cy="14" r="2.2" fill={lightHex} />
        <circle cx="34" cy="34" r="1.8" fill={primaryHex} />
      </g>
    </svg>
  );
}

function OfficialMrsSealSvg({
  certId,
  primaryHex,
  foilMidHex,
  lightHex,
}: {
  certId: CertificateTierId;
  primaryHex: string;
  foilMidHex: string;
  lightHex: string;
}) {
  const rosettePoints = buildScallopedSealPoints(70, 56, 48, 43.5, 28);
  const uid = `preview-${certId}`;

  return (
    <svg
      viewBox="0 0 140 142"
      className="mx-auto h-24 w-24 sm:h-28 sm:w-28"
      aria-label="M.R.S. Official Verified Seal"
    >
      <defs>
        <linearGradient id={`${uid}-rib-l`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={foilMidHex} />
          <stop offset="50%" stopColor={primaryHex} />
          <stop offset="100%" stopColor="#1E180B" />
        </linearGradient>
        <linearGradient id={`${uid}-rib-r`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={foilMidHex} />
          <stop offset="50%" stopColor={primaryHex} />
          <stop offset="100%" stopColor="#1E180B" />
        </linearGradient>
        <radialGradient id={`${uid}-rosette`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={lightHex} stopOpacity="0.45" />
          <stop offset="55%" stopColor={primaryHex} stopOpacity="0.22" />
          <stop offset="100%" stopColor={foilMidHex} stopOpacity="0.42" />
        </radialGradient>
        <radialGradient id={`${uid}-core`} cx="40%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#182032" />
          <stop offset="100%" stopColor="#070A12" />
        </radialGradient>
      </defs>
      {/* Two angled trailing ribbons */}
      <polygon
        points="48,88 30,136 46,125 56,138 66,94"
        fill={`url(#${uid}-rib-l)`}
        stroke={lightHex}
        strokeWidth="0.9"
        strokeOpacity="0.75"
      />
      <polygon
        points="92,88 110,136 94,125 84,138 74,94"
        fill={`url(#${uid}-rib-r)`}
        stroke={lightHex}
        strokeWidth="0.9"
        strokeOpacity="0.75"
      />
      {/* Scalloped rosette */}
      <polygon
        points={rosettePoints}
        fill={`url(#${uid}-rosette)`}
        stroke={lightHex}
        strokeWidth="1.35"
      />
      <circle cx="70" cy="56" r="39" fill={`url(#${uid}-core)`} stroke={primaryHex} strokeWidth="1.6" />
      <circle
        cx="70"
        cy="56"
        r="33.5"
        fill="none"
        stroke={lightHex}
        strokeWidth="0.9"
        strokeDasharray="2.6 2.6"
        strokeOpacity="0.85"
      />
      <circle cx="70" cy="56" r="27" fill="none" stroke={primaryHex} strokeWidth="0.9" strokeOpacity="0.7" />
      <polygon
        points="70,28 72.1,33.2 77.7,33.5 73.3,36.9 74.8,42.3 70,39.2 65.2,42.3 66.7,36.9 62.3,33.5 67.9,33.2"
        fill={lightHex}
      />
      <text
        x="70"
        y="54"
        textAnchor="middle"
        fill={lightHex}
        fontFamily="Cinzel, Georgia, serif"
        fontSize="11.5"
        fontWeight="800"
        letterSpacing="1.4"
      >
        M.R.S.
      </text>
      <text
        x="70"
        y="65.5"
        textAnchor="middle"
        fill={primaryHex}
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="6.4"
        fontWeight="800"
        letterSpacing="1"
      >
        OFFICIAL SEAL
      </text>
      <text
        x="70"
        y="76"
        textAnchor="middle"
        fill={lightHex}
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="6.2"
        fontWeight="700"
        letterSpacing="1.1"
      >
        VERIFIED
      </text>
    </svg>
  );
}

export function CertificateModal({
  open,
  userState,
  studentName,
  rollId,
  isAdmin = false,
  darkMode,
  onClose,
}: CertificateModalProps) {
  const [adminPreviewAll, setAdminPreviewAll] = useState(false);
  const [selectedCertId, setSelectedCertId] = useState<CertificateTierId>('grand');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [sigImgError, setSigImgError] = useState(false);
  const [logoSrc, setLogoSrc] = useState<string>(
    sanitizeAssetUrl(PRIMARY_LOGO_PATH) ?? PRIMARY_LOGO_PATH,
  );
  const [logoImgError, setLogoImgError] = useState(false);

  const certificates = useMemo(
    () =>
      computeRankCertificates(
        userState,
        studentName,
        rollId,
        Boolean(isAdmin && adminPreviewAll),
      ),
    [userState, studentName, rollId, isAdmin, adminPreviewAll],
  );

  const unlockedCount = certificates.filter((c) => c.unlocked).length;
  const grandCert = certificates.find((c) => c.isGrandCertificate) ?? certificates[0];
  const rankCerts = certificates.filter((c) => !c.isGrandCertificate);

  const activePreviewCert = useMemo<RankCertificateRecord>(() => {
    const picked = certificates.find((c) => c.id === selectedCertId);
    if (picked) return picked;
    const firstUnlocked = certificates.find((c) => c.unlocked);
    return firstUnlocked ?? grandCert;
  }, [certificates, selectedCertId, grandCert]);

  useEffect(() => {
    setCopiedId(false);
    setShareFeedback(null);
  }, [selectedCertId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const handlePngDownload = async (cert: RankCertificateRecord) => {
    if (!cert.unlocked) return;
    setDownloadingId(`${cert.id}-png`);
    try {
      await downloadCertificatePng(cert);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopyVerificationId = async (verificationId: string) => {
    try {
      await navigator.clipboard.writeText(verificationId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2500);
    } catch {
      setShareFeedback(`Verification ID: ${verificationId}`);
      window.setTimeout(() => setShareFeedback(null), 3500);
    }
  };

  const handleShareAchievement = async (cert: RankCertificateRecord) => {
    const shareText = buildAchievementShareText(cert);
    const shareUrl = 'https://bharatias-opendesk.vercel.app';
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${cert.title} — ${cert.studentName}`,
          text: shareText,
          url: shareUrl,
        });
        setShareFeedback('Shared credential!');
        window.setTimeout(() => setShareFeedback(null), 2500);
        return;
      } catch {
        // User cancelled or share unsupported; fall back smoothly to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setShareFeedback('Achievement message copied!');
    } catch {
      setShareFeedback('Ready to share from downloaded PNG/HTML');
    }
    window.setTimeout(() => setShareFeedback(null), 3000);
  };

  const pTheme = activePreviewCert.theme;

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rank Completion & Grand Certificates"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 p-2 sm:p-4"
    >
      <div
        className={`flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${
          darkMode
            ? 'border-slate-700 bg-slate-950 text-slate-100'
            : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A]'
        }`}
      >
        {/* Sticky Modal Header */}
        <header
          className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 ${
            darkMode ? 'border-slate-800 bg-[#0F172A]' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="min-w-0">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
              {COMPANY_NAME}
            </p>
            <h2 className="font-editorial text-lg font-bold sm:text-xl">
              Rank Credentials &amp; Grand Scholar Certificate
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 font-mono-code text-[11px] font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              {unlockedCount} / {certificates.length} Unlocked
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAdminPreviewAll((p) => !p)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition sm:min-h-[38px] ${
                  adminPreviewAll
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-[#B45309] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{adminPreviewAll ? 'Admin Preview: On' : 'Admin Preview'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificates modal"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 sm:min-h-[38px] sm:min-w-[38px] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-3.5 sm:p-6">
          {/* 1. Top-Most Grand Scholar Featured Banner (Obsidian & Triple Foil Gold) */}
          <section
            style={{
              background: `radial-gradient(circle at 80% 20%, ${grandCert.theme.glowRgba}, transparent 60%), linear-gradient(145deg, ${grandCert.theme.bgBase} 0%, ${grandCert.theme.bgEdge} 100%)`,
              borderColor: grandCert.theme.primaryHex,
            }}
            className="overflow-hidden rounded-2xl border-2 p-4 text-white shadow-xl sm:p-6"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    style={{
                      borderColor: `${grandCert.theme.primaryHex}99`,
                      color: grandCert.theme.lightHex,
                      backgroundColor: grandCert.theme.glowRgba,
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    <span>{grandCert.badgeText}</span>
                  </span>
                  {grandCert.unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Earned
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-slate-300">
                      <Lock className="h-3 w-3" /> {grandCert.completedLevels} / {grandCert.totalLevels} Levels
                    </span>
                  )}
                </div>

                <h3
                  style={{ color: grandCert.theme.lightHex }}
                  className="font-editorial text-xl font-bold sm:text-2xl"
                >
                  {grandCert.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {grandCert.subtitle}
                </p>
                <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-800">
                  <div
                    style={{
                      width: `${grandCert.progressPercent}%`,
                      background: `linear-gradient(90deg, ${grandCert.theme.primaryHex}, ${grandCert.theme.lightHex})`,
                    }}
                    className="h-full rounded-full transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCertId(grandCert.id)}
                  style={{ borderColor: `${grandCert.theme.primaryHex}88`, color: grandCert.theme.lightHex }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border bg-slate-900/90 px-3.5 text-xs font-bold transition hover:bg-slate-800 sm:flex-none"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  disabled={!grandCert.unlocked || downloadingId === 'grand-png'}
                  onClick={() => {
                    void handlePngDownload(grandCert);
                  }}
                  style={{
                    backgroundColor: grandCert.theme.primaryHex,
                    color: '#050507',
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-extrabold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{downloadingId === 'grand-png' ? 'Rendering PNG…' : 'PNG (1800×1260)'}</span>
                </button>
                <button
                  type="button"
                  disabled={!grandCert.unlocked}
                  onClick={() => triggerCertificateHtmlDownload(grandCert)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3.5 text-xs font-bold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Printable HTML</span>
                </button>
              </div>
            </div>
          </section>

          {/* 2. Per-Rank Certificates Grid (Metallic Tier Cards) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono-code text-xs font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                Per-Rank Mastery Credentials (5 Metallic Tiers)
              </h3>
              <span className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                Tap Preview to inspect in the museum credential stage below
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {rankCerts.map((cert) => {
                const isSelected = activePreviewCert.id === cert.id;
                const ct = cert.theme;
                return (
                  <article
                    key={cert.id}
                    style={{
                      background: `radial-gradient(circle at 90% 10%, ${ct.glowRgba}, transparent 60%), linear-gradient(145deg, ${ct.bgBase} 0%, ${ct.bgEdge} 100%)`,
                      borderColor: isSelected ? ct.lightHex : `${ct.primaryHex}66`,
                    }}
                    className={`flex min-w-0 flex-col justify-between rounded-2xl border p-4 text-white transition ${
                      isSelected ? 'ring-2 ring-amber-400/50 shadow-lg' : 'hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          style={{ color: ct.lightHex }}
                          className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider"
                        >
                          {ct.pillLabel}
                        </span>
                        {cert.unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono-code text-[10px] font-bold text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-800/90 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-slate-300">
                            <Lock className="h-3 w-3" /> {cert.completedLevels}/{cert.totalLevels}
                          </span>
                        )}
                      </div>

                      <h4 className="font-editorial mt-2 text-base font-bold text-white">
                        {cert.rankDisplay}
                      </h4>
                      <p className="font-mono-code text-[11px] text-slate-300">
                        {cert.rangeLabel} · {cert.totalTopicsTarget} Topics
                      </p>

                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          style={{
                            width: `${cert.progressPercent}%`,
                            backgroundColor: cert.unlocked ? '#10B981' : ct.primaryHex,
                          }}
                          className="h-full rounded-full transition-all"
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCertId(cert.id)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-900/90 px-2.5 text-xs font-bold text-slate-100 hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        disabled={!cert.unlocked || downloadingId === `${cert.id}-png`}
                        onClick={() => {
                          void handlePngDownload(cert);
                        }}
                        style={{
                          backgroundColor: ct.primaryHex,
                          color: '#05070D',
                        }}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-extrabold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        disabled={!cert.unlocked}
                        onClick={() => triggerCertificateHtmlDownload(cert)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 text-xs font-bold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>HTML</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 3. Live Museum-Grade Certificate Preview Stage */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 font-mono-code text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5 text-[#B45309]" />
                <span>Live Credential Stage — {activePreviewCert.rankDisplay}</span>
              </p>
              {!activePreviewCert.unlocked && (
                <span className="font-mono-code text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Locked Preview — Complete {activePreviewCert.totalLevels - activePreviewCert.completedLevels} more level(s) to unlock downloads
                </span>
              )}
            </div>

            {/* Action & Sharing Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!activePreviewCert.unlocked || downloadingId === `${activePreviewCert.id}-png`}
                onClick={() => {
                  void handlePngDownload(activePreviewCert);
                }}
                style={{
                  backgroundColor: pTheme.primaryHex,
                  color: '#050507',
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-extrabold shadow-xs transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>
                  {downloadingId === `${activePreviewCert.id}-png`
                    ? 'Rendering 1800×1260 PNG…'
                    : 'Download PNG (1800×1260)'}
                </span>
              </button>

              <button
                type="button"
                disabled={!activePreviewCert.unlocked}
                onClick={() => triggerCertificateHtmlDownload(activePreviewCert)}
                className={`inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto ${
                  darkMode
                    ? 'border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                    : 'border-slate-300 bg-white text-[#0F172A] hover:bg-slate-50'
                }`}
              >
                <FileText className="h-4 w-4 shrink-0 text-[#B45309]" />
                <span>Printable HTML</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleCopyVerificationId(activePreviewCert.verificationId);
                }}
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition sm:flex-none ${
                  copiedId
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : darkMode
                      ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {copiedId ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
                <span>{copiedId ? 'Copied!' : 'Copy Verification ID'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleShareAchievement(activePreviewCert);
                }}
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition sm:flex-none ${
                  darkMode
                    ? 'border-slate-700 bg-slate-900 text-amber-300 hover:bg-slate-800'
                    : 'border-amber-300 bg-amber-50 text-[#B45309] hover:bg-amber-100'
                }`}
              >
                <Share2 className="h-4 w-4 shrink-0" />
                <span>Share Achievement</span>
              </button>

              {shareFeedback && (
                <span className="font-mono-code text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {shareFeedback}
                </span>
              )}
            </div>

            {/* Museum Credential Preview Frame */}
            <div
              style={{
                background: `radial-gradient(circle at 50% 24%, ${pTheme.glowRgba}, transparent 66%), linear-gradient(145deg, ${pTheme.bgBase} 0%, ${pTheme.bgEdge} 100%)`,
                borderColor: pTheme.primaryHex,
              }}
              className="relative overflow-hidden rounded-2xl border p-4 text-center text-white shadow-2xl sm:p-6"
            >
              {/* Outer Hairline + Ornate Diamond-Lattice Geometric Border Band */}
              <svg
                viewBox="0 0 1000 680"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-1.5 h-[calc(100%-12px)] w-[calc(100%-12px)]"
                aria-hidden="true"
              >
                <defs>
                  <pattern
                    id={`previewLattice-${activePreviewCert.id}`}
                    width="14"
                    height="14"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 0,7 L 7,0 L 14,7 L 7,14 Z"
                      fill="none"
                      stroke={pTheme.primaryHex}
                      strokeWidth="0.95"
                      strokeOpacity="0.72"
                    />
                    <circle cx="7" cy="7" r="1.15" fill={pTheme.lightHex} fillOpacity="0.78" />
                  </pattern>
                  <mask id={`previewLatticeMask-${activePreviewCert.id}`}>
                    <rect x="0" y="0" width="1000" height="680" fill="white" />
                    <rect x="16" y="16" width="968" height="648" fill="black" />
                  </mask>
                </defs>
                <rect
                  x="0"
                  y="0"
                  width="1000"
                  height="680"
                  fill={`url(#previewLattice-${activePreviewCert.id})`}
                  mask={`url(#previewLatticeMask-${activePreviewCert.id})`}
                />
                <rect
                  x="1"
                  y="1"
                  width="998"
                  height="678"
                  fill="none"
                  stroke={pTheme.lightHex}
                  strokeWidth="1.2"
                  strokeOpacity="0.7"
                />
                <rect
                  x="15.5"
                  y="15.5"
                  width="969"
                  height="649"
                  fill="none"
                  stroke={pTheme.primaryHex}
                  strokeWidth="1.2"
                  strokeOpacity="0.88"
                />
              </svg>

              <div
                style={{ borderColor: `${pTheme.lightHex}77` }}
                className="relative z-10 overflow-hidden rounded-md border px-4 py-6 sm:px-10 sm:py-7"
              >
                {/* Guilloché Concentric Watermark Rings */}
                <svg
                  viewBox="0 0 400 400"
                  className={`pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 sm:h-[420px] sm:w-[420px] ${
                    activePreviewCert.isGrandCertificate ? 'opacity-[0.08]' : 'opacity-[0.04]'
                  }`}
                  aria-hidden="true"
                >
                  <circle
                    cx="200"
                    cy="200"
                    r="190"
                    fill="none"
                    stroke={pTheme.primaryHex}
                    strokeWidth="1.2"
                    strokeDasharray="6 4"
                  />
                  <circle cx="200" cy="200" r="158" fill="none" stroke={pTheme.lightHex} strokeWidth="1" />
                  <circle
                    cx="200"
                    cy="200"
                    r="126"
                    fill="none"
                    stroke={pTheme.primaryHex}
                    strokeWidth="1.2"
                    strokeDasharray="3 5"
                  />
                  <circle cx="200" cy="200" r="94" fill="none" stroke={pTheme.lightHex} strokeWidth="1" />
                </svg>

                {/* Ornate Scroll & Floral Corner Filigree */}
                <OrnateCornerFiligreeSvg position="tl" primaryHex={pTheme.primaryHex} lightHex={pTheme.lightHex} />
                <OrnateCornerFiligreeSvg position="tr" primaryHex={pTheme.primaryHex} lightHex={pTheme.lightHex} />
                <OrnateCornerFiligreeSvg position="bl" primaryHex={pTheme.primaryHex} lightHex={pTheme.lightHex} />
                <OrnateCornerFiligreeSvg position="br" primaryHex={pTheme.primaryHex} lightHex={pTheme.lightHex} />

                {/* Top Header Lockup with Website Logo */}
                <div className="mx-auto inline-flex max-w-full flex-wrap items-center justify-center gap-3 sm:flex-nowrap">
                  <div
                    style={{
                      borderColor: pTheme.primaryHex,
                      background: `radial-gradient(circle, ${pTheme.glowRgba} 0%, #090C14 78%)`,
                      boxShadow: `0 0 18px ${pTheme.glowRgba}`,
                    }}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border p-1.5"
                  >
                    {!logoImgError ? (
                      <img
                        src={logoSrc}
                        alt="BharatIAS OpenDesk Logo"
                        onError={() => {
                          const fallback = sanitizeAssetUrl(FALLBACK_LOGO_PATH) ?? FALLBACK_LOGO_PATH;
                          if (logoSrc !== fallback) {
                            setLogoSrc(fallback);
                          } else {
                            setLogoImgError(true);
                          }
                        }}
                        className="h-full w-full rounded-full object-contain"
                      />
                    ) : (
                      <span
                        style={{ color: pTheme.lightHex }}
                        className="font-mono-code text-[10px] font-extrabold"
                      >
                        IAS
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 text-center sm:text-left">
                    <p
                      style={{
                        color: pTheme.lightHex,
                        fontFamily: "'Cinzel', Georgia, serif",
                      }}
                      className="text-xs font-extrabold uppercase tracking-[0.2em] sm:text-sm"
                    >
                      {COMPANY_NAME}
                    </p>
                    <p className="mt-0.5 font-mono-code text-[9px] uppercase tracking-[0.16em] text-slate-300 sm:text-[10px]">
                      BHARATIAS OPENDESK · OFFICIAL ACADEMIC CREDENTIAL
                    </p>
                  </div>
                </div>

                {/* Executive Small-Caps Foil Title */}
                <h3
                  style={{
                    fontFamily: "'Cinzel', 'Cormorant Garamond', Georgia, serif",
                    fontVariantCaps: 'small-caps',
                    backgroundImage: `linear-gradient(180deg, #FFFFFF 0%, ${pTheme.lightHex} 48%, ${pTheme.primaryHex} 100%)`,
                  }}
                  className="mt-4 bg-clip-text text-2xl font-extrabold tracking-[0.11em] text-transparent sm:text-4xl"
                >
                  {pTheme.heroTitle}
                </h3>

                {/* Tapered Metallic Ribbon Banner flanked by flourish lines */}
                <div className="mx-auto mt-3 flex max-w-xl items-center justify-center gap-2.5 sm:gap-3.5">
                  <span
                    style={{
                      background: `linear-gradient(90deg, transparent, ${pTheme.primaryHex}, ${pTheme.lightHex})`,
                    }}
                    className="h-[1.5px] flex-1"
                  />
                  <span
                    style={{
                      fontFamily: "'Cinzel', ui-monospace, Menlo, monospace",
                      background: `linear-gradient(90deg, ${pTheme.foilMidHex}33, ${pTheme.primaryHex}55, ${pTheme.foilMidHex}33)`,
                      borderTop: `1px solid ${pTheme.lightHex}`,
                      borderBottom: `1px solid ${pTheme.primaryHex}`,
                      color: pTheme.lightHex,
                      clipPath:
                        'polygon(10px 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0% 50%)',
                    }}
                    className="inline-flex items-center gap-1.5 px-6 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] sm:text-[11px]"
                  >
                    {activePreviewCert.isGrandCertificate ? (
                      <Crown className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Award className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{pTheme.ribbonLabel}</span>
                  </span>
                  <span
                    style={{
                      background: `linear-gradient(90deg, ${pTheme.lightHex}, ${pTheme.primaryHex}, transparent)`,
                    }}
                    className="h-[1.5px] flex-1"
                  />
                </div>

                {/* Recipient Block */}
                <p className="mt-5 font-mono-code text-[10px] font-bold uppercase tracking-[0.24em] text-slate-400">
                  THIS IS PROUDLY PRESENTED TO
                </p>
                <p
                  style={{
                    color: pTheme.lightHex,
                    borderBottomColor: `${pTheme.primaryHex}88`,
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                  }}
                  className="mx-auto mt-1.5 inline-block border-b px-4 pb-1 text-3xl font-bold italic break-words sm:px-9 sm:text-5xl"
                >
                  {activePreviewCert.studentName}
                </p>
                <p className="mt-2 font-mono-code text-xs text-slate-300">
                  Roll ID: <strong>{activePreviewCert.rollId}</strong>
                </p>

                {/* Achievement Statement */}
                <p className="mx-auto mt-3.5 max-w-2xl break-words text-xs leading-relaxed text-slate-200 sm:text-sm">
                  For successfully completing <strong>{activePreviewCert.rankDisplay}</strong> (
                  {activePreviewCert.rangeLabel}), fulfilling all Deep 8-Part UPSC Notes,
                  Prelims/Mains Quick Exam Checks, and{' '}
                  <strong>
                    {activePreviewCert.unlocked
                      ? `${activePreviewCert.totalTopicsTarget} / ${activePreviewCert.totalTopicsTarget}`
                      : `${activePreviewCert.totalTopicsCompleted} / ${activePreviewCert.totalTopicsTarget}`}
                  </strong>{' '}
                  verified academic units.
                </p>

                {/* Bottom Credential Strip (3 Balanced Columns) */}
                <div
                  style={{ borderTopColor: `${pTheme.primaryHex}3A` }}
                  className="mt-5 grid grid-cols-1 items-end gap-5 border-t pt-4 sm:grid-cols-3"
                >
                  <div className="pb-1 text-center sm:text-left">
                    <span className="font-mono-code block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Completion Date
                    </span>
                    <span className="mt-0.5 block text-xs font-bold text-white sm:text-sm">
                      {activePreviewCert.unlocked
                        ? activePreviewCert.completionDateLabel
                        : 'Pending Completion'}
                    </span>

                    <span className="font-mono-code mt-2.5 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Verified Progress
                    </span>
                    <span className="mt-0.5 block text-xs font-bold text-slate-100">
                      {activePreviewCert.completedLevels}/{activePreviewCert.totalLevels} Levels ·{' '}
                      {activePreviewCert.totalTopicsCompleted} Topics
                    </span>
                  </div>

                  <div>
                    <OfficialMrsSealSvg
                      certId={activePreviewCert.id}
                      primaryHex={pTheme.primaryHex}
                      foilMidHex={pTheme.foilMidHex}
                      lightHex={pTheme.lightHex}
                    />
                  </div>

                  <div className="flex flex-col items-center pb-1 sm:items-end">
                    <svg
                      width="0"
                      height="0"
                      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
                      aria-hidden="true"
                    >
                      <defs>
                        <filter id={`mrs-sig-tint-${activePreviewCert.id}`}>
                          <feFlood floodColor={pTheme.lightHex} result="flood" />
                          <feComposite in="flood" in2="SourceAlpha" operator="in" />
                        </filter>
                      </defs>
                    </svg>
                    <div
                      style={{ borderBottomColor: `${pTheme.primaryHex}AA` }}
                      className="inline-flex min-w-[180px] items-end justify-center border-b pb-1 sm:justify-end"
                    >
                      {!sigImgError && sanitizeAssetUrl(FOUNDER_SIGNATURE_PATH) ? (
                        <img
                          src={sanitizeAssetUrl(FOUNDER_SIGNATURE_PATH) ?? undefined}
                          alt="NS Sohel Mahiniyaz signature"
                          onError={() => setSigImgError(true)}
                          style={{ filter: `url(#mrs-sig-tint-${activePreviewCert.id})` }}
                          className="h-11 w-auto max-w-[200px] object-contain sm:h-13"
                        />
                      ) : (
                        <span
                          style={{
                            color: pTheme.lightHex,
                            fontFamily: "'Cormorant Garamond', Georgia, serif",
                          }}
                          className="text-2xl font-bold italic sm:text-[26px]"
                        >
                          NS Sohel Mahiniyaz
                        </span>
                      )}
                    </div>
                    <p
                      style={{
                        color: pTheme.lightHex,
                        fontFamily: "'Cinzel', Georgia, serif",
                      }}
                      className="mt-1.5 text-[11px] font-bold tracking-wider"
                    >
                      NS Sohel Mahiniyaz
                    </p>
                    <p className="mt-0.5 text-[10px] font-medium text-slate-300">
                      Founder &amp; Academic Director, M.R.S.
                    </p>
                  </div>
                </div>

                {/* Verification ID centered above bottom inner border */}
                <div
                  style={{ borderTopColor: `${pTheme.primaryHex}33` }}
                  className="mt-4 border-t pt-2.5 text-center font-mono-code text-[10px] tracking-[0.12em] text-slate-300"
                >
                  Verification ID:{' '}
                  <strong style={{ color: pTheme.lightHex }} className="break-all">
                    {activePreviewCert.verificationId}
                  </strong>
                </div>
              </div>

              {/* Brand Tagline & Philosophy inside bottom diamond-lattice plaque */}
              <div className="relative z-10 mt-1 text-center">
                <span
                  style={{
                    backgroundColor: pTheme.bgBase,
                    borderColor: `${pTheme.primaryHex}88`,
                    color: pTheme.lightHex,
                  }}
                  className="inline-block rounded-full border px-4 py-0.5 font-mono-code text-[9px] tracking-wider sm:text-[10px]"
                >
                  &ldquo;{BRAND_TAGLINE}&rdquo; · {BRAND_PHILOSOPHY}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}
