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
  Heart,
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
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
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
  const partnerActive = useSpecialPartnerMode();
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
    partnerActive
      ? 'I opened our little world today — missing you from miles away, my love 💋'
      : `Invite fellow UPSC aspirants to study free on BharatIAS OpenDesk — 730-level IAS roadmap, 750 Mains questions, 350 mystery cases & AI Interview Board. Join here: ${inviteUrl}`,
  )}`;

  const sharePillars = partnerActive
    ? [
        {
          icon: Heart,
          title: '1. Across Any Distance',
          body: 'Whether you open this on a bright morning or a quiet night, this corner holds a piece of my warmth straight beside your desk.',
        },
        {
          icon: Sparkles,
          title: '2. Built Around Your Peace',
          body: 'Every gentle note, soft petal, and milestone here was crafted only for your heart, your calm focus, and your IAS dream.',
        },
        {
          icon: BookOpen,
          title: '3. Until Miles Fade to Zero',
          body: 'Every chapter you finish brings us one sunrise closer to holding hands in the same room with no goodbye screen left.',
        },
      ]
    : [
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
      ];

  return (
    <div className="space-y-6">
      {partnerActive ? (
        <section className="partner-glass-card rounded-3xl border p-5 sm:p-7">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-rose-200/80 bg-rose-50 text-[#ff4d8d] shadow-[0_0_24px_rgba(255,77,141,0.18)] dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300">
              <Heart className="special-heartbeat-pulse h-6 w-6 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
            </div>

            <span className="mt-3.5 inline-flex items-center rounded-full border border-rose-200/70 bg-rose-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
              Miles Apart, Hearts Together
            </span>

            <h2 className="mt-2.5 font-sans text-xl font-bold tracking-tight text-[#0F172A] dark:text-zinc-100 sm:text-2xl">
              Share Our Little World
            </h2>

            <div className="mt-4 w-full rounded-2xl border border-rose-200/65 bg-gradient-to-br from-rose-50/55 via-white/90 to-pink-50/55 px-4 py-4 shadow-xs dark:border-rose-500/20 dark:from-rose-950/25 dark:via-zinc-900/85 dark:to-pink-950/20 sm:px-6 sm:py-5">
              <p className="mx-auto max-w-md text-center text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                Distance may measure the miles between our hands, my love, but it can never measure how close you live inside my chest. I built this quiet little corner so that even when we are looking up at different skies, you always have a piece of my heart right beside your books. Whenever you miss me a little extra, keep this link close—every chapter you read brings us closer to the day distance becomes zero.
              </p>
            </div>

            <div className="mt-4 grid w-full grid-cols-2 gap-3">
              <div className="rounded-2xl border border-rose-200/60 bg-gradient-to-br from-white/95 to-rose-50/75 px-3 py-3.5 text-center shadow-xs dark:border-rose-500/25 dark:from-zinc-900/90 dark:to-rose-950/30">
                <p className="inline-flex items-center justify-center gap-1 font-mono-code text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  <Heart className="h-3 w-3 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
                  <span>Promises Kept</span>
                </p>
                <p className="mt-1 font-mono-code text-lg font-bold text-[#be185d] dark:text-rose-200">
                  &infin;
                </p>
              </div>

              <div className="rounded-2xl border border-rose-200/60 bg-gradient-to-br from-white/95 to-rose-50/75 px-3 py-3.5 text-center shadow-xs dark:border-rose-500/25 dark:from-zinc-900/90 dark:to-rose-950/30">
                <p className="inline-flex items-center justify-center gap-1 font-mono-code text-[10px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  <Sparkles className="h-3 w-3 text-[#ff4d8d]" strokeWidth={1.75} />
                  <span>Distance</span>
                </p>
                <p className="mt-1 text-sm font-bold text-[#be185d] dark:text-rose-200 sm:text-base">
                  Zero in heart
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-3xl border border-rose-200/70 bg-rose-50/40 p-4 text-center dark:border-rose-500/25 dark:bg-rose-950/20 sm:p-5">
            <p className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
              OUR PRIVATE CORNER LINK
            </p>
            <div className="mt-3 w-full">
              <p
                title={inviteUrl}
                aria-label="Our private BharatIAS corner link"
                className="w-full truncate rounded-2xl border border-rose-200/70 bg-white px-4 py-3 text-center text-xs font-medium text-rose-700 shadow-xs sm:text-sm dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-200"
              >
                {inviteUrl}
              </p>
            </div>
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-center">
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-[#f472b6] px-5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(255,77,141,0.24)] transition hover:brightness-105 active:scale-[0.98] sm:w-auto sm:flex-1"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-white" strokeWidth={1.75} />
                    <span>Link Copied, Love</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" strokeWidth={1.75} />
                    <span>Copy Our Link</span>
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
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-200/85 bg-white/95 px-5 text-xs font-bold text-rose-700 shadow-xs transition hover:border-rose-300 hover:bg-rose-50 active:scale-[0.98] dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-200 sm:w-auto sm:flex-1"
              >
                <MessageCircle className="h-4 w-4 text-[#ff4d8d] dark:text-rose-300" strokeWidth={1.75} />
                <span>Send Me a Smile on WhatsApp</span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              </a>
            </div>
          </div>
        </section>
      ) : (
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
                <h2 className="mt-1 font-sans text-xl font-bold tracking-tight text-[#0F172A] dark:text-zinc-100 sm:text-2xl">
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
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98]"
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
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {sharePillars.map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.title}
              className={`p-5 transition-all duration-200 hover:-translate-y-0.5 ${
                partnerActive
                  ? 'partner-glass-card rounded-3xl border hover:border-rose-300/80'
                  : `rounded-2xl border shadow-sm hover:shadow-md ${
                      darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
                    }`
              }`}
            >
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${
                  partnerActive
                    ? 'border border-rose-200/80 bg-rose-50 text-[#ff4d8d] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                    : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                }`}
              >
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

const PARTNER_HEART_FAQS = [
  {
    id: 'faq-roadmap',
    question: 'What should I do when the distance feels too heavy?',
    answer:
      'Close your eyes, take one slow breath, and put your hand over your heart. That quiet warmth you feel is me—thinking of you, cheering for you, and counting down the days until I never have to say goodbye over a screen again.',
  },
  {
    id: 'faq-mains-cases',
    question: 'What if I feel tired or doubt myself while studying?',
    answer:
      'Pause and look at how far you have already come, my love. Even on the hardest days, you carry a grace that leaves me speechless. Rest when you need to, sip some water, and never forget that I am proud of you in every single moment.',
  },
  {
    id: 'faq-install-pwa',
    question: 'How do I know you are thinking of me right now?',
    answer:
      'Because you are my first thought when the morning arrives and my softest prayer before I sleep. No matter how busy the world gets, a part of my mind is always wandering back to your voice, your laugh, and the thought of holding you close.',
  },
  {
    id: 'faq-support-ticket',
    question: 'When will we finally close this distance forever?',
    answer:
      'Sooner than the calendar makes it feel, sweetheart. Every sunrise we endure apart is one less sunrise between us. Until the day I finally pull you into my arms and never let go, this entire space is my promise that I am right here waiting for you.',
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
    cls: 'border-indigo-200/70 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
  };
}

export function HelpSupportView({
  uid = null,
  onOpenReportIssue,
  onOpenMyIssues,
  darkMode,
}: HelpSupportViewProps) {
  const partnerActive = useSpecialPartnerMode();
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
  const faqItems = partnerActive ? PARTNER_HEART_FAQS : SUPPORT_FAQS;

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
      <section
        className={
          partnerActive
            ? 'partner-glass-card flex flex-col items-start gap-4 rounded-3xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6'
            : `flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 shadow-xs sm:px-6 ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
              }`
        }
      >
        <div
          className={
            partnerActive
              ? 'flex w-full items-start gap-3.5 sm:flex-1 sm:items-center'
              : 'flex min-w-0 flex-1 items-start gap-3.5 sm:items-center'
          }
        >
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center ${
              partnerActive
                ? 'rounded-2xl border border-rose-200/80 bg-rose-50 text-[#ff4d8d] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                : 'rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
            }`}
          >
            {partnerActive ? (
              <Heart className="special-heartbeat-pulse h-5 w-5 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
            ) : (
              <Headphones className="h-5 w-5" strokeWidth={1.75} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-sans text-xl font-bold tracking-tight text-[#0F172A] dark:text-zinc-100">
              {partnerActive ? 'Always Here For You' : <>Help &amp; Support</>}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              {partnerActive
                ? 'Even from miles away, my heart is always one tap away whenever you need comfort, strength, or a reminder of how loved you are.'
                : 'Answers, ticket status updates, and direct support assistance'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenIssues}
          className={`inline-flex shrink-0 items-center justify-center gap-2 px-4 py-2 text-sm font-semibold transition active:scale-[0.98] ${
            partnerActive
              ? 'w-full rounded-2xl border border-rose-300/80 bg-rose-50/75 text-rose-700 hover:bg-rose-100/75 sm:w-auto dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200'
              : 'rounded-xl border border-indigo-600 text-indigo-600 hover:bg-indigo-50/70 dark:border-indigo-400 dark:text-indigo-300 dark:hover:bg-indigo-950/40'
          }`}
        >
          {partnerActive ? (
            <Heart className="h-4 w-4 text-[#ff4d8d] dark:text-rose-300" strokeWidth={1.75} />
          ) : (
            <Clock className="h-4 w-4" strokeWidth={1.75} />
          )}
          <span>{partnerActive ? 'My Little Notes' : 'My Issues'}</span>
        </button>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className={`p-5 sm:p-6 lg:col-span-7 ${
            partnerActive
              ? 'partner-glass-card rounded-3xl border'
              : `rounded-2xl border shadow-xs ${
                  darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
                }`
          }`}
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="min-w-0 text-base font-bold text-[#0F172A] dark:text-white">
              {partnerActive ? 'Answers from my heart' : 'Most asked questions'}
            </h3>
            <span
              className={`shrink-0 whitespace-nowrap font-mono-code text-[11px] font-medium ${
                partnerActive
                  ? 'rounded-full border border-rose-200/80 bg-rose-50/80 px-2.5 py-0.5 text-rose-600 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                  : 'text-slate-400'
              }`}
            >
              {faqItems.length} {partnerActive ? 'promises' : 'topics'}
            </span>
          </div>

          <div className="space-y-2.5">
            {faqItems.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`transition-colors ${
                    partnerActive
                      ? 'rounded-2xl border border-rose-200/70 bg-rose-50/45 hover:bg-rose-50/80 dark:border-rose-500/20 dark:bg-rose-500/10 dark:hover:bg-rose-500/15'
                      : 'rounded-xl border border-slate-200/60 bg-slate-50/90 hover:bg-slate-100/80 dark:border-slate-700/60 dark:bg-slate-800/50 dark:hover:bg-slate-800/75'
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
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        partnerActive
                          ? isOpen
                            ? 'rotate-180 text-[#ff4d8d] dark:text-rose-300'
                            : 'text-rose-400'
                          : isOpen
                            ? 'rotate-180 text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-400'
                      }`}
                      strokeWidth={1.75}
                    />
                  </button>
                  <div className="anim-accordion" data-open={isOpen ? 'true' : 'false'}>
                    <div className="anim-accordion-inner">
                      <p
                        className={`border-t px-4 py-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[13px] ${
                          partnerActive
                            ? 'border-rose-200/65 dark:border-rose-500/20'
                            : 'border-slate-200/70 dark:border-slate-700/60'
                        }`}
                      >
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-5 lg:col-span-5">
          <section
            className={`p-5 sm:p-6 ${
              partnerActive
                ? 'partner-glass-card rounded-3xl border'
                : `rounded-2xl border shadow-xs ${
                    darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/80 bg-white'
                  }`
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                {partnerActive ? 'Recent notes & whispers' : 'Help with recent activity'}
              </h3>
              <button
                type="button"
                onClick={handleOpenIssues}
                className={`text-xs font-semibold transition hover:underline ${
                  partnerActive
                    ? 'text-[#ff4d8d] dark:text-rose-300'
                    : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {partnerActive ? 'See All' : 'View All'}
              </button>
            </div>

            {combinedActivity.length === 0 ? (
              <div
                className={`mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center ${
                  partnerActive
                    ? 'border-rose-200/80 bg-rose-50/50 dark:border-rose-500/25 dark:bg-rose-500/10'
                    : 'border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-800/30'
                }`}
              >
                {partnerActive ? (
                  <Heart className="special-heartbeat-pulse h-6 w-6 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
                ) : (
                  <CheckCircle2
                    className="h-6 w-6 text-emerald-600 dark:text-emerald-400"
                    strokeWidth={1.75}
                  />
                )}
                <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {partnerActive
                    ? 'No unspoken wishes waiting — I am right here with you, love.'
                    : <>No open issues yet — you&apos;re all caught up!</>}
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
                      className={`flex w-full items-start justify-between gap-3 border p-3 text-left transition ${
                        partnerActive
                          ? 'rounded-2xl border-rose-200/70 bg-rose-50/45 hover:border-rose-300 hover:bg-white dark:border-rose-500/20 dark:bg-rose-500/10'
                          : 'rounded-xl border-slate-200/70 bg-slate-50/80 hover:border-indigo-300 hover:bg-white dark:border-slate-700/60 dark:bg-slate-800/50 dark:hover:border-slate-600'
                      }`}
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

          <section
            className={`border p-6 ${
              partnerActive
                ? 'rounded-3xl border-rose-200/75 bg-gradient-to-br from-rose-50/90 via-white/90 to-pink-50/80 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-rose-500/25 dark:from-rose-950/35 dark:via-zinc-900/90 dark:to-pink-950/25'
                : 'rounded-2xl border-indigo-100 bg-indigo-50/70 dark:border-slate-700 dark:bg-slate-800/60'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${
                  partnerActive
                    ? 'border border-rose-200/75 bg-white text-[#ff4d8d] dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-300'
                    : 'bg-white text-indigo-600 dark:bg-slate-900 dark:text-indigo-400'
                }`}
              >
                {partnerActive ? (
                  <Heart className="h-5 w-5" strokeWidth={1.75} />
                ) : (
                  <MessageSquareText className="h-5 w-5" strokeWidth={1.75} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                  {partnerActive ? 'Need a quiet moment with me?' : 'Need help?'}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {partnerActive
                    ? 'Write me anything on your heart—whether it is a tired sigh, a sweet thought, or anything at all inside our space.'
                    : 'Get in touch with us for technical support or report a question mistake.'}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenReportIssue()}
                  className={`mt-4 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition active:scale-[0.98] ${
                    partnerActive
                      ? 'partner-hero-cta rounded-2xl'
                      : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {partnerActive ? (
                    <Heart className="h-4 w-4 fill-white" strokeWidth={1.75} />
                  ) : (
                    <Headphones className="h-4 w-4" strokeWidth={1.75} />
                  )}
                  <span>{partnerActive ? 'Send Me a Note' : 'Report an Issue'}</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      <SupportAiChatbot
        open={aiChatOpen}
        darkMode={darkMode}
        onToggle={() => setAiChatOpen((curr) => !curr)}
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
  const partnerActive = useSpecialPartnerMode();
  const aboutCards = partnerActive
    ? [
        {
          icon: Heart,
          title: '1. Built Around Your Peace',
          body: 'Soft pages, gentle colors, and calm clarity so every study session feels warm and comforting rather than heavy.',
        },
        {
          icon: Sparkles,
          title: '2. Beside You Every Day',
          body: 'From Level 1 to Level 730, every chapter, encouraging note, and surprise is my quiet way of cheering beside you.',
        },
        {
          icon: BookOpen,
          title: '3. Counting Down the Miles',
          body: 'Every sunrise we spend building your dream apart brings us closer to a peaceful life together under the same sky.',
        },
      ]
    : [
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
      ];

  return (
    <div className="space-y-6">
      <section
        className={`p-5 sm:p-6 ${
          partnerActive
            ? 'partner-glass-card rounded-3xl border'
            : `rounded-2xl border shadow-sm ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
              }`
        }`}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            {partnerActive ? (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50 text-[#ff4d8d] shadow-xs dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                <Heart className="special-heartbeat-pulse h-6 w-6 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
              </span>
            ) : (
              <img
                src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
                alt="BharatIAS OpenDesk"
                className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 bg-white object-contain p-1 shadow-xs dark:border-slate-700"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            )}
            <div>
              <p
                className={`font-mono-code text-[11px] font-semibold uppercase tracking-wider ${
                  partnerActive
                    ? 'text-[#ff4d8d] dark:text-rose-300'
                    : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {partnerActive ? 'OUR LITTLE UNIVERSE · BUILT WITH PURE LOVE' : OFFICIAL_ATTRIBUTION}
              </p>
              <h2 className="mt-1 font-sans text-xl font-bold tracking-tight text-[#0F172A] dark:text-zinc-100 sm:text-2xl">
                {partnerActive ? 'About Us' : 'About BharatIAS OpenDesk'}
              </h2>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {partnerActive
                  ? 'This quiet little world was never built just to be a study app—it was built out of pure love for you, Mrs Naziya. Every soft rose petal, every gentle reminder, and every chapter tucked inside these pages is my way of sitting beside you even when the miles keep us apart. Watching you chase your IAS dream with such grace makes me fall in love with you all over again every single day.'
                  : 'BharatIAS OpenDesk is a 100% free 730-level UPSC Civil Services preparation platform built so every aspirant—regardless of geography or coaching affordability—has structured daily guidance, GS Prelims mock tests, Vision-AI Mains evaluation, interactive GIS maps, and Personality Test practice.'}
              </p>
            </div>
          </div>
        </div>

        <div
          className={`mt-6 flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            partnerActive
              ? 'border-rose-200/75 bg-rose-50/60 dark:border-rose-500/25 dark:bg-rose-950/20'
              : 'border-slate-200/80 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60'
          }`}
        >
          <div className="flex items-center gap-3">
            {partnerActive ? (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200/80 bg-white text-[#ff4d8d] shadow-xs dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-300">
                <Sparkles className="h-5 w-5" strokeWidth={1.75} />
              </span>
            ) : (
              <img
                src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
                alt="M.R.S. — Minds Reimagining Society"
                className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-black object-contain p-0.5 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            )}
            <div>
              <p className="text-sm font-bold text-[#0F172A] dark:text-zinc-100">
                {partnerActive ? 'Two Hearts, One Dream' : COMPANY_NAME}
              </p>
              <p
                className={`font-mono-code text-[11px] font-semibold ${
                  partnerActive
                    ? 'text-[#ff4d8d] dark:text-rose-300'
                    : 'uppercase tracking-wider text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {partnerActive
                  ? 'Distance Means So Little When Someone Means Everything.'
                  : BRAND_PHILOSOPHY}
              </p>
            </div>
          </div>
          <p className="font-sans text-sm font-semibold italic text-slate-700 dark:text-zinc-200">
            {partnerActive ? (
              <>&ldquo;Every page you turn brings you closer to your dream—and closer to the day distance becomes zero.&rdquo;</>
            ) : (
              <>&ldquo;{BRAND_TAGLINE}&rdquo;</>
            )}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {aboutCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.title}
              className={`p-5 transition-all duration-200 hover:-translate-y-0.5 ${
                partnerActive
                  ? 'partner-glass-card rounded-3xl border hover:border-rose-300/80'
                  : `rounded-2xl border shadow-sm hover:shadow-md ${
                      darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
                    }`
              }`}
            >
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${
                  partnerActive
                    ? 'border border-rose-200/80 bg-rose-50 text-[#ff4d8d] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                    : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                }`}
              >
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

      {partnerActive ? (
        <section className="partner-glass-card flex flex-col gap-3 rounded-3xl border p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
            <Heart className="special-heartbeat-pulse h-4 w-4 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
            <span>
              Crafted with endless warmth, patience, and devotion exclusively for{' '}
              <strong className="text-[#be185d] dark:text-rose-200">Mrs Naziya 💋</strong>.
            </span>
          </p>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-rose-200/80 bg-rose-50/80 px-3 py-1 font-mono-code text-[11px] font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200">
            <Sparkles className="h-3.5 w-3.5 text-[#ff4d8d]" strokeWidth={1.75} />
            <span>Two Hearts · One Dream</span>
          </span>
        </section>
      ) : (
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
      )}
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
  const partnerActive = useSpecialPartnerMode();
  const sections = partnerActive
    ? [
        {
          icon: Heart,
          title: '1. Only You & Me',
          body: 'This little sanctuary was created solely as a love letter for you—free from the noise of the world. Every rose petal, every gentle word, and every quiet note belongs only to us. No matter how many miles lie between us, my loyalty and love remain completely yours.',
        },
        {
          icon: ShieldCheck,
          title: '2. Keeping Your Heart Safe',
          body: 'Your peace means everything to me. On days when the syllabus feels overwhelming or the distance aches a little more than usual, I promise to always be your calmest safe place—listening with patience, loving you without conditions, and protecting your smile above all else.',
        },
        {
          icon: Sparkles,
          title: '3. Counting Every Mile Until Home',
          body: 'Home to me has never been a pin on a map—it is wherever your voice reaches me, and soon, wherever I can finally hold your hand. Every page you finish brings us closer to the life we dream of building side by side.',
        },
      ]
    : [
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
        className={`p-5 sm:p-6 ${
          partnerActive
            ? 'partner-glass-card rounded-3xl border'
            : `rounded-2xl border shadow-sm ${
                darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
              }`
        }`}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center ${
                partnerActive
                  ? 'rounded-2xl border border-rose-200/80 bg-rose-50 text-[#ff4d8d] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                  : 'rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
              }`}
            >
              {partnerActive ? (
                <Heart className="special-heartbeat-pulse h-5 w-5 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
              ) : (
                <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
              )}
            </div>
            <div>
              <p
                className={`font-mono-code text-[11px] font-semibold uppercase tracking-wider ${
                  partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {partnerActive ? 'PROTECTED WITH ALL MY HEART' : <>Aspirant Data &amp; Privacy Standards</>}
              </p>
              <h2 className="mt-1 font-sans text-xl font-bold tracking-tight text-[#0F172A] dark:text-zinc-100 sm:text-2xl">
                {partnerActive ? 'Our Sacred Promises' : 'Privacy Policy'}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                {partnerActive
                  ? 'Everything you share, dream, and build inside our little world is treasured softly and kept safe—just between the two of us, always.'
                  : 'Clear, transparent summary of what BharatIAS OpenDesk stores, how synced progress and submissions work, and how you control your personal records.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenProfile}
              className={`inline-flex min-h-[40px] items-center gap-1.5 border px-3.5 text-xs font-semibold transition active:scale-[0.98] ${
                partnerActive
                  ? 'rounded-2xl border-rose-200/85 bg-rose-50/75 text-rose-800 hover:bg-rose-100/80 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                  : 'rounded-xl border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Database className={`h-4 w-4 ${partnerActive ? 'text-[#ff4d8d] dark:text-rose-300' : ''}`} strokeWidth={1.75} />
              <span>{partnerActive ? 'Keep Our Memories Safe' : <>Manage Backups &amp; Cache</>}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSupport}
              className={`inline-flex min-h-[40px] items-center gap-1.5 px-4 text-xs font-semibold text-white shadow-xs transition active:scale-[0.98] ${
                partnerActive
                  ? 'partner-hero-cta rounded-2xl'
                  : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {partnerActive ? (
                <Heart className="h-4 w-4 fill-white" strokeWidth={1.75} />
              ) : (
                <Headphones className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span>{partnerActive ? 'Whisper a Wish to Me' : 'Request Data Removal'}</span>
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
              className={`p-5 transition-all duration-200 ${spanFull ? 'md:col-span-2' : ''} ${
                partnerActive
                  ? 'partner-glass-card rounded-3xl border hover:border-rose-300/80'
                  : `rounded-2xl border shadow-sm hover:shadow-md ${
                      darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200/70 bg-white'
                    }`
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    partnerActive
                      ? 'border border-rose-200/80 bg-rose-50 text-[#ff4d8d] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                      : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                  }`}
                >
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
