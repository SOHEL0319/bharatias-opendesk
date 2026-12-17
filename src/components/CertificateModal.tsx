import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CheckCircle2,
  Crown,
  Download,
  Eye,
  FileText,
  Lock,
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
  CertificateTierId,
  computeRankCertificates,
  downloadCertificatePng,
  RankCertificateRecord,
  triggerCertificateHtmlDownload,
} from '../utils/certificateGenerator';

export interface CertificateModalProps {
  open: boolean;
  userState: AppUserState;
  studentName: string;
  rollId: string;
  isAdmin?: boolean;
  darkMode: boolean;
  onClose: () => void;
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

  const certificates = useMemo(
    () => computeRankCertificates(userState, studentName, rollId, Boolean(isAdmin && adminPreviewAll)),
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

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rank Completion & Grand Certificates"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/75 p-2 sm:p-4"
    >
      <div
        className={`flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${
          darkMode
            ? 'border-slate-700 bg-slate-950 text-slate-100'
            : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A]'
        }`}
      >
        {/* Sticky Header */}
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
              Rank Credentials &amp; Grand Completion Certificate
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

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-3.5 sm:p-6">
          {/* 1. Top-Most Grand Completion Certificate Card (Gold & Obsidian Luxury) */}
          <section className="overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-gradient-to-br from-[#070B14] via-[#0F172A] to-[#1C1306] p-4 text-white shadow-xl sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-500/20 px-3 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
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

                <h3 className="font-editorial text-xl font-bold text-amber-200 sm:text-2xl">
                  {grandCert.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {grandCert.subtitle}
                </p>
                <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
                    style={{ width: `${grandCert.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCertId(grandCert.id)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-slate-900 px-3.5 text-xs font-bold text-amber-200 transition hover:bg-slate-800 sm:flex-none"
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
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-extrabold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{downloadingId === 'grand-png' ? 'Rendering PNG…' : 'Download PNG'}</span>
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

          {/* 2. Per-Rank Certificates Grid */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono-code text-xs font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                Per-Rank Milestone Certificates (100% Rank Completion Required)
              </h3>
              <span className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                Tap any certificate to preview live below
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {rankCerts.map((cert) => {
                const isSelected = activePreviewCert.id === cert.id;
                return (
                  <article
                    key={cert.id}
                    className={`flex min-w-0 flex-col justify-between rounded-2xl border p-4 transition ${
                      isSelected
                        ? 'border-[#B45309] ring-2 ring-[#B45309]/25'
                        : darkMode
                          ? 'border-slate-800 bg-slate-900'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-amber-300">
                          {cert.badgeText}
                        </span>
                        {cert.unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-mono-code text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <Lock className="h-3 w-3" /> {cert.completedLevels}/{cert.totalLevels}
                          </span>
                        )}
                      </div>

                      <h4 className="font-editorial mt-2 text-base font-bold">{cert.rankDisplay}</h4>
                      <p className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                        {cert.rangeLabel} · {cert.totalTopicsTarget} Topics
                      </p>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            cert.unlocked ? 'bg-emerald-600' : 'bg-[#B45309]'
                          }`}
                          style={{ width: `${cert.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCertId(cert.id)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-bold text-slate-800 hover:border-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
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
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg bg-[#0F172A] px-2.5 text-xs font-bold text-amber-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#B45309] dark:text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PNG</span>
                      </button>
                      <button
                        type="button"
                        disabled={!cert.unlocked}
                        onClick={() => triggerCertificateHtmlDownload(cert)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[#B45309]/50 bg-amber-50 px-2.5 text-xs font-bold text-[#B45309] hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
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

          {/* 3. Live Certificate Preview Stage (Responsive HTML Canvas, Zero Iframes) */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 font-mono-code text-xs font-extrabold uppercase tracking-wider text-[#0F172A] dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5 text-[#B45309]" />
                <span>Live Certificate Preview — {activePreviewCert.rankDisplay}</span>
              </p>
              {!activePreviewCert.unlocked && (
                <span className="font-mono-code text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Locked Preview — Complete {activePreviewCert.totalLevels - activePreviewCert.completedLevels} more level(s) to enable downloads
                </span>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border-4 border-double border-amber-300/80 bg-gradient-to-br from-[#070B14] via-[#0F172A] to-[#1E293B] p-4 text-center text-white shadow-xl sm:p-8">
              <div className="rounded-xl border border-amber-300/35 px-3 py-5 sm:px-8 sm:py-7">
                <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-300 sm:text-xs">
                  {COMPANY_NAME}
                </p>
                <p className="mt-1 font-mono-code text-[10px] uppercase tracking-[0.14em] text-slate-300">
                  {BRAND_PHILOSOPHY} · BharatIAS OpenDesk
                </p>

                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/70 bg-amber-500/20 px-3 py-1 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                  {activePreviewCert.isGrandCertificate ? (
                    <Crown className="h-3.5 w-3.5" />
                  ) : (
                    <Award className="h-3.5 w-3.5" />
                  )}
                  <span>{activePreviewCert.badgeText}</span>
                </span>

                <h3 className="font-editorial mt-4 text-xl font-bold text-white sm:text-3xl">
                  {activePreviewCert.title}
                </h3>
                <p className="mt-2 text-xs text-slate-300 sm:text-sm">
                  This official academic distinction is proudly conferred upon
                </p>

                <p className="font-editorial mx-auto mt-2 inline-block border-b border-amber-300/50 px-4 pb-1.5 text-2xl font-extrabold text-amber-300 break-words sm:px-8 sm:text-4xl">
                  {activePreviewCert.studentName}
                </p>
                <p className="mt-1.5 font-mono-code text-xs text-slate-200">
                  Roll ID: <strong>{activePreviewCert.rollId}</strong>
                </p>

                <p className="mx-auto mt-4 max-w-2xl text-xs leading-relaxed text-slate-200 sm:text-sm">
                  For completing <strong>{activePreviewCert.rankDisplay}</strong> (
                  {activePreviewCert.rangeLabel}) with{' '}
                  <strong>
                    {activePreviewCert.unlocked
                      ? `${activePreviewCert.totalTopicsTarget} / ${activePreviewCert.totalTopicsTarget}`
                      : `${activePreviewCert.totalTopicsCompleted} / ${activePreviewCert.totalTopicsTarget}`}
                  </strong>{' '}
                  verified UPSC curriculum topics.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
                  <div className="rounded-lg border border-amber-300/25 bg-slate-950/70 p-3">
                    <span className="font-mono-code block text-[9px] font-bold uppercase text-slate-400">
                      Verification ID
                    </span>
                    <span className="mt-0.5 block font-mono-code text-xs font-bold break-all text-amber-200">
                      {activePreviewCert.verificationId}
                    </span>
                  </div>
                  <div className="rounded-lg border border-amber-300/25 bg-slate-950/70 p-3">
                    <span className="font-mono-code block text-[9px] font-bold uppercase text-slate-400">
                      Completion Date
                    </span>
                    <span className="mt-0.5 block text-xs font-bold text-white">
                      {activePreviewCert.unlocked ? activePreviewCert.completionDateLabel : 'Pending Completion'}
                    </span>
                  </div>
                  <div className="rounded-lg border border-amber-300/25 bg-slate-950/70 p-3">
                    <span className="font-mono-code block text-[9px] font-bold uppercase text-slate-400">
                      Curriculum Verified
                    </span>
                    <span className="mt-0.5 block text-xs font-bold text-white">
                      {activePreviewCert.completedLevels} / {activePreviewCert.totalLevels} Levels
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-amber-300/25 pt-3 text-[11px] text-slate-300">
                  <span>{COMPANY_NAME}</span>
                  <span className="italic text-amber-200">&ldquo;{BRAND_TAGLINE}&rdquo;</span>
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
