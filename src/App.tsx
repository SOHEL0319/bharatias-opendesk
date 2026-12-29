import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
} from './config/brandConfig';
import { getDayCurriculum } from './data/curriculum730';
import { getRankForLevel, MASTER_RANK_META } from './data/rankSystem';
import { useAppUserState } from './hooks/useLocalStorageState';
import { auth } from './lib/firebase';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from './utils/security';
import { AppHistoryProvider, useAppHistory } from './hooks/useAppHistory';
import { MapLayerId } from './types/curriculum';
import { DailyWorkspace } from './components/DailyWorkspace';
import { Roadmap730 } from './components/Roadmap730';
import { HomeLandingPage } from './components/HomeLandingPage';
import { StudentProfileModal } from './components/StudentProfileModal';
import { StudentMailboxModal } from './components/StudentMailboxModal';
import { startStudentPresenceHeartbeat } from './services/podcastAndPresenceService';
import { flushQueuedLocalTickets } from './services/ticketService';
import { subscribeTopicOverrides, TopicOverride } from './services/topicOverrideService';
import { AppView, Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { countBookmarks, subscribeBookmarks } from './utils/bookmarksStore';
import { computeProfileCompletionPercent } from './utils/cadreProfile';
import {
  completeOpenRouterOAuthCallbackIfPresent,
  ConnectAIReason,
  subscribeConnectAIModalTrigger,
} from './services/aiConnectionService';
import { LevelTransitionModal } from './components/LevelTransitionModal';
import { readJustClearedCelebration } from './utils/levelGreetings';
import type { SupportTicketPrefill } from './components/SupportAiChatbot';
import {
  clearPersistedModalState,
  loadActiveRouteState,
  saveActiveRouteState,
} from './utils/sessionResumeStore';
import { getSpecialRole } from './utils/specialMode';
import {
  DEFAULT_SPECIAL_CORNER_CONTENT,
  SpecialCornerContent,
  subscribeSpecialCornerContent,
} from './services/specialCornerService';
import {
  SpecialAtmosphere,
  triggerSpecialHeartBurst,
} from './components/SpecialAtmosphere';
import { PartnerHeartbeatLoader } from './components/PartnerHeartbeatLoader';
import { isCouplePortalPath } from './couple/coupleAuth';
import {
  SpecialPartnerProvider,
  useSpecialPartnerMode,
} from './hooks/useSpecialPartnerMode';
import { getPartnerLoadingLabel } from './utils/specialMode';
import {
  clearSpecialWelcomeSessionFlag,
  hasShownSpecialWelcomeInSession,
  markSpecialWelcomeShownInSession,
} from './components/SpecialWelcomeSurpriseModal';
import { clearSpecialGiftSessionFlag } from './utils/specialGiftCatalog';

const VisualMapsStudio = lazy(() =>
  import('./components/VisualMapsStudio').then((m) => ({ default: m.VisualMapsStudio })),
);
const LibraryVault = lazy(() =>
  import('./components/LibraryVault').then((m) => ({ default: m.LibraryVault })),
);
const ResearchPapersHub = lazy(() =>
  import('./components/ResearchPapersHub').then((m) => ({ default: m.ResearchPapersHub })),
);
const InterviewBoardSimulator = lazy(() =>
  import('./components/InterviewBoardSimulator').then((m) => ({ default: m.InterviewBoardSimulator })),
);
const StudentMarksCardModal = lazy(() =>
  import('./components/StudentMarksCardModal').then((m) => ({ default: m.StudentMarksCardModal })),
);
const CertificateModal = lazy(() =>
  import('./components/CertificateModal').then((m) => ({ default: m.CertificateModal })),
);
const AdminControlModal = lazy(() =>
  import('./components/AdminControlModal').then((m) => ({ default: m.AdminControlModal })),
);
const CurrentAffairsDigestModal = lazy(() =>
  import('./components/CurrentAffairsDigestModal').then((m) => ({
    default: m.CurrentAffairsDigestModal,
  })),
);
const SavedRevisionModal = lazy(() =>
  import('./components/SavedRevisionModal').then((m) => ({
    default: m.SavedRevisionModal,
  })),
);
const FullMockExamModal = lazy(() =>
  import('./components/FullMockExamModal').then((m) => ({
    default: m.FullMockExamModal,
  })),
);
const MainsPadView = lazy(() =>
  import('./components/MainsPadView').then((m) => ({
    default: m.MainsPadView,
  })),
);
const CaseFilesView = lazy(() =>
  import('./components/CaseFilesView').then((m) => ({
    default: m.CaseFilesView,
  })),
);
const ReferEarnView = lazy(() =>
  import('./components/MoreViews').then((m) => ({
    default: m.ReferEarnView,
  })),
);
const HelpSupportView = lazy(() =>
  import('./components/MoreViews').then((m) => ({
    default: m.HelpSupportView,
  })),
);
const AboutUsView = lazy(() =>
  import('./components/MoreViews').then((m) => ({
    default: m.AboutUsView,
  })),
);
const PrivacyPolicyView = lazy(() =>
  import('./components/MoreViews').then((m) => ({
    default: m.PrivacyPolicyView,
  })),
);
const ProgressAnalyticsView = lazy(() =>
  import('./components/ProgressAnalyticsView').then((m) => ({
    default: m.ProgressAnalyticsView,
  })),
);
const ConnectAIModal = lazy(() =>
  import('./components/ConnectAIModal').then((m) => ({
    default: m.ConnectAIModal,
  })),
);
const SpecialSurpriseDrawer = lazy(() =>
  import('./components/SpecialSurpriseDrawer').then((m) => ({
    default: m.SpecialSurpriseDrawer,
  })),
);
const SpecialLoveLetterModal = lazy(() =>
  import('./components/SpecialLoveLetterModal').then((m) => ({
    default: m.SpecialLoveLetterModal,
  })),
);
const SpecialQuizCelebrationModal = lazy(() =>
  import('./components/SpecialQuizCelebrationModal').then((m) => ({
    default: m.SpecialQuizCelebrationModal,
  })),
);
const AdminSurpriseStudio = lazy(() =>
  import('./components/AdminSurpriseStudio').then((m) => ({
    default: m.AdminSurpriseStudio,
  })),
);
const SpecialWelcomeSurpriseModal = lazy(() =>
  import('./components/SpecialWelcomeSurpriseModal').then((m) => ({
    default: m.SpecialWelcomeSurpriseModal,
  })),
);

function BrandedCrestSpinner({ size = 'lg' }: { size?: 'md' | 'lg' }) {
  const ringClass = size === 'lg' ? 'h-20 w-20 sm:h-22 sm:w-22' : 'h-14 w-14';
  const imgClass =
    size === 'lg'
      ? 'h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-white object-cover p-0.5 shadow-md'
      : 'h-10 w-10 rounded-full bg-white object-cover p-0.5 shadow-xs';

  return (
    <div className="relative flex items-center justify-center">
      <div
        aria-hidden="true"
        className={`${ringClass} animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600 dark:border-slate-800 dark:border-t-indigo-400`}
      />
      <img
        src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
        alt="BharatIAS OpenDesk"
        className={`absolute ${imgClass}`}
        onError={(event) => {
          event.currentTarget.style.display = 'none';
        }}
      />
    </div>
  );
}

function ModuleLoadingFallback({
  label,
  darkMode,
  modal = false,
}: {
  label: string;
  darkMode: boolean;
  modal?: boolean;
}) {
  const partnerActive = useSpecialPartnerMode();
  const displayLabel = partnerActive ? getPartnerLoadingLabel(label) : label;

  const progressTrack = (
    <div className="h-1 w-32 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
      <div className="splash-shimmer-bar h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-indigo-600" />
    </div>
  );

  if (modal) {
    return (
      <div
        className={`anim-backdrop-in fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs ${
          darkMode ? 'dark' : ''
        }`}
      >
        <div
          className={`anim-modal-in flex w-full max-w-xs flex-col items-center gap-3 rounded-2xl border px-6 py-5 text-center shadow-2xl ${
            partnerActive
              ? 'border-rose-200/75 bg-white/95 dark:border-rose-500/25 dark:bg-slate-950/95'
              : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
          }`}
        >
          {partnerActive ? (
            <PartnerHeartbeatLoader size="md" label={displayLabel} />
          ) : (
            <>
              <BrandedCrestSpinner size="md" />
              {progressTrack}
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {displayLabel}
              </span>
            </>
          )}
        </div>
      </div>
    );
  }
  return (
    <div
      className={`anim-page-enter flex min-h-[280px] flex-col items-center justify-center gap-3.5 rounded-2xl border p-8 shadow-xs ${
        partnerActive
          ? darkMode
            ? 'border-rose-500/20 bg-zinc-950/85 text-zinc-100'
            : 'border-rose-200/70 bg-white/90 text-slate-900'
          : darkMode
            ? 'border-slate-800 bg-slate-900 text-slate-200'
            : 'border-slate-200/80 bg-white text-slate-900'
      }`}
    >
      {partnerActive ? (
        <PartnerHeartbeatLoader size="md" label={displayLabel} />
      ) : (
        <>
          <BrandedCrestSpinner size="md" />
          {progressTrack}
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {displayLabel}
          </p>
        </>
      )}
    </div>
  );
}

export function App() {
  const {
    state,
    studentProfile,
    authLoading,
    authError,
    authErrorSource,
    cloudSyncing,
    isFirebaseConfigured,
    handleGoogleSignIn,
    dismissAuthError,
    isSigningIn,
    handleSignOut,
    updateCadreProfile,
    updateDailyStudyHours,
    setCurrentDay,
    selectMasterLevel,
    proceedToNextLevel,
    proceedToNextMasterLevel,
    recordMasterAttempt,
    toggleSlotCheck,
    recordSubjectCompletionTimestamp,
    updateMicroNote,
    updateMainsAnswer,
    toggleBookChapter,
    recordQuizAttempt,
    recordWeeklyMockAttempt,
    addStudyMinutes,
    toggleDarkMode,
    importBackupJson,
    resetProgress,
  } = useAppUserState();

  const [activeView, setActiveView] = useState<AppView>(() => {
    if (typeof window === 'undefined') return 'daily';
    const param = new URLSearchParams(window.location.search).get('view');
    if (
      param === 'daily' ||
      param === 'maps' ||
      param === 'library' ||
      param === 'research' ||
      param === 'progress' ||
      param === 'roadmap' ||
      param === 'interview' ||
      param === 'mains' ||
      param === 'cases' ||
      param === 'refer' ||
      param === 'support' ||
      param === 'about' ||
      param === 'privacy'
    ) {
      return param;
    }
    return 'daily';
  });
  const [isExamOpen, setIsExamOpen] = useState(false);
  const [showMarksCard, setShowMarksCard] = useState(false);
  const [showCertificates, setShowCertificates] = useState(false);
  const [showLiveNews, setShowLiveNews] = useState(false);
  const [liveNewsFocusId, setLiveNewsFocusId] = useState<string | null>(null);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [showFullMock, setShowFullMock] = useState(false);
  const [savedBookmarksCount, setSavedBookmarksCount] = useState(0);
  const [showProfile, setShowProfile] = useState(false);
  const [showConnectAi, setShowConnectAi] = useState(false);
  const [connectAiTrigger, setConnectAiTrigger] = useState<{
    reason: ConnectAIReason;
    sourceModule?: string;
  }>({ reason: 'manual' });
  const [oauthFeedback, setOauthFeedback] = useState<{
    status: 'connected' | 'error';
    message: string;
  } | null>(null);
  const [showStudentMailbox, setShowStudentMailbox] = useState(false);
  const [mailboxInitialTab, setMailboxInitialTab] = useState<'submit' | 'my_tickets'>('submit');
  const [mailboxPrefill, setMailboxPrefill] = useState<SupportTicketPrefill | null>(null);
  const [showAdminDesk, setShowAdminDesk] = useState(false);
  const [adminTopicSelection, setAdminTopicSelection] = useState<{
    levelId: string;
    topicId: string;
    topicTitle: string;
  } | null>(null);
  const [topicOverrides, setTopicOverrides] = useState<Record<string, TopicOverride>>({});
  const [isSchoolFoundationMode, setIsSchoolFoundationMode] = useState<boolean>(false);
  const [levelTransition, setLevelTransition] = useState<{
    completedLevel: number;
    nextLevel: number;
    scorePercent: number;
    streakCount: number;
    nextLevelTheme?: string;
    masterLevel?: number;
  } | null>(null);
  const [previewSpecialAsPartner, setPreviewSpecialAsPartner] = useState(false);
  const [specialContent, setSpecialContent] = useState<SpecialCornerContent>(
    DEFAULT_SPECIAL_CORNER_CONTENT,
  );
  const [showSpecialSurprise, setShowSpecialSurprise] = useState(false);
  const [showSpecialLetter, setShowSpecialLetter] = useState(false);
  const [showAdminSurpriseStudio, setShowAdminSurpriseStudio] = useState(false);
  const [showSpecialWelcome, setShowSpecialWelcome] = useState(false);
  const [specialQuizCelebration, setSpecialQuizCelebration] = useState<{
    levelLabel: string;
    scorePercent: number;
  } | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !studentProfile || !auth?.currentUser || auth.currentUser.uid !== studentProfile.uid) {
      return;
    }
    return subscribeTopicOverrides(
      setTopicOverrides,
      (error) => console.warn('[BharatIAS topic overrides] Live subscription failed.', error),
    );
  }, [isFirebaseConfigured, studentProfile?.uid]);

  useEffect(() => {
    if (!isFirebaseConfigured || !studentProfile?.uid || !auth?.currentUser || auth.currentUser.uid !== studentProfile.uid) return;
    void flushQueuedLocalTickets().catch(() => {});
    const onOnline = () => {
      void flushQueuedLocalTickets().catch(() => {});
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [isFirebaseConfigured, studentProfile?.uid]);
  useEffect(() => {
    if (!studentProfile?.uid) return;
    const key = `bharatias_school_foundation_mode_v1_${studentProfile.uid}`;
    try {
      localStorage.setItem(key, String(isSchoolFoundationMode));
    } catch {
      // The preference remains usable for this session if storage is unavailable.
    }
  }, [isSchoolFoundationMode, studentProfile?.uid]);
  const [mapLaunchTarget, setMapLaunchTarget] = useState<{
    layer?: MapLayerId;
    prompt?: string;
    nonce: number;
  }>({ nonce: 0 });
  const [highlightedPaperId, setHighlightedPaperId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void completeOpenRouterOAuthCallbackIfPresent().then((result) => {
      if (!active || result.status === 'none' || !result.message) return;
      setOauthFeedback({ status: result.status, message: result.message });
      setConnectAiTrigger({ reason: 'manual' });
      setShowConnectAi(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const configuredAdminEmail = (
    import.meta.env.VITE_ADMIN_EMAIL || 'sohelpersonal319@gmail.com'
  )
    .trim()
    .toLowerCase();
  const signedInCandidateEmail = (
    auth?.currentUser?.email ||
    studentProfile?.email ||
    ''
  )
    .trim()
    .toLowerCase();
  const isVerifiedSignedInEmail = auth?.currentUser
    ? auth.currentUser.emailVerified !== false
    : true;
  const isFounderAdmin = Boolean(
    configuredAdminEmail &&
      signedInCandidateEmail === configuredAdminEmail &&
      isVerifiedSignedInEmail,
  );
  const specialRole = isVerifiedSignedInEmail
    ? getSpecialRole(signedInCandidateEmail)
    : 'none';
  const isStrictPartnerAccount = specialRole === 'partner';
  const specialAdminActive = specialRole === 'admin';
  const specialPartnerActive =
    specialRole === 'partner' || (specialAdminActive && previewSpecialAsPartner);

  useEffect(() => {
    const key = studentProfile?.uid
      ? `bharatias_school_foundation_mode_v1_${studentProfile.uid}`
      : 'bharatias_school_foundation_mode_v1';
    try {
      const stored = localStorage.getItem(key);
      setIsSchoolFoundationMode(
        stored === null ? isStrictPartnerAccount : stored === 'true',
      );
    } catch {
      setIsSchoolFoundationMode(isStrictPartnerAccount);
    }
  }, [studentProfile?.uid, isStrictPartnerAccount]);

  useEffect(() => {
    if (isStrictPartnerAccount) {
      setShowConnectAi(false);
    }
  }, [isStrictPartnerAccount]);

  useEffect(() => {
    return subscribeConnectAIModalTrigger((detail) => {
      if (isStrictPartnerAccount) return;
      setConnectAiTrigger({
        reason: detail.reason,
        sourceModule: detail.sourceModule,
      });
      setShowConnectAi(true);
      appHistory.openModal('connect_ai');
    });
  }, [isStrictPartnerAccount]);

  const activeTopModal = showAdminDesk
    ? 'admin'
    : showStudentMailbox
      ? 'mailbox'
      : showConnectAi
        ? 'connect_ai'
        : showProfile
          ? 'profile'
          : showFullMock
            ? 'full_mock'
            : showSavedModal
              ? 'saved'
              : showLiveNews
                ? 'live_news'
                : showCertificates
                  ? 'certificates'
                  : showMarksCard
                    ? 'marks_card'
                    : null;

  const appHistory = useAppHistory({
    view: activeView,
    modal: activeTopModal,
    rootView: 'daily',
    onRestoreState: (snapshot) => {
      const validViews: AppView[] = [
        'daily',
        'maps',
        'library',
        'research',
        'progress',
        'roadmap',
        'interview',
        'mains',
        'cases',
        'refer',
        'support',
        'about',
        'privacy',
      ];
      const nextView = validViews.includes(snapshot.view as AppView)
        ? (snapshot.view as AppView)
        : 'daily';
      setActiveView(nextView);

      setShowMarksCard(snapshot.modal === 'marks_card');
      setShowCertificates(snapshot.modal === 'certificates');
      setShowLiveNews(snapshot.modal === 'live_news');
      if (snapshot.modal !== 'live_news') setLiveNewsFocusId(null);
      setShowSavedModal(snapshot.modal === 'saved');
      setShowFullMock(snapshot.modal === 'full_mock');
      setShowProfile(snapshot.modal === 'profile');
      setShowConnectAi(!isStrictPartnerAccount && snapshot.modal === 'connect_ai');
      setShowStudentMailbox(snapshot.modal === 'mailbox');
      setShowAdminDesk(snapshot.modal === 'admin');
      if (snapshot.modal !== 'admin') setAdminTopicSelection(null);
    },
  });

  const restoredRouteUidRef = useRef<string | null>(null);

  useEffect(() => {
    if (!studentProfile?.uid || specialRole === 'none') {
      setShowSpecialSurprise(false);
      setShowSpecialLetter(false);
      setShowAdminSurpriseStudio(false);
      setShowSpecialWelcome(false);
      setSpecialQuizCelebration(null);
      setPreviewSpecialAsPartner(false);
      return;
    }
    return subscribeSpecialCornerContent(setSpecialContent);
  }, [studentProfile?.uid, specialRole]);

  // Restore exact active view, open modal, and active level after auth resolves (unless explicit ?view= URL override)
  useEffect(() => {
    const uid = studentProfile?.uid;
    if (authLoading || !uid) return;
    if (restoredRouteUidRef.current === uid) return;
    restoredRouteUidRef.current = uid;

    const urlViewParam =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('view')
        : null;
    if (urlViewParam) return;

    const saved = loadActiveRouteState(uid);
    if (!saved) return;

    const validViews: AppView[] = [
      'daily',
      'maps',
      'library',
      'research',
      'progress',
      'roadmap',
      'interview',
      'mains',
      'cases',
      'refer',
      'support',
      'about',
      'privacy',
    ];
    if (validViews.includes(saved.view as AppView)) {
      setActiveView(saved.view as AppView);
    }
    if (typeof saved.activeMasterLevel === 'number') {
      selectMasterLevel(saved.activeMasterLevel, isFounderAdmin);
    } else if (typeof saved.currentDay === 'number' && saved.currentDay >= 1) {
      setCurrentDay(saved.currentDay, isFounderAdmin);
    }

    if (saved.modal) {
      const targetModal = saved.modal === 'admin' && !isFounderAdmin ? null : saved.modal;
      setShowMarksCard(targetModal === 'marks_card');
      setShowCertificates(targetModal === 'certificates');
      setShowLiveNews(targetModal === 'live_news');
      setShowSavedModal(targetModal === 'saved');
      setShowFullMock(targetModal === 'full_mock');
      setShowProfile(targetModal === 'profile');
      setShowConnectAi(!isStrictPartnerAccount && targetModal === 'connect_ai');
      setShowStudentMailbox(targetModal === 'mailbox');
      setShowAdminDesk(targetModal === 'admin' && isFounderAdmin);
      if (targetModal) {
        window.setTimeout(() => appHistory.openModal(targetModal), 0);
      }
    }
  }, [authLoading, studentProfile?.uid, isFounderAdmin, selectMasterLevel, setCurrentDay]);

  // Continuously persist active route, modal, and level cleanly once restored
  useEffect(() => {
    const uid = studentProfile?.uid;
    if (authLoading || !uid || restoredRouteUidRef.current !== uid) return;
    saveActiveRouteState(uid, {
      view: activeView,
      modal: activeTopModal,
      currentDay: state.currentDay,
      activeMasterLevel: state.activeMasterLevel ?? null,
    });
  }, [
    authLoading,
    studentProfile?.uid,
    activeView,
    activeTopModal,
    state.currentDay,
    state.activeMasterLevel,
  ]);

  useEffect(() => {
    if (!studentProfile?.uid || !auth?.currentUser || auth.currentUser.uid !== studentProfile.uid) return;
    return startStudentPresenceHeartbeat({
      uid: studentProfile.uid,
      displayName: studentProfile.displayName,
      email: studentProfile.email,
      rollId: studentProfile.aspirantRollId,
      currentDay: state.activeMasterLevel ? 730 + state.activeMasterLevel : state.currentDay,
      rankTier: state.activeMasterLevel
        ? MASTER_RANK_META.shortLabel
        : getRankForLevel(state.unlockedUpToDay).shortLabel,
    });
  }, [
    studentProfile?.uid,
    studentProfile?.displayName,
    studentProfile?.email,
    studentProfile?.aspirantRollId,
    state.activeMasterLevel,
    state.currentDay,
    state.unlockedUpToDay,
  ]);

  useEffect(() => {
    if (!studentProfile?.uid) return;
    const scope = studentProfile.uid || studentProfile.aspirantRollId;
    setSavedBookmarksCount(countBookmarks(scope));
    return subscribeBookmarks(() => setSavedBookmarksCount(countBookmarks(scope)));
  }, [studentProfile?.uid, studentProfile?.aspirantRollId]);

  const cadreCompletionPercent = studentProfile
    ? computeProfileCompletionPercent(studentProfile.cadre, studentProfile.displayName)
    : 100;
  const isProfileIncomplete = Boolean(
    studentProfile &&
      !authLoading &&
      !cloudSyncing &&
      !isStrictPartnerAccount &&
      cadreCompletionPercent < 100,
  );

  useEffect(() => {
    if (isProfileIncomplete && !isStrictPartnerAccount) {
      setShowProfile(true);
    }
  }, [isProfileIncomplete, isStrictPartnerAccount]);

  useEffect(() => {
    const uid = studentProfile?.uid;
    if (authLoading || !uid || !isStrictPartnerAccount || isProfileIncomplete) {
      return;
    }
    if (!hasShownSpecialWelcomeInSession(uid)) {
      markSpecialWelcomeShownInSession(uid);
      setShowSpecialWelcome(true);
    }
  }, [authLoading, studentProfile?.uid, isStrictPartnerAccount, isProfileIncomplete]);

  useEffect(() => {
    if (authLoading) return;
    try {
      if (studentProfile && isStrictPartnerAccount) {
        window.localStorage.setItem('bharatias_partner_boot_hint_v1', '1');
      } else {
        window.localStorage.removeItem('bharatias_partner_boot_hint_v1');
      }
    } catch {
    }
  }, [authLoading, studentProfile, isStrictPartnerAccount]);

  const partnerBootHint = (() => {
    if (isCouplePortalPath()) return true;
    try {
      return window.localStorage.getItem('bharatias_partner_boot_hint_v1') === '1';
    } catch {
      return false;
    }
  })();

  const darkMode = state.darkMode;

  if (authLoading && !studentProfile) {
    if (partnerBootHint) {
      return (
        <div
          role="status"
          aria-live="polite"
          className={`relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 ${
            darkMode
              ? 'dark bg-[#09090b] text-rose-100'
              : 'bg-gradient-to-b from-[#fff5f8] via-[#fffafc] to-white text-slate-900'
          }`}
        >
          <PartnerHeartbeatLoader size="lg" label="Opening Mrs Naziya's Study Desk…" />
        </div>
      );
    }

    return (
      <div
        role="status"
        aria-live="polite"
        className={`relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 ${
          darkMode
            ? 'dark bg-slate-950 text-slate-100'
            : 'bg-slate-50 text-slate-900'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-72 w-72 rounded-full bg-indigo-500/5 blur-3xl dark:bg-indigo-500/10"
        />

        <div className="relative z-10 flex flex-col items-center text-center">
          <BrandedCrestSpinner size="lg" />

          <div className="mt-5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              BharatIAS
            </h1>
            <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-indigo-600 dark:text-indigo-400">
              OPENDESK
            </p>
          </div>

          <div className="mt-5 h-1 w-44 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
            <div className="splash-shimmer-bar h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-indigo-600" />
          </div>

          <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
            Verifying your study session...
          </p>
        </div>

        <p className="absolute bottom-6 text-center text-[10px] uppercase tracking-wider text-slate-400/80">
          M.R.S. — MINDS REIMAGINING SOCIETY
        </p>
      </div>
    );
  }

  // 2. Mandatory Public Home Page -> Google Login Gate
  if (!studentProfile) {
    return (
      <div key="home-landing" className="anim-page-enter">
        <HomeLandingPage
          onGoogleLogin={handleGoogleSignIn}
          authLoading={authLoading}
          authError={authError}
          authErrorSource={authErrorSource}
          isSigningIn={isSigningIn}
          onDismissAuthError={dismissAuthError}
          isFirebaseConfigured={isFirebaseConfigured}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />
      </div>
    );
  }

  // 3. Authenticated Preparation Workspace
  const dayData = getDayCurriculum(state.currentDay);
  const completedLevelsCount = Object.entries(state.dayProgress).filter(
    ([dayKey, progress]) =>
      Number(dayKey) >= 1 && Number(dayKey) <= 730 && Boolean(progress?.completed),
  ).length;
  const completedMasterLevelsCount = [1, 2, 3, 4, 5].filter((m) =>
    Boolean(state.masterProgress[m]?.completed),
  ).length;
  const graduationUnlocked = Boolean(
    completedLevelsCount >= 730 && completedMasterLevelsCount >= 5,
  );
  const currentRank = state.activeMasterLevel
    ? MASTER_RANK_META
    : getRankForLevel(state.currentDay);

  const navigateToView = (view: AppView) => {
    setActiveView(view);
    appHistory.pushView(view);
  };

  const handleOpenMapLayer = (layer: MapLayerId, taskPrompt: string) => {
    setMapLaunchTarget((prev) => ({ layer, prompt: taskPrompt, nonce: prev.nonce + 1 }));
    setActiveView('maps');
    appHistory.pushView('maps', layer);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenResearchPaper = (paperId: string) => {
    setHighlightedPaperId(paperId);
    setActiveView('research');
    appHistory.pushView('research');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const levelBreadcrumb =
    activeView === 'daily'
      ? state.activeMasterLevel
        ? `Master ${state.activeMasterLevel} / 5`
        : specialPartnerActive
          ? `Day ${state.currentDay} of 730 · For Mrs Naziya`
          : `Level ${String(state.currentDay).padStart(3, '0')} / 730`
      : specialPartnerActive
        ? `${currentRank.shortLabel} · Mrs Naziya 💋`
        : `${currentRank.shortLabel} Workspace`;

  return (
    <SpecialPartnerProvider active={specialPartnerActive}>
    <AppHistoryProvider controller={appHistory}>
    <div
      className={`flex min-h-screen overflow-x-clip transition-colors ${
        specialPartnerActive ? 'partner-theme ' : ''
      }${
        specialPartnerActive
          ? darkMode
            ? 'dark bg-[#09090b] text-zinc-100'
            : 'bg-gradient-to-b from-[#fff5f8] via-[#fffafc] to-[#f8fbff] text-[#0F172A]'
          : darkMode
            ? 'dark bg-slate-950 text-slate-100'
            : 'bg-[#F8FAFC] text-[#0F172A]'
      }`}
    >
      {!isExamOpen && (
        <Sidebar
          activeView={activeView}
          admin={isFounderAdmin}
          onNavigate={navigateToView}
          onOpenFullMock={() => {
            setShowFullMock(true);
            appHistory.openModal('full_mock');
          }}
          onOpenLiveNews={() => {
            setLiveNewsFocusId(null);
            setShowLiveNews(true);
            appHistory.openModal('live_news');
          }}
          onOpenConnectAi={
            isStrictPartnerAccount
              ? undefined
              : () => {
                  setShowConnectAi(true);
                  appHistory.openModal('connect_ai');
                }
          }
          onOpenAdmin={() => {
            setShowAdminDesk(true);
            appHistory.openModal('admin');
          }}
          specialPartnerActive={specialPartnerActive}
          specialAdminActive={specialAdminActive}
          onOpenSpecialSurprise={() => setShowSpecialSurprise(true)}
          onOpenSpecialStudio={() => setShowAdminSurpriseStudio(true)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
      {!isExamOpen && (
        <Navbar
          activeView={activeView}
          breadcrumbLabel={levelBreadcrumb}
          studentProfile={studentProfile}
          rankLabel={currentRank.shortLabel}
          levelLabel={state.activeMasterLevel ? `M${state.activeMasterLevel}` : `LVL ${state.unlockedUpToDay}`}
          admin={isFounderAdmin}
          cloudSyncing={cloudSyncing}
          darkMode={darkMode}
          onNavigate={navigateToView}
          onOpenAdmin={() => {
            setShowAdminDesk(true);
            appHistory.openModal('admin');
          }}
          onOpenMarksCard={() => {
            setShowMarksCard(true);
            appHistory.openModal('marks_card');
          }}
          onOpenCertificates={() => {
            setShowCertificates(true);
            appHistory.openModal('certificates');
          }}
          onOpenLiveNews={() => {
            setLiveNewsFocusId(null);
            setShowLiveNews(true);
            appHistory.openModal('live_news');
          }}
          onOpenSaved={() => {
            setShowSavedModal(true);
            appHistory.openModal('saved');
          }}
          savedBookmarksCount={savedBookmarksCount}
          onOpenFullMock={() => {
            setShowFullMock(true);
            appHistory.openModal('full_mock');
          }}
          onOpenConnectAi={
            isStrictPartnerAccount
              ? undefined
              : () => {
                  setShowConnectAi(true);
                  appHistory.openModal('connect_ai');
                }
          }
          onOpenProfile={() => {
            setShowProfile(true);
            appHistory.openModal('profile');
          }}
          onReportIssue={() => {
            setShowStudentMailbox(true);
            appHistory.openModal('mailbox');
          }}
          onSignOut={() => {
            clearSpecialWelcomeSessionFlag(studentProfile.uid);
            clearSpecialGiftSessionFlag(studentProfile.uid);
            setShowSpecialWelcome(false);
            clearPersistedModalState(studentProfile.uid);
            restoredRouteUidRef.current = null;
            void handleSignOut();
          }}
          onToggleTheme={toggleDarkMode}
          specialPartnerActive={specialPartnerActive}
          specialAdminActive={specialAdminActive}
          onOpenSpecialSurprise={() => setShowSpecialSurprise(true)}
          onTriggerSpecialSecretLetter={() => setShowSpecialLetter(true)}
          onOpenSpecialStudio={() => setShowAdminSurpriseStudio(true)}
        />
      )}

      {/* Standardized Desktop/Tablet/Mobile Main Content Container */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-3 sm:px-6 sm:py-6 lg:px-8">
        {authError && (
          <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
            {authError}
          </div>
        )}

        <div
          key={
            activeView === 'daily'
              ? `daily-${state.activeMasterLevel ? `m${state.activeMasterLevel}` : state.currentDay}`
              : activeView
          }
          className={specialPartnerActive ? 'special-section-enter relative' : 'animate-page-enter'}
        >
        {specialPartnerActive && (
          <div
            aria-hidden="true"
            className="pointer-events-none relative mb-1.5 h-0.5 w-full overflow-hidden rounded-full"
          >
            <span className="special-section-shimmer block h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#ff7eb3]/75 to-transparent" />
          </div>
        )}
        {activeView === 'daily' && (
          <DailyWorkspace
            dayData={dayData}
            userState={state}
            isAdmin={isFounderAdmin}
            aspirantRollId={studentProfile.aspirantRollId}
            studentName={studentProfile.displayName}
            studentPhotoUrl={studentProfile.photoURL}
            uid={studentProfile.uid}
            onSelectDay={(day) => setCurrentDay(day, isFounderAdmin)}
            onSelectMasterLevel={(m) => {
              selectMasterLevel(m, isFounderAdmin);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onEditTopicOverride={(selection) => {
              setAdminTopicSelection(selection);
              setShowAdminDesk(true);
              appHistory.openModal('admin');
            }}
            onProceedToNextLevel={(nextLevel) => {
              const cleared = readJustClearedCelebration();
              const prevDay = state.activeMasterLevel ? 730 + state.activeMasterLevel : state.currentDay;
              const nextTheme =
                nextLevel <= 730
                  ? getDayCurriculum(Math.max(1, nextLevel)).topicTitle
                  : 'Apex Full-Syllabus Simulation';
              proceedToNextLevel(nextLevel);
              setLevelTransition({
                completedLevel: cleared?.justClearedLevel ?? prevDay,
                nextLevel,
                scorePercent: cleared?.scorePercent ?? 65,
                streakCount: cleared?.streakCount ?? state.studyStreakDays,
                nextLevelTheme: nextTheme,
                masterLevel: cleared?.masterLevel,
              });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onProceedToNextMasterLevel={(nextMaster) => {
              const cleared = readJustClearedCelebration();
              const currentMaster = state.activeMasterLevel ?? Math.max(1, nextMaster - 1);
              proceedToNextMasterLevel(nextMaster);
              setLevelTransition({
                completedLevel: cleared?.justClearedLevel ?? 730 + currentMaster,
                nextLevel: 730 + nextMaster,
                scorePercent: cleared?.scorePercent ?? 65,
                streakCount: cleared?.streakCount ?? state.studyStreakDays,
                nextLevelTheme: `Complexity ${nextMaster} Simulation`,
                masterLevel: currentMaster,
              });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onMasterEvaluated={(masterLevel, scorePercent, passed, terminatedByMalpractice, exactPercent) => {
              recordMasterAttempt(
                masterLevel,
                scorePercent,
                passed,
                terminatedByMalpractice,
                exactPercent,
              );
              if (passed && specialPartnerActive) {
                triggerSpecialHeartBurst({ kind: 'quiz' });
                setSpecialQuizCelebration({
                  levelLabel: `Master ${masterLevel}`,
                  scorePercent,
                });
              }
            }}
            onToggleSlot={toggleSlotCheck}
            onSubjectRevisionSynced={recordSubjectCompletionTimestamp}
            onUpdateMicroNote={updateMicroNote}
            onUpdateMainsAnswer={updateMainsAnswer}
            onQuizEvaluated={(scorePercent, passed, nextUnlockedDay, weakConcepts, details) => {
              recordQuizAttempt(
                dayData.day,
                scorePercent,
                passed,
                nextUnlockedDay,
                weakConcepts,
                details
              );
              if (passed && specialPartnerActive) {
                triggerSpecialHeartBurst({ kind: 'quiz' });
                setSpecialQuizCelebration({
                  levelLabel: `Level ${dayData.day}`,
                  scorePercent,
                });
              }
            }}
            onMegaTestSubmitted={recordWeeklyMockAttempt}
            onAddStudyMinutes={addStudyMinutes}
            onOpenMapLayer={handleOpenMapLayer}
            onOpenResearchPaper={handleOpenResearchPaper}
            onOpenCertificates={() => {
              setShowCertificates(true);
              appHistory.openModal('certificates');
            }}
            onExamOpenChange={setIsExamOpen}
            isSchoolFoundationMode={isSchoolFoundationMode}
            academicStage={studentProfile.cadre.academicStage}
            specialPartnerActive={specialPartnerActive}
            onOpenSpecialSurprise={() => setShowSpecialSurprise(true)}
          />
        )}

        {activeView === 'maps' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Visual Maps Studio…" darkMode={darkMode} />}>
            <VisualMapsStudio
              key={`${mapLaunchTarget.layer ?? 'default'}-${mapLaunchTarget.nonce}`}
              initialLayer={mapLaunchTarget.layer}
              activeTaskPrompt={mapLaunchTarget.prompt}
              darkMode={darkMode}
            />
          </Suspense>
        )}

        {activeView === 'library' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Open Library Vault…" darkMode={darkMode} />}>
            <LibraryVault
              bookChecklist={state.bookChecklist}
              onToggleChapter={toggleBookChapter}
              darkMode={darkMode}
              topicOverrides={topicOverrides}
            />
          </Suspense>
        )}

        {activeView === 'research' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Policy & Research Hub…" darkMode={darkMode} />}>
            <ResearchPapersHub highlightedPaperId={highlightedPaperId} darkMode={darkMode} />
          </Suspense>
        )}

        {activeView === 'roadmap' && (
          <Roadmap730
            userState={state}
            uid={studentProfile.uid}
            studentName={studentProfile.displayName}
            rollId={studentProfile.aspirantRollId}
            dailyTargetHours={studentProfile.cadre.dailyTargetHours}
            isAdmin={isFounderAdmin}
            onSelectDay={(day) => {
              selectMasterLevel(null, isFounderAdmin);
              setCurrentDay(day, isFounderAdmin);
              setActiveView('daily');
              appHistory.pushView('daily');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectMasterLevel={(masterLevel) => {
              selectMasterLevel(masterLevel, isFounderAdmin);
              setActiveView('daily');
              appHistory.pushView('daily');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onUpdateDailyStudyHours={updateDailyStudyHours}
            onImportBackup={importBackupJson}
            onResetProgress={resetProgress}
            onOpenMarksCard={() => {
              setShowMarksCard(true);
              appHistory.openModal('marks_card');
            }}
            isSchoolFoundationMode={isSchoolFoundationMode}
            onToggleSchoolFoundationMode={setIsSchoolFoundationMode}
          />
        )}

        {activeView === 'interview' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Interview Board Simulator…" darkMode={darkMode} />}>
            <InterviewBoardSimulator
              unlocked={graduationUnlocked}
              completedLevelsCount={completedLevelsCount}
              completedMasterLevelsCount={completedMasterLevelsCount}
              unlockedUpToDay={state.unlockedUpToDay}
              isAdmin={isFounderAdmin}
              studentProfile={studentProfile}
              onOpenProfile={() => {
                setShowProfile(true);
                appHistory.openModal('profile');
              }}
            />
          </Suspense>
        )}

        {activeView === 'mains' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Mains Pad &amp; 750 Questions Bank…" darkMode={darkMode} />}>
            <MainsPadView
              dayData={dayData}
              aspirantRollId={studentProfile.aspirantRollId}
              uid={studentProfile.uid}
              typedAnswer={state.mainsAnswers[dayData.day] ?? ''}
              onUpdateTypedAnswer={updateMainsAnswer}
              onMarkEvaluatorCompleted={() => {
                if (!state.dayProgress[dayData.day]?.slotChecks?.slot4) {
                  toggleSlotCheck(dayData.day, 'slot4');
                }
              }}
              darkMode={darkMode}
            />
          </Suspense>
        )}

        {activeView === 'cases' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Case Files (350 Mystery Cases)…" darkMode={darkMode} />}>
            <CaseFilesView
              aspirantRollId={studentProfile.aspirantRollId}
              uid={studentProfile.uid}
              darkMode={darkMode}
            />
          </Suspense>
        )}

        {activeView === 'refer' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Share BharatIAS OpenDesk…" darkMode={darkMode} />}>
            <ReferEarnView studentProfile={studentProfile} darkMode={darkMode} />
          </Suspense>
        )}

        {activeView === 'support' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Help &amp; Support Center…" darkMode={darkMode} />}>
            <HelpSupportView
              uid={studentProfile.uid}
              onOpenReportIssue={(prefill) => {
                setMailboxPrefill(prefill ?? null);
                setMailboxInitialTab('submit');
                setShowStudentMailbox(true);
                appHistory.openModal('mailbox');
              }}
              onOpenMyIssues={() => {
                setMailboxPrefill(null);
                setMailboxInitialTab('my_tickets');
                setShowStudentMailbox(true);
                appHistory.openModal('mailbox');
              }}
              darkMode={darkMode}
            />
          </Suspense>
        )}

        {activeView === 'about' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading About BharatIAS OpenDesk…" darkMode={darkMode} />}>
            <AboutUsView darkMode={darkMode} />
          </Suspense>
        )}

        {activeView === 'privacy' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Privacy Policy…" darkMode={darkMode} />}>
            <PrivacyPolicyView
              onOpenSupport={() => {
                setActiveView('support');
                appHistory.pushView('support');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenProfile={() => {
                setActiveView('progress');
                appHistory.pushView('progress');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              darkMode={darkMode}
            />
          </Suspense>
        )}

        {activeView === 'progress' && (
          <Suspense fallback={<ModuleLoadingFallback label="Loading Progress &amp; Analytics…" darkMode={darkMode} />}>
            <ProgressAnalyticsView
              uid={studentProfile.uid}
              displayName={studentProfile.displayName}
              rollId={studentProfile.aspirantRollId}
              rankName={currentRank.id === 'master' ? 'Master' : currentRank.name.replace(' Tier', '')}
              levelNumber={state.unlockedUpToDay}
              userState={state}
              darkMode={state.darkMode}
              onJumpToLevel={(day) => {
                selectMasterLevel(null, isFounderAdmin);
                setCurrentDay(day, isFounderAdmin);
                setActiveView('daily');
                appHistory.pushView('daily');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenMarksCard={() => {
                setShowMarksCard(true);
                appHistory.openModal('marks_card');
              }}
              onOpenCertificates={() => {
                setShowCertificates(true);
                appHistory.openModal('certificates');
              }}
            />
          </Suspense>
        )}
        </div>
      </main>

      {/* Executive Portal Attribution Footer (hidden during full-screen CBT exam mode) */}
      {!isExamOpen && (
        <footer
          className={`mx-auto mt-2 w-full max-w-6xl px-4 pb-[calc(4.75rem+env(safe-area-inset-bottom))] sm:px-6 md:mt-4 md:pb-8 lg:px-8 ${
            darkMode ? 'text-slate-300' : 'text-slate-700'
          }`}
        >
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex shrink-0 items-center gap-2.5">
                <img
                  src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
                  alt="BharatIAS OpenDesk"
                  className="h-10 w-10 rounded-full bg-white object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
                <span aria-hidden="true" className="h-8 w-px bg-slate-200 dark:bg-slate-700" />
                <img
                  src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
                  alt="M.R.S. — Minds Reimagining Society"
                  className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-black object-contain p-0.5 shadow-xs ring-1 ring-slate-200/80 dark:ring-slate-700"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    BharatIAS OpenDesk
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">by</span>
                  <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    M.R.S. — MINDS REIMAGINING SOCIETY
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  An Open-Access Civil Services Fellowship
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-2.5 text-left sm:shrink-0 sm:border-t-0 sm:pt-0 sm:text-right dark:border-slate-800">
              <p className="text-sm font-medium italic text-slate-700 dark:text-slate-300">
                &ldquo;{BRAND_TAGLINE}&rdquo;
              </p>
              <p className="mt-0.5 text-[11px] font-semibold tracking-widest text-indigo-600 dark:text-indigo-400">
                {BRAND_PHILOSOPHY}
              </p>
            </div>
          </div>
        </footer>
      )}

      {levelTransition && (
        <LevelTransitionModal
          open={Boolean(levelTransition)}
          completedLevel={levelTransition.completedLevel}
          nextLevel={levelTransition.nextLevel}
          scorePercent={levelTransition.scorePercent}
          streakCount={levelTransition.streakCount}
          nextLevelTheme={levelTransition.nextLevelTheme}
          masterLevel={levelTransition.masterLevel}
          darkMode={darkMode}
          onDismiss={() => setLevelTransition(null)}
        />
      )}

      {showMarksCard && (
        <Suspense fallback={<ModuleLoadingFallback label="Loading Official Marks Card…" darkMode={darkMode} modal />}>
          <StudentMarksCardModal
            userState={state}
            aspirantName={studentProfile.displayName}
            email={studentProfile.email}
            photoURL={sanitizeHttpsUrl(studentProfile.photoURL) ?? undefined}
            rollId={studentProfile.aspirantRollId}
            cadre={studentProfile.cadre}
            onClose={() => {
              setShowMarksCard(false);
              appHistory.closeModal('marks_card');
            }}
          />
        </Suspense>
      )}

      {!isStrictPartnerAccount && (showProfile || isProfileIncomplete) && (
        <StudentProfileModal
          uid={studentProfile.uid}
          displayName={studentProfile.displayName}
          email={studentProfile.email}
          rollId={studentProfile.aspirantRollId}
          photoURL={sanitizeHttpsUrl(studentProfile.photoURL) ?? ''}
          rankName={currentRank.id === 'master' ? 'Master' : currentRank.name.replace(' Tier', '')}
          levelNumber={state.unlockedUpToDay}
          userState={state}
          darkMode={state.darkMode}
          cadre={studentProfile.cadre}
          forceComplete={isProfileIncomplete}
          onSave={async (cleaned) => {
            await updateCadreProfile(cleaned);
            if (isProfileIncomplete) {
              setShowProfile(false);
              appHistory.closeModal('profile');
            }
          }}
          onClose={() => {
            setShowProfile(false);
            appHistory.closeModal('profile');
          }}
        />
      )}

      {showCertificates && (
        <Suspense fallback={<ModuleLoadingFallback label="Loading Rank Credentials…" darkMode={darkMode} modal />}>
          <CertificateModal
            open={showCertificates}
            userState={state}
            studentName={studentProfile.displayName}
            rollId={studentProfile.aspirantRollId}
            isAdmin={isFounderAdmin}
            darkMode={state.darkMode}
            onClose={() => {
              setShowCertificates(false);
              appHistory.closeModal('certificates');
            }}
          />
        </Suspense>
      )}

      {showLiveNews && (
        <Suspense fallback={<ModuleLoadingFallback label="Loading Live Current Affairs…" darkMode={darkMode} modal />}>
          <CurrentAffairsDigestModal
            open={showLiveNews}
            levelNumber={state.currentDay}
            uid={studentProfile.uid}
            aspirantRollId={studentProfile.aspirantRollId}
            highlightHeadlineId={liveNewsFocusId}
            darkMode={darkMode}
            onClose={() => {
              setShowLiveNews(false);
              setLiveNewsFocusId(null);
              appHistory.closeModal('live_news');
            }}
          />
        </Suspense>
      )}

      {showSavedModal && (
        <Suspense fallback={<ModuleLoadingFallback label="Loading Saved Revision Vault…" darkMode={darkMode} modal />}>
          <SavedRevisionModal
            open={showSavedModal}
            darkMode={darkMode}
            scope={studentProfile.uid || studentProfile.aspirantRollId || 'local'}
            onJumpToLevel={(day) => {
              setShowSavedModal(false);
              selectMasterLevel(null, isFounderAdmin);
              setCurrentDay(day, isFounderAdmin);
              setActiveView('daily');
              appHistory.pushView('daily');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenLiveNews={(headlineId) => {
              setShowSavedModal(false);
              setLiveNewsFocusId(headlineId ?? null);
              setShowLiveNews(true);
              appHistory.openModal('live_news');
            }}
            onOpenLevelDesk={() => {
              setShowSavedModal(false);
              setActiveView('daily');
              appHistory.pushView('daily');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPracticeMcqs={() => {
              setShowSavedModal(false);
              setShowFullMock(true);
              appHistory.openModal('full_mock');
            }}
            onClose={() => {
              setShowSavedModal(false);
              appHistory.closeModal('saved');
            }}
          />
        </Suspense>
      )}

      {showFullMock && (
        <Suspense fallback={<ModuleLoadingFallback label="Preparing 100Q Prelims Mock…" darkMode={darkMode} modal />}>
          <FullMockExamModal
            open={showFullMock}
            scope={studentProfile.uid || studentProfile.aspirantRollId || 'local'}
            darkMode={darkMode}
            onClose={() => {
              setShowFullMock(false);
              appHistory.closeModal('full_mock');
            }}
          />
        </Suspense>
      )}

      {isFounderAdmin && showAdminDesk && (
        <Suspense fallback={<ModuleLoadingFallback label="Loading Founder Command Suite…" darkMode={darkMode} modal />}>
          <AdminControlModal
            initialTopic={adminTopicSelection}
            updatedBy={studentProfile.email}
            darkMode={state.darkMode}
            onOpenDay={(dayNumber) => {
              selectMasterLevel(null, isFounderAdmin);
              setCurrentDay(dayNumber, isFounderAdmin);
              setActiveView('daily');
              setShowAdminDesk(false);
              appHistory.pushView('daily');
            }}
            onClose={() => {
              setShowAdminDesk(false);
              setAdminTopicSelection(null);
              appHistory.closeModal('admin');
            }}
          />
        </Suspense>
      )}

      {showStudentMailbox && (
        <StudentMailboxModal
          studentProfile={studentProfile}
          initialTab={mailboxInitialTab}
          initialCategory={mailboxPrefill?.category}
          initialSubject={mailboxPrefill?.subject}
          initialDescription={mailboxPrefill?.description}
          darkMode={darkMode}
          pageContext={`${activeView === 'daily' ? (state.activeMasterLevel ? `Master Level ${state.activeMasterLevel}` : `Level ${state.currentDay} · ${dayData.topicTitle}`) : activeView}`}
          onGoogleLogin={() => void handleGoogleSignIn('header')}
          onClose={() => {
            setShowStudentMailbox(false);
            setMailboxInitialTab('submit');
            setMailboxPrefill(null);
            appHistory.closeModal('mailbox');
          }}
        />
      )}

      {!isStrictPartnerAccount && showConnectAi && (
        <Suspense fallback={<ModuleLoadingFallback label="Loading Connect AI…" darkMode={darkMode} modal />}>
          <ConnectAIModal
            open={showConnectAi}
            darkMode={darkMode}
            reason={connectAiTrigger.reason}
            sourceModule={connectAiTrigger.sourceModule}
            oauthFeedback={oauthFeedback}
            onClose={() => {
              setShowConnectAi(false);
              setConnectAiTrigger({ reason: 'manual' });
              setOauthFeedback(null);
              appHistory.closeModal('connect_ai');
            }}
          />
        </Suspense>
      )}

      {!isExamOpen && (
        <MobileBottomNav
          activeView={activeView}
          isFullMockOpen={showFullMock}
          onNavigate={navigateToView}
          onOpenTests={() => {
            setShowFullMock(true);
            appHistory.openModal('full_mock');
          }}
        />
      )}

      <SpecialAtmosphere active={specialPartnerActive} />

      {specialPartnerActive && showSpecialSurprise && (
        <Suspense fallback={null}>
          <SpecialSurpriseDrawer
            open={showSpecialSurprise}
            uid={studentProfile.uid}
            content={specialContent}
            onClose={() => setShowSpecialSurprise(false)}
          />
        </Suspense>
      )}

      {specialPartnerActive && showSpecialLetter && (
        <Suspense fallback={null}>
          <SpecialLoveLetterModal
            open={showSpecialLetter}
            letter={specialContent.easterEggLetter}
            onClose={() => setShowSpecialLetter(false)}
          />
        </Suspense>
      )}

      {isStrictPartnerAccount && showSpecialWelcome && (
        <Suspense fallback={null}>
          <SpecialWelcomeSurpriseModal
            open={showSpecialWelcome}
            displayName="Mrs Naziya 💋"
            customNote={specialContent.dailyGreeting}
            onClose={() => setShowSpecialWelcome(false)}
          />
        </Suspense>
      )}

      {specialPartnerActive && specialQuizCelebration && (
        <Suspense fallback={null}>
          <SpecialQuizCelebrationModal
            open={Boolean(specialQuizCelebration)}
            levelLabel={specialQuizCelebration.levelLabel}
            scorePercent={specialQuizCelebration.scorePercent}
            dailyGreeting={specialContent.dailyGreeting}
            onOpenSurprises={() => setShowSpecialSurprise(true)}
            onClose={() => setSpecialQuizCelebration(null)}
          />
        </Suspense>
      )}

      {specialAdminActive && showAdminSurpriseStudio && (
        <Suspense fallback={null}>
          <AdminSurpriseStudio
            open={showAdminSurpriseStudio}
            content={specialContent}
            adminEmail={signedInCandidateEmail}
            previewAsPartner={previewSpecialAsPartner}
            onTogglePreviewAsPartner={() =>
              setPreviewSpecialAsPartner((prev) => !prev)
            }
            onClose={() => setShowAdminSurpriseStudio(false)}
          />
        </Suspense>
      )}

      </div>
    </div>
    </AppHistoryProvider>
    </SpecialPartnerProvider>
  );
}

export default App;
