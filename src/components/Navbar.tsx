import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { useOptionalAppHistory } from '../hooks/useAppHistory';
import {
  Award,
  BarChart3,
  Bookmark,
  BookMarked,
  Briefcase,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Cpu,
  Flame,
  Gift,
  GraduationCap,
  Headphones,
  Heart,
  Info,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  PenTool,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { StudentProfile } from '../lib/firebase';
import {
  getConnectedAI,
  subscribeAIConnectionChange,
} from '../services/aiConnectionService';
import {
  ACADEMIC_STAGE_SHORT_CHIPS,
  getAspirantInitials,
  resolveAspirantDisplayName,
} from '../utils/cadreProfile';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from '../utils/security';
import {
  PARTNER_ACTION_LABELS,
  PARTNER_VIEW_TITLES,
} from '../utils/specialMode';
import {
  SpecialDrawerFloraBackdrop,
  SpecialDrawerLoveCard,
  SpecialNavbarFloraAccent,
  triggerSpecialHeartBurst,
} from './SpecialAtmosphere';

export type AppView =
  | 'daily'
  | 'maps'
  | 'library'
  | 'research'
  | 'progress'
  | 'roadmap'
  | 'interview'
  | 'mains'
  | 'cases'
  | 'refer'
  | 'support'
  | 'about'
  | 'privacy';

interface NavbarProps {
  activeView: AppView;
  breadcrumbLabel?: string;
  studentProfile: StudentProfile;
  rankLabel: string;
  levelLabel: string;
  admin: boolean;
  cloudSyncing: boolean;
  darkMode: boolean;
  onNavigate: (view: AppView) => void;
  onOpenAdmin: () => void;
  onOpenMarksCard: () => void;
  onOpenCertificates?: () => void;
  onOpenLiveNews?: () => void;
  onOpenSaved?: () => void;
  savedBookmarksCount?: number;
  onOpenFullMock?: () => void;
  onOpenConnectAi?: () => void;
  onOpenProfile: () => void;
  onReportIssue: () => void;
  onSignOut: () => void;
  onToggleTheme: () => void;
  specialPartnerActive?: boolean;
  specialAdminActive?: boolean;
  onOpenSpecialSurprise?: () => void;
  onTriggerSpecialSecretLetter?: () => void;
  onOpenSpecialStudio?: () => void;
}

const VIEW_HEADER_TITLES: Record<AppView, string> = {
  daily: 'Level Desk',
  roadmap: '730-Level Map',
  maps: 'Visual Maps',
  library: 'Open Library',
  research: 'Policy Hub',
  progress: 'My Progress',
  interview: 'Interview Board',
  mains: 'Mains Pad',
  cases: 'Case Files',
  refer: 'Share',
  support: 'Help & Support',
  about: 'About Us',
  privacy: 'Privacy Policy',
};

const PRIMARY_NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'daily', label: 'Level Desk', icon: LayoutDashboard },
  { id: 'roadmap', label: '730-Level Map', icon: CalendarDays },
  { id: 'maps', label: 'Visual Maps', icon: Compass },
  { id: 'library', label: 'Open Library', icon: BookMarked },
  { id: 'research', label: 'Policy Hub', icon: Landmark },
  { id: 'progress', label: 'My Progress', icon: BarChart3 },
  { id: 'mains', label: 'Mains Pad', icon: PenTool },
  { id: 'cases', label: 'Case Files', icon: Briefcase },
  { id: 'interview', label: 'Interview Board', icon: ClipboardList },
];

export function Navbar({
  activeView,
  breadcrumbLabel,
  studentProfile,
  rankLabel,
  levelLabel,
  admin,
  cloudSyncing,
  darkMode,
  onNavigate,
  onOpenAdmin,
  onOpenMarksCard,
  onOpenCertificates,
  onOpenLiveNews,
  onOpenSaved,
  savedBookmarksCount = 0,
  onOpenFullMock,
  onOpenConnectAi,
  onOpenProfile,
  onReportIssue: _onReportIssue,
  onSignOut,
  onToggleTheme,
  specialPartnerActive = false,
  specialAdminActive = false,
  onOpenSpecialSurprise,
  onTriggerSpecialSecretLetter,
  onOpenSpecialStudio,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const heartTapTimesRef = useRef<number[]>([]);
  const appHistory = useOptionalAppHistory();
  const { shouldRender: renderDrawer, isClosing: drawerClosing } = useAnimatedPresence(
    drawerOpen,
    170,
  );

  useEffect(() => {
    if (!appHistory) return;
    return appHistory.registerModalHandler('nav_drawer', () => setDrawerOpen(false));
  }, [appHistory]);

  const toggleMobileDrawer = () => {
    setDrawerOpen((open) => {
      const next = !open;
      if (next) {
        appHistory?.openModal('nav_drawer', () => setDrawerOpen(false));
      } else {
        appHistory?.closeModal('nav_drawer');
      }
      return next;
    });
  };
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );
  const [connectedAi, setConnectedAi] = useState(() => getConnectedAI());

  useEffect(() => {
    setConnectedAi(getConnectedAI());
    return subscribeAIConnectionChange(() => setConnectedAi(getConnectedAI()));
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [userMenuOpen]);

  const safePhotoUrl =
    sanitizeAssetUrl(studentProfile.photoURL) ?? sanitizeHttpsUrl(studentProfile.photoURL);
  const showAvatarImage = Boolean(safePhotoUrl) && failedPhotoUrl !== safePhotoUrl;
  const resolvedDisplayName = resolveAspirantDisplayName(
    studentProfile.displayName,
    studentProfile.email,
  );
  const initials = getAspirantInitials(studentProfile.displayName, studentProfile.email);

  const renderAvatarCircle = (sizeClass: string) =>
    showAvatarImage ? (
      <img
        src={safePhotoUrl ?? undefined}
        alt={resolvedDisplayName}
        referrerPolicy="no-referrer"
        onError={() => setFailedPhotoUrl(safePhotoUrl)}
        className={`${sizeClass} shrink-0 rounded-full border border-[#C9A962]/70 object-cover`}
      />
    ) : (
      <span
        className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-full border border-[#C9A962]/70 bg-[#0F172A] font-mono-code text-[10px] font-extrabold text-amber-300`}
      >
        {initials}
      </span>
    );

  const handleNavigate = (view: AppView) => {
    onNavigate(view);
    setDrawerOpen(false);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    appHistory?.closeModal('nav_drawer');
  };

  const handleGoHome = () => {
    closeDrawer();
    setUserMenuOpen(false);
    onNavigate('daily');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSpecialHeartbeatTap = (event: { currentTarget: HTMLButtonElement }) => {
    const now = Date.now();
    const recent = [...heartTapTimesRef.current.filter((t) => now - t < 2800), now];
    const rect = event.currentTarget.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    if (recent.length >= 5) {
      heartTapTimesRef.current = [];
      triggerSpecialHeartBurst({ kind: 'quiz', originX, originY });
      onTriggerSpecialSecretLetter?.();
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

  const showConnectAi = Boolean(onOpenConnectAi) && !specialPartnerActive;
  const pageTitle = specialPartnerActive
    ? PARTNER_VIEW_TITLES[activeView] || 'My Study Desk'
    : VIEW_HEADER_TITLES[activeView] || 'Level Desk';

  const userDropdown = (
    <div ref={userMenuRef} className="relative">
      <button
        type="button"
        onClick={() => setUserMenuOpen((open) => !open)}
        aria-expanded={userMenuOpen}
        aria-haspopup="menu"
        className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-left shadow-xs transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700/80 dark:bg-slate-800 dark:hover:border-slate-600 dark:hover:bg-slate-700/70"
      >
        {renderAvatarCircle('h-7 w-7')}
        <div className="hidden min-w-0 flex-col leading-tight sm:flex">
          <span
            className="max-w-[140px] truncate whitespace-nowrap text-xs font-bold text-[#0F172A] dark:text-white lg:max-w-[170px]"
            title={specialPartnerActive ? 'Mrs Naziya 💋' : resolvedDisplayName}
          >
            {specialPartnerActive ? 'Mrs Naziya 💋' : resolvedDisplayName}
          </span>
          <span className="font-mono-code whitespace-nowrap text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {specialPartnerActive
              ? 'Wife of NS SOHEL'
              : `${studentProfile.aspirantRollId}${cloudSyncing ? ' · Syncing' : ''}`}
          </span>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            userMenuOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {userMenuOpen && (
        <div
          role="menu"
          className="anim-modal-in absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xl ring-1 ring-black/5 dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
            <p className="truncate text-xs font-bold text-[#0F172A] dark:text-white">
              {specialPartnerActive ? 'Mrs Naziya 💋' : resolvedDisplayName}
            </p>
            <p className="font-mono-code truncate text-[10px] text-slate-500 dark:text-slate-400">
              {specialPartnerActive
                ? 'Wife of NS SOHEL'
                : `${ACADEMIC_STAGE_SHORT_CHIPS[studentProfile.cadre.academicStage]} · ${studentProfile.aspirantRollId}`}
            </p>
          </div>

          <div className="py-1">
            {!specialPartnerActive && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUserMenuOpen(false);
                  onOpenProfile();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <User className="h-4 w-4 text-slate-400" />
                <span>Cadre Profile &amp; Preferences</span>
              </button>
            )}

            {showConnectAi && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUserMenuOpen(false);
                  onOpenConnectAi?.();
                }}
                className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span className="flex items-center gap-2.5">
                  <Cpu className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Connect AI (BYOK / OAuth)</span>
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono-code text-[9px] font-bold uppercase ${
                    connectedAi
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {connectedAi ? 'Active' : 'Free'}
                </span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setUserMenuOpen(false);
                onOpenMarksCard();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Award className={`h-4 w-4 ${specialPartnerActive ? 'text-[#ff4d8d]' : 'text-[#B45309] dark:text-[#C9A962]'}`} />
              <span>{specialPartnerActive ? PARTNER_ACTION_LABELS.marksCard : 'Official Marks Card'}</span>
            </button>

            {onOpenCertificates && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUserMenuOpen(false);
                  onOpenCertificates();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <GraduationCap className={`h-4 w-4 ${specialPartnerActive ? 'text-[#ff4d8d]' : 'text-indigo-500 dark:text-indigo-400'}`} />
                <span>{specialPartnerActive ? PARTNER_ACTION_LABELS.certificates : 'Rank & Grand Certificates'}</span>
              </button>
            )}

            {admin && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setUserMenuOpen(false);
                  onOpenAdmin();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#B45309] transition hover:bg-amber-50 dark:text-[#C9A962] dark:hover:bg-amber-950/30"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Control Suite</span>
              </button>
            )}
          </div>

          <div className="border-t border-slate-100 pt-1 dark:border-slate-800">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setUserMenuOpen(false);
                onSignOut();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-30 w-full border-b border-slate-200/80 bg-white/90 text-[#0F172A] backdrop-blur-md transition-colors duration-200 dark:border-slate-800/80 dark:bg-slate-900/90 dark:text-slate-100">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleMobileDrawer}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              className={`${drawerOpen ? 'btn-close-spin' : ''} inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition active:scale-[0.97] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300`}
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={handleGoHome}
              aria-label="Go to BharatIAS Home"
              className="flex min-w-0 cursor-pointer items-center gap-1.5 rounded-xl py-1 pr-1.5 text-left transition active:scale-[0.98]"
            >
              <img
                src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
                alt="BharatIAS OpenDesk"
                className="h-7 w-7 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-0.5 shadow-xs sm:h-8 sm:w-8 dark:border-slate-700"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
              <span className="truncate whitespace-nowrap text-[13px] font-extrabold tracking-tight text-[#0F172A] sm:text-base dark:text-white">
                BharatIAS
              </span>
            </button>
          </div>

          {/* Tablet / Desktop Slim Page Header & Breadcrumb */}
          <div className="hidden min-w-0 flex-col md:flex">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-lg">
                {pageTitle}
              </h1>
              {breadcrumbLabel && (
                <>
                  <span className="text-slate-300 dark:text-slate-600">/</span>
                  <span className="truncate font-mono-code text-xs font-medium text-slate-500 dark:text-slate-400">
                    {breadcrumbLabel}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="relative hidden h-9 shrink-0 items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-3 font-mono-code text-[11px] font-bold text-slate-700 md:inline-flex dark:border-slate-700 dark:bg-slate-800/80 dark:text-amber-300">
            {specialPartnerActive && <SpecialNavbarFloraAccent variant="gold" />}
            <Flame className="h-3.5 w-3.5 shrink-0 text-[#B45309] dark:text-[#C9A962]" />
            <span className="whitespace-nowrap">
              {rankLabel} • {levelLabel}
            </span>
          </div>

          {!isOnline && (
            <span
              title="Offline Mode: Cached notes, quizzes, and local backup remain available"
              className="hidden h-9 shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-amber-800 md:inline-flex dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200"
            >
              <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              <span>Offline</span>
            </span>
          )}

          {showConnectAi && (
            <button
              type="button"
              onClick={onOpenConnectAi}
              title={connectedAi ? `Connected: ${connectedAi.provider}` : 'Connect AI (OpenRouter / Gemini BYOK)'}
              aria-label="Connect AI"
              className={`hidden h-9 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold shadow-xs transition-all duration-200 hover:-translate-y-[1px] active:scale-[0.97] md:inline-flex ${
                connectedAi
                  ? 'border-emerald-200 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                  : 'border-slate-200/80 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Cpu className={`h-4 w-4 shrink-0 ${connectedAi ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'}`} strokeWidth={1.75} />
              <span className="hidden lg:inline">Connect AI</span>
              {connectedAi && (
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              )}
            </button>
          )}

          {specialPartnerActive && (
            <button
              type="button"
              onClick={handleSpecialHeartbeatTap}
              aria-label="Send heartbeat"
              title="Tap for a hug"
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ff4d8d]/35 bg-[#ff4d8d]/10 text-[#ff4d8d] shadow-xs transition hover:bg-[#ff4d8d]/20 active:scale-95"
            >
              <SpecialNavbarFloraAccent variant="rose" />
              <Heart className="special-heartbeat-pulse h-4 w-4 fill-current" strokeWidth={1.9} />
            </button>
          )}

          {specialAdminActive && onOpenSpecialStudio && (
            <button
              type="button"
              onClick={onOpenSpecialStudio}
              aria-label="Open Surprise Studio"
              title="Admin Surprise Studio"
              className={`${
                specialPartnerActive ? 'hidden sm:inline-flex' : 'inline-flex'
              } min-h-[36px] min-w-[36px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#ff4d8d]/40 bg-[#ff4d8d]/10 px-2.5 text-xs font-semibold text-[#ff4d8d] shadow-xs transition hover:bg-[#ff4d8d]/20 active:scale-95`}
            >
              <Sparkles className="h-4 w-4 shrink-0" strokeWidth={1.85} />
              <span className="hidden lg:inline">Surprise Studio</span>
            </button>
          )}

          {onOpenSaved && (
            <button
              type="button"
              onClick={onOpenSaved}
              title="Saved Bookmarks & Revision Vault"
              aria-label={`Saved for revision (${savedBookmarksCount})`}
              className="relative hidden h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-200 hover:-translate-y-[1px] hover:border-slate-300 hover:bg-slate-50 active:scale-[0.97] md:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {specialPartnerActive && <SpecialNavbarFloraAccent variant="rose" />}
              <Bookmark className="h-4 w-4 shrink-0 text-[#B45309] dark:text-[#C9A962]" />
              <span className="hidden lg:inline">Saved</span>
              {savedBookmarksCount > 0 && (
                <span className="rounded-full bg-[#0F172A] px-1.5 py-px font-mono-code text-[10px] font-bold text-white dark:bg-[#C9A962] dark:text-[#0F172A]">
                  {savedBookmarksCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark mode"
            title="Toggle theme"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-700 shadow-xs transition-all duration-200 hover:-translate-y-[1px] hover:border-slate-300 hover:bg-slate-50 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Mobile Far-Right Student Profile Avatar Button */}
          <button
            type="button"
            onClick={() => {
              if (!specialPartnerActive) {
                onOpenProfile();
              } else {
                onOpenSpecialSurprise?.();
              }
            }}
            aria-label={specialPartnerActive ? 'Open Surprise Drawer' : 'Open Student Profile'}
            title={specialPartnerActive ? 'Mrs Naziya · Wife of NS SOHEL' : 'Student Profile'}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-indigo-500/20 transition active:scale-[0.96] md:hidden"
          >
            {showAvatarImage ? (
              <img
                src={safePhotoUrl ?? undefined}
                alt={resolvedDisplayName}
                referrerPolicy="no-referrer"
                onError={() => setFailedPhotoUrl(safePhotoUrl)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="inline-flex h-full w-full items-center justify-center bg-indigo-600 font-mono-code text-[11px] font-bold text-white">
                {initials}
              </span>
            )}
          </button>

          <div className="hidden shrink-0 md:flex">{userDropdown}</div>
        </div>
      </div>

      {/* Mobile Slide-Over Side Drawer (< md; Mounted in document.body to avoid backdrop-blur fixed trap) */}
      {renderDrawer &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Drawer"
            className={`${darkMode ? 'dark ' : ''}fixed inset-0 z-50 flex md:hidden`}
          >
              <div
                onClick={closeDrawer}
                className={`${
                  drawerClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
                } fixed inset-0 bg-slate-950/45 ${
                  specialPartnerActive ? 'backdrop-blur-sm' : 'backdrop-blur-xs'
                }`}
              />

              <aside
                className={`${
                  drawerClosing
                    ? 'anim-drawer-out'
                    : specialPartnerActive
                      ? 'special-drawer-slide'
                      : 'anim-drawer-in'
                } relative z-10 flex h-full w-[85vw] max-w-[320px] flex-col overflow-hidden border-r ${
                  specialPartnerActive
                    ? 'border-rose-200/80 bg-white/95 dark:border-rose-500/20 dark:bg-slate-950/95'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                } text-slate-900 shadow-2xl transition-transform duration-300 ease-out dark:text-slate-100`}
              >
                {specialPartnerActive && <SpecialDrawerFloraBackdrop />}
                <div className="relative z-10 flex flex-1 flex-col overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleGoHome}
                    aria-label="Go to BharatIAS Home"
                    className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl py-0.5 pr-1.5 text-left transition active:scale-[0.98]"
                  >
                    <img
                      src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
                      alt="BharatIAS"
                      className="h-8 w-8 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-0.5 dark:border-slate-700"
                    />
                    <div className="flex items-baseline gap-1.5">
                      <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                        BharatIAS
                      </p>
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                        OpenDesk
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    aria-label="Close navigation menu"
                    className="btn-close-spin inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>

                {specialPartnerActive && (
                  <div className="mt-3">
                    <SpecialDrawerLoveCard />
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                  <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Flame className="h-3 w-3 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                    {rankLabel} · {levelLabel}
                  </span>
                  <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    {ACADEMIC_STAGE_SHORT_CHIPS[studentProfile.cadre.academicStage]}
                  </span>
                  {!isOnline && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono-code text-[10px] font-semibold uppercase text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
                      <WifiOff className="h-3 w-3" strokeWidth={1.75} />
                      Offline
                    </span>
                  )}
                </div>

                {admin && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAdmin();
                      setDrawerOpen(false);
                    }}
                    className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-indigo-300 bg-indigo-50/70 px-3.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 active:scale-[0.98] dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>Admin Control Suite</span>
                  </button>
                )}

                <nav aria-label="Mobile navigation" className="mt-4 flex-1 space-y-1">
                  {PRIMARY_NAV_ITEMS.map((item, idx) => {
                    const Icon = item.icon;
                    const active = activeView === item.id;
                    const itemStyle = specialPartnerActive
                      ? ({ '--item-idx': idx } as CSSProperties)
                      : undefined;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => handleNavigate(item.id)}
                        style={itemStyle}
                        className={`${specialPartnerActive ? 'special-drawer-item special-nav-row group' : ''} relative flex h-10 w-full items-center gap-2.5 overflow-hidden rounded-lg px-3 text-left text-sm transition active:scale-[0.98] ${
                          active
                            ? specialPartnerActive
                              ? 'bg-gradient-to-r from-rose-50 via-pink-50/85 to-white/70 font-semibold text-rose-700 ring-1 ring-rose-200/80 shadow-xs dark:from-rose-500/15 dark:via-pink-500/10 dark:to-transparent dark:text-rose-200 dark:ring-rose-500/30'
                              : 'border-l-2 border-indigo-600 bg-indigo-50 font-semibold text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                            : specialPartnerActive
                              ? 'font-medium text-slate-700 hover:bg-rose-50/80 hover:text-rose-700 dark:text-slate-300 dark:hover:bg-rose-500/12 dark:hover:text-rose-200'
                              : 'font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {active && specialPartnerActive && (
                          <>
                            <span
                              aria-hidden="true"
                              className="special-active-bar absolute bottom-1.5 left-0 top-1.5 w-1 rounded-full bg-gradient-to-b from-rose-400 via-pink-500 to-fuchsia-500"
                            />
                            <span
                              aria-hidden="true"
                              className="special-active-sheen pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-rose-300/20 to-transparent"
                            />
                          </>
                        )}
                        <Icon
                          className={`h-4 w-4 shrink-0 ${specialPartnerActive ? 'special-nav-icon transition-transform duration-200' : ''}`}
                          strokeWidth={1.75}
                        />
                        <span className="min-w-0 flex-1 truncate">
                          {specialPartnerActive ? PARTNER_VIEW_TITLES[item.id] : item.label}
                        </span>
                        {specialPartnerActive && item.id === 'daily' && (
                          <Heart
                            aria-hidden="true"
                            className="special-heartbeat-pulse h-2.5 w-2.5 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]"
                          />
                        )}
                      </button>
                    );
                  })}

                  {onOpenFullMock && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenFullMock();
                        setDrawerOpen(false);
                      }}
                      style={specialPartnerActive ? ({ '--item-idx': PRIMARY_NAV_ITEMS.length } as CSSProperties) : undefined}
                      className={`${
                        specialPartnerActive
                          ? 'special-drawer-item special-nav-row hover:bg-rose-50/80 hover:text-rose-700 dark:hover:bg-rose-500/12 dark:hover:text-rose-200'
                          : 'btn-press hover:bg-slate-100 dark:hover:bg-slate-800'
                      } flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-slate-700 active:scale-[0.98] dark:text-slate-300`}
                    >
                      <ClipboardCheck
                        className={`h-4 w-4 shrink-0 ${
                          specialPartnerActive
                            ? 'special-nav-icon text-[#ff4d8d] dark:text-rose-300'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                        strokeWidth={1.75}
                      />
                      <span>{specialPartnerActive ? PARTNER_ACTION_LABELS.fullMock : 'Full Mock (100Q)'}</span>
                    </button>
                  )}

                  {onOpenLiveNews && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenLiveNews();
                        setDrawerOpen(false);
                      }}
                      style={specialPartnerActive ? ({ '--item-idx': PRIMARY_NAV_ITEMS.length + 1 } as CSSProperties) : undefined}
                      className={`${
                        specialPartnerActive
                          ? 'special-drawer-item special-nav-row hover:bg-rose-50/80 hover:text-rose-700 dark:hover:bg-rose-500/12 dark:hover:text-rose-200'
                          : 'btn-press hover:bg-slate-100 dark:hover:bg-slate-800'
                      } flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-slate-700 active:scale-[0.98] dark:text-slate-300`}
                    >
                      <Newspaper
                        className={`h-4 w-4 shrink-0 ${
                          specialPartnerActive
                            ? 'special-nav-icon text-[#ff4d8d] dark:text-rose-300'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                        strokeWidth={1.75}
                      />
                      <span className="flex-1">Live Current Affairs</span>
                      <span
                        aria-hidden="true"
                        className={`relative h-2 w-2 shrink-0 rounded-full bg-emerald-500 ${
                          specialPartnerActive ? 'special-live-halo' : 'live-beacon'
                        }`}
                      />
                    </button>
                  )}

                  {onOpenSaved && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSaved();
                        setDrawerOpen(false);
                      }}
                      style={specialPartnerActive ? ({ '--item-idx': PRIMARY_NAV_ITEMS.length + 2 } as CSSProperties) : undefined}
                      className={`${
                        specialPartnerActive
                          ? 'special-drawer-item special-nav-row hover:bg-rose-50/80 hover:text-rose-700 dark:hover:bg-rose-500/12 dark:hover:text-rose-200'
                          : 'btn-press hover:bg-slate-100 dark:hover:bg-slate-800'
                      } flex h-10 w-full items-center justify-between gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-slate-700 active:scale-[0.98] dark:text-slate-300`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Bookmark
                          className={`h-4 w-4 shrink-0 ${
                            specialPartnerActive
                              ? 'special-nav-icon text-[#ff4d8d] dark:text-rose-300'
                              : 'text-[#B45309] dark:text-[#C9A962]'
                          }`}
                          strokeWidth={1.75}
                        />
                        <span>Saved Bookmarks</span>
                      </span>
                      {savedBookmarksCount > 0 && (
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 font-mono-code text-[10px] font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                          {savedBookmarksCount}
                        </span>
                      )}
                    </button>
                  )}

                  {showConnectAi && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenConnectAi?.();
                        setDrawerOpen(false);
                      }}
                      style={specialPartnerActive ? ({ '--item-idx': PRIMARY_NAV_ITEMS.length + 3 } as CSSProperties) : undefined}
                      className={`${specialPartnerActive ? 'special-drawer-item special-nav-row' : 'btn-press'} flex h-10 w-full items-center justify-between gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-800`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Cpu className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                        <span>Connect AI</span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono-code text-[9px] font-bold uppercase ${
                          connectedAi
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {connectedAi ? 'Active' : 'BYOK'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onOpenMarksCard();
                      setDrawerOpen(false);
                    }}
                    style={specialPartnerActive ? ({ '--item-idx': PRIMARY_NAV_ITEMS.length + 4 } as CSSProperties) : undefined}
                    className={`${
                      specialPartnerActive
                        ? 'special-drawer-item special-nav-row hover:bg-rose-50/80 hover:text-rose-700 dark:hover:bg-rose-500/12 dark:hover:text-rose-200'
                        : 'btn-press hover:bg-slate-100 dark:hover:bg-slate-800'
                    } flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-slate-700 active:scale-[0.98] dark:text-slate-300`}
                  >
                    <Award
                      className={`h-4 w-4 shrink-0 ${
                        specialPartnerActive
                          ? 'special-nav-icon text-[#ff4d8d] dark:text-rose-300'
                          : 'text-indigo-600 dark:text-indigo-400'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span>{specialPartnerActive ? PARTNER_ACTION_LABELS.marksCard : 'Official Marks Card'}</span>
                  </button>

                  {onOpenCertificates && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenCertificates();
                        setDrawerOpen(false);
                      }}
                      style={specialPartnerActive ? ({ '--item-idx': PRIMARY_NAV_ITEMS.length + 5 } as CSSProperties) : undefined}
                      className={`${
                        specialPartnerActive
                          ? 'special-drawer-item special-nav-row hover:bg-rose-50/80 hover:text-rose-700 dark:hover:bg-rose-500/12 dark:hover:text-rose-200'
                          : 'btn-press hover:bg-slate-100 dark:hover:bg-slate-800'
                      } flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-slate-700 active:scale-[0.98] dark:text-slate-300`}
                    >
                      <GraduationCap
                        className={`h-4 w-4 shrink-0 ${
                          specialPartnerActive
                            ? 'special-nav-icon text-[#ff4d8d] dark:text-rose-300'
                            : 'text-indigo-600 dark:text-indigo-400'
                        }`}
                        strokeWidth={1.75}
                      />
                      <span>{specialPartnerActive ? PARTNER_ACTION_LABELS.certificates : 'Rank & Grand Certificates'}</span>
                    </button>
                  )}

                  <div
                    style={specialPartnerActive ? ({ '--item-idx': PRIMARY_NAV_ITEMS.length + 6 } as CSSProperties) : undefined}
                    className={`${specialPartnerActive ? 'special-drawer-item' : ''} pt-3`}
                  >
                    <p className="px-3 pb-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      MORE
                    </p>
                    <div className="space-y-1">
                      {[
                        { id: 'refer' as AppView, label: 'Share', icon: Share2 },
                        { id: 'support' as AppView, label: 'Help & Support', icon: Headphones },
                        { id: 'about' as AppView, label: 'About Us', icon: Info },
                        { id: 'privacy' as AppView, label: 'Privacy Policy', icon: ShieldCheck },
                      ].map((item, idx) => {
                        const MoreIcon = item.icon;
                        const active = activeView === item.id;
                        const moreStyle = specialPartnerActive
                          ? ({ '--item-idx': PRIMARY_NAV_ITEMS.length + 7 + idx } as CSSProperties)
                          : undefined;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-current={active ? 'page' : undefined}
                            onClick={() => handleNavigate(item.id)}
                            style={moreStyle}
                            className={`${specialPartnerActive ? 'special-drawer-item special-nav-row group' : ''} relative flex h-10 w-full items-center gap-2.5 overflow-hidden rounded-lg px-3 text-left text-sm transition active:scale-[0.98] ${
                              active
                                ? specialPartnerActive
                                  ? 'bg-gradient-to-r from-rose-50 via-pink-50/85 to-white/70 font-semibold text-rose-700 ring-1 ring-rose-200/80 shadow-xs dark:from-rose-500/15 dark:via-pink-500/10 dark:to-transparent dark:text-rose-200 dark:ring-rose-500/30'
                                  : 'border-l-2 border-indigo-600 bg-indigo-50 font-semibold text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                                : specialPartnerActive
                                  ? 'font-medium text-slate-700 hover:bg-rose-50/80 hover:text-rose-700 dark:text-slate-300 dark:hover:bg-rose-500/12 dark:hover:text-rose-200'
                                  : 'font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            {active && specialPartnerActive && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="special-active-bar absolute bottom-1.5 left-0 top-1.5 w-1 rounded-full bg-gradient-to-b from-rose-400 via-pink-500 to-fuchsia-500"
                                />
                                <span
                                  aria-hidden="true"
                                  className="special-active-sheen pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-rose-300/20 to-transparent"
                                />
                              </>
                            )}
                            <MoreIcon
                              className={`h-4 w-4 shrink-0 ${specialPartnerActive ? 'special-nav-icon transition-transform duration-200' : ''}`}
                              strokeWidth={1.75}
                            />
                            <span>{specialPartnerActive ? PARTNER_VIEW_TITLES[item.id] : item.label}</span>
                          </button>
                        );
                      })}
                      {specialPartnerActive && onOpenSpecialSurprise && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenSpecialSurprise();
                            setDrawerOpen(false);
                          }}
                          style={{ '--item-idx': PRIMARY_NAV_ITEMS.length + 11 } as CSSProperties}
                          className="special-drawer-item special-nav-row flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold text-[#ff4d8d] transition hover:bg-[#ff4d8d]/10 active:scale-[0.98]"
                        >
                          <Gift className="special-nav-icon h-4 w-4 shrink-0" strokeWidth={1.75} />
                          <span>Open When Surprises</span>
                        </button>
                      )}
                      {specialAdminActive && onOpenSpecialStudio && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenSpecialStudio();
                            setDrawerOpen(false);
                          }}
                          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-semibold text-[#ff4d8d] transition hover:bg-[#ff4d8d]/10 active:scale-[0.98]"
                        >
                          <Sparkles className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                          <span>Surprise Studio</span>
                        </button>
                      )}
                      {admin && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenAdmin();
                            setDrawerOpen(false);
                          }}
                          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Shield className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} />
                          <span>Admin</span>
                        </button>
                      )}
                    </div>
                  </div>
                </nav>

                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    onSignOut();
                  }}
                  className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 active:scale-[0.98] dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.75} />
                  <span>Sign Out</span>
                </button>
                {specialPartnerActive && (
                  <p className="mt-3 text-center text-[11px] font-medium text-rose-500/85 dark:text-rose-300/85">
                    Made with love for my darling 💋
                  </p>
                )}
                </div>
              </aside>
            </div>,
            document.body,
          )}

        {/* Removed desktop 2nd-row dark navbar — replaced by Sidebar.tsx */}
    </header>
  );
}
