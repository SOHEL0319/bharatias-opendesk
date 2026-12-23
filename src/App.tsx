import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  BRAND_PHILOSOPHY,
  BRAND_TAGLINE,
} from './config/brandConfig';
import { getDayCurriculum } from './data/curriculum730';
import { getRankForLevel, MASTER_RANK_META } from './data/rankSystem';
import { useAppUserState } from './hooks/useLocalStorageState';
import { auth } from './lib/firebase';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from './utils/security';
import { MapLayerId } from './types/curriculum';
import { DailyWorkspace } from './components/DailyWorkspace';
import { VisualMapsStudio } from './components/VisualMapsStudio';
import { LibraryVault } from './components/LibraryVault';
import { ResearchPapersHub } from './components/ResearchPapersHub';
import { Roadmap730 } from './components/Roadmap730';
import { HomeLandingPage } from './components/HomeLandingPage';
import { StudentMarksCardModal } from './components/StudentMarksCardModal';
import { CertificateModal } from './components/CertificateModal';
import { StudentProfileModal } from './components/StudentProfileModal';
import { InterviewBoardSimulator } from './components/InterviewBoardSimulator';
import { AdminControlModal } from './components/AdminControlModal';
import { StudentMailboxModal } from './components/StudentMailboxModal';
import { startStudentPresenceHeartbeat } from './services/podcastAndPresenceService';
import { flushQueuedLocalTickets } from './services/ticketService';
import { subscribeTopicOverrides, TopicOverride } from './services/topicOverrideService';
import { AppView, Navbar } from './components/Navbar';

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
    exportBackupJson,
    importBackupJson,
    resetProgress,
  } = useAppUserState();

  const [activeView, setActiveView] = useState<AppView>('daily');
  const [isExamOpen, setIsExamOpen] = useState(false);
  const [showMarksCard, setShowMarksCard] = useState(false);
  const [showCertificates, setShowCertificates] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showStudentMailbox, setShowStudentMailbox] = useState(false);
  const [showAdminDesk, setShowAdminDesk] = useState(false);
  const [adminTopicSelection, setAdminTopicSelection] = useState<{
    levelId: string;
    topicId: string;
    topicTitle: string;
  } | null>(null);
  const [topicOverrides, setTopicOverrides] = useState<Record<string, TopicOverride>>({});
  const [isSchoolFoundationMode, setIsSchoolFoundationMode] = useState<boolean>(false);

  useEffect(() => {
    const key = studentProfile?.uid
      ? `bharatias_school_foundation_mode_v1_${studentProfile.uid}`
      : 'bharatias_school_foundation_mode_v1';
    try {
      setIsSchoolFoundationMode(localStorage.getItem(key) === 'true');
    } catch {
      setIsSchoolFoundationMode(false);
    }
  }, [studentProfile?.uid]);

  useEffect(() => {
    if (!isFirebaseConfigured || !studentProfile) {
      return;
    }
    return subscribeTopicOverrides(
      setTopicOverrides,
      (error) => console.warn('[BharatIAS topic overrides] Live subscription failed.', error),
    );
  }, [isFirebaseConfigured, studentProfile?.uid]);

  useEffect(() => {
    if (!isFirebaseConfigured || !studentProfile?.uid) return;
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
  const isFounderAdmin = Boolean(
    configuredAdminEmail &&
      signedInCandidateEmail === configuredAdminEmail &&
      (auth?.currentUser ? auth.currentUser.emailVerified !== false : true),
  );

  useEffect(() => {
    if (!studentProfile?.uid) return;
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

  const darkMode = state.darkMode;

  // 1. Auth Loading Gate
  if (authLoading && !studentProfile) {
    return (
      <div
        className={`flex min-h-screen flex-col items-center justify-center gap-3 ${
          darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-stone-50 text-slate-900'
        }`}
      >
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        <p className="text-sm font-bold">Verifying Aspirant Session...</p>
      </div>
    );
  }

  // 2. Mandatory Public Home Page -> Google Login Gate
  if (!studentProfile) {
    return (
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

  const handleOpenMapLayer = (layer: MapLayerId, taskPrompt: string) => {
    setMapLaunchTarget((prev) => ({ layer, prompt: taskPrompt, nonce: prev.nonce + 1 }));
    setActiveView('maps');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenResearchPaper = (paperId: string) => {
    setHighlightedPaperId(paperId);
    setActiveView('research');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={`min-h-screen overflow-x-hidden pb-20 transition-colors md:pb-8 ${
        darkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-[#FAF9F6] text-[#0F172A]'
      }`}
    >
      {!isExamOpen && (
        <Navbar
          activeView={activeView}
          studentProfile={studentProfile}
          rankLabel={currentRank.shortLabel}
          levelLabel={state.activeMasterLevel ? `M${state.activeMasterLevel}` : `LVL ${state.unlockedUpToDay}`}
          admin={isFounderAdmin}
          cloudSyncing={cloudSyncing}
          darkMode={darkMode}
          onNavigate={(view) => setActiveView(view)}
          onOpenAdmin={() => setShowAdminDesk(true)}
          onOpenMarksCard={() => setShowMarksCard(true)}
          onOpenCertificates={() => setShowCertificates(true)}
          onOpenProfile={() => setShowProfile(true)}
          onReportIssue={() => setShowStudentMailbox(true)}
          onSignOut={handleSignOut}
          onToggleTheme={toggleDarkMode}
        />
      )}

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-5">
        {authError && (
          <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
            {authError}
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
            }}
            onProceedToNextLevel={(nextLevel) => {
              proceedToNextLevel(nextLevel);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onProceedToNextMasterLevel={(nextMaster) => {
              proceedToNextMasterLevel(nextMaster);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onMasterEvaluated={recordMasterAttempt}
            onToggleSlot={toggleSlotCheck}
            onSubjectRevisionSynced={recordSubjectCompletionTimestamp}
            onUpdateMicroNote={updateMicroNote}
            onUpdateMainsAnswer={updateMainsAnswer}
            onQuizEvaluated={(scorePercent, passed, nextUnlockedDay, weakConcepts, details) =>
              recordQuizAttempt(
                dayData.day,
                scorePercent,
                passed,
                nextUnlockedDay,
                weakConcepts,
                details
              )
            }
            onMegaTestSubmitted={recordWeeklyMockAttempt}
            onAddStudyMinutes={addStudyMinutes}
            onOpenMapLayer={handleOpenMapLayer}
            onOpenResearchPaper={handleOpenResearchPaper}
            onOpenCertificates={() => setShowCertificates(true)}
            onExamOpenChange={setIsExamOpen}
            isSchoolFoundationMode={isSchoolFoundationMode}
            academicStage={studentProfile.cadre.academicStage}
          />
        )}

        {activeView === 'maps' && (
          <VisualMapsStudio
            key={`${mapLaunchTarget.layer ?? 'default'}-${mapLaunchTarget.nonce}`}
            initialLayer={mapLaunchTarget.layer}
            activeTaskPrompt={mapLaunchTarget.prompt}
            darkMode={darkMode}
          />
        )}

        {activeView === 'library' && (
          <LibraryVault
            bookChecklist={state.bookChecklist}
            onToggleChapter={toggleBookChapter}
            darkMode={darkMode}
            topicOverrides={topicOverrides}
          />
        )}

        {activeView === 'research' && (
          <ResearchPapersHub highlightedPaperId={highlightedPaperId} darkMode={darkMode} />
        )}

        {activeView === 'roadmap' && (
          <Roadmap730
            userState={state}
            uid={studentProfile.uid}
            dailyTargetHours={studentProfile.cadre.dailyTargetHours}
            isAdmin={isFounderAdmin}
            onSelectDay={(day) => {
              selectMasterLevel(null, isFounderAdmin);
              setCurrentDay(day, isFounderAdmin);
              setActiveView('daily');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectMasterLevel={(masterLevel) => {
              selectMasterLevel(masterLevel, isFounderAdmin);
              setActiveView('daily');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onUpdateDailyStudyHours={updateDailyStudyHours}
            onExportBackup={exportBackupJson}
            onImportBackup={importBackupJson}
            onResetProgress={resetProgress}
            onOpenMarksCard={() => setShowMarksCard(true)}
            isSchoolFoundationMode={isSchoolFoundationMode}
            onToggleSchoolFoundationMode={setIsSchoolFoundationMode}
          />
        )}

        {activeView === 'interview' && (
          <InterviewBoardSimulator
            unlocked={graduationUnlocked}
            completedLevelsCount={completedLevelsCount}
            completedMasterLevelsCount={completedMasterLevelsCount}
            unlockedUpToDay={state.unlockedUpToDay}
            isAdmin={isFounderAdmin}
            studentProfile={studentProfile}
            onOpenProfile={() => setShowProfile(true)}
          />
        )}
      </main>

      {/* Executive Portal Attribution Footer (hidden during full-screen CBT exam mode) */}
      {!isExamOpen && (
        <footer
          className={`mx-auto mt-6 max-w-7xl px-4 pb-6 sm:px-6 ${
            darkMode ? 'text-slate-300' : 'text-slate-700'
          }`}
        >
          <div
            className={`flex flex-col gap-2 rounded-xl border px-5 py-4 text-xs sm:flex-row sm:items-center sm:justify-between ${
              darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-xs'
            }`}
          >
            <div>
              <div className="flex items-center gap-2.5">
                <img
                  src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
                  alt="BharatIAS OpenDesk"
                  className="h-10 w-10 rounded-lg object-contain"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
                <img
                  src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
                  alt="M.R.S."
                  className="h-8 w-8 rounded object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
                <p className="max-w-xl text-xs font-bold leading-relaxed text-[#0F172A] dark:text-amber-300">
                  BharatIAS OpenDesk • An Open-Access Civil Services Fellowship by M.R.S. (Minds Reimagining Society)
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="font-editorial text-xs font-bold italic text-[#0F172A] dark:text-slate-100">
                &ldquo;{BRAND_TAGLINE}&rdquo;
              </p>
              <p className="mt-0.5 font-mono-code text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-amber-400">
                {BRAND_PHILOSOPHY}
              </p>
            </div>
          </div>
        </footer>
      )}

      {showMarksCard && (
        <StudentMarksCardModal
          userState={state}
          aspirantName={studentProfile.displayName}
          email={studentProfile.email}
          photoURL={sanitizeHttpsUrl(studentProfile.photoURL) ?? undefined}
          rollId={studentProfile.aspirantRollId}
          cadre={studentProfile.cadre}
          onClose={() => setShowMarksCard(false)}
        />
      )}

      {showProfile && (
        <StudentProfileModal
          displayName={studentProfile.displayName}
          email={studentProfile.email}
          rollId={studentProfile.aspirantRollId}
          photoURL={sanitizeHttpsUrl(studentProfile.photoURL) ?? ''}
          rankName={currentRank.id === 'master' ? 'Master' : currentRank.name.replace(' Tier', '')}
          levelNumber={state.unlockedUpToDay}
          userState={state}
          darkMode={state.darkMode}
          cadre={studentProfile.cadre}
          onSave={updateCadreProfile}
          onOpenMarksCard={() => {
            setShowProfile(false);
            setShowMarksCard(true);
          }}
          onOpenCertificates={() => {
            setShowProfile(false);
            setShowCertificates(true);
          }}
          onExportBackup={exportBackupJson}
          onClose={() => setShowProfile(false)}
        />
      )}

      {showCertificates && (
        <CertificateModal
          open={showCertificates}
          userState={state}
          studentName={studentProfile.displayName}
          rollId={studentProfile.aspirantRollId}
          isAdmin={isFounderAdmin}
          darkMode={state.darkMode}
          onClose={() => setShowCertificates(false)}
        />
      )}

      {isFounderAdmin && showAdminDesk && (
        <AdminControlModal
          initialTopic={adminTopicSelection}
          updatedBy={studentProfile.email}
          darkMode={state.darkMode}
          onOpenDay={(dayNumber) => {
            selectMasterLevel(null);
            setCurrentDay(dayNumber);
            setActiveView('daily');
            setShowAdminDesk(false);
          }}
          onClose={() => {
            setShowAdminDesk(false);
            setAdminTopicSelection(null);
          }}
        />
      )}

      {showStudentMailbox && (
        <StudentMailboxModal
          studentProfile={studentProfile}
          pageContext={`${activeView === 'daily' ? (state.activeMasterLevel ? `Master Level ${state.activeMasterLevel}` : `Level ${state.currentDay} · ${dayData.topicTitle}`) : activeView}`}
          onGoogleLogin={() => void handleGoogleSignIn('header')}
          onClose={() => setShowStudentMailbox(false)}
        />
      )}

    </div>
  );
}

export default App;
