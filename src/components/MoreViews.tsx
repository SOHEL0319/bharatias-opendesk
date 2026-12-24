import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Database,
  ExternalLink,
  Globe2,
  Headphones,
  Info,
  Lock,
  MailPlus,
  MessageCircle,
  Newspaper,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
  COMPANY_NAME,
  OFFICIAL_ATTRIBUTION,
} from '../config/brandConfig';
import { StudentProfile } from '../lib/firebase';
import { sanitizeAssetUrl } from '../utils/security';

interface ReferEarnViewProps {
  studentProfile: StudentProfile;
  darkMode: boolean;
}

interface ReferralStats {
  invitesShared: number;
  copiesCount: number;
}

export function ReferEarnView({ studentProfile, darkMode }: ReferEarnViewProps) {
  const scope = studentProfile.uid || studentProfile.aspirantRollId || 'local';
  const storageKey = `bharatias_referral_stats_v1_${scope}`;
  const refCode = (studentProfile.aspirantRollId || studentProfile.uid.slice(0, 8)).trim();
  const inviteUrl = `https://bharatias-opendesk.vercel.app/?ref=${encodeURIComponent(refCode)}`;

  const [stats, setStats] = useState<ReferralStats>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as ReferralStats) : { invitesShared: 0, copiesCount: 0 };
    } catch {
      return { invitesShared: 0, copiesCount: 0 };
    }
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(stats));
    } catch {
      // ignore storage quota errors
    }
  }, [storageKey, stats]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setStats((prev) => ({
        invitesShared: prev.invitesShared + 1,
        copiesCount: prev.copiesCount + 1,
      }));
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Invite fellow UPSC aspirants to study free on BharatIAS OpenDesk — 730-level IAS roadmap, 750 Mains questions, 350 mystery cases & AI Interview Board. Join here: ${inviteUrl}`,
  )}`;

  return (
    <div className="space-y-6">
      <section
        className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Share2 className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Open-Access Aspirant Share
              </p>
              <h2 className="font-editorial mt-1 text-xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-2xl">
                Share BharatIAS OpenDesk
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Share BharatIAS OpenDesk with fellow UPSC aspirants so everyone can study free across all 730 curriculum levels, 750 Mains questions, 350 mystery cases, and Visual Maps at zero cost.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-2 text-center dark:border-slate-800 dark:bg-slate-950">
              <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                Invites Shared
              </p>
              <p className="font-mono-code text-lg font-bold text-[#0F172A] dark:text-white">
                {stats.invitesShared}
              </p>
            </div>
          </div>
        </div>

        {/* Shareable Invite Link Box */}
        <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Your Personal Invite Link (Code: {refCode})
          </p>
          <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <input
              type="text"
              readOnly
              value={inviteUrl}
              aria-label="Your personal BharatIAS OpenDesk invite link"
              onFocus={(e) => e.currentTarget.select()}
              className={`min-h-[44px] flex-1 rounded-xl border px-3.5 font-mono-code text-xs font-medium focus:outline-none ${
                darkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-200'
                  : 'border-slate-200 bg-white text-[#0F172A]'
              }`}
            />

            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 active:scale-[0.98] dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" strokeWidth={1.75} />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" strokeWidth={1.75} />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                setStats((prev) => ({
                  ...prev,
                  invitesShared: prev.invitesShared + 1,
                }))
              }
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
              <span>Share on WhatsApp</span>
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </section>

      {/* Open-Access Fellowship Pillars */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            icon: Users,
            title: '1. Share With Peer Circles',
            body: 'Send your invite link to college study groups, hostel libraries, or State PSC aspirants looking for structured NCERT-to-Mains mastery.',
          },
          {
            icon: BookOpen,
            title: '2. Zero Paywalls Ever',
            body: 'Every invited aspirant unlocks all 730 levels, 750 Mains questions, 350 administrative mystery cases, and GIS Visual Maps without paid subscriptions.',
          },
          {
            icon: Sparkles,
            title: '3. Build Collective Momentum',
            body: 'Track how many study invites you have shared right from this device as we grow a disciplined, self-reliant aspirant fellowship across India.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.title}
              className={`rounded-2xl border p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
              }`}
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <h3 className="mt-3 text-sm font-bold text-[#0F172A] dark:text-white">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {item.body}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

interface HelpSupportViewProps {
  onOpenReportIssue: () => void;
  darkMode: boolean;
}

const SUPPORT_FAQS = [
  {
    id: 'faq-roadmap',
    question: 'How does the 730-level UPSC study roadmap work?',
    answer:
      'Levels 1 to 730 progress sequentially across Gold (NCERT Foundation, 1–180), Platinum (Standard References, 181–420), Diamond (Mains & Policy Synthesis, 421–570), and Heroic (571–730), followed by Master 1–5. You unlock each next level by scoring at least 65.0% in the level quiz gate.',
  },
  {
    id: 'faq-mains-cases',
    question: 'Are the 750 Mains Questions and 350 Mystery Cases locked behind levels?',
    answer:
      'No. Both practice banks—the 750 Mains Questions in Mains Pad and the 350 Mystery Cases in Case Files—are completely open from Day 1 with zero level-locking. Completing a question or solving a case automatically saves your progress and unlocks the next sequential prompt.',
  },
  {
    id: 'faq-install-pwa',
    question: 'How can I install BharatIAS OpenDesk as an app on my phone or desktop?',
    answer:
      'On Android Chrome, tap the browser menu and select "Install app" or "Add to Home screen". On iPhone/iPad Safari, tap Share -> "Add to Home Screen". On desktop Chrome or Edge, click the Install icon in the address bar.',
  },
  {
    id: 'faq-support-ticket',
    question: 'How do I report a content correction, bug, or account sync issue?',
    answer:
      'Click "Open Ticket / Report Issue" above to open the Student Support Mailbox. Your ticket is linked to your signed-in Google account and synced securely with admin review under "My Tickets". Offline tickets flush automatically once you reconnect.',
  },
];

export function HelpSupportView({ onOpenReportIssue, darkMode }: HelpSupportViewProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(SUPPORT_FAQS[0].id);

  return (
    <div className="space-y-6">
      <section
        className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Headphones className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Aspirant Support &amp; Issue Desk
              </p>
              <h2 className="font-editorial mt-1 text-xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-2xl">
                Help &amp; Support Center
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                Raise a support ticket, track founder admin replies inside My Tickets, or browse common roadmap and PWA installation answers below.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenReportIssue}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-[0.98] dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            <MailPlus className="h-4 w-4" strokeWidth={1.75} />
            <span>Open Ticket / Report Issue</span>
          </button>
        </div>
      </section>

      {/* Collapsible FAQ Accordion */}
      <section
        className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
          Frequently Asked Questions
        </h3>
        <div className="mt-4 space-y-2.5">
          {SUPPORT_FAQS.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div
                key={faq.id}
                className={`rounded-xl border transition-colors ${
                  darkMode
                    ? 'border-slate-800 bg-slate-950/60'
                    : 'border-slate-200/80 bg-slate-50/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId((curr) => (curr === faq.id ? null : faq.id))}
                  aria-expanded={isOpen}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-[#0F172A] dark:text-white"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    strokeWidth={1.75}
                  />
                </button>
                <div className="anim-accordion" data-open={isOpen ? 'true' : 'false'}>
                  <div className="anim-accordion-inner">
                    <p className="border-t border-slate-200/70 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

interface AboutUsViewProps {
  darkMode: boolean;
}

export function AboutUsView({ darkMode }: AboutUsViewProps) {
  return (
    <div className="space-y-6">
      <section
        className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <img
              src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
              alt="BharatIAS OpenDesk"
              className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 bg-white object-contain p-1 shadow-xs dark:border-slate-700"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div>
              <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
                {OFFICIAL_ATTRIBUTION}
              </p>
              <h2 className="font-editorial mt-1 text-xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-2xl">
                About BharatIAS OpenDesk
              </h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                BharatIAS OpenDesk is a 100% free 730-level UPSC Civil Services preparation platform built so every aspirant—regardless of geography or coaching affordability—has structured daily guidance, GS Prelims mock tests, Vision-AI Mains evaluation, interactive GIS maps, and Personality Test practice.
              </p>
            </div>
          </div>
        </div>

        {/* M.R.S. Institutional Banner */}
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center gap-3">
            <img
              src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
              alt="M.R.S."
              className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div>
              <p className="text-sm font-bold text-[#0F172A] dark:text-white">
                {COMPANY_NAME}
              </p>
              <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
                {BRAND_PHILOSOPHY}
              </p>
            </div>
          </div>
          <p className="font-editorial text-sm font-bold italic text-[#0F172A] dark:text-slate-200">
            &ldquo;{BRAND_TAGLINE}&rdquo;
          </p>
        </div>
      </section>

      {/* Core Institutional Principles */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            icon: Award,
            title: 'Zero Paid Books or Subscriptions',
            body: 'All NCERT foundations, 730 daily study levels, 750 Mains prompts, 350 Mystery Cases, and 100Q Prelims mocks remain completely free to access.',
          },
          {
            icon: Compass,
            title: 'Independent Educational Platform',
            body: 'BharatIAS OpenDesk is an independent ed-tech initiative by M.R.S. — Minds Reimagining Society and holds no affiliation with UPSC or any government body.',
          },
          {
            icon: Globe2,
            title: 'Built for Offline & Rural Reach',
            body: 'Designed as an installable, low-bandwidth offline-ready workspace with portable backup restores and Google-authenticated cloud continuity.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.title}
              className={`rounded-2xl border p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
              }`}
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <h3 className="mt-3 text-sm font-bold text-[#0F172A] dark:text-white">
                {card.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {card.body}
              </p>
            </article>
          );
        })}
      </div>

      {/* Quick Verification & Public RSS Attribution */}
      <section
        className={`flex flex-col gap-3 rounded-2xl border p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <p className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
            <span>
              Official primary sources cited across the platform link directly to NCERT, PRS India, PIB, and India Code portals.
            </span>
          </p>
          <p className="flex items-center gap-2.5">
            <Newspaper className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={1.75} />
            <span>
              Public RSS news attribution: <strong className="text-[#0F172A] dark:text-white">PIB</strong>,{' '}
              <strong className="text-[#0F172A] dark:text-white">The Hindu</strong> &amp;{' '}
              <strong className="text-[#0F172A] dark:text-white">Indian Express</strong>.
            </span>
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono-code text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Free Open-Access Standard</span>
        </span>
      </section>
    </div>
  );
}

interface PrivacyPolicyViewProps {
  onOpenSupport: () => void;
  onOpenProfile: () => void;
  darkMode: boolean;
}

export function PrivacyPolicyView({
  onOpenSupport,
  onOpenProfile,
  darkMode,
}: PrivacyPolicyViewProps) {
  const sections = [
    {
      icon: Info,
      title: '1. Overview & Independent Platform Notice',
      body: 'BharatIAS OpenDesk is an independent civil services study platform built by M.R.S. — Minds Reimagining Society. It holds no official affiliation with UPSC or any Central or State Government ministry, and operates strictly for free educational preparation.',
    },
    {
      icon: Database,
      title: '2. Information We Store',
      body: 'When you sign in with Google (Firebase Auth), we store your authenticated email, display name, profile photo URL, generated Aspirant Roll ID, cadre preferences, 730-level study progress, and submitted Mains / Case Files drafts or evaluations inside UID-scoped browser localStorage and Cloud Firestore.',
    },
    {
      icon: Lock,
      title: '3. How We Use Your Data',
      body: 'Your account data is used strictly to preserve your study progress across devices, run server-proxied AI answer evaluations and mock interviews upon request, and respond to tickets submitted through Help & Support. We never sell student data or display third-party advertising trackers.',
    },
    {
      icon: Trash2,
      title: '4. Data Retention & Your Controls',
      body: 'You stay in complete control of your records. You can export portable .bharatias backups or clear cached app data anytime from your Cadre Profile modal, clear local drafts from device storage, or submit an account and cloud-data removal request through Help & Support.',
    },
    {
      icon: Globe2,
      title: '5. Third-Party Services & External Portals',
      body: 'Authentication, database sync, and serverless hosting run on Google Firebase and Vercel infrastructure. Official study links and live news feeds inside Open Library, Policy Hub, and Live News open public external websites (such as NCERT, PIB, PRS India, India Code, The Hindu, and Indian Express), which operate under their own privacy policies.',
    },
  ];

  return (
    <div className="space-y-6">
      <section
        className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
        }`}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Aspirant Data &amp; Privacy Standards
              </p>
              <h2 className="font-editorial mt-1 text-xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-2xl">
                Privacy Policy
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                Clear, transparent summary of what BharatIAS OpenDesk stores, how synced progress and submissions work, and how you control your personal records.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Database className="h-4 w-4" strokeWidth={1.75} />
              <span>Manage Backups &amp; Cache</span>
            </button>
            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 active:scale-[0.98] dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              <Headphones className="h-4 w-4" strokeWidth={1.75} />
              <span>Request Data Removal</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {sections.map((section, idx) => {
          const Icon = section.icon;
          const spanFull = idx === sections.length - 1;
          return (
            <article
              key={section.title}
              className={`rounded-2xl border p-5 shadow-sm transition-all duration-200 hover:shadow-md ${
                spanFull ? 'md:col-span-2' : ''
              } ${darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'}`}
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    {section.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                    {section.body}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
