import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Copy,
  Database,
  ExternalLink,
  Globe2,
  Headphones,
  Info,
  Lock,
  MessageCircle,
  MessageSquareText,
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
import { auth, isFirebaseConfigured, StudentProfile } from '../lib/firebase';
import {
  getQueuedLocalTickets,
  QueuedLocalTicket,
  StudentTicket,
  subscribeToMyTickets,
} from '../services/ticketService';
import { sanitizeAssetUrl } from '../utils/security';
import { SupportAiChatbot, SupportTicketPrefill } from './SupportAiChatbot';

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
  uid?: string | null;
  onOpenReportIssue: (prefill?: SupportTicketPrefill) => void;
  onOpenMyIssues?: () => void;
  darkMode: boolean;
}

const SUPPORT_FAQS = [
  {
    id: 'faq-roadmap',
    question: 'How does the 730-Level Roadmap work?',
    answer:
      'Levels 1 to 730 progress sequentially across Gold (NCERT Foundation, 1–180), Platinum (Standard References, 181–420), Diamond (Mains & Policy Synthesis, 421–570), and Heroic (571–730), followed by Master 1–5. You unlock each next level by scoring at least 65.0% in the level quiz gate.',
  },
  {
    id: 'faq-mains-cases',
    question: 'Where can I practice Mains Questions (750) and Case Files (350)?',
    answer:
      'Open Mains Pad in the sidebar for the A4 handwritten Mains Evaluator and the sequential 750 Mains Questions bank, or open Case Files for all 350 Real-World Mystery Cases. Both banks are open from Day 1 with zero level locking.',
  },
  {
    id: 'faq-reminders',
    question: "Why isn't my Daily Study Reminder notification showing?",
    answer:
      'Ensure browser Notifications are allowed for this site (click the address-bar site settings icon -> Notifications -> Allow), keep Focus Assist / Do Not Disturb off on your OS, and tap "Send Test Reminder" inside My Progress to verify delivery.',
  },
  {
    id: 'faq-install-pwa',
    question: 'How do I install BharatIAS OpenDesk on my phone or desktop?',
    answer:
      'On Android Chrome, tap the browser menu and select "Install app" or "Add to Home screen". On iPhone/iPad Safari, tap Share -> "Add to Home Screen". On desktop Chrome or Edge, click the Install icon in the address bar.',
  },
  {
    id: 'faq-support-ticket',
    question: 'How do I track a ticket or issue I reported?',
    answer:
      'Click "My Issues" at the top right (or "View All" under Help with recent activity) to inspect ticket statuses (Open, In Review, Resolved) and admin replies. Queued offline reports sync automatically once reconnected.',
  },
];

function getTicketStatusChip(status: 'open' | 'in_progress' | 'resolved' | 'queued') {
  if (status === 'resolved') {
    return {
      label: 'Resolved',
      cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300',
    };
  }
  if (status === 'in_progress') {
    return {
      label: 'In Review',
      cls: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-300',
    };
  }
  if (status === 'queued') {
    return {
      label: 'Queued',
      cls: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
    };
  }
  return {
    label: 'Open',
    cls: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300',
  };
}

export function HelpSupportView({
  uid = null,
  onOpenReportIssue,
  onOpenMyIssues,
  darkMode,
}: HelpSupportViewProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(SUPPORT_FAQS[0].id);
  const [recentTickets, setRecentTickets] = useState<StudentTicket[]>([]);
  const [queuedTickets, setQueuedTickets] = useState<QueuedLocalTicket[]>(() =>
    getQueuedLocalTickets(),
  );
  const [aiChatOpen, setAiChatOpen] = useState(false);

  useEffect(() => {
    setQueuedTickets(getQueuedLocalTickets());
    if (!uid || !isFirebaseConfigured || auth?.currentUser?.uid !== uid) return;
    return subscribeToMyTickets(
      uid,
      (tickets) => setRecentTickets(tickets.slice(0, 3)),
      () => {},
    );
  }, [uid]);

  const handleOpenIssues = onOpenMyIssues ?? (() => onOpenReportIssue());

  const combinedActivity = [
    ...queuedTickets.slice(0, 2).map((q) => ({
      id: q.localId,
      subject: q.subject,
      meta: 'Queued offline · pending sync',
      status: 'queued' as const,
    })),
    ...recentTickets.slice(0, 3).map((t) => ({
      id: t.id,
      subject: t.subject,
      meta: t.category.replace(/_/g, ' '),
      status: t.status,
    })),
  ].slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Clean Top Header Bar */}
      <section
        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 shadow-xs sm:px-6 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Headphones className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="font-editorial text-xl font-bold tracking-tight text-[#0F172A] dark:text-white">
              Help &amp; Support
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Answers, ticket status updates, and direct support assistance
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAiChatOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98]"
          >
            <Sparkles className="h-4 w-4" strokeWidth={1.75} />
            <span>Ask AI Assistant</span>
          </button>

          <button
            type="button"
            onClick={handleOpenIssues}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-600 px-4 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50/70 active:scale-[0.98] dark:border-indigo-400 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
          >
            <Clock className="h-4 w-4" strokeWidth={1.75} />
            <span>My Issues</span>
          </button>
        </div>
      </section>

      {/* PW-Style 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Most Asked Questions */}
        <section
          className={`rounded-2xl border p-5 shadow-xs sm:p-6 lg:col-span-7 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
          }`}
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
              Most asked questions
            </h3>
            <span className="font-mono-code text-[11px] font-medium text-slate-400">
              {SUPPORT_FAQS.length} topics
            </span>
          </div>

          <div className="space-y-2.5">
            {SUPPORT_FAQS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="rounded-xl border border-slate-200/60 bg-slate-50/90 transition-colors hover:bg-slate-100/80 dark:border-slate-700/60 dark:bg-slate-800/50 dark:hover:bg-slate-800/75"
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
                        isOpen ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : ''
                      }`}
                      strokeWidth={1.75}
                    />
                  </button>
                  <div className="anim-accordion" data-open={isOpen ? 'true' : 'false'}>
                    <div className="anim-accordion-inner">
                      <p className="border-t border-slate-200/70 px-4 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-700/60 dark:text-slate-300">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Recent Activity + Need Help Callout */}
        <div className="space-y-5 lg:col-span-5">
          {/* Card 1: Help with recent activity */}
          <section
            className={`rounded-2xl border p-5 shadow-xs sm:p-6 ${
              darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                Help with recent activity
              </h3>
              <button
                type="button"
                onClick={handleOpenIssues}
                className="text-xs font-semibold text-indigo-600 transition hover:underline dark:text-indigo-400"
              >
                View All
              </button>
            </div>

            {combinedActivity.length === 0 ? (
              <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center dark:border-slate-700 dark:bg-slate-800/30">
                <CheckCircle2
                  className="h-6 w-6 text-emerald-600 dark:text-emerald-400"
                  strokeWidth={1.75}
                />
                <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  No open issues yet — you&apos;re all caught up!
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {combinedActivity.map((item) => {
                  const chip = getTicketStatusChip(item.status);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={handleOpenIssues}
                      className="flex w-full items-start justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 text-left transition hover:border-indigo-300 hover:bg-white dark:border-slate-700/60 dark:bg-slate-800/50 dark:hover:border-slate-600"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-white">
                          {item.subject}
                        </p>
                        <p className="mt-0.5 truncate font-mono-code text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          {item.meta}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 font-mono-code text-[10px] font-bold ${chip.cls}`}
                      >
                        {chip.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Card 2: Need help? Callout */}
          <section className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-6 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400">
                <MessageSquareText className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                  Need help?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Chat instantly with our AI Assistant or submit a ticket to our support desk.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAiChatOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98]"
                  >
                    <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                    <span>Chat with us</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenReportIssue()}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-indigo-300 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <Headphones className="h-4 w-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                    <span>Report an Issue</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <SupportAiChatbot
        open={aiChatOpen}
        darkMode={darkMode}
        onClose={() => setAiChatOpen(false)}
        onReportAsTicket={(prefill) => {
          setAiChatOpen(false);
          onOpenReportIssue(prefill);
        }}
      />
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
