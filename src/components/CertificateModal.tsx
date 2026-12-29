import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  Award,
  CheckCircle2,
  Crown,
  Download,
  Eye,
  Heart,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  COMPANY_NAME,
} from '../config/brandConfig';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PARTNER_ACTION_LABELS } from '../utils/specialMode';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import { AppUserState } from '../types/curriculum';
import {
  buildScallopedSealPoints,
  CertificateTierId,
  computeRankCertificates,
  CORNER_FILIGREE_ACCENT_PATHS,
  CORNER_FILIGREE_PRIMARY_PATHS,
  CORNER_FILIGREE_SIZE,
  downloadCertificatePdf,
  PRIMARY_LOGO_PATH,
  RankCertificateRecord,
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

const CERT_CANVAS_W = 960;
const CERT_CANVAS_H = 620;

export function CertificateModal({
  open,
  userState,
  studentName,
  rollId,
  isAdmin = false,
  darkMode = false,
  onClose,
}: CertificateModalProps) {
  const partnerActive = useSpecialPartnerMode();
  const [adminPreviewAll, setAdminPreviewAll] = useState(false);
  const [previewCredentialId, setPreviewCredentialId] = useState<CertificateTierId | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [logoImgError, setLogoImgError] = useState(false);
  const [previewScale, setPreviewScale] = useState(1);
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const { shouldRender, isClosing, requestClose } = useAnimatedPresence(open, 190);
  const {
    shouldRender: renderPreviewOverlay,
    isClosing: previewClosing,
    requestClose: requestClosePreview,
  } = useAnimatedPresence(Boolean(previewCredentialId), 180);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);
  const handleCloseRef = useRef(handleClose);
  handleCloseRef.current = handleClose;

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

  const previewCert = useMemo<RankCertificateRecord | null>(() => {
    if (!previewCredentialId) return null;
    return certificates.find((c) => c.id === previewCredentialId) ?? grandCert;
  }, [certificates, previewCredentialId, grandCert]);

  const closePreview = useCallback(() => {
    requestClosePreview(() => setPreviewCredentialId(null));
  }, [requestClosePreview]);

  useEffect(() => {
    if (!open) {
      setPreviewCredentialId(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewCredentialId) {
          closePreview();
        } else {
          handleCloseRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, previewCredentialId, closePreview]);

  useEffect(() => {
    const el = previewStageRef.current;
    if (!el || !renderPreviewOverlay) return;

    const updateScale = () => {
      const desktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
      const padX = desktop ? 48 : 20;
      const padY = desktop ? 48 : 24;
      const availW = Math.max(240, el.clientWidth - padX);
      const availH = Math.max(160, el.clientHeight - padY);
      const next = Math.min(1, availW / CERT_CANVAS_W, availH / CERT_CANVAS_H);
      setPreviewScale(Number(next.toFixed(4)));
    };

    updateScale();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateScale);
      return () => window.removeEventListener('resize', updateScale);
    }
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [renderPreviewOverlay, previewCredentialId]);

  if (!shouldRender) return null;

  const handlePdfDownload = async (cert: RankCertificateRecord) => {
    if (!cert.unlocked) return;
    setDownloadingId(`${cert.id}-pdf`);
    try {
      await downloadCertificatePdf(cert);
    } finally {
      setDownloadingId(null);
    }
  };

  const safeLogoUrl = sanitizeAssetUrl(PRIMARY_LOGO_PATH);

  const tierStripeStyles: Record<string, { bar: string; dot: string }> = partnerActive
    ? {
        gold: { bar: 'bg-gradient-to-r from-[#ff4d8d] via-[#f472b6] to-amber-300', dot: 'bg-amber-400' },
        platinum: { bar: 'bg-gradient-to-r from-rose-300 via-pink-400 to-[#ff4d8d]', dot: 'bg-rose-400' },
        diamond: { bar: 'bg-gradient-to-r from-[#f472b6] via-rose-400 to-pink-300', dot: 'bg-pink-400' },
        heroic: { bar: 'bg-gradient-to-r from-[#ec4899] via-[#ff4d8d] to-rose-300', dot: 'bg-[#ff4d8d]' },
        master: { bar: 'bg-gradient-to-r from-[#ff4d8d] via-rose-400 to-amber-300', dot: 'bg-rose-500' },
      }
    : {
        gold: { bar: 'bg-amber-500', dot: 'bg-amber-500' },
        platinum: { bar: 'bg-slate-400', dot: 'bg-slate-500' },
        diamond: { bar: 'bg-sky-500', dot: 'bg-sky-500' },
        heroic: { bar: 'bg-violet-500', dot: 'bg-violet-500' },
        master: { bar: 'bg-indigo-600', dot: 'bg-indigo-600' },
      };

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rank Credentials and Grand Scholar Certificate"
      className={`${isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'} ${
        partnerActive ? 'partner-theme ' : ''
      }${
        darkMode ? 'dark' : ''
      } fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:p-5`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-exit' : 'animate-modal-enter'
        } flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden shadow-2xl ${
          partnerActive
            ? 'rounded-3xl border border-rose-200/75 bg-[#fff9fb] text-slate-900 dark:border-rose-500/25 dark:bg-slate-950 dark:text-slate-100'
            : 'rounded-2xl border border-slate-200/80 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100'
        }`}
      >
        <header
          className={`flex items-start justify-between gap-3 border-b px-4 py-3.5 sm:items-center sm:px-6 ${
            partnerActive
              ? 'border-rose-200/70 bg-white/95 dark:border-rose-500/20 dark:bg-slate-900'
              : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
          }`}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1">
              <p
                className={`font-mono-code text-[10px] font-bold uppercase tracking-[0.2em] ${
                  partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {partnerActive ? PARTNER_ACTION_LABELS.alwaysCheeringSeal : COMPANY_NAME}
              </p>
              <h2 className="font-editorial truncate text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                {partnerActive ? PARTNER_ACTION_LABELS.certificates : 'Rank Credentials & Grand Scholar Certificate'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {partnerActive && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200/80 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200">
                  <Heart className="special-heartbeat-pulse h-3 w-3 fill-[#ff4d8d] text-[#ff4d8d]" />
                  <span>Always cheering for you</span>
                </span>
              )}
              <span
                className={`rounded-full border px-3 py-1 font-mono-code text-[11px] font-semibold tabular-nums ${
                  unlockedCount > 0
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : partnerActive
                      ? 'border-rose-200/75 bg-rose-50/70 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-200'
                      : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {unlockedCount} / {certificates.length} Unlocked
              </span>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setAdminPreviewAll((p) => !p)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
                    adminPreviewAll
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                  <span>{adminPreviewAll ? 'Admin Preview: On' : 'Admin Preview'}</span>
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close certificates modal"
            className={`inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center border transition ${
              partnerActive
                ? 'rounded-full border-rose-200/80 bg-white text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-slate-800 dark:text-rose-300'
                : 'rounded-xl border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </header>

        <div
          className={`flex-1 space-y-6 overflow-y-auto p-4 sm:p-6 ${
            partnerActive ? 'bg-[#fff9fb] dark:bg-slate-950' : 'bg-slate-50 dark:bg-slate-950'
          }`}
        >
          <section
            className={`anim-fade-up p-5 text-white shadow-lg sm:p-7 ${
              partnerActive
                ? 'rounded-3xl bg-gradient-to-br from-[#2a0f24] via-rose-950/90 to-slate-900 ring-1 ring-rose-400/25'
                : 'rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900'
            }`}
          >
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                      partnerActive
                        ? 'border-rose-300/35 bg-rose-500/20 text-rose-100'
                        : 'border-indigo-400/30 bg-indigo-500/20 text-indigo-200'
                    }`}
                  >
                    <Crown className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.75} />
                    <span>{grandCert.badgeText}</span>
                  </span>
                  {grandCert.unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-emerald-200">
                      <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} /> Earned
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold tabular-nums text-slate-200">
                      <Lock
                        className={`h-3 w-3 ${partnerActive ? 'text-rose-300' : 'text-indigo-300'}`}
                        strokeWidth={1.75}
                      />{' '}
                      {grandCert.completedLevels} / {grandCert.totalLevels} Levels
                    </span>
                  )}
                </div>

                <h3 className="font-editorial text-xl font-bold text-white sm:text-2xl">
                  {grandCert.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {grandCert.subtitle}
                </p>

                <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/15">
                  <div
                    style={{ width: `${grandCert.progressPercent}%` }}
                    className={`h-full rounded-full transition-all duration-700 ease-out ${
                      partnerActive
                        ? 'bg-gradient-to-r from-[#ff4d8d] via-[#f472b6] to-amber-300'
                        : 'bg-indigo-400'
                    }`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewCredentialId(grandCert.id)}
                  className={`btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 border px-4 text-xs font-semibold text-white hover:bg-white/20 sm:flex-none ${
                    partnerActive
                      ? 'rounded-full border-rose-200/35 bg-white/10'
                      : 'rounded-xl border-white/20 bg-white/10'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  disabled={!grandCert.unlocked || downloadingId === 'grand-pdf'}
                  onClick={() => {
                    void handlePdfDownload(grandCert);
                  }}
                  className={`btn-primary-lift btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-4 text-xs font-semibold text-white shadow-xs disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none ${
                    partnerActive
                      ? 'partner-hero-cta rounded-full'
                      : 'rounded-xl bg-indigo-600 hover:bg-indigo-500'
                  }`}
                >
                  {partnerActive && downloadingId === 'grand-pdf' ? (
                    <PartnerHeartbeatLoader compact label="Preparing…" />
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>{downloadingId === 'grand-pdf' ? 'Preparing…' : 'Download'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                className={`font-mono-code text-xs font-bold uppercase tracking-wider ${
                  partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                Per-Rank Mastery Credentials (5 Tiers)
              </h3>
              <span className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                Click Preview to inspect full-screen in landscape view
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rankCerts.map((cert) => {
                const isPreviewing = previewCredentialId === cert.id;
                const stripe = tierStripeStyles[cert.id] ?? {
                  bar: partnerActive
                    ? 'bg-gradient-to-r from-[#ff4d8d] via-[#f472b6] to-amber-300'
                    : 'bg-indigo-600',
                  dot: partnerActive ? 'bg-rose-400' : 'bg-indigo-600',
                };
                return (
                  <article
                    key={cert.id}
                    className={`relative flex min-w-0 flex-col justify-between overflow-hidden p-4 transition-all duration-200 hover:-translate-y-[2px] ${
                      partnerActive
                        ? isPreviewing
                          ? 'partner-glass-card rounded-3xl border-rose-400 ring-1 ring-rose-400/40 shadow-md'
                          : 'partner-glass-card rounded-3xl border-rose-200/60 hover:border-rose-300'
                        : `rounded-2xl border bg-white hover:shadow-md dark:bg-slate-900 ${
                            isPreviewing
                              ? 'border-indigo-500 ring-1 ring-indigo-500/40 shadow-sm dark:border-indigo-400'
                              : 'border-slate-200/80 dark:border-slate-800'
                          }`
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${stripe.bar}`}
                    />

                    <div className="pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${stripe.dot}`} />
                          <span>{cert.theme.pillLabel}</span>
                        </span>
                        {cert.unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono-code text-[10px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} /> Unlocked
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-semibold tabular-nums ${
                              partnerActive
                                ? 'border-rose-200/75 bg-rose-50/70 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-200'
                                : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            <Lock className="h-3 w-3" strokeWidth={1.75} /> {cert.completedLevels}/{cert.totalLevels}
                          </span>
                        )}
                      </div>

                      <h4 className="font-editorial mt-2.5 text-base font-bold text-slate-900 dark:text-white">
                        {cert.rankDisplay}
                      </h4>
                      <p className="font-mono-code text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {cert.rangeLabel} · {cert.totalTopicsTarget} Topics
                      </p>

                      <div
                        className={`mt-3 h-1.5 w-full overflow-hidden rounded-full ${
                          partnerActive ? 'bg-rose-100/80 dark:bg-rose-950/50' : 'bg-slate-100 dark:bg-slate-800'
                        }`}
                      >
                        <div
                          style={{ width: `${cert.progressPercent}%` }}
                          className={`h-full rounded-full transition-all duration-700 ease-out ${stripe.bar}`}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewCredentialId(cert.id)}
                        className={`btn-press select-pill inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 border px-3 text-xs font-semibold transition ${
                          partnerActive
                            ? 'rounded-full border-rose-200/85 bg-white/90 text-rose-700 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-zinc-900/80 dark:text-rose-200'
                            : 'rounded-xl border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        disabled={!cert.unlocked || downloadingId === `${cert.id}-pdf`}
                        onClick={() => {
                          void handlePdfDownload(cert);
                        }}
                        className={`btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 px-3 text-xs font-semibold text-white shadow-xs disabled:cursor-not-allowed disabled:opacity-45 ${
                          partnerActive
                            ? 'rounded-full bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-[#f472b6] shadow-[0_6px_18px_rgba(255,77,141,0.22)]'
                            : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                        }`}
                      >
                        {partnerActive && downloadingId === `${cert.id}-pdf` ? (
                          <PartnerHeartbeatLoader compact label="Preparing…" />
                        ) : (
                          <>
                            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>{downloadingId === `${cert.id}-pdf` ? 'Preparing…' : 'Download'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  const previewOverlayNode =
    renderPreviewOverlay && previewCert
      ? (() => {
          const pTheme = previewCert.theme;
          const toolbarTitle = previewCert.isGrandCertificate
            ? 'Grand Scholar Certificate'
            : `${previewCert.rankDisplay} Credential`;

          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${toolbarTitle} Landscape Preview`}
              className={`${partnerActive ? 'partner-theme ' : ''}${
                previewClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
              } fixed inset-0 z-[10000] flex flex-col bg-slate-950/90 text-white backdrop-blur-sm`}
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) closePreview();
              }}
            >
              <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-950/95 px-4 py-3 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                      partnerActive
                        ? 'border-rose-400/35 bg-rose-500/20 text-rose-300'
                        : 'border-indigo-500/30 bg-indigo-500/15 text-indigo-300'
                    }`}
                  >
                    {previewCert.isGrandCertificate ? (
                      <Crown className="h-4 w-4 text-amber-300" strokeWidth={1.75} />
                    ) : (
                      <Award className="h-4 w-4" strokeWidth={1.75} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-white sm:text-base">
                      {toolbarTitle}
                    </h3>
                    {!previewCert.unlocked && (
                      <p className="truncate font-mono-code text-[10px] text-amber-300/90">
                        Locked Preview · {previewCert.totalLevels - previewCert.completedLevels} level(s) remaining to unlock
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={!previewCert.unlocked || downloadingId === `${previewCert.id}-pdf`}
                    onClick={() => {
                      void handlePdfDownload(previewCert);
                    }}
                    title={
                      previewCert.unlocked
                        ? 'Download PDF Certificate'
                        : 'Complete required levels to unlock Download'
                    }
                    className={`btn-press inline-flex min-h-[40px] items-center justify-center gap-1.5 px-3.5 text-xs font-semibold text-white shadow-xs disabled:cursor-not-allowed disabled:opacity-45 sm:px-4 ${
                      partnerActive
                        ? 'partner-hero-cta rounded-full'
                        : 'rounded-xl bg-indigo-600 hover:bg-indigo-500'
                    }`}
                  >
                    {partnerActive && downloadingId === `${previewCert.id}-pdf` ? (
                      <PartnerHeartbeatLoader compact label="Preparing…" />
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        <span>
                          {downloadingId === `${previewCert.id}-pdf` ? 'Preparing…' : 'Download'}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={closePreview}
                    aria-label="Close certificate preview"
                    className="btn-press inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-600 hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </header>

              {/* Scaled Horizontal Landscape Stage */}
              <div
                ref={previewStageRef}
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) closePreview();
                }}
                className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-auto p-3 sm:p-6"
              >
                <div
                  className={`${
                    previewClosing ? 'animate-modal-exit' : 'animate-modal-enter'
                  } flex flex-col items-center gap-3`}
                >
                  {/* Scaled Fixed-Aspect (960x620) Landscape Frame */}
                  <div
                    style={{
                      width: `${Math.round(CERT_CANVAS_W * previewScale)}px`,
                      height: `${Math.round(CERT_CANVAS_H * previewScale)}px`,
                    }}
                    className="relative shrink-0 shadow-2xl"
                  >
                    <div
                      key={previewCert.id}
                      style={{
                        width: `${CERT_CANVAS_W}px`,
                        height: `${CERT_CANVAS_H}px`,
                        transform: `scale(${previewScale})`,
                        transformOrigin: 'top left',
                        background: `radial-gradient(circle at 50% 24%, ${pTheme.glowRgba}, transparent 66%), linear-gradient(145deg, ${pTheme.bgBase} 0%, ${pTheme.bgEdge} 100%)`,
                        borderColor: `${pTheme.primaryHex}CC`,
                      }}
                      className="anim-sheen relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-center text-white shadow-2xl"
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
                            id={`previewLattice-${previewCert.id}`}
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
                          <mask id={`previewLatticeMask-${previewCert.id}`}>
                            <rect x="0" y="0" width="1000" height="680" fill="white" />
                            <rect x="16" y="16" width="968" height="648" fill="black" />
                          </mask>
                        </defs>
                        <rect
                          x="0"
                          y="0"
                          width="1000"
                          height="680"
                          fill={`url(#previewLattice-${previewCert.id})`}
                          mask={`url(#previewLatticeMask-${previewCert.id})`}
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
                        className="relative z-10 flex flex-1 flex-col justify-between overflow-hidden rounded-md border px-10 py-5"
                      >
                        {/* Guilloché Concentric Watermark Rings */}
                        <svg
                          viewBox="0 0 400 400"
                          className={`pointer-events-none absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 ${
                            previewCert.isGrandCertificate ? 'opacity-[0.07]' : 'opacity-[0.035]'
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
                        <div className="mx-auto flex flex-col items-center justify-center gap-1.5">
                          <div
                            style={{
                              borderColor: `${pTheme.primaryHex}88`,
                              background: `radial-gradient(circle, ${pTheme.glowRgba} 0%, #090A0E 78%)`,
                            }}
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border p-1"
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
                              className="text-xs font-extrabold uppercase tracking-[0.22em]"
                            >
                              {COMPANY_NAME}
                            </p>
                            <p className="mt-0.5 font-mono-code text-[9px] uppercase tracking-[0.16em] text-slate-300">
                              BHARATIAS OPENDESK · OFFICIAL ACADEMIC CREDENTIAL
                            </p>
                          </div>
                        </div>

                        {/* Small-Caps Serif Metallic Foil Title */}
                        <div>
                          <h3
                            style={{
                              fontFamily: "'Cinzel', 'Cormorant Garamond', Georgia, serif",
                              fontVariantCaps: 'small-caps',
                              backgroundImage: `linear-gradient(180deg, #FFFFFF 0%, ${pTheme.lightHex} 48%, ${pTheme.primaryHex} 100%)`,
                            }}
                            className="mt-1 bg-clip-text text-3xl font-extrabold tracking-[0.11em] text-transparent"
                          >
                            {pTheme.heroTitle}
                          </h3>

                          {/* Tapered Metallic Ribbon Banner flanked by flourish lines */}
                          <div className="mx-auto mt-2 flex max-w-xl items-center justify-center gap-3">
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
                              className="inline-flex items-center gap-1.5 px-6 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em]"
                            >
                              {previewCert.isGrandCertificate ? (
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
                        </div>

                        {/* Recipient Block */}
                        <div>
                          <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.24em] text-slate-400">
                            THIS IS PROUDLY PRESENTED TO
                          </p>
                          <p
                            style={{
                              color: pTheme.lightHex,
                              borderBottomColor: `${pTheme.primaryHex}88`,
                              fontFamily: "'Cormorant Garamond', Georgia, serif",
                            }}
                            className="mx-auto mt-1 inline-block border-b px-8 pb-0.5 text-4xl font-bold italic"
                          >
                            {previewCert.studentName}
                          </p>
                          <p className="mt-1.5 font-mono-code text-xs text-slate-300">
                            Roll ID: <strong>{previewCert.rollId}</strong>
                          </p>
                          <p className="mx-auto mt-2 max-w-2xl text-xs leading-relaxed text-slate-200">
                            For successfully completing <strong>{previewCert.rankDisplay}</strong> (
                            {previewCert.rangeLabel}), fulfilling all Deep 8-Part UPSC Notes, Prelims
                            MCQs, Mains Practice, and{' '}
                            <strong>
                              {previewCert.unlocked
                                ? `${previewCert.totalTopicsTarget} / ${previewCert.totalTopicsTarget}`
                                : `${previewCert.totalTopicsCompleted} / ${previewCert.totalTopicsTarget}`}
                            </strong>{' '}
                            verified academic units.
                          </p>
                        </div>

                        {/* Always-Horizontal 3-Column Bottom Strip */}
                        <div>
                          <div
                            style={{ borderTopColor: `${pTheme.primaryHex}3A` }}
                            className="grid grid-cols-3 items-end gap-4 border-t pt-3"
                          >
                            <div className="pb-1 text-left">
                              <span className="font-mono-code block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                DATE OF COMPLETION
                              </span>
                              <span className="mt-0.5 block text-xs font-bold text-white">
                                {previewCert.unlocked
                                  ? previewCert.completionDateLabel
                                  : 'Pending Completion'}
                              </span>

                              <span className="font-mono-code mt-2 block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                TOTAL TOPICS
                              </span>
                              <span className="mt-0.5 block text-xs font-bold text-slate-100">
                                {previewCert.totalTopicsCompleted} UNITS · {previewCert.completedLevels}/{previewCert.totalLevels} Levels
                              </span>
                            </div>

                            <div>
                              <ScallopedRibbonSealSvg
                                certId={previewCert.id}
                                primaryHex={pTheme.primaryHex}
                                foilMidHex={pTheme.foilMidHex}
                                lightHex={pTheme.lightHex}
                              />
                            </div>

                            {/* Digital Signature Only */}
                            <div className="flex flex-col items-end pb-1">
                              <div
                                style={{ borderBottomColor: `${pTheme.primaryHex}AA` }}
                                className="inline-flex min-w-[200px] items-end justify-end border-b pb-1"
                              >
                                <span
                                  style={{
                                    color: pTheme.lightHex,
                                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                                  }}
                                  className="text-2xl font-bold italic leading-none tracking-wide"
                                >
                                  NS Sohel Mahiniyaz
                                </span>
                              </div>
                              <p className="mt-1 text-[10px] font-medium text-slate-300">
                                Founder &amp; Academic Director, M.R.S.
                              </p>
                            </div>
                          </div>

                          {/* Centered Verification ID */}
                          <div
                            style={{ borderTopColor: `${pTheme.primaryHex}33` }}
                            className="mt-2.5 border-t pt-2 text-center font-mono-code text-[10px] tracking-[0.14em] text-slate-300"
                          >
                            VERIFICATION ID:{' '}
                            <strong style={{ color: pTheme.lightHex }}>
                              {previewCert.verificationId}
                            </strong>
                          </div>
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
                          className="inline-block rounded-full border px-4 py-0.5 font-mono-code text-[9px] tracking-wider"
                        >
                          &ldquo;{BRAND_TAGLINE}&rdquo; · {BRAND_PHILOSOPHY}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Subtle Mobile Landscape Hint */}
                  <div className="flex items-center justify-center lg:hidden">
                    <span className="rounded-full border border-slate-800 bg-slate-900/90 px-3 py-1 font-mono-code text-[10px] text-slate-300">
                      Landscape view · Pinch to zoom
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()
      : null;

  const combinedNode = (
    <>
      {modalNode}
      {previewOverlayNode}
    </>
  );

  return typeof document !== 'undefined' ? createPortal(combinedNode, document.body) : combinedNode;
}
