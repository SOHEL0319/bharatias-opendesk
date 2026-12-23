import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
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
      className={`pointer-events-none absolute h-10 w-10 opacity-85 sm:h-14 sm:w-14 ${posClasses[position]}`}
      aria-hidden="true"
    >
      <g transform={transforms[position]} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {CORNER_FILIGREE_PRIMARY_PATHS.map((d, idx) => (
          <path key={`p-${idx}`} d={d} stroke={lightHex} strokeWidth="1.25" />
        ))}
        {CORNER_FILIGREE_ACCENT_PATHS.map((d, idx) => (
          <path key={`a-${idx}`} d={d} stroke={primaryHex} strokeWidth="1.1" />
        ))}
        <circle cx="14" cy="14" r="2.1" fill={lightHex} />
        <circle cx="34" cy="34" r="1.7" fill={primaryHex} />
      </g>
    </svg>
  );
}

function ScallopedRibbonSealSvg({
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
  const uid = `cert-seal-${certId}`;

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
          <stop offset="100%" stopColor="#16140D" />
        </linearGradient>
        <linearGradient id={`${uid}-rib-r`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={foilMidHex} />
          <stop offset="50%" stopColor={primaryHex} />
          <stop offset="100%" stopColor="#16140D" />
        </linearGradient>
        <radialGradient id={`${uid}-rosette`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={lightHex} stopOpacity="0.42" />
          <stop offset="55%" stopColor={primaryHex} stopOpacity="0.22" />
          <stop offset="100%" stopColor={foilMidHex} stopOpacity="0.4" />
        </radialGradient>
        <radialGradient id={`${uid}-core`} cx="40%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#161923" />
          <stop offset="100%" stopColor="#07080C" />
        </radialGradient>
      </defs>
      <polygon
        points="48,88 30,136 46,125 56,138 66,94"
        fill={`url(#${uid}-rib-l)`}
        stroke={lightHex}
        strokeWidth="0.9"
        strokeOpacity="0.72"
      />
      <polygon
        points="92,88 110,136 94,125 84,138 74,94"
        fill={`url(#${uid}-rib-r)`}
        stroke={lightHex}
        strokeWidth="0.9"
        strokeOpacity="0.72"
      />
      <polygon
        points={rosettePoints}
        fill={`url(#${uid}-rosette)`}
        stroke={lightHex}
        strokeWidth="1.3"
      />
      <circle cx="70" cy="56" r="39" fill={`url(#${uid}-core)`} stroke={primaryHex} strokeWidth="1.5" />
      <circle
        cx="70"
        cy="56"
        r="33.5"
        fill="none"
        stroke={lightHex}
        strokeWidth="0.9"
        strokeDasharray="2.6 2.6"
        strokeOpacity="0.82"
      />
      <circle cx="70" cy="56" r="27" fill="none" stroke={primaryHex} strokeWidth="0.9" strokeOpacity="0.68" />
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
  onClose,
}: CertificateModalProps) {
  const [adminPreviewAll, setAdminPreviewAll] = useState(false);
  const [selectedCertId, setSelectedCertId] = useState<CertificateTierId>('grand');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [logoImgError, setLogoImgError] = useState(false);
  const { shouldRender, isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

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
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, handleClose]);

  if (!shouldRender) return null;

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
        // User cancelled or share unsupported; fall back cleanly to clipboard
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
  const safeLogoUrl = sanitizeAssetUrl(PRIMARY_LOGO_PATH);

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rank Credentials and Grand Scholar Certificate"
      className={`${isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'} fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-2 backdrop-blur-md sm:p-5`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className={`${isClosing ? 'anim-modal-out' : 'anim-modal-in'} flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#23262E] bg-[#090A0E] text-[#F5F2EB] shadow-2xl`}>
        {/* Matte-Black Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F222A] bg-[#090A0E] px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.2em] text-[#C9A962]">
              {COMPANY_NAME}
            </p>
            <h2 className="font-editorial truncate text-lg font-bold text-[#F5F2EB] sm:text-xl">
              Rank Credentials &amp; Grand Scholar Certificate
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#2B2F3A] bg-[#12141B] px-3 py-1 font-mono-code text-[11px] font-semibold tabular-nums text-[#E5E0D5]">
              {unlockedCount} / {certificates.length} Unlocked
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAdminPreviewAll((p) => !p)}
                className={`btn-luxury inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold sm:min-h-[38px] ${
                  adminPreviewAll
                    ? 'border-[#C9A962] bg-[#1A1710] text-[#F7E7B4]'
                    : 'border-[#2B2F3A] bg-[#12141B] text-[#E5E0D5] hover:border-[#C9A962]/60'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#C9A962]" />
                <span>{adminPreviewAll ? 'Admin Preview: On' : 'Admin Preview'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close certificates modal"
              className="btn-close-spin inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#2B2F3A] bg-[#12141B] text-[#E5E0D5] transition hover:border-[#C9A962]/60 hover:text-white sm:min-h-[38px] sm:min-w-[38px]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto bg-[#090A0E] p-3.5 sm:p-6">
          {/* 1. Refined Grand Scholar Hero Card */}
          <section
            style={{
              background:
                'radial-gradient(circle at 12% 15%, rgba(201,169,98,0.08), transparent 55%), #0D0F14',
            }}
            className="anim-fade-up anim-sheen rounded-2xl border border-[#C9A962]/35 p-5 shadow-lg transition-all duration-200 hover:-translate-y-[2px] hover:border-[#C9A962]/60 sm:p-7"
          >
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2B2F3A] bg-[#12141B] px-3 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#C9A962]">
                    <Crown className="h-3.5 w-3.5" />
                    <span>{grandCert.badgeText}</span>
                  </span>
                  {grandCert.unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#C9A962]/50 bg-[#12141B] px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-[#F7E7B4]">
                      <CheckCircle2 className="h-3 w-3 text-[#C9A962]" /> Earned
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#2B2F3A] bg-[#12141B] px-2.5 py-0.5 font-mono-code text-[10px] font-semibold tabular-nums text-[#E5E0D5]">
                      <Lock className="h-3 w-3 text-[#C9A962]" /> {grandCert.completedLevels} /{' '}
                      {grandCert.totalLevels} Levels
                    </span>
                  )}
                </div>

                <h3 className="font-editorial text-xl font-bold text-[#F7F3E9] sm:text-2xl">
                  {grandCert.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#A8AEB8] sm:text-sm">
                  {grandCert.subtitle}
                </p>

                <div className="h-[2px] w-full max-w-md overflow-hidden rounded-full bg-[#1F222A]">
                  <div
                    style={{ width: `${grandCert.progressPercent}%` }}
                    className="h-full rounded-full bg-[#D4AF37] transition-all duration-700 ease-out"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCertId(grandCert.id)}
                  className="btn-luxury btn-gold-sweep inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 text-xs font-extrabold text-[#090A0E] hover:brightness-110 sm:flex-none"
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
                  className="btn-luxury inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#2E3340] bg-[#14171F] px-4 text-xs font-bold text-[#F5F2EB] hover:border-[#C9A962]/60 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
                >
                  <Download className="h-3.5 w-3.5 text-[#C9A962]" />
                  <span>{downloadingId === 'grand-png' ? 'Rendering PNG…' : 'PNG (1800×1260)'}</span>
                </button>
                <button
                  type="button"
                  disabled={!grandCert.unlocked}
                  onClick={() => {
                    void triggerCertificateHtmlDownload(grandCert);
                  }}
                  className="btn-luxury inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#2E3340] bg-[#14171F] px-4 text-xs font-bold text-[#F5F2EB] hover:border-[#C9A962]/60 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
                >
                  <FileText className="h-3.5 w-3.5 text-[#C9A962]" />
                  <span>Printable HTML</span>
                </button>
              </div>
            </div>
          </section>

          {/* 2. 5 Ultra-Clean Metallic Tier Cards (Unified Matte-Black Surface) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono-code text-xs font-bold uppercase tracking-wider text-[#C9A962]">
                Per-Rank Mastery Credentials (5 Tiers)
              </h3>
              <span className="font-mono-code text-[11px] text-[#7E8594]">
                Select Preview to inspect in the credential stage below
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {rankCerts.map((cert) => {
                const isSelected = activePreviewCert.id === cert.id;
                const accent = cert.theme.primaryHex;
                return (
                  <article
                    key={cert.id}
                    className={`relative flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border bg-[#0E1016] p-4 transition-all duration-200 hover:-translate-y-[2px] ${
                      isSelected
                        ? 'border-[#C9A962] shadow-[inset_0_0_24px_rgba(201,169,98,0.08)]'
                        : 'border-[#23262E] hover:border-[#C9A962]/45'
                    }`}
                  >
                    {/* Razor-Thin 1px Top Accent Rule */}
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: accent }}
                      className="pointer-events-none absolute inset-x-0 top-0 h-[1px]"
                    />

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#E5E0D5]">
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: accent }}
                            className="h-1.5 w-1.5 rounded-full"
                          />
                          <span>{cert.theme.pillLabel}</span>
                        </span>
                        {cert.unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#C9A962]/40 bg-[#12141B] px-2 py-0.5 font-mono-code text-[10px] font-semibold text-[#F7E7B4]">
                            <CheckCircle2 className="h-3 w-3 text-[#C9A962]" /> Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#2B2F3A] bg-[#12141B] px-2 py-0.5 font-mono-code text-[10px] font-semibold tabular-nums text-[#A8AEB8]">
                            <Lock className="h-3 w-3" /> {cert.completedLevels}/{cert.totalLevels}
                          </span>
                        )}
                      </div>

                      <h4 className="font-editorial mt-2.5 text-base font-bold text-[#F5F2EB]">
                        {cert.rankDisplay}
                      </h4>
                      <p className="font-mono-code text-[11px] tabular-nums text-[#8F96A4]">
                        {cert.rangeLabel} · {cert.totalTopicsTarget} Topics
                      </p>

                      <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-[#1F222A]">
                        <div
                          style={{
                            width: `${cert.progressPercent}%`,
                            backgroundColor: accent,
                          }}
                          className="h-full rounded-full transition-all duration-700 ease-out"
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCertId(cert.id)}
                        className="btn-luxury inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg border border-[#2E3340] bg-[#181B24] px-2.5 text-xs font-bold text-[#F5F2EB] hover:border-[#C9A962]/50"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#C9A962]" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        disabled={!cert.unlocked || downloadingId === `${cert.id}-png`}
                        onClick={() => {
                          void handlePngDownload(cert);
                        }}
                        className="btn-luxury inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg border border-[#262A34] bg-[#11131A] px-2.5 text-xs font-bold text-[#A8AEB8] hover:border-[#C9A962]/50 hover:text-[#F5F2EB] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        disabled={!cert.unlocked}
                        onClick={() => {
                          void triggerCertificateHtmlDownload(cert);
                        }}
                        className="btn-luxury inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-[#262A34] bg-[#11131A] px-2.5 text-xs font-bold text-[#A8AEB8] hover:border-[#C9A962]/50 hover:text-[#F5F2EB] disabled:cursor-not-allowed disabled:opacity-40"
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

          {/* 3. Live Luxury Obsidian Credential Preview Stage */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1F222A] pt-4">
              <p className="inline-flex items-center gap-1.5 font-mono-code text-xs font-bold uppercase tracking-wider text-[#F5F2EB]">
                <Sparkles className="h-3.5 w-3.5 text-[#C9A962]" />
                <span>Live Credential Stage — {activePreviewCert.rankDisplay}</span>
              </p>
              {!activePreviewCert.unlocked && (
                <span className="font-mono-code text-[11px] font-semibold text-[#C9A962]">
                  Locked Preview — Complete {activePreviewCert.totalLevels - activePreviewCert.completedLevels} more level(s) to unlock downloads
                </span>
              )}
            </div>

            {/* Stage Action & Sharing Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!activePreviewCert.unlocked || downloadingId === `${activePreviewCert.id}-png`}
                onClick={() => {
                  void handlePngDownload(activePreviewCert);
                }}
                className="btn-luxury btn-gold-sweep inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] px-4 text-xs font-extrabold text-[#090A0E] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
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
                onClick={() => {
                  void triggerCertificateHtmlDownload(activePreviewCert);
                }}
                className="btn-luxury inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#2E3340] bg-[#14171F] px-4 text-xs font-bold text-[#F5F2EB] hover:border-[#C9A962]/60 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
              >
                <FileText className="h-4 w-4 shrink-0 text-[#C9A962]" />
                <span>Printable HTML</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleCopyVerificationId(activePreviewCert.verificationId);
                }}
                className={`btn-luxury inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold sm:flex-none ${
                  copiedId
                    ? 'border-[#C9A962] bg-[#1A1710] text-[#F7E7B4]'
                    : 'border-[#2E3340] bg-[#14171F] text-[#E5E0D5] hover:border-[#C9A962]/60'
                }`}
              >
                {copiedId ? <Check className="h-4 w-4 shrink-0 text-[#C9A962]" /> : <Copy className="h-4 w-4 shrink-0 text-[#C9A962]" />}
                <span>{copiedId ? 'Copied!' : 'Copy Verification ID'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleShareAchievement(activePreviewCert);
                }}
                className="btn-luxury inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#2E3340] bg-[#14171F] px-3.5 text-xs font-bold text-[#E5E0D5] hover:border-[#C9A962]/60 sm:flex-none"
              >
                <Share2 className="h-4 w-4 shrink-0 text-[#C9A962]" />
                <span>Share Achievement</span>
              </button>

              {shareFeedback && (
                <span className="font-mono-code text-xs font-bold text-[#F7E7B4]">
                  {shareFeedback}
                </span>
              )}
            </div>

            {/* Luxury Obsidian & Metallic-Foil Certificate Document */}
            <div
              key={activePreviewCert.id}
              style={{
                background: `radial-gradient(circle at 50% 24%, ${pTheme.glowRgba}, transparent 66%), linear-gradient(145deg, ${pTheme.bgBase} 0%, ${pTheme.bgEdge} 100%)`,
                borderColor: `${pTheme.primaryHex}CC`,
              }}
              className="anim-fade-up anim-sheen relative rounded-2xl border p-4 text-center text-white shadow-2xl sm:p-6"
            >
              {/* Diamond-Lattice Geometric Border Frame */}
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
                      strokeWidth="0.9"
                      strokeOpacity="0.48"
                    />
                    <circle cx="7" cy="7" r="1" fill={pTheme.lightHex} fillOpacity="0.55" />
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
                  strokeWidth="1"
                  strokeOpacity="0.55"
                />
                <rect
                  x="15.5"
                  y="15.5"
                  width="969"
                  height="649"
                  fill="none"
                  stroke={pTheme.primaryHex}
                  strokeWidth="1.1"
                  strokeOpacity="0.72"
                />
              </svg>

              <div
                style={{ borderColor: `${pTheme.lightHex}66` }}
                className="relative z-10 overflow-hidden rounded-md border px-4 py-6 sm:px-10 sm:py-7"
              >
                {/* Guilloché Concentric Watermark Rings */}
                <svg
                  viewBox="0 0 400 400"
                  className={`pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 sm:h-[420px] sm:w-[420px] ${
                    activePreviewCert.isGrandCertificate ? 'opacity-[0.07]' : 'opacity-[0.035]'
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

                {/* Single Centered Website Logo Crest Above Institutional Lockup */}
                <div className="mx-auto flex flex-col items-center justify-center gap-2.5">
                  <div
                    style={{
                      borderColor: `${pTheme.primaryHex}88`,
                      background: `radial-gradient(circle, ${pTheme.glowRgba} 0%, #090A0E 78%)`,
                    }}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border p-1.5 sm:h-14 sm:w-14"
                  >
                    {!logoImgError && safeLogoUrl ? (
                      <img
                        src={safeLogoUrl}
                        alt="BharatIAS OpenDesk"
                        onError={() => setLogoImgError(true)}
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
                  <div className="text-center">
                    <p
                      style={{
                        color: pTheme.lightHex,
                        fontFamily: "'Cinzel', Georgia, serif",
                      }}
                      className="text-xs font-extrabold uppercase tracking-[0.22em] sm:text-sm"
                    >
                      {COMPANY_NAME}
                    </p>
                    <p className="mt-0.5 font-mono-code text-[9px] uppercase tracking-[0.16em] text-slate-300 sm:text-[10px]">
                      BHARATIAS OPENDESK · OFFICIAL ACADEMIC CREDENTIAL
                    </p>
                  </div>
                </div>

                {/* Small-Caps Serif Metallic Foil Title */}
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
                  {activePreviewCert.rangeLabel}), fulfilling all Deep 8-Part UPSC Notes, Prelims
                  MCQs, Mains Practice, and{' '}
                  <strong>
                    {activePreviewCert.unlocked
                      ? `${activePreviewCert.totalTopicsTarget} / ${activePreviewCert.totalTopicsTarget}`
                      : `${activePreviewCert.totalTopicsCompleted} / ${activePreviewCert.totalTopicsTarget}`}
                  </strong>{' '}
                  verified academic units.
                </p>

                {/* 3-Column Bottom Strip */}
                <div
                  style={{ borderTopColor: `${pTheme.primaryHex}3A` }}
                  className="mt-5 grid grid-cols-1 items-end gap-5 border-t pt-4 sm:grid-cols-3"
                >
                  <div className="pb-1 text-center sm:text-left">
                    <span className="font-mono-code block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      DATE OF COMPLETION
                    </span>
                    <span className="mt-0.5 block text-xs font-bold text-white sm:text-sm">
                      {activePreviewCert.unlocked
                        ? activePreviewCert.completionDateLabel
                        : 'Pending Completion'}
                    </span>

                    <span className="font-mono-code mt-2.5 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      TOTAL TOPICS
                    </span>
                    <span className="mt-0.5 block text-xs font-bold text-slate-100">
                      {activePreviewCert.totalTopicsCompleted} UNITS · {activePreviewCert.completedLevels}/{activePreviewCert.totalLevels} Levels
                    </span>
                  </div>

                  <div>
                    <ScallopedRibbonSealSvg
                      certId={activePreviewCert.id}
                      primaryHex={pTheme.primaryHex}
                      foilMidHex={pTheme.foilMidHex}
                      lightHex={pTheme.lightHex}
                    />
                  </div>

                  {/* Digital Signature Only */}
                  <div className="flex flex-col items-center pb-1 sm:items-end">
                    <div
                      style={{ borderBottomColor: `${pTheme.primaryHex}AA` }}
                      className="inline-flex min-w-[200px] items-end justify-center border-b pb-1.5 sm:justify-end"
                    >
                      <span
                        style={{
                          color: pTheme.lightHex,
                          fontFamily: "'Cormorant Garamond', Georgia, serif",
                        }}
                        className="text-2xl font-bold italic leading-none tracking-wide sm:text-3xl"
                      >
                        NS Sohel Mahiniyaz
                      </span>
                    </div>
                    <p className="mt-1.5 text-[10px] font-medium text-slate-300">
                      Founder &amp; Academic Director, M.R.S.
                    </p>
                  </div>
                </div>

                {/* Centered Verification ID above bottom inner rule */}
                <div
                  style={{ borderTopColor: `${pTheme.primaryHex}33` }}
                  className="mt-4 border-t pt-2.5 text-center font-mono-code text-[10px] tracking-[0.14em] text-slate-300"
                >
                  VERIFICATION ID:{' '}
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
                    borderColor: `${pTheme.primaryHex}77`,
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
