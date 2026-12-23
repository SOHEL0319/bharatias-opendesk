import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Newspaper, ShieldCheck, X } from 'lucide-react';
import { OFFICIAL_ATTRIBUTION } from '../config/brandConfig';

type LegalDocKind = 'about' | 'terms' | 'privacy';

const MODAL_CONTENT: Record<
  LegalDocKind,
  { title: string; subtitle: string; points: string[] }
> = {
  about: {
    title: 'About BharatIAS OpenDesk',
    subtitle: 'Free Self-Study & Examination Workspace by M.R.S. — Minds Reimagining Society',
    points: [
      'Structured across 730 mastery levels and 5 Apex Master Ranks covering GS-I, GS-II, GS-III, GS-IV, CSAT, and Interview readiness.',
      'Designed as an offline-capable progressive workspace so rural and urban aspirants alike can access complete study notes and practice drills free of paywalls.',
      'Public headlines inside Live News aggregate verifiable official and editorial RSS feeds (PIB, The Hindu, Indian Express) strictly for academic exam preparation.',
    ],
  },
  terms: {
    title: 'Academic Terms of Use',
    subtitle: 'Fair Study Conduct & Open Educational Access',
    points: [
      'All synthesized study modules, mock drills, and interview coaching tools are provided solely for non-commercial civil services preparation.',
      'External links (PIB, The Hindu, Indian Express, NCERT, PRS, government portals) remain the intellectual property of their respective publishers.',
      'Candidates may export personal progress backups and offline study bundles strictly for personal academic revision.',
    ],
  },
  privacy: {
    title: 'Aspirant Privacy & Data Safety',
    subtitle: 'Transparent Local-First & Scoped Cloud Storage',
    points: [
      'Study drafts, bookmarks, flashcards, and streak logs are saved locally inside browser storage scoped to your candidate UID/roll ID.',
      'Signed-in Google accounts sync only authenticated study progress and voluntarily submitted support tickets through Firebase.',
      'You can export your complete progress JSON or .bharatias backup at any time from Student Profile -> Backup & Restore.',
    ],
  },
};

export function Footer() {
  const [activeDoc, setActiveDoc] = useState<LegalDocKind | null>(null);

  return (
    <>
      <footer className="mt-8 border-t border-[#E5E0D5] bg-[#F8F6F1] px-4 py-6 text-[#0F172A]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B48A3E]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{OFFICIAL_ATTRIBUTION}</span>
            </p>
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-[#475569]">
              <Newspaper className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
              <span>
                Public RSS news attribution:{' '}
                <strong className="text-[#0F172A]">PIB</strong>,{' '}
                <strong className="text-[#0F172A]">The Hindu</strong> &amp;{' '}
                <strong className="text-[#0F172A]">Indian Express</strong>.
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['about', 'terms', 'privacy'] as const).map((docKey) => (
              <button
                key={docKey}
                type="button"
                onClick={() => setActiveDoc(docKey)}
                className="min-h-[36px] rounded-xl border border-[#E5E0D5] bg-white px-3 py-1 text-xs font-semibold capitalize text-[#475569] transition hover:border-[#C9A962] hover:text-[#0F172A]"
              >
                {docKey}
              </button>
            ))}
          </div>
        </div>
      </footer>

      {activeDoc &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={MODAL_CONTENT[activeDoc].title}
            style={{ colorScheme: 'light' }}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
            onClick={() => setActiveDoc(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="modal-fade-slide-in w-full max-w-lg rounded-2xl border border-[#E5E0D5] border-t-4 border-t-[#C9A962] bg-white p-5 text-[#0F172A] shadow-xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B48A3E]">
                    BharatIAS OpenDesk · Portal Policy
                  </p>
                  <h3 className="font-editorial mt-1 text-lg font-bold text-[#0F172A]">
                    {MODAL_CONTENT[activeDoc].title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {MODAL_CONTENT[activeDoc].subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDoc(null)}
                  aria-label="Close modal"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#475569] sm:text-sm">
                {MODAL_CONTENT[activeDoc].points.map((pt, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] p-3"
                  >
                    {pt}
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
