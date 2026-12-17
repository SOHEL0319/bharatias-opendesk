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
  X,
} from 'lucide-react';
import { BRAND_PHILOSOPHY, COMPANY_NAME } from '../config/brandConfig';
import { AppUserState } from '../types/curriculum';
import {
  ANTIQUE_GOLD,
  ARCHIVAL_IVORY,
  ARCHIVAL_VIGNETTE,
  buildAchievementShareText,
  CertificateTierId,
  computeRankCertificates,
  downloadCertificatePng,
  FOUNDER_SIGNATURE_PATH,
  HAIRLINE_IVORY,
  PRIMARY_LOGO_PATH,
  RankCertificateRecord,
  SOVEREIGN_NAVY,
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

function SovereignOfficialSealSvg() {
  return (
    <svg
      viewBox="0 0 132 132"
      className="mx-auto h-24 w-24 sm:h-28 sm:w-28"
      aria-label="M.R.S. Official Academic Seal"
    >
      <defs>
        <path id="previewCertTopArc" d="M 18,66 A 48,48 0 1,1 114,66" />
        <path id="previewCertBotArc" d="M 114,66 A 48,48 0 1,1 18,66" />
      </defs>
      <circle cx="66" cy="66" r="61" fill={ARCHIVAL_IVORY} stroke={SOVEREIGN_NAVY} strokeWidth="2" />
      <circle cx="66" cy="66" r="56.5" fill="none" stroke={ANTIQUE_GOLD} strokeWidth="1" />
      <circle cx="66" cy="66" r="39.5" fill="none" stroke={ANTIQUE_GOLD} strokeWidth="1.2" />
      <circle cx="66" cy="66" r="35" fill={SOVEREIGN_NAVY} stroke={ANTIQUE_GOLD} strokeWidth="1" />
      <text
        fill={SOVEREIGN_NAVY}
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="6.4"
        fontWeight="800"
        letterSpacing="1.45"
      >
        <textPath href="#previewCertTopArc" startOffset="50%" textAnchor="middle">
          M.R.S. · OFFICIAL ACADEMIC SEAL ·
        </textPath>
      </text>
      <text
        fill={ANTIQUE_GOLD}
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="6.1"
        fontWeight="800"
        letterSpacing="1.35"
      >
        <textPath href="#previewCertBotArc" startOffset="50%" textAnchor="middle">
          BHARATIAS OPENDESK
        </textPath>
      </text>
      <text
        x="66"
        y="61"
        textAnchor="middle"
        fill={ARCHIVAL_IVORY}
        fontFamily="'Cinzel', Georgia, serif"
        fontSize="11.5"
        fontWeight="800"
        letterSpacing="1.5"
      >
        M.R.S.
      </text>
      <text
        x="66"
        y="75"
        textAnchor="middle"
        fill="#E6D2A2"
        fontFamily="ui-monospace, Menlo, monospace"
        fontSize="6.4"
        fontWeight="800"
        letterSpacing="1.2"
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
  const [sigImgError, setSigImgError] = useState(false);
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
      setShareFeedback(`Certificate ID: ${verificationId}`);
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
        // Fallback to clipboard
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
  const safeSigUrl = sanitizeAssetUrl(FOUNDER_SIGNATURE_PATH);

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rank Completion and Grand Scholar Certificates"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0F1F3A]/75 p-2 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        style={{ backgroundColor: ARCHIVAL_IVORY, borderColor: HAIRLINE_IVORY, color: SOVEREIGN_NAVY }}
        className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
      >
        {/* Institutional Header */}
        <header
          style={{ borderBottomColor: HAIRLINE_IVORY }}
          className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-4 py-3.5 sm:px-6"
        >
          <div className="min-w-0">
            <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#9A7B3C]">
              {COMPANY_NAME}
            </p>
            <h2 className="font-editorial truncate text-lg font-bold text-[#0F1F3A] sm:text-xl">
              Rank Credentials &amp; Academic Certificates
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#E5DFD0] bg-[#FCFBF7] px-3 py-1 font-mono-code text-[11px] font-bold text-[#0F1F3A]">
              {unlockedCount} / {certificates.length} Earned
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAdminPreviewAll((p) => !p)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition sm:min-h-[38px] ${
                  adminPreviewAll
                    ? 'border-[#0F1F3A] bg-[#0F1F3A] text-[#FCFBF7]'
                    : 'border-[#E5DFD0] bg-white text-[#0F1F3A] hover:border-[#9A7B3C]'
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
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#E5DFD0] bg-white text-slate-600 transition hover:bg-[#F5F2E9] sm:min-h-[38px] sm:min-w-[38px]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-3.5 sm:p-6">
          {/* 1. Sovereign Navy & Antique Gold Grand Scholar Feature Card */}
          <section className="rounded-xl border border-[#E5DFD0] bg-white p-1.5 shadow-xs">
            <div className="rounded-lg border border-[#9A7B3C]/60 bg-[#0F1F3A] p-4 text-[#FCFBF7] sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#9A7B3C] bg-[#FCFBF7]/10 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#E6D2A2]">
                      <Crown className="h-3.5 w-3.5 text-[#9A7B3C]" />
                      <span>{grandCert.badgeText}</span>
                    </span>
                    {grandCert.unlocked ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-950/60 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> Earned
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800/70 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold tabular-nums text-slate-200">
                        <Lock className="h-3 w-3" /> {grandCert.completedLevels} / {grandCert.totalLevels} Levels
                      </span>
                    )}
                  </div>

                  <h3 className="font-editorial text-xl font-bold text-[#FCFBF7] sm:text-2xl">
                    {grandCert.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                    {grandCert.subtitle}
                  </p>
                  <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-slate-800">
                    <div
                      style={{ width: `${grandCert.progressPercent}%` }}
                      className="h-full rounded-full bg-[#9A7B3C] transition-all"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedCertId(grandCert.id)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#9A7B3C]/70 bg-transparent px-3.5 text-xs font-bold text-[#FCFBF7] transition hover:bg-white/10 sm:flex-none"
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
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#9A7B3C] px-4 text-xs font-extrabold text-white transition hover:bg-[#846831] disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{downloadingId === 'grand-png' ? 'Rendering PNG…' : 'Download PNG'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!grandCert.unlocked}
                    onClick={() => {
                      void triggerCertificateHtmlDownload(grandCert);
                    }}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-500 bg-slate-800/80 px-3.5 text-xs font-bold text-[#FCFBF7] transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Download HTML</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Per-Rank Archival Ledger Cards */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DFD0] pb-2">
              <h3 className="font-mono-code text-xs font-extrabold uppercase tracking-wider text-[#0F1F3A]">
                Civil Services Rank Credentials (5 Tiers)
              </h3>
              <span className="font-mono-code text-[11px] text-slate-500">
                Select Preview to inspect the official certificate below
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {rankCerts.map((cert) => {
                const isSelected = activePreviewCert.id === cert.id;
                const accent = cert.theme.cardAccentHex;
                return (
                  <article
                    key={cert.id}
                    style={{
                      borderTopColor: accent,
                      borderLeftColor: accent,
                    }}
                    className={`flex min-w-0 flex-col justify-between rounded-xl border border-[#E5DFD0] border-t-[3px] border-l-[3px] bg-white p-4 transition ${
                      isSelected ? 'ring-1 ring-[#0F1F3A]' : 'hover:border-stone-300'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          style={{ color: accent }}
                          className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider"
                        >
                          {cert.theme.pillLabel}
                        </span>
                        {cert.unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" /> Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-[#F5F2E9] px-2 py-0.5 font-mono-code text-[10px] font-bold tabular-nums text-slate-700">
                            <Lock className="h-3 w-3" /> {cert.completedLevels} / {cert.totalLevels}
                          </span>
                        )}
                      </div>

                      <h4 className="font-editorial mt-2 text-base font-bold text-[#0F1F3A]">
                        {cert.rankDisplay}
                      </h4>
                      <p className="font-mono-code text-[11px] tabular-nums text-slate-500">
                        {cert.rangeLabel} · {cert.totalTopicsTarget} Study Units
                      </p>

                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
                        <div
                          style={{
                            width: `${cert.progressPercent}%`,
                            backgroundColor: cert.unlocked ? '#15803D' : accent,
                          }}
                          className="h-full rounded-full transition-all"
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCertId(cert.id)}
                        className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition ${
                          isSelected
                            ? 'border-[#0F1F3A] bg-[#0F1F3A] text-white'
                            : 'border-[#E5DFD0] bg-[#FCFBF7] text-[#0F1F3A] hover:bg-[#F5F2E9]'
                        }`}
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
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg bg-[#0F1F3A] px-2.5 text-xs font-bold text-[#FCFBF7] transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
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
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[#E5DFD0] bg-white px-2.5 text-xs font-bold text-[#0F1F3A] transition hover:bg-[#F5F2E9] disabled:cursor-not-allowed disabled:opacity-40"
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

          {/* 3. Institutional Certificate Preview Stage */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 font-mono-code text-xs font-extrabold uppercase tracking-wider text-[#0F1F3A]">
                <Award className="h-4 w-4 text-[#9A7B3C]" />
                <span>Official Credential Preview — {activePreviewCert.rankDisplay}</span>
              </p>
              {!activePreviewCert.unlocked && (
                <span className="font-mono-code text-[11px] font-semibold text-[#7C4A21]">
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
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F1F3A] px-4 text-xs font-extrabold text-[#FCFBF7] transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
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
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#E5DFD0] bg-white px-4 text-xs font-bold text-[#0F1F3A] transition hover:bg-[#F5F2E9] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
              >
                <FileText className="h-4 w-4 shrink-0 text-[#9A7B3C]" />
                <span>Download HTML</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleCopyVerificationId(activePreviewCert.verificationId);
                }}
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-xs font-bold transition sm:flex-none ${
                  copiedId
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-[#E5DFD0] bg-white text-[#0F1F3A] hover:bg-[#F5F2E9]'
                }`}
              >
                {copiedId ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
                <span>{copiedId ? 'Copied!' : 'Copy Certificate ID'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleShareAchievement(activePreviewCert);
                }}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#9A7B3C]/60 bg-white px-3.5 text-xs font-bold text-[#0F1F3A] transition hover:bg-[#F5F2E9] sm:flex-none"
              >
                <Share2 className="h-4 w-4 shrink-0 text-[#9A7B3C]" />
                <span>Share</span>
              </button>

              {shareFeedback && (
                <span className="font-mono-code text-xs font-bold text-emerald-800">
                  {shareFeedback}
                </span>
              )}
            </div>

            {/* Archival Ivory & Sovereign Navy Certificate Document */}
            <div
              style={{
                background: `radial-gradient(circle at 50% 45%, ${ARCHIVAL_IVORY} 45%, ${ARCHIVAL_VIGNETTE} 100%)`,
                borderColor: SOVEREIGN_NAVY,
                color: SOVEREIGN_NAVY,
              }}
              className="relative overflow-hidden border-[4px] p-2.5 text-center shadow-lg sm:p-4"
            >
              <div
                style={{ borderColor: ANTIQUE_GOLD }}
                className="relative border px-4 py-6 sm:px-10 sm:py-8"
              >
                {/* Minimal Square Corner Accents */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2 top-2 h-3 w-3 border border-[#9A7B3C] bg-[#FCFBF7]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2 top-2 h-3 w-3 border border-[#9A7B3C] bg-[#FCFBF7]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border border-[#9A7B3C] bg-[#FCFBF7]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2 right-2 h-3 w-3 border border-[#9A7B3C] bg-[#FCFBF7]"
                />

                {/* Single Centered Website Logo Header (Blended with mix-blend-multiply) */}
                {!logoImgError && safeLogoUrl && (
                  <img
                    src={safeLogoUrl}
                    alt="BharatIAS OpenDesk"
                    onError={() => setLogoImgError(true)}
                    className="mx-auto mb-2 h-14 w-14 object-contain mix-blend-multiply sm:h-16 sm:w-16"
                  />
                )}
                <p
                  style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                  className="text-sm font-extrabold uppercase tracking-[0.22em] text-[#0F1F3A] sm:text-base"
                >
                  BHARATIAS OPENDESK
                </p>
                <p className="mt-1 font-mono-code text-[9px] font-bold uppercase tracking-[0.15em] text-[#475569] sm:text-[10px]">
                  AN ACADEMIC INITIATIVE OF {COMPANY_NAME}
                </p>

                {/* Muted Tier Pill */}
                <div className="mt-3.5">
                  <span
                    style={{
                      borderTopColor: pTheme.cardAccentHex,
                      color: pTheme.cardAccentHex,
                    }}
                    className="inline-block border-b border-t-[1.5px] border-b-[#E5DFD0] px-3.5 py-1 font-mono-code text-[10px] font-extrabold uppercase tracking-[0.16em]"
                  >
                    {pTheme.pillLabel}
                  </span>
                </div>

                {/* Formal Serif Title */}
                <h3
                  style={{ fontFamily: "'Cinzel', 'Cormorant Garamond', Georgia, serif" }}
                  className="mt-3.5 text-2xl font-bold tracking-[0.1em] text-[#0F1F3A] sm:text-4xl"
                >
                  {pTheme.heroTitle}
                </h3>
                <div
                  style={{
                    background: `linear-gradient(90deg, transparent, ${ANTIQUE_GOLD}, transparent)`,
                  }}
                  className="mx-auto mt-2.5 h-[1.5px] w-44 sm:w-64"
                />

                {/* Recipient Block */}
                <p className="mt-5 font-mono-code text-[10px] font-bold uppercase tracking-[0.24em] text-[#475569]">
                  THIS IS TO CERTIFY THAT
                </p>
                <p
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  className="mx-auto mt-1.5 inline-block border-b border-[#9A7B3C] px-4 pb-1 text-3xl font-bold break-words text-[#0F1F3A] sm:px-9 sm:text-5xl"
                >
                  {activePreviewCert.studentName}
                </p>
                <p className="mt-2 font-mono-code text-xs text-[#475569]">
                  Roll ID: <strong className="text-[#0F1F3A]">{activePreviewCert.rollId}</strong>
                </p>

                {/* Dignified 2–3 Line Citation */}
                <p className="mx-auto mt-3.5 max-w-2xl break-words text-xs leading-relaxed text-[#1E293B] sm:text-sm">
                  Has duly fulfilled the institutional curriculum requirements for{' '}
                  <strong>{activePreviewCert.rankDisplay}</strong> ({activePreviewCert.rangeLabel}),
                  completing{' '}
                  <strong>
                    {activePreviewCert.unlocked
                      ? `${activePreviewCert.totalTopicsTarget} / ${activePreviewCert.totalTopicsTarget}`
                      : `${activePreviewCert.totalTopicsCompleted} / ${activePreviewCert.totalTopicsTarget}`}
                  </strong>{' '}
                  verified study units, Deep 8-Part UPSC Notes, and prescribed Prelims &amp; Mains
                  assessments.
                </p>

                {/* 3-Column Official Footer */}
                <div className="mt-6 grid grid-cols-1 items-center gap-5 border-t border-[#E5DFD0] pt-5 sm:grid-cols-3">
                  <div className="text-center sm:text-left">
                    <span className="font-mono-code block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                      Date of Issue
                    </span>
                    <span className="mt-0.5 block text-xs font-bold text-[#0F1F3A] sm:text-sm">
                      {activePreviewCert.unlocked
                        ? activePreviewCert.completionDateLabel
                        : 'Pending Completion'}
                    </span>

                    <span className="font-mono-code mt-2.5 block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                      Curriculum Record
                    </span>
                    <span className="mt-0.5 block text-xs font-bold tabular-nums text-[#0F1F3A]">
                      {activePreviewCert.completedLevels} / {activePreviewCert.totalLevels} Levels ·{' '}
                      {activePreviewCert.totalTopicsCompleted} Units
                    </span>
                  </div>

                  <div>
                    <SovereignOfficialSealSvg />
                  </div>

                  <div className="flex flex-col items-center sm:items-end">
                    <svg
                      width="0"
                      height="0"
                      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
                      aria-hidden="true"
                    >
                      <defs>
                        <filter id={`navy-sig-tint-${activePreviewCert.id}`}>
                          <feFlood floodColor={SOVEREIGN_NAVY} result="flood" />
                          <feComposite in="flood" in2="SourceAlpha" operator="in" />
                        </filter>
                      </defs>
                    </svg>
                    {!sigImgError && safeSigUrl ? (
                      <>
                        <div className="inline-flex min-w-[180px] items-end justify-center border-b border-[#0F1F3A] pb-1 sm:justify-end">
                          <img
                            src={safeSigUrl}
                            alt="NS Sohel Mahiniyaz signature"
                            onError={() => setSigImgError(true)}
                            style={{ filter: `url(#navy-sig-tint-${activePreviewCert.id})` }}
                            className="h-11 w-auto max-w-[200px] object-contain"
                          />
                        </div>
                        <p
                          style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                          className="mt-1.5 text-[11px] font-bold tracking-wider text-[#0F1F3A]"
                        >
                          NS Sohel Mahiniyaz
                        </p>
                      </>
                    ) : (
                      <div className="inline-flex min-w-[180px] items-end justify-center border-b border-[#0F1F3A] pb-1 sm:justify-end">
                        <span
                          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                          className="text-2xl font-bold italic text-[#0F1F3A]"
                        >
                          NS Sohel Mahiniyaz
                        </span>
                      </div>
                    )}
                    <p className="mt-0.5 text-[10px] font-medium text-[#475569]">
                      Founder &amp; Academic Director, M.R.S.
                    </p>
                  </div>
                </div>

                {/* Bottom Verification Rule */}
                <div className="mt-5 flex flex-col items-center justify-between gap-2 border-t border-[#9A7B3C] pt-3 font-mono-code text-[10px] text-[#475569] sm:flex-row">
                  <span className="break-all">
                    Certificate ID:{' '}
                    <strong className="text-[#0F1F3A]">
                      {activePreviewCert.verificationId}
                    </strong>
                  </span>
                  <span className="font-bold text-[#9A7B3C]">
                    &ldquo;{BRAND_PHILOSOPHY}&rdquo;
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}
