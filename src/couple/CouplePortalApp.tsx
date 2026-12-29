import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { Award, BookOpen, Heart, LogOut, Moon, Sun } from 'lucide-react';
import { getDayCurriculum } from '../data/curriculum730';
import { useAppUserState } from '../hooks/useLocalStorageState';
import { auth } from '../lib/firebase';
import {
  SpecialAtmosphere,
  SpecialDrawerFloraBackdrop,
  SpecialNavbarFloraAccent,
  triggerSpecialHeartBurst,
} from '../components/SpecialAtmosphere';
import { SpecialLoveLetterModal } from '../components/SpecialLoveLetterModal';
import {
  clearSpecialWelcomeSessionFlag,
  hasShownSpecialWelcomeInSession,
  markSpecialWelcomeShownInSession,
  SpecialWelcomeSurpriseModal,
} from '../components/SpecialWelcomeSurpriseModal';
import { clearSpecialGiftSessionFlag } from '../utils/specialGiftCatalog';
import { SpecialPartnerProvider } from '../hooks/useSpecialPartnerMode';
import { getCoupleRole } from './coupleAuth';
import { CoupleLoginScreen } from './CoupleLoginScreen';
import { CoupleMilestonesView } from './CoupleMilestonesView';
import { CoupleNotesVaultView } from './CoupleNotesVaultView';
import { CoupleQuizProudModal } from './CoupleQuizProudModal';
import { COUPLE_SECRET_LETTER, pickRomanticReward } from './coupleRewards';
import {
  CoupleMemoryTrophy,
  CouplePortalState,
  loadCouplePortalState,
  saveCouplePortalState,
  subscribeCouplePortalCloudState,
} from './coupleStorage';
import { CoupleStudyView } from './CoupleStudyView';

type CoupleTab = 'learn' | 'milestones' | 'notes';

export function CouplePortalApp() {
  const {
    state,
    studentProfile,
    authLoading,
    authError,
    isSigningIn,
    handleGoogleSignIn,
    handleSignOut,
    setCurrentDay,
    proceedToNextLevel,
    recordQuizAttempt,
  } = useAppUserState();

  const [activeTab, setActiveTab] = useState<CoupleTab>('learn');
  const [isExamOpen, setIsExamOpen] = useState(false);
  const [showSecretLetter, setShowSecretLetter] = useState(false);
  const [showWelcomeSurprise, setShowWelcomeSurprise] = useState(false);
  const [proudTrophy, setProudTrophy] = useState<CoupleMemoryTrophy | null>(null);
  const [coupleState, setCoupleState] = useState<CouplePortalState>(() =>
    loadCouplePortalState(studentProfile?.uid),
  );
  const heartTapTimesRef = useRef<number[]>([]);

  const signedInEmail = (auth?.currentUser?.email || studentProfile?.email || '')
    .trim()
    .toLowerCase();
  const emailVerified = auth?.currentUser ? auth.currentUser.emailVerified !== false : true;
  const coupleRole = emailVerified ? getCoupleRole(signedInEmail) : 'unauthorized';
  const isAuthorized = coupleRole === 'admin' || coupleRole === 'partner';

  useEffect(() => {
    const uid = studentProfile?.uid;
    if (!uid || !isAuthorized) return;
    setCoupleState(loadCouplePortalState(uid));
    return subscribeCouplePortalCloudState(uid, (remote) => {
      setCoupleState(remote);
    });
  }, [studentProfile?.uid, isAuthorized]);

  useEffect(() => {
    const uid = studentProfile?.uid;
    if (authLoading || !uid || !isAuthorized) return;
    if (!hasShownSpecialWelcomeInSession(uid)) {
      markSpecialWelcomeShownInSession(uid);
      setShowWelcomeSurprise(true);
    }
  }, [authLoading, studentProfile?.uid, isAuthorized]);

  const updateCoupleState = useCallback(
    (updater: (prev: CouplePortalState) => CouplePortalState) => {
      const uid = studentProfile?.uid;
      setCoupleState((prev) => {
        const next = updater(prev);
        saveCouplePortalState(uid, next);
        return next;
      });
    },
    [studentProfile?.uid],
  );

  const handleHeartbeatTap = (event: { currentTarget: HTMLButtonElement }) => {
    const now = Date.now();
    const recent = [...heartTapTimesRef.current.filter((t) => now - t < 2800), now];
    const rect = event.currentTarget.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    if (recent.length >= 5) {
      heartTapTimesRef.current = [];
      triggerSpecialHeartBurst({ kind: 'quiz', originX, originY });
      setShowSecretLetter(true);
      return;
    }

    heartTapTimesRef.current = recent;
    triggerSpecialHeartBurst({
      kind: 'hug',
      message: 'Sending you a big hug right now',
      originX,
      originY,
    });
  };

  if (authLoading && !studentProfile) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#09090b] px-4 text-zinc-100">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#ff4d8d]/40 bg-[#ff4d8d]/15">
          <Heart className="special-heartbeat-pulse h-7 w-7 fill-[#ff4d8d] text-[#ff4d8d]" />
        </div>
        <p className="mt-4 text-xs font-medium tracking-wide text-zinc-400">
          Opening Our Private IAS Desk…
        </p>
      </div>
    );
  }

  if (!studentProfile) {
    return (
      <CoupleLoginScreen
        mode="login"
        authLoading={authLoading}
        isSigningIn={isSigningIn}
        authError={authError}
        onGoogleLogin={() => void handleGoogleSignIn('hero')}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  if (!isAuthorized) {
    return (
      <CoupleLoginScreen
        mode="unauthorized"
        unauthorizedEmail={signedInEmail}
        authLoading={authLoading}
        isSigningIn={isSigningIn}
        authError={authError}
        onGoogleLogin={() => void handleGoogleSignIn('hero')}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  const darkMode = coupleState.darkMode;
  const dayData = getDayCurriculum(state.currentDay);
  const partnerGreetingName = 'Mrs Naziya 💋';

  const navItems: Array<{ id: CoupleTab; label: string; icon: typeof BookOpen }> = [
    { id: 'learn', label: 'Learn', icon: BookOpen },
    { id: 'milestones', label: 'Progress & Milestones', icon: Award },
    { id: 'notes', label: 'Our Notes', icon: Heart },
  ];

  return (
    <SpecialPartnerProvider active={coupleRole === 'partner'}>
    <div
      className={`flex min-h-dvh overflow-x-clip transition-colors ${
        darkMode
          ? 'dark bg-[#09090b] text-zinc-100'
          : 'bg-gradient-to-b from-[#fff5f8] via-[#fffafc] to-[#f4fbff] text-slate-900'
      }`}
    >
      <SpecialAtmosphere active />

      {!isExamOpen && (
        <aside
          aria-label="Private Workspace Navigation"
          className={`sticky top-0 z-20 hidden h-dvh w-64 shrink-0 flex-col overflow-hidden border-r backdrop-blur-xl md:flex ${
            darkMode
              ? 'border-white/10 bg-[#09090b]/85'
              : 'border-rose-200/70 bg-white/80'
          }`}
        >
          {coupleRole === 'partner' && <SpecialDrawerFloraBackdrop />}
          <div className="relative z-10 flex h-full flex-col p-4">
          <div className="flex items-center gap-3 rounded-2xl border border-rose-300/60 bg-gradient-to-br from-rose-50/80 via-white/70 to-pink-50/80 px-2.5 py-2.5 backdrop-blur-md dark:border-rose-500/30 dark:from-rose-950/35 dark:via-zinc-900/80 dark:to-pink-950/30">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#ff4d8d]/40 bg-gradient-to-br from-[#ff4d8d]/20 to-[#38bdf8]/20 text-[#ff4d8d]">
              <Heart className="special-heartbeat-pulse h-5 w-5 fill-current" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-tight">
                {coupleRole === 'partner' ? 'Mrs Naziya 💋' : 'Our IAS Desk'}
              </p>
              <p className="truncate text-[10px] font-medium text-rose-700/90 dark:text-rose-200/85">
                {coupleRole === 'partner'
                  ? 'Wife of NS SOHEL · Future IAS Officer'
                  : `LEVEL ${String(state.currentDay).padStart(3, '0')} / 730`}
              </p>
            </div>
          </div>

          <nav className="mt-6 flex-1 space-y-1.5">
            {navItems.map((item, idx) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                  style={{ '--item-idx': idx } as CSSProperties}
                  className={`special-drawer-item special-nav-row group relative flex min-h-[44px] w-full items-center gap-3 overflow-hidden rounded-2xl px-3.5 text-left text-sm font-semibold transition active:scale-[0.98] ${
                    active
                      ? 'bg-gradient-to-r from-[#ff4d8d]/20 via-pink-500/10 to-[#38bdf8]/15 text-[#ff4d8d] ring-1 ring-[#ff4d8d]/35'
                      : 'opacity-75 hover:bg-rose-500/10 hover:opacity-100'
                  }`}
                >
                  {active && (
                    <>
                      <span
                        aria-hidden="true"
                        className="special-active-bar absolute bottom-2 left-0 top-2 w-1 rounded-full bg-gradient-to-b from-rose-400 via-pink-500 to-fuchsia-500"
                      />
                      <span
                        aria-hidden="true"
                        className="special-active-sheen pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-rose-300/20 to-transparent"
                      />
                    </>
                  )}
                  <Icon className="special-nav-icon h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.id === 'learn' && (
                    <Heart
                      aria-hidden="true"
                      className="special-heartbeat-pulse h-2.5 w-2.5 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              clearSpecialWelcomeSessionFlag(studentProfile.uid);
              clearSpecialGiftSessionFlag(studentProfile.uid);
              setShowWelcomeSurprise(false);
              void handleSignOut();
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-current/15 bg-current/5 px-3 text-xs font-semibold opacity-80 transition hover:opacity-100 active:scale-[0.98]"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
          {coupleRole === 'partner' && (
            <p className="mt-3 text-center text-[11px] font-medium text-rose-500/85 dark:text-rose-300/85">
              Made with love for my darling 💋
            </p>
          )}
          </div>
        </aside>
      )}

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {!isExamOpen && (
          <header
            className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
              darkMode
                ? 'border-white/10 bg-[#09090b]/80'
                : 'border-rose-200/70 bg-white/80'
            }`}
          >
            <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-2 px-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ff4d8d]/40 bg-gradient-to-br from-[#ff4d8d]/20 to-[#38bdf8]/20 text-[#ff4d8d] md:hidden">
                  <Heart className="h-4 w-4 fill-current" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold tracking-tight sm:text-base">
                    {coupleRole === 'partner' ? 'Mrs Naziya 💋' : 'Our IAS Desk'}
                  </p>
                  <p className="truncate font-mono-code text-[10px] opacity-70">
                    {coupleRole === 'partner'
                      ? 'Wife of NS SOHEL'
                      : activeTab === 'learn'
                        ? `Level ${dayData.day} · 3 Units`
                        : activeTab === 'milestones'
                          ? 'Love & Milestones'
                          : 'Our Notes'}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleHeartbeatTap}
                  aria-label="Send heartbeat"
                  title="Tap for a hug"
                  className="relative inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[#ff4d8d]/40 bg-[#ff4d8d]/15 text-[#ff4d8d] transition hover:bg-[#ff4d8d]/25 active:scale-95"
                >
                  <SpecialNavbarFloraAccent variant="rose" />
                  <Heart className="special-heartbeat-pulse h-4 w-4 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateCoupleState((prev) => ({ ...prev, darkMode: !prev.darkMode }))
                  }
                  aria-label={darkMode ? 'Switch to soft blush light mode' : 'Switch to matte dark mode'}
                  className={`relative inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border transition active:scale-95 ${
                    darkMode
                      ? 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10'
                      : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  }`}
                >
                  <SpecialNavbarFloraAccent variant="cyan" />
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    clearSpecialWelcomeSessionFlag(studentProfile.uid);
                    clearSpecialGiftSessionFlag(studentProfile.uid);
                    setShowWelcomeSurprise(false);
                    void handleSignOut();
                  }}
                  aria-label="Sign out"
                  title="Sign out"
                  className={`inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border transition active:scale-95 md:hidden ${
                    darkMode
                      ? 'border-white/15 bg-white/5 text-zinc-300'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </header>
        )}

        <main className="flex-1 px-4 pt-5 sm:px-6">
          <div key={activeTab} className="special-section-enter relative">
            <div
              aria-hidden="true"
              className="pointer-events-none relative mb-1.5 h-0.5 w-full overflow-hidden rounded-full"
            >
              <span className="special-section-shimmer block h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#ff7eb3]/75 to-transparent" />
            </div>
          {activeTab === 'learn' && (
            <CoupleStudyView
              dayData={dayData}
              userState={{ ...state, darkMode }}
              coupleState={coupleState}
              uid={studentProfile.uid}
              aspirantRollId={studentProfile.aspirantRollId}
              studentName={studentProfile.displayName}
              studentPhotoUrl={studentProfile.photoURL}
              darkMode={darkMode}
              onSelectDay={(day) => {
                setCurrentDay(day, false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onUnitCompleted={() => {}}
              onScratchRevealed={(levelNumber, tag, note) => {
                updateCoupleState((prev) => ({
                  ...prev,
                  scratchedLevels: {
                    ...prev.scratchedLevels,
                    [levelNumber]: {
                      levelNumber,
                      tag,
                      note,
                      revealedAt: new Date().toISOString(),
                    },
                  },
                }));
              }}
              onEnvelopeOpened={(levelNumber, title, message) => {
                updateCoupleState((prev) => ({
                  ...prev,
                  openedEnvelopes: {
                    ...prev.openedEnvelopes,
                    [levelNumber]: {
                      levelNumber,
                      title,
                      message,
                      openedAt: new Date().toISOString(),
                    },
                  },
                }));
              }}
              onQuizEvaluated={(scorePercent, passed, nextUnlockedDay, weakConcepts, details) => {
                recordQuizAttempt(
                  dayData.day,
                  scorePercent,
                  passed,
                  nextUnlockedDay,
                  weakConcepts,
                  details,
                );
                if (passed) {
                  const reward = pickRomanticReward(dayData.day);
                  const newTrophy: CoupleMemoryTrophy = {
                    id: `lvl_${dayData.day}_${Date.now()}`,
                    levelNumber: dayData.day,
                    scorePercent,
                    loveNote: reward.loveNote,
                    couponTitle: reward.coupon.title,
                    couponDescription: reward.coupon.description,
                    unlockedAt: new Date().toISOString(),
                  };
                  updateCoupleState((prev) => {
                    const existingIdx = prev.memoryTrophies.findIndex(
                      (t) => t.levelNumber === dayData.day,
                    );
                    const nextTrophies =
                      existingIdx >= 0
                        ? prev.memoryTrophies.map((t, idx) =>
                            idx === existingIdx
                              ? { ...newTrophy, id: t.id }
                              : t,
                          )
                        : [...prev.memoryTrophies, newTrophy];
                    return { ...prev, memoryTrophies: nextTrophies };
                  });
                  triggerSpecialHeartBurst({ kind: 'quiz' });
                  setProudTrophy(newTrophy);
                }
              }}
              onProceedToNextLevel={(nextLevel) => {
                proceedToNextLevel(nextLevel);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onExamOpenChange={setIsExamOpen}
            />
          )}

          {activeTab === 'milestones' && (
            <CoupleMilestonesView
              userState={{ ...state, darkMode }}
              coupleState={coupleState}
              darkMode={darkMode}
              onSelectLevel={(day) => {
                setCurrentDay(day, false);
                setActiveTab('learn');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeTab === 'notes' && (
            <CoupleNotesVaultView coupleState={coupleState} darkMode={darkMode} />
          )}
          </div>
        </main>

        {!isExamOpen && (
          <nav
            aria-label="Mobile Navigation"
            className={`fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-xl pb-[env(safe-area-inset-bottom)] md:hidden ${
              darkMode
                ? 'border-white/10 bg-[#09090b]/90'
                : 'border-rose-200/80 bg-white/90'
            }`}
          >
            <div className="mx-auto grid max-w-md grid-cols-3 gap-1 px-2 py-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-2xl px-2 text-[11px] font-semibold transition active:scale-95 ${
                      active
                        ? 'bg-gradient-to-r from-[#ff4d8d]/20 to-[#38bdf8]/15 text-[#ff4d8d]'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {item.id === 'milestones' ? 'Milestones' : item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      <SpecialLoveLetterModal
        open={showSecretLetter}
        letter={COUPLE_SECRET_LETTER}
        onClose={() => setShowSecretLetter(false)}
      />

      <SpecialWelcomeSurpriseModal
        open={showWelcomeSurprise}
        displayName={partnerGreetingName}
        onClose={() => setShowWelcomeSurprise(false)}
      />

      <CoupleQuizProudModal
        trophy={proudTrophy}
        onViewMilestones={() => setActiveTab('milestones')}
        onClose={() => setProudTrophy(null)}
      />
    </div>
    </SpecialPartnerProvider>
  );
}
