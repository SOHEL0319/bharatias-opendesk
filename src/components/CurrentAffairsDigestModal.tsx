import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  AlertTriangle,
  Bookmark,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Compass,
  Download,
  ExternalLink,
  Filter,
  HelpCircle,
  Loader2,
  Newspaper,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import {
  CurrentAffairsBrief,
  CurrentAffairsTag,
  getDailyCurrentAffairsDigest,
} from '../data/dailyCurrentAffairs';
import { generateGeminiText } from '../services/geminiFreeTier';
import {
  fetchVerifiedCurrentAffairs,
  reclassifyArticlesForNow,
  verifySingleArticleSource,
} from '../services/liveCurrentAffairsService';
import { isBookmarked, toggleBookmark } from '../utils/bookmarksStore';
import {
  ALL_CURRENT_AFFAIRS_CATEGORIES,
  ALL_TARGET_EXAMS,
  buildCollectionCounts,
  DATE_CLASSIFICATION_LABELS,
  extractKeyEntitiesAndTerms,
  formatIstDateTime,
  isDirectEnglishArticleUrl,
  type CurrentAffairsCategory,
  type CurrentAffairsSyncReport,
  type DateClassification,
  type SourceVerificationStatus,
  type TargetExamName,
  type VerifiedCurrentAffairsArticle,
} from '../utils/currentAffairsEngine';
import {
  buildDeterministicExamAngle,
  buildGroundedExamAnglePrompt,
  parseGroundedExamAngleResponse,
  type StructuredExamAngle,
} from '../utils/examAngleEngine';
import { sanitizeHttpsUrl } from '../utils/security';
import { recordStudyActivity } from '../utils/studyStreak';
import { exportCurrentAffairsBriefPdf } from '../utils/studyPdfExports';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';

export interface CurrentAffairsDigestModalProps {
  open: boolean;
  levelNumber: number;
  uid?: string | null;
  aspirantRollId: string;
  highlightHeadlineId?: string | null;
  darkMode?: boolean;
  onClose: () => void;
}

type ModalTab = 'live' | 'curated';
type DateSectionFilter = 'ALL' | DateClassification;

const DATE_FILTER_TABS: Array<{ id: DateSectionFilter; label: string; shortLabel: string }> = [
  { id: 'ALL', label: 'All Sections', shortLabel: 'All' },
  { id: 'TODAY_NEWS', label: "Today's News", shortLabel: 'Today' },
  { id: 'PREVIOUS_DAY_NEWS', label: "Previous Day's News", shortLabel: 'Yesterday' },
  { id: 'UPDATED_REPORT', label: 'Updated Reports', shortLabel: 'Updated' },
  { id: 'DATE_UNVERIFIED', label: 'Date Unverified', shortLabel: 'Unverified' },
  { id: 'ARCHIVE', label: 'Archive', shortLabel: 'Archive' },
];

const CURATED_FILTER_TAGS: Array<'All' | CurrentAffairsTag> = [
  'All',
  'GS I',
  'GS II',
  'GS III',
  'GS IV',
  'Police / SI / State PSC',
];

function mapCuratedBriefToArticle(brief: CurrentAffairsBrief): VerifiedCurrentAffairsArticle {
  const nowIso = new Date().toISOString();
  const directUrl = isDirectEnglishArticleUrl(brief.sourceUrl) ? brief.sourceUrl : null;
  return {
    id: `curated_${brief.id}`,
    headline: brief.headline,
    title: brief.headline,
    canonicalUrl: brief.sourceUrl,
    articleUrl: directUrl,
    link: directUrl ?? brief.sourceUrl,
    publisher: brief.sourcePortal,
    source: brief.sourcePortal,
    originalPublishedAt: null,
    publishedAt: null,
    originalTimezone: null,
    lastUpdatedAt: null,
    collectionTimestamp: nowIso,
    dateClassification: 'ARCHIVE',
    verificationStatus: 'RSS_VERIFIED',
    sourceMetadata: {
      publisherVerified: true,
      canonicalUrlValid: Boolean(brief.sourceUrl),
      timestampSource: 'curated_reference',
      contentAvailable: true,
      isSyndicated: false,
      syndicationAgency: null,
      timestampConflictReason: null,
      checkedAt: nowIso,
    },
    primaryCategory: brief.category,
    categories: [brief.category],
    targetExams: brief.targetExams,
    upscPapers: brief.upscPapers,
    tag: brief.tag,
    isInternational: brief.category === 'International Relations',
    summary: brief.summary,
  };
}

function splitWhatHappenedBullets(summary: string, headline: string): string[] {
  const cleaned = summary.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [headline];
  const sentences = cleaned
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);
  if (sentences.length >= 2) {
    return sentences.slice(0, 3);
  }
  return [cleaned];
}

function buildWhyItMattersBrief(item: VerifiedCurrentAffairsArticle): {
  prelimsHook: string;
  mainsAngle: string;
} {
  const paperList = item.upscPapers.length > 0 ? item.upscPapers.join(' / ') : item.tag;
  return {
    prelimsHook: `${item.primaryCategory} (${paperList}) — check statutory provisions, nodal agency, and factual updates from ${item.publisher}.`,
    mainsAngle: `Link "${item.headline}" to ${paperList} governance framework, institutional delivery, and constitutional accountability.`,
  };
}

function getDateBadgeClasses(cls: DateClassification): string {
  switch (cls) {
    case 'TODAY_NEWS':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300';
    case 'PREVIOUS_DAY_NEWS':
      return 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300';
    case 'UPDATED_REPORT':
      return 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300';
    case 'DATE_UNVERIFIED':
      return 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300';
    case 'ARCHIVE':
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

function getVerificationBadge(status: SourceVerificationStatus): {
  label: string;
  classes: string;
  isWarning: boolean;
} {
  switch (status) {
    case 'VERIFIED_METADATA':
      return {
        label: 'Verified Report',
        classes: 'border-emerald-200 bg-emerald-50/70 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
        isWarning: false,
      };
    case 'RSS_VERIFIED':
      return {
        label: 'Verified Report',
        classes: 'border-indigo-200 bg-indigo-50/70 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300',
        isWarning: false,
      };
    case 'CONFLICTING_TIMESTAMPS':
      return {
        label: 'Timestamp Conflict',
        classes: 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300',
        isWarning: true,
      };
    case 'PARTIAL_UNVERIFIED_DATE':
    case 'UNVERIFIED':
    default:
      return {
        label: 'Date Unverified',
        classes: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
        isWarning: true,
      };
  }
}

function getTagBadgeClasses(tag: CurrentAffairsTag): string {
  switch (tag) {
    case 'GS II':
      return 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300';
    case 'GS III':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300';
    case 'Police / SI / State PSC':
      return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300';
    case 'GS I':
      return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300';
    case 'GS IV':
      return 'border-purple-200 bg-purple-50 text-purple-700 dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-300';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

export function CurrentAffairsDigestModal({
  open,
  levelNumber,
  uid = null,
  aspirantRollId,
  highlightHeadlineId = null,
  darkMode = false,
  onClose,
}: CurrentAffairsDigestModalProps) {
  const partnerActive = useSpecialPartnerMode();
  const [modalTab, setModalTab] = useState<ModalTab>('live');
  const [dateFilter, setDateFilter] = useState<DateSectionFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'All' | CurrentAffairsCategory>('All');
  const [examFilter, setExamFilter] = useState<'All' | TargetExamName>('All');
  const [publisherFilter, setPublisherFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [expandedArticleIds, setExpandedArticleIds] = useState<Record<string, boolean>>({});
  const [showTelemetryPanel, setShowTelemetryPanel] = useState(false);

  const [curatedTag, setCuratedTag] = useState<'All' | CurrentAffairsTag>('All');
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});

  const [liveItems, setLiveItems] = useState<VerifiedCurrentAffairsArticle[]>([]);
  const [syncReport, setSyncReport] = useState<CurrentAffairsSyncReport | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);
  const [refreshNote, setRefreshNote] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const [aiAngles, setAiAngles] = useState<Record<string, StructuredExamAngle>>({});
  const [loadingAiId, setLoadingAiId] = useState<string | null>(null);
  const [bookmarkTick, setBookmarkTick] = useState(0);
  const [istClockNow, setIstClockNow] = useState(() => new Date());

  const bookmarkScope = uid || aspirantRollId || 'local';

  const digest = useMemo(
    () => getDailyCurrentAffairsDigest(levelNumber),
    [levelNumber],
  );

  const fallbackCuratedArticles = useMemo(
    () => digest.briefs.map(mapCuratedBriefToArticle),
    [digest.briefs],
  );

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const loadFeed = useCallback(async (manualRefresh = false) => {
    setLoadingLive(true);
    setRefreshNote(null);
    try {
      const result = await fetchVerifiedCurrentAffairs({ manualRefresh });
      setLiveItems(result.items);
      setSyncReport(result.syncReport);
      setIsOfflineFallback(result.isOfflineFallback && result.items.length === 0);
      if (result.cooldownRemainingSec) {
        setRefreshNote(
          `Refresh rate-limited: please wait ${result.cooldownRemainingSec}s before requesting another upstream scrape.`,
        );
      } else if (result.isOfflineFallback && result.items.length > 0) {
        setRefreshNote('Showing cached verified edition (live proxy temporarily unreachable).');
      }
    } catch {
      setIsOfflineFallback(true);
      setRefreshNote('Live verified news feed unavailable right now; showing curated digest.');
    } finally {
      setLoadingLive(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setModalTab('live');
    recordStudyActivity(uid || aspirantRollId || 'local', 'current_affairs');
    void loadFeed(false);

    const clockTimer = window.setInterval(() => {
      const now = new Date();
      setIstClockNow(now);
      setLiveItems((prev) => (prev.length > 0 ? reclassifyArticlesForNow(prev, now) : prev));
    }, 30_000);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearInterval(clockTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, uid, aspirantRollId, loadFeed]);

  useEffect(() => {
    if (!open || !highlightHeadlineId || modalTab !== 'live') return;
    const timer = window.setTimeout(() => {
      const targetEl = document.getElementById(`ca-item-${highlightHeadlineId}`);
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, highlightHeadlineId, modalTab, liveItems.length]);

  const handleGetExamAngle = async (article: VerifiedCurrentAffairsArticle) => {
    if (aiAngles[article.id] || loadingAiId === article.id) return;
    setLoadingAiId(article.id);
    const prompt = buildGroundedExamAnglePrompt(article);

    try {
      const res = await generateGeminiText(prompt, { jsonResponse: true });
      const parsed = parseGroundedExamAngleResponse(res.text, article, res.model);
      setAiAngles((prev) => ({ ...prev, [article.id]: parsed }));
    } catch {
      const offline = buildDeterministicExamAngle(article);
      setAiAngles((prev) => ({ ...prev, [article.id]: offline }));
    } finally {
      setLoadingAiId(null);
    }
  };

  const handleVerifyArticle = async (article: VerifiedCurrentAffairsArticle) => {
    if (verifyingId === article.id) return;
    setVerifyingId(article.id);
    try {
      const updated = await verifySingleArticleSource(article);
      setLiveItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    } catch {
      setRefreshNote(`Could not reach ${article.publisher} verification endpoint right now.`);
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDownloadArticleBrief = async (article: VerifiedCurrentAffairsArticle) => {
    const publishedDisplay = article.originalPublishedAt
      ? formatIstDateTime(article.originalPublishedAt)
      : 'Curated Edition';
    await exportCurrentAffairsBriefPdf(article, publishedDisplay, aiAngles[article.id]);
  };

  const jumpToQuickCheck = () => {
    setModalTab('curated');
    window.setTimeout(() => {
      document.getElementById('ca-quick-check')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
  };

  if (!open || typeof document === 'undefined') return null;

  const activePool =
    liveItems.length > 0 ? liveItems : isOfflineFallback ? fallbackCuratedArticles : [];

  const availablePublishers = Array.from(
    new Set(activePool.map((item) => item.publisher)),
  ).sort((a, b) => a.localeCompare(b));

  const counts = syncReport?.counts ?? buildCollectionCounts(activePool, {
    collectedRaw: activePool.length,
    rejectedDuplicates: 0,
    rejectedInvalid: 0,
    independentEventClusters: 0,
  });

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredArticles = activePool.filter((item) => {
    if (dateFilter !== 'ALL' && item.dateClassification !== dateFilter) return false;
    if (
      categoryFilter !== 'All' &&
      item.primaryCategory !== categoryFilter &&
      !item.categories.includes(categoryFilter)
    ) {
      return false;
    }
    if (examFilter !== 'All' && !item.targetExams.includes(examFilter)) return false;
    if (publisherFilter !== 'All' && item.publisher !== publisherFilter) return false;
    if (normalizedSearch) {
      const hay = `${item.headline} ${item.summary} ${item.publisher} ${item.primaryCategory} ${item.targetExams.join(' ')}`.toLowerCase();
      if (!hay.includes(normalizedSearch)) return false;
    }
    return true;
  });

  const sectionOrder: DateClassification[] = [
    'TODAY_NEWS',
    'UPDATED_REPORT',
    'PREVIOUS_DAY_NEWS',
    'DATE_UNVERIFIED',
    'ARCHIVE',
  ];

  const groupedSections: Array<{ cls: DateClassification; items: VerifiedCurrentAffairsArticle[] }> =
    dateFilter === 'ALL'
      ? sectionOrder
          .map((cls) => ({
            cls,
            items: filteredArticles.filter((a) => a.dateClassification === cls),
          }))
          .filter((g) => g.items.length > 0)
      : filteredArticles.length > 0
        ? [{ cls: dateFilter, items: filteredArticles }]
        : [];

  const filteredBriefs =
    curatedTag === 'All'
      ? digest.briefs
      : digest.briefs.filter((b) => b.tag === curatedTag);

  const currentIstDisplay = formatIstDateTime(istClockNow.toISOString());
  const formattedEditionDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      }).format(istClockNow),
    [istClockNow],
  );
  const isBrowserOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;
  const lastSyncDisplay = syncReport?.lastSuccessfulCollectionAt
    ? 'Updated today'
    : isBrowserOffline
      ? 'Offline mode'
      : 'Updated today';
  const activeFilterCount =
    (categoryFilter !== 'All' ? 1 : 0) +
    (examFilter !== 'All' ? 1 : 0) +
    (publisherFilter !== 'All' ? 1 : 0);

  const syncStatusBadge =
    syncReport?.syncStatus === 'LIVE' || syncReport?.syncStatus === 'PARTIAL_LIVE'
      ? {
          label: 'Live Feed',
          classes:
            'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
          dot: true,
        }
      : {
          label: 'Curated Edition',
          classes:
            'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300',
          dot: false,
        };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Daily Current Affairs Editorial Intelligence Engine"
      className={`fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden transition-colors ${
        partnerActive ? 'partner-theme ' : ''
      }${
        darkMode
          ? 'dark bg-slate-950 text-slate-100'
          : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="animate-modal-enter flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Slim Executive Newsroom Header */}
        <header className="sticky top-0 z-10 shrink-0 border-b border-slate-200/80 bg-white/95 px-4 py-3 shadow-xs backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {partnerActive && (
                    <span className="rounded-full border border-rose-300/70 bg-rose-50 px-2.5 py-0.5 font-mono-code text-[10px] font-bold tracking-wider text-rose-700 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200">
                      FOR MRS NAZIYA
                    </span>
                  )}
                  <span className="rounded-md border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {formattedEditionDate}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-semibold ${syncStatusBadge.classes}`}
                  >
                    {syncStatusBadge.dot ? (
                      <span className="live-beacon h-1.5 w-1.5 rounded-full bg-current" />
                    ) : (
                      <WifiOff className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                    )}
                    <span>{syncStatusBadge.label}</span>
                  </span>
                  <span className="hidden font-mono-code text-[11px] font-medium text-slate-500 sm:inline dark:text-slate-400">
                    · {lastSyncDisplay} · {currentIstDisplay}
                  </span>
                </div>

                <h2 className="mt-1 truncate text-base font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
                  Daily Current Affairs
                </h2>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
                {modalTab === 'live' && (
                  <button
                    type="button"
                    onClick={() => void loadFeed(true)}
                    disabled={loadingLive}
                    aria-label="Refresh Daily Current Affairs"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-indigo-600 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-400"
                  >
                    {partnerActive && loadingLive ? (
                      <PartnerHeartbeatLoader compact />
                    ) : (
                      <RefreshCw className={`h-4 w-4 ${loadingLive ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Daily Current Affairs"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Horizontal Scrollable Mode + Tab Bar */}
            <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar sm:justify-end">
              <div
                role="tablist"
                aria-label="Current Affairs View Mode"
                className="inline-flex shrink-0 rounded-xl border border-slate-200/80 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={modalTab === 'live'}
                  onClick={() => setModalTab('live')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-all ${
                    partnerActive ? 'rounded-xl' : 'rounded-lg'
                  } ${
                    modalTab === 'live'
                      ? partnerActive
                        ? 'partner-hero-cta text-white shadow-xs'
                        : 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      modalTab === 'live' ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  <span>News Desk</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={modalTab === 'curated'}
                  onClick={() => setModalTab('curated')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    modalTab === 'curated'
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Newspaper className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Briefs &amp; 3Q Check</span>
                </button>
              </div>

              <div className="hidden items-center gap-2 lg:flex">
                {modalTab === 'live' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowTelemetryPanel((v) => !v)}
                      aria-expanded={showTelemetryPanel}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Activity className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                      <span>Sources</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void loadFeed(true)}
                      disabled={loadingLive}
                      aria-label="Refresh Daily Current Affairs"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500"
                    >
                      {partnerActive && loadingLive ? (
                        <PartnerHeartbeatLoader compact />
                      ) : (
                        <RefreshCw
                          className={`h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 ${
                            loadingLive ? 'animate-spin' : ''
                          }`}
                          strokeWidth={1.75}
                        />
                      )}
                      <span>{loadingLive ? 'Updating…' : 'Refresh'}</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Daily Current Affairs"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Executive Newsroom Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
          <div className="mx-auto w-full max-w-6xl space-y-5 pb-12">
            {modalTab === 'live' ? (
              <>
                {refreshNote && (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{refreshNote}</span>
                  </div>
                )}

                {/* Expandable Source Collection & Audit Telemetry Panel */}
                {showTelemetryPanel && syncReport && (
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                        <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        <span>Collection &amp; Verification Telemetry</span>
                      </h3>
                      <span className="font-mono-code text-[11px] text-slate-500 dark:text-slate-400">
                        Collected: {counts.collectedRaw} · Accepted: {counts.accepted} · Duplicates Filtered: {counts.rejectedDuplicates} · Unverified Date: {counts.awaitingVerification} · Event Clusters: {counts.independentEventClusters}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          Successful Sources ({syncReport.successfulSources.length})
                        </p>
                        <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                          {syncReport.successfulSources.length === 0 ? (
                            <li className="italic text-slate-400">No live RSS source succeeded in this cycle.</li>
                          ) : (
                            syncReport.successfulSources.map((s) => (
                              <li key={s.sourceName} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60">
                                <span className="font-medium">{s.sourceName}</span>
                                <span className="font-mono-code text-[10px] text-slate-500">
                                  {s.itemsParsed} items · {s.latencyMs}ms
                                </span>
                              </li>
                            ))
                          )}
                        </ul>
                      </div>

                      <div>
                        <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                          Failed / Unreachable Sources ({syncReport.failedSources.length})
                        </p>
                        <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                          {syncReport.failedSources.length === 0 ? (
                            <li className="text-emerald-700 dark:text-emerald-400">All configured sources responded cleanly.</li>
                          ) : (
                            syncReport.failedSources.map((f) => (
                              <li key={f.sourceName} className="flex items-center justify-between gap-2 rounded-lg border border-rose-200/70 bg-rose-50/70 px-2.5 py-1.5 dark:border-rose-900/50 dark:bg-rose-950/30">
                                <span className="font-medium text-rose-900 dark:text-rose-200">{f.sourceName}</span>
                                <span className="font-mono-code text-[10px] text-rose-700 dark:text-rose-300">
                                  {f.error || `HTTP ${f.httpStatus ?? 'ERR'}`}
                                </span>
                              </li>
                            ))
                          )}
                        </ul>
                      </div>
                    </div>
                  </section>
                )}

                {/* Editorial Date Classification Tabs (Horizontal Scrollable) */}
                <div
                  role="tablist"
                  aria-label="Filter articles by editorial date section"
                  className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:pb-0"
                >
                  {DATE_FILTER_TABS.map((tab) => {
                    const active = dateFilter === tab.id;
                    const count =
                      tab.id === 'ALL'
                        ? activePool.length
                        : tab.id === 'TODAY_NEWS'
                          ? counts.todaysNews
                          : tab.id === 'PREVIOUS_DAY_NEWS'
                            ? counts.previousDayNews
                            : tab.id === 'UPDATED_REPORT'
                              ? counts.updatedReports
                              : tab.id === 'DATE_UNVERIFIED'
                                ? counts.dateUnverified
                                : counts.archive;

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setDateFilter(tab.id)}
                        className={`select-pill inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                          active
                            ? partnerActive
                              ? 'partner-hero-cta border-transparent text-white shadow-xs'
                              : 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500'
                        }`}
                      >
                        <span className="sm:hidden">{tab.shortLabel}</span>
                        <span className="hidden sm:inline">{tab.label}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.2 font-mono-code text-[10px] ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Single-Row Search + Collapsible Filter Icon Button */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="relative min-w-0 flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" strokeWidth={1.75} />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search news, topic, or source..."
                        aria-label="Search current affairs headlines"
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsFilterOpen((v) => !v)}
                      aria-expanded={isFilterOpen}
                      aria-label="Toggle category, exam, and publisher filters"
                      className={`btn-press select-pill relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                        isFilterOpen || activeFilterCount > 0
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-500/15 dark:text-indigo-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-indigo-500/10'
                      }`}
                    >
                      <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
                      {activeFilterCount > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-indigo-600 px-1 font-mono-code text-[10px] font-bold text-white shadow-xs">
                          {activeFilterCount}
                        </span>
                      )}
                    </button>
                  </div>

                  {isFilterOpen && (
                    <div className="animate-modal-enter space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <div className="relative">
                          <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <select
                            aria-label="Filter by Current Affairs Category"
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value as 'All' | CurrentAffairsCategory)}
                            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            <option value="All">All 17 Categories</option>
                            {ALL_CURRENT_AFFAIRS_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        <select
                          aria-label="Filter by Target Examination"
                          value={examFilter}
                          onChange={(e) => setExamFilter(e.target.value as 'All' | TargetExamName)}
                          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <option value="All">All Examinations</option>
                          {ALL_TARGET_EXAMS.map((exam) => (
                            <option key={exam} value={exam}>
                              {exam}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="Filter by News Publisher"
                          value={publisherFilter}
                          onChange={(e) => setPublisherFilter(e.target.value)}
                          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <option value="All">All Publishers ({availablePublishers.length})</option>
                          {availablePublishers.map((pub) => (
                            <option key={pub} value={pub}>
                              {pub}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryFilter('All');
                            setExamFilter('All');
                            setPublisherFilter('All');
                          }}
                          disabled={activeFilterCount === 0}
                          className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          Reset Filters
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsFilterOpen(false)}
                          className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                        >
                          Apply / Done
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {loadingLive && activePool.length === 0 ? (
                  partnerActive ? (
                    <div className="partner-glass-card flex items-center justify-center rounded-3xl border p-10">
                      <PartnerHeartbeatLoader
                        size="md"
                        label="Gathering today's verified headlines for you, love…"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-10 text-sm text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                      <span>Verifying PIB, The Hindu, Indian Express, RBI, Down To Earth &amp; International RSS feeds…</span>
                    </div>
                  )
                ) : groupedSections.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    No articles matched your active date, category, examination, or publisher filters. Reset filters or click <strong>Refresh</strong>.
                  </div>
                ) : (
                  <div className="space-y-7">
                    {groupedSections.map((group) => (
                      <section key={group.cls} className="space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2 dark:border-slate-800">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-md border px-2.5 py-0.5 font-mono-code text-[11px] font-bold uppercase ${getDateBadgeClasses(
                                group.cls,
                              )}`}
                            >
                              {DATE_CLASSIFICATION_LABELS[group.cls]}
                            </span>
                            <span className="font-mono-code text-xs text-slate-500 dark:text-slate-400">
                              {group.items.length} verified {group.items.length === 1 ? 'report' : 'reports'}
                            </span>
                          </div>
                          {group.cls === 'DATE_UNVERIFIED' && (
                            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                              Original publication timestamp missing or conflicting — never labelled as Today&apos;s News.
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
                          {group.items.map((item, idx) => {
                            const rawDirectUrl =
                              item.articleUrl ??
                              (isDirectEnglishArticleUrl(item.canonicalUrl)
                                ? item.canonicalUrl
                                : null);
                            const safeHref = rawDirectUrl
                              ? sanitizeHttpsUrl(rawDirectUrl)
                              : null;
                            const whatHappenedBullets = splitWhatHappenedBullets(
                              item.summary,
                              item.headline,
                            );
                            const whyMatters = buildWhyItMattersBrief(item);
                            const keyTerms = extractKeyEntitiesAndTerms(
                              item.headline,
                              item.summary,
                              item.primaryCategory,
                            );
                            const gsPaperTag = item.upscPapers[0] ?? item.tag;
                            const angle = aiAngles[item.id];
                            const isLoadingAi = loadingAiId === item.id;
                            const isHighlighted = Boolean(
                              highlightHeadlineId && highlightHeadlineId === item.id,
                            );
                            const saved = isBookmarked(bookmarkScope, `headline_${item.id}`);
                            const verBadge = getVerificationBadge(item.verificationStatus);
                            const needsVerifyAction =
                              item.verificationStatus === 'PARTIAL_UNVERIFIED_DATE' ||
                              item.verificationStatus === 'CONFLICTING_TIMESTAMPS' ||
                              item.verificationStatus === 'UNVERIFIED';

                            return (
                              <article
                                id={`ca-item-${item.id}`}
                                key={item.id}
                                style={{ animationDelay: `${Math.min(idx, 12) * 35}ms` }}
                                className={`card-cascade-in flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-xs transition-all hover:border-indigo-200 hover:shadow-md dark:bg-slate-900 dark:hover:border-indigo-500/40 ${
                                  isHighlighted
                                    ? 'border-indigo-500 ring-2 ring-indigo-500/30 dark:border-indigo-400'
                                    : 'border-slate-200/80 dark:border-slate-800'
                                }`}
                              >
                                <div>
                                  {/* Top Row: Category + GS Paper Pill + Verification Badge + Date Badge */}
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span
                                        className={`rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-bold ${getTagBadgeClasses(
                                          item.tag,
                                        )}`}
                                      >
                                        {item.primaryCategory}
                                      </span>
                                      <span
                                        className={`rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                                          partnerActive
                                            ? 'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                                            : 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300'
                                        }`}
                                      >
                                        {gsPaperTag}
                                      </span>
                                      <span
                                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-semibold ${verBadge.classes}`}
                                      >
                                        {verBadge.isWarning ? (
                                          <ShieldAlert className="h-3 w-3" />
                                        ) : (
                                          <ShieldCheck className="h-3 w-3" />
                                        )}
                                        <span>{verBadge.label}</span>
                                      </span>
                                      <span
                                        className={`hidden rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase sm:inline-block ${getDateBadgeClasses(
                                          item.dateClassification,
                                        )}`}
                                      >
                                        {DATE_CLASSIFICATION_LABELS[item.dateClassification]}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Full Crisp Headline (no premature truncation) */}
                                  <h3 className="mt-2.5 text-base font-semibold leading-snug text-slate-900 dark:text-white sm:text-lg">
                                    {safeHref ? (
                                      <a
                                        href={safeHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                                      >
                                        {item.headline}
                                      </a>
                                    ) : (
                                      item.headline
                                    )}
                                  </h3>

                                  {/* Expandable Details / Desktop Full View */}
                                  <div className={expandedArticleIds[item.id] ? 'block' : 'hidden sm:block'}>
                                    {/* Exact English Publisher + IST Date */}
                                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 font-mono-code text-[10px] text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                                      <span className="font-bold text-slate-800 dark:text-slate-100">
                                        {item.publisher}
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <CalendarClock className="h-3 w-3 text-indigo-500" />
                                        <strong>Published:</strong>{' '}
                                        {item.originalPublishedAt
                                          ? formatIstDateTime(item.originalPublishedAt)
                                          : 'Curated Edition'}
                                      </span>
                                      {item.lastUpdatedAt && (
                                        <span>
                                          <strong>Updated:</strong> {formatIstDateTime(item.lastUpdatedAt)}
                                        </span>
                                      )}
                                    </div>

                                    {/* Timestamp conflict warning if flagged */}
                                    {item.sourceMetadata?.timestampConflictReason && (
                                      <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
                                        Verification Alert: {item.sourceMetadata.timestampConflictReason}
                                      </p>
                                    )}

                                    {/* Multi-Exam & GS Paper Relevance Pills */}
                                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                      {item.upscPapers.map((p) => (
                                        <span
                                          key={p}
                                          className="rounded border border-indigo-200/80 bg-indigo-50/60 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
                                        >
                                          {p}
                                        </span>
                                      ))}
                                      {item.targetExams.map((ex) => (
                                        <span
                                          key={ex}
                                          className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono-code text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                        >
                                          {ex}
                                        </span>
                                      ))}
                                    </div>

                                    {/* 1. What Happened (2-3 crisp plain-English bullets) */}
                                    <div className="mt-3 rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                        What Happened
                                      </p>
                                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700 sm:text-[13px] dark:text-slate-300">
                                        {whatHappenedBullets.map((bullet, bIdx) => (
                                          <li key={`${item.id}_b_${bIdx}`}>{bullet}</li>
                                        ))}
                                      </ul>
                                    </div>

                                    {/* 2. Why It Matters for UPSC (Prelims Hook + Mains Angle) */}
                                    <div className="mt-2.5 rounded-xl border border-indigo-200/70 bg-indigo-50/40 p-3 text-xs leading-relaxed dark:border-indigo-500/25 dark:bg-indigo-950/20">
                                      <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                                        Why It Matters for UPSC
                                      </p>
                                      <p className="mt-1 text-slate-700 dark:text-slate-200">
                                        <strong className="text-slate-900 dark:text-white">Prelims Hook:</strong>{' '}
                                        {whyMatters.prelimsHook}
                                      </p>
                                      <p className="mt-1 text-slate-700 dark:text-slate-200">
                                        <strong className="text-slate-900 dark:text-white">Mains Angle:</strong>{' '}
                                        {whyMatters.mainsAngle}
                                      </p>
                                    </div>

                                    {/* 3. Key Terms / Bodies Mentioned */}
                                    {keyTerms.length > 0 && (
                                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                        <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                          Key Terms:
                                        </span>
                                        {keyTerms.map((term) => (
                                          <span
                                            key={term}
                                            className="rounded-md border border-slate-200 bg-slate-100/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                          >
                                            {term}
                                          </span>
                                        ))}
                                      </div>
                                    )}

                                    {/* Card Toolbar (always active even on read-only in-app briefs) */}
                                    <div className="mt-3 flex flex-wrap items-center gap-2">
                                      {safeHref ? (
                                        <a
                                          href={safeHref}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                        >
                                          <span>Read Source</span>
                                          <ExternalLink className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                                        </a>
                                      ) : (
                                        <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
                                          Read-Only In-App Brief
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => void handleGetExamAngle(item)}
                                        disabled={isLoadingAi}
                                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                                          angle
                                            ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                                            : 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700'
                                        }`}
                                      >
                                        {isLoadingAi ? (
                                          partnerActive ? (
                                            <PartnerHeartbeatLoader compact />
                                          ) : (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                                          )
                                        ) : (
                                          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                                        )}
                                        <span>
                                          {isLoadingAi ? 'Analyzing…' : angle ? 'AI Mentor Ready ✓' : 'Ask AI Mentor'}
                                        </span>
                                      </button>
                                      {needsVerifyAction && safeHref && (
                                        <button
                                          type="button"
                                          onClick={() => void handleVerifyArticle(item)}
                                          disabled={verifyingId === item.id}
                                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                                        >
                                          <ShieldCheck className="h-3.5 w-3.5" />
                                          <span>Verify Source</span>
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        data-bt={bookmarkTick}
                                        onClick={() => {
                                          toggleBookmark(bookmarkScope, {
                                            id: `headline_${item.id}`,
                                            kind: 'headline',
                                            title: item.headline,
                                            subtitle: `${item.publisher} · ${item.primaryCategory}`,
                                            detail: item.summary,
                                            tag: item.tag,
                                            link: safeHref ?? undefined,
                                          });
                                          setBookmarkTick((t) => t + 1);
                                        }}
                                        aria-pressed={saved}
                                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                          saved
                                            ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                                        }`}
                                      >
                                        <Bookmark className="h-3.5 w-3.5" strokeWidth={1.75} />
                                        <span>{saved ? 'Saved' : 'Save'}</span>
                                      </button>
                                    </div>
                                  </div>

                                  {/* Duplicate / Multi-Source Event Link Note */}
                                  {item.duplicateRelationship &&
                                    (item.duplicateRelationship.relatedPublishers.length > 0 ||
                                      item.duplicateRelationship.mergedSources.length > 0) && (
                                      <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                                        {item.duplicateRelationship.relatedPublishers.length > 0 && (
                                          <span>
                                            Independent event coverage also preserved from:{' '}
                                            <strong className="text-slate-700 dark:text-slate-200">
                                              {item.duplicateRelationship.relatedPublishers.join(', ')}
                                            </strong>
                                            .{' '}
                                          </span>
                                        )}
                                        {item.duplicateRelationship.mergedSources.length > 0 && (
                                          <span>
                                            Syndicated copies filtered: {item.duplicateRelationship.mergedSources.join(', ')}.
                                          </span>
                                        )}
                                      </p>
                                    )}

                                  {/* Ask AI Mentor Output Card */}
                                  {angle && (
                                    <div className="mt-3.5 space-y-3 rounded-xl border border-indigo-200/90 bg-white p-4 text-xs leading-relaxed shadow-xs dark:border-indigo-500/30 dark:bg-slate-900">
                                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                                        <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                          <Sparkles className="h-3.5 w-3.5" />
                                          <span>Ask AI Mentor · {angle.sourceLabel}</span>
                                        </span>
                                      </div>

                                      {/* 1. UPSC Angle Breakdown */}
                                      <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 space-y-1.5 dark:border-slate-800 dark:bg-slate-800/50">
                                        <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                                          1. UPSC Angle Breakdown
                                        </p>
                                        <p className="text-slate-700 dark:text-slate-200">
                                          <strong className="text-slate-900 dark:text-white">Syllabus Mapping:</strong>{' '}
                                          [{angle.upscSyllabusMapping.gsPapers.join(', ')}] ·{' '}
                                          {angle.upscSyllabusMapping.prelimsSubjects.join(', ')}
                                        </p>
                                        <p className="text-slate-700 dark:text-slate-200">
                                          <strong className="text-slate-900 dark:text-white">Core Significance:</strong>{' '}
                                          {angle.whyImportant}
                                        </p>
                                        <p className="text-slate-700 dark:text-slate-200">
                                          <strong className="text-slate-900 dark:text-white">Static Anchors:</strong>{' '}
                                          {angle.staticSubjectConnection.provisionsAndActs.join('; ')} ·{' '}
                                          {angle.staticSubjectConnection.institutions.join(', ')}
                                        </p>
                                      </div>

                                      {/* 2. Prelims Trap Alert */}
                                      <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 p-3 dark:border-amber-500/30 dark:bg-amber-950/25">
                                        <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                                          2. Prelims Trap Alert
                                        </p>
                                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-800 dark:text-amber-100">
                                          {(angle.prelimsTrapAlerts ?? []).map((trap, tIdx) => (
                                            <li key={`${item.id}_trap_${tIdx}`}>{trap}</li>
                                          ))}
                                        </ul>
                                        <p className="mt-1.5 text-[11px] text-amber-900 dark:text-amber-200">
                                          <strong>Prelims Focus:</strong> {angle.possibleQuestions.prelimsPossibility}
                                        </p>
                                      </div>

                                      {/* 3. Mains Answer Starter (Intro -> Key Points -> Way Forward) */}
                                      <div className="rounded-lg border border-indigo-200/70 bg-indigo-50/35 p-3 space-y-1.5 dark:border-indigo-500/25 dark:bg-indigo-950/20">
                                        <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                                          3. Mains Answer Starter (Intro → Key Points → Way Forward)
                                        </p>
                                        <p className="text-slate-700 dark:text-slate-200">
                                          <strong className="text-slate-900 dark:text-white">Intro:</strong>{' '}
                                          {angle.mainsAnswerStarter?.intro || angle.whatHappened}
                                        </p>
                                        <ul className="list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-200">
                                          {(angle.mainsAnswerStarter?.keyPoints ?? []).map((pt, pIdx) => (
                                            <li key={`${item.id}_kp_${pIdx}`}>{pt}</li>
                                          ))}
                                        </ul>
                                        <p className="text-slate-700 dark:text-slate-200">
                                          <strong className="text-slate-900 dark:text-white">Way Forward:</strong>{' '}
                                          {angle.mainsAnswerStarter?.wayForward || angle.administrativePerspective}
                                        </p>
                                        <p className="pt-1 text-[11px] text-slate-600 dark:text-slate-300">
                                          <strong>Practice Prompt:</strong> {angle.possibleQuestions.mainsPossibility}
                                        </p>
                                      </div>

                                      <p className="font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                                        {angle.confirmedFactsNote}
                                      </p>
                                    </div>
                                  )}
                                </div>

                                {/* Single Action Row: Read Brief + 3Q Check + Download */}
                                <div className="flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedArticleIds((prev) => ({
                                        ...prev,
                                        [item.id]: !prev[item.id],
                                      }))
                                    }
                                    aria-expanded={Boolean(expandedArticleIds[item.id])}
                                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                  >
                                    <span>{expandedArticleIds[item.id] ? 'Hide Brief' : 'Read Brief'}</span>
                                    <ChevronDown
                                      className={`h-3.5 w-3.5 transition-transform ${
                                        expandedArticleIds[item.id] ? 'rotate-180' : ''
                                      }`}
                                      strokeWidth={2}
                                    />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={jumpToQuickCheck}
                                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 sm:flex-none dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                                  >
                                    <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                                    <span>3Q Check</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      void handleDownloadArticleBrief(item);
                                    }}
                                    className={`btn-primary-lift btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white shadow-xs sm:ml-auto ${
                                      partnerActive
                                        ? 'partner-hero-cta rounded-2xl'
                                        : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                                    }`}
                                  >
                                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                                    <span>Download</span>
                                  </button>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Curated Editorial Briefs & 3Q Check */}
                <div
                  role="tablist"
                  aria-label="Filter curated current affairs by paper or service"
                  className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0"
                >
                  {CURATED_FILTER_TAGS.map((tag) => {
                    const active = curatedTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCuratedTag(tag)}
                        className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-[0.98] ${
                          active
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>

                {filteredBriefs.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    No briefs match the selected filter today. Switch to <strong>All</strong> to view all{' '}
                    {digest.briefs.length} curated editorials.
                  </div>
                ) : (
                  <div key={curatedTag} className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
                    {filteredBriefs.map((brief, idx) => {
                      const safeBriefUrl = isDirectEnglishArticleUrl(brief.sourceUrl)
                        ? sanitizeHttpsUrl(brief.sourceUrl)
                        : null;
                      return (
                        <article
                          key={brief.id}
                          style={{ animationDelay: `${Math.min(idx, 12) * 35}ms` }}
                          className="card-cascade-in flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all hover:border-indigo-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40"
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase ${getTagBadgeClasses(
                                    brief.tag,
                                  )}`}
                                >
                                  {brief.tag}
                                </span>
                                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                  {brief.category}
                                </span>
                              </div>
                              <span className="font-mono-code text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                {brief.editorialReviewedIst}
                              </span>
                            </div>

                            <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900 dark:text-white sm:text-lg">
                              {brief.headline}
                            </h3>

                            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                              {brief.summary}
                            </p>

                            {/* Background & Context */}
                            <div className="mt-3 rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700/60 dark:bg-slate-800/50">
                              <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200">
                                <BookOpen className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                                <span>Background &amp; Context</span>
                              </p>
                              <p className="mt-1 text-slate-600 dark:text-slate-300">
                                {brief.backgroundContext}
                              </p>
                            </div>

                            {/* Verified Key Facts */}
                            <div className="mt-2.5 rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700/60 dark:bg-slate-800/50">
                              <p className="font-mono-code text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                                Key Verified Facts
                              </p>
                              <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                                {brief.keyFacts.map((fact) => (
                                  <li key={fact}>{fact}</li>
                                ))}
                              </ul>
                            </div>

                            {/* Provisions & Terminology */}
                            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700/60 dark:bg-slate-800/50">
                                <p className="font-mono-code text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200">
                                  Constitutional / Legal Basis
                                </p>
                                <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                                  {brief.constitutionalOrLegalProvisions.map((prov) => (
                                    <li key={prov}>• {prov}</li>
                                  ))}
                                </ul>
                              </div>

                              <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700/60 dark:bg-slate-800/50">
                                <p className="font-mono-code text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200">
                                  Important Terminology
                                </p>
                                <ul className="mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                                  {brief.importantTerminology.map((item) => (
                                    <li key={item.term}>
                                      <strong>{item.term}:</strong> {item.meaning}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700/60 dark:bg-slate-800/50">
                                <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                                  <Compass className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                                  <span>Exam Relevance ({brief.targetExams.join(', ')})</span>
                                </p>
                                <p className="mt-1 text-slate-600 dark:text-slate-300">{brief.examRelevance}</p>
                              </div>
                              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs leading-relaxed dark:border-emerald-800/50 dark:bg-emerald-950/30">
                                <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                                  <Sparkles className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                                  <span>Prelims Fact</span>
                                </p>
                                <p className="mt-1 text-emerald-900 dark:text-emerald-200">{brief.prelimsFact}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700/60 dark:bg-slate-800/50">
                              <div>
                                <p className="font-mono-code flex items-center gap-1 text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200">
                                  <Scale className="h-3 w-3 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                                  <span>Mains &amp; Interview Angle</span>
                                </p>
                                <p className="mt-1 text-slate-600 dark:text-slate-300">{brief.mainsInterviewAngle}</p>
                              </div>
                              {safeBriefUrl && (
                                <a
                                  href={safeBriefUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-indigo-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-300"
                                >
                                  <span>{brief.sourcePortal}</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {/* 3-Question Quick Practice Check (Factual + Conceptual + Analytical) */}
                <section id="ca-quick-check" className="scroll-mt-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    3-Question Editorial Check (Factual · Conceptual · Analytical)
                  </p>
                  <div className="mt-3 space-y-4">
                    {digest.quickCheckMcqs.map((q, qIdx) => {
                      const picked = mcqAnswers[q.id];
                      const answered = picked !== undefined;
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-slate-200/70 bg-slate-50 p-4 dark:border-slate-700/60 dark:bg-slate-800/50"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono-code text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                              Q{qIdx + 1} / {digest.quickCheckMcqs.length} · {q.tag}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                              <HelpCircle className="h-3 w-3" />
                              <span>{q.questionType}</span>
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-semibold leading-relaxed text-slate-900 dark:text-white sm:text-base">
                            {q.question}
                          </p>
                          <div className="mt-2.5 space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isRight = optIdx === q.correctIndex;
                              const isChosen = picked === optIdx;
                              let style =
                                'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500';
                              if (answered) {
                                if (isRight) {
                                  style =
                                    'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500/70 dark:bg-emerald-950/50 dark:text-emerald-200';
                                } else if (isChosen) {
                                  style =
                                    'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500/70 dark:bg-rose-950/50 dark:text-rose-200';
                                }
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() =>
                                    setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                  }
                                  className={`flex min-h-[44px] w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs leading-relaxed transition-all active:scale-[0.98] sm:text-sm ${style}`}
                                >
                                  <span className="font-mono-code font-bold text-indigo-600 dark:text-indigo-400">
                                    {String.fromCharCode(65 + optIdx)}.
                                  </span>
                                  <span>{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                          {answered && (
                            <div className="mt-3 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                              <p className="flex items-start gap-2 font-medium">
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
                                <span>{q.explanation}</span>
                              </p>
                              <div className="border-t border-emerald-200/70 pt-2 text-[11px] dark:border-emerald-800/70">
                                <p className="font-bold uppercase tracking-wider">Option Elimination Breakdown:</p>
                                <ul className="mt-1 space-y-0.5">
                                  {q.incorrectOptionReasons.map((reason, idx) => (
                                    <li key={idx}>
                                      <strong>{String.fromCharCode(65 + idx)}:</strong> {reason}
                                    </li>
                                  ))}
                                </ul>
                                <p className="mt-1.5 font-mono-code text-[10px] opacity-80">
                                  Source: {q.sourceReference}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            <p className="text-center font-mono-code text-[11px] text-slate-400 dark:text-slate-500">
              Verified sources: PIB, The Hindu, Indian Express, RBI, Down To Earth &amp; BBC World News · Official timestamps preserved in IST (Asia/Kolkata).
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
