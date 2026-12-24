import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { useOptionalAppHistory } from '../hooks/useAppHistory';
import {
  Award,
  Bookmark,
  BookMarked,
  CalendarDays,
  ClipboardList,
  Compass,
  FileCheck2,
  FileText,
  Flame,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MailPlus,
  Menu,
  Moon,
  Newspaper,
  ShieldCheck,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { StudentProfile } from '../lib/firebase';
import {
  ACADEMIC_STAGE_SHORT_CHIPS,
  getAspirantInitials,
  resolveAspirantDisplayName,
} from '../utils/cadreProfile';
import { sanitizeAssetUrl, sanitizeHttpsUrl } from '../utils/security';

export type AppView = 'daily' | 'maps' | 'library' | 'research' | 'roadmap' | 'interview';

interface NavbarProps {
  activeView: AppView;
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
  onOpenProfile: () => void;
  onReportIssue: () => void;
  onSignOut: () => void;
  onToggleTheme: () => void;
}

const PRIMARY_NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'daily', label: 'Level Desk', icon: LayoutDashboard },
  { id: 'maps', label: 'Visual Maps', icon: Compass },
  { id: 'library', label: 'Open Library', icon: BookMarked },
  { id: 'roadmap', label: '730-Level Map', icon: CalendarDays },
  { id: 'interview', label: 'Interview Board', icon: ClipboardList },
];

export function Navbar({
  activeView,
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
  onOpenProfile,
  onReportIssue,
  onSignOut,
  onToggleTheme,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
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

  const candidateDossier = (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-700/80 bg-[#1E293B]/90 px-2 py-1 transition-all duration-200 hover:border-[#C9A962]/50">
      <button
        type="button"
        onClick={onOpenProfile}
        title="Edit your cadre profile"
        aria-label="Edit your cadre profile"
        className="flex min-w-0 items-center gap-2 rounded-md text-left hover:text-amber-200"
      >
        {renderAvatarCircle('h-7 w-7')}
        <div className="hidden min-w-0 flex-col leading-tight md:flex">
          <span
            className="max-w-[96px] truncate whitespace-nowrap text-[10px] font-bold text-white lg:max-w-[140px] lg:text-[11px]"
            title={resolvedDisplayName}
          >
            {resolvedDisplayName}
          </span>
          <div className="flex items-center gap-1">
            <span className="font-mono-code whitespace-nowrap text-[9px] text-amber-300 lg:text-[10px]">
              {studentProfile.aspirantRollId}
              {cloudSyncing ? ' · Sync' : ''}
            </span>
            <span className="rounded border border-[#C9A962]/45 bg-[#C9A962]/15 px-1 py-px text-[8px] font-extrabold uppercase tracking-wider text-amber-200">
              {ACADEMIC_STAGE_SHORT_CHIPS[studentProfile.cadre.academicStage]}
            </span>
          </div>
        </div>
      </button>
      <button
        type="button"
        onClick={onSignOut}
        title="Sign out"
        aria-label="Sign out"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-700 hover:text-rose-300"
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  return (
    <header className="sticky top-0 z-30 w-full max-w-full overflow-x-hidden border-b border-[#C9A962]/20 bg-[#0F172A]/95 text-white shadow-[0_8px_30px_rgba(15,23,42,0.28)] backdrop-blur-md transition-all duration-300">
      <div className="mx-auto max-w-7xl px-2.5 sm:px-6">
        {/* Top Row: Clean Brand & Account Bar */}
        <div className="flex h-14 min-w-0 items-center justify-between gap-2 sm:gap-2.5">
          {/* Left: Hamburger (mobile/tablet) + Circular Crest Logo + Unclipped Brand Title */}
          <div className="group flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={toggleMobileDrawer}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              className={`${drawerOpen ? 'btn-close-spin' : ''} inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-[#1E293B] text-amber-300 transition active:scale-[0.97] hover:border-[#C9A962]/60 lg:hidden`}
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <img
              src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
              alt="BharatIAS OpenDesk"
              className="h-8 w-8 shrink-0 rounded-full bg-white object-contain p-0.5 shadow-xs transition-all duration-200 group-hover:scale-[1.03] group-hover:shadow-[0_0_16px_rgba(201,169,98,0.45)] sm:h-9 sm:w-9"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-base font-extrabold tracking-tight text-white transition-colors duration-200 group-hover:text-[#F5E6B3] sm:text-base lg:text-lg">
                BharatIAS <span className="hidden text-[#C9A962] sm:inline">OpenDesk</span>
              </h1>
              <p className="hidden truncate text-[9px] font-semibold uppercase tracking-wide text-slate-300 md:flex md:items-center md:gap-1">
                <span>AN INITIATIVE BY M.R.S. — MINDS REIMAGINING SOCIETY</span>
                <img
                  src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                  className="hidden h-3.5 w-3.5 rounded object-cover lg:inline-block"
                />
              </p>
            </div>
          </div>

          {/* Right Controls: Strictly 2 Minimal Icons on Mobile (< md); full controls on md+ */}
          <div className="flex shrink-0 items-center gap-1.5">
            <div className="hidden h-9 shrink-0 items-center gap-1.5 rounded-md border border-[#C9A962]/50 bg-[#C9A962]/10 px-2.5 font-mono-code text-[11px] font-extrabold text-[#F5E6B3] md:inline-flex">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
              <span className="whitespace-nowrap">
                {rankLabel} · {levelLabel}
              </span>
            </div>

            {!isOnline && (
              <span
                title="Offline Mode: Cached notes, quizzes, and local backup remain available"
                className="hidden h-9 shrink-0 items-center gap-1 rounded-md border border-amber-400/60 bg-amber-950/70 px-2 font-mono-code text-[10px] font-bold uppercase tracking-wider text-amber-200 md:inline-flex"
              >
                <WifiOff className="h-3.5 w-3.5 text-amber-300" />
                <span>Offline</span>
              </span>
            )}

            {admin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="btn-gold-sweep hidden min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C9A962]/60 bg-[#1E293B] px-2.5 text-xs font-extrabold text-[#F5E6B3] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962] active:scale-[0.97] lg:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
                <span>Admin Control</span>
              </button>
            )}

            <div className="hidden shrink-0 md:flex">{candidateDossier}</div>

            {onOpenSaved && (
              <button
                type="button"
                onClick={onOpenSaved}
                title="Saved Bookmarks & Revision Vault"
                aria-label={`Saved for revision (${savedBookmarksCount})`}
                className="relative inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-700 bg-[#1E293B] px-2.5 text-xs font-bold text-[#F5E6B3] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 active:scale-[0.97]"
              >
                <Bookmark className="h-4 w-4 shrink-0 text-[#C9A962] md:h-3.5 md:w-3.5" />
                <span className="hidden xl:inline">Saved</span>
                {savedBookmarksCount > 0 && (
                  <span className="rounded-full bg-[#C9A962] px-1.5 py-px font-mono-code text-[10px] font-extrabold text-[#0F172A]">
                    {savedBookmarksCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenMarksCard}
              title="View & Print Official Marks Card"
              aria-label="View and Print Official Marks Card"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#1E293B] text-[#C9A962] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-slate-700 active:scale-[0.97] md:inline-flex"
            >
              <Award className="h-4 w-4" />
            </button>

            {onOpenCertificates && (
              <button
                type="button"
                onClick={onOpenCertificates}
                title="Rank & Grand Completion Certificates"
                aria-label="Rank and Grand Completion Certificates"
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#1E293B] text-amber-200 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-slate-700 active:scale-[0.97] md:inline-flex"
              >
                <GraduationCap className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle dark mode"
              title="Toggle theme"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-[#1E293B] text-amber-300 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-slate-700 active:scale-[0.97]"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Slide-Over Side Drawer (Mounted in document.body to avoid backdrop-blur fixed trap) */}
        {renderDrawer &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation Drawer"
              className="fixed inset-0 z-50 flex lg:hidden"
            >
              {/* Frosted Backdrop */}
              <div
                onClick={closeDrawer}
                className={`${
                  drawerClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
                } fixed inset-0 bg-slate-950/60 backdrop-blur-xs`}
              />

              {/* Slide-Over Panel */}
              <aside
                className={`${
                  drawerClosing ? 'anim-drawer-out' : 'anim-drawer-in'
                } relative z-10 flex h-full w-[85vw] max-w-[340px] flex-col overflow-y-auto border-r border-[#C9A962]/25 bg-[#0F172A] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white shadow-2xl`}
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
                      alt="BharatIAS"
                      className="h-8 w-8 rounded-full bg-white object-contain p-0.5"
                    />
                    <div>
                      <p className="text-sm font-extrabold tracking-tight text-white">
                        BharatIAS <span className="text-[#C9A962]">OpenDesk</span>
                      </p>
                      <p className="font-mono-code text-[9px] uppercase tracking-wider text-slate-400">
                        M.R.S. Study Desk
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    aria-label="Close navigation menu"
                    className="btn-close-spin inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-[#1E293B] text-amber-300"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Aspirant Profile + Moved Secondary Status Badges */}
                <div className="mt-3 space-y-2.5 rounded-2xl border border-slate-800 bg-[#1E293B]/75 p-3">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProfile();
                      setDrawerOpen(false);
                    }}
                    title="Edit your cadre profile"
                    className="flex w-full items-center gap-2.5 rounded-lg text-left"
                  >
                    {renderAvatarCircle('h-9 w-9')}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-white">
                        {resolvedDisplayName}
                      </p>
                      <p className="font-mono-code truncate text-[10px] text-amber-300">
                        {studentProfile.aspirantRollId}
                        {cloudSyncing ? ' · Sync' : ''}
                      </p>
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-400">
                        Tap to edit Cadre Profile
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#C9A962]/50 bg-[#C9A962]/15 px-2 py-0.5 font-mono-code text-[10px] font-extrabold text-[#F5E6B3]">
                      <Flame className="h-3 w-3 text-[#C9A962]" />
                      {rankLabel} · {levelLabel}
                    </span>
                    <span className="rounded-md border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-200">
                      {ACADEMIC_STAGE_SHORT_CHIPS[studentProfile.cadre.academicStage]}
                    </span>
                    {!isOnline && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/60 bg-amber-950/70 px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase text-amber-200">
                        <WifiOff className="h-3 w-3 text-amber-300" />
                        Offline
                      </span>
                    )}
                  </div>
                </div>

                {admin && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAdmin();
                      setDrawerOpen(false);
                    }}
                    className="btn-gold-sweep mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#C9A962]/60 bg-[#1E293B] px-3 text-xs font-extrabold text-[#F5E6B3] active:scale-[0.98]"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#C9A962]" />
                    <span>Admin Control Suite</span>
                  </button>
                )}

                <nav aria-label="Mobile navigation" className="mt-4 flex-1 space-y-1.5">
                  {PRIMARY_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3 text-left text-xs font-semibold transition active:scale-[0.98] ${
                          active
                            ? 'border-[#C9A962]/70 bg-[#C9A962]/15 text-[#F5E6B3]'
                            : 'border-slate-800 bg-[#1E293B]/60 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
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
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-slate-800 bg-[#1E293B]/60 px-3 text-left text-xs font-semibold text-slate-100 active:scale-[0.98]"
                    >
                      <FileCheck2 className="h-4 w-4 shrink-0 text-[#C9A962]" />
                      <span>Full Mock (100Q)</span>
                    </button>
                  )}

                  {onOpenLiveNews && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenLiveNews();
                        setDrawerOpen(false);
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-[#C9A962]/45 bg-[#1E293B]/80 px-3 text-left text-xs font-semibold text-[#F5E6B3] active:scale-[0.98]"
                    >
                      <span
                        aria-hidden="true"
                        className="live-beacon h-2 w-2 shrink-0 rounded-full bg-[#10B981]"
                      />
                      <Newspaper className="h-4 w-4 shrink-0 text-[#C9A962]" />
                      <span>Live Current Affairs</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onOpenMarksCard();
                      setDrawerOpen(false);
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-slate-800 bg-[#1E293B]/60 px-3 text-left text-xs font-semibold text-slate-200 active:scale-[0.98]"
                  >
                    <Award className="h-4 w-4 shrink-0 text-[#C9A962]" />
                    <span>Official Marks Card</span>
                  </button>

                  {onOpenCertificates && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenCertificates();
                        setDrawerOpen(false);
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-slate-800 bg-[#1E293B]/60 px-3 text-left text-xs font-semibold text-amber-200 active:scale-[0.98]"
                    >
                      <GraduationCap className="h-4 w-4 shrink-0 text-[#C9A962]" />
                      <span>Rank &amp; Grand Certificates</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleNavigate('research')}
                    className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3 text-left text-xs font-semibold transition active:scale-[0.98] ${
                      activeView === 'research'
                        ? 'border-[#C9A962]/70 bg-[#C9A962]/15 text-[#F5E6B3]'
                        : 'border-slate-800 bg-[#1E293B]/60 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <FileText className="h-4 w-4 shrink-0" />
                    <span>Policy Hub</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onReportIssue();
                      setDrawerOpen(false);
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 text-left text-xs font-semibold text-amber-200 active:scale-[0.98]"
                  >
                    <MailPlus className="h-4 w-4 shrink-0" />
                    <span>Report Issue</span>
                  </button>
                </nav>

                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    onSignOut();
                  }}
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/30 px-3 text-xs font-bold text-rose-300 transition hover:bg-rose-950/50 active:scale-[0.98]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </aside>
            </div>,
            document.body,
          )}

        {/* Second Row: Strict Single-Line Desktop/Tablet Nav Strip (zero wrapping onto a 3rd row) */}
        <nav
          aria-label="Primary Navigation"
          className="no-scrollbar hidden items-center justify-center gap-1.5 overflow-x-auto border-t border-slate-800/80 py-1.5 lg:flex lg:flex-nowrap"
        >
          <div className="flex flex-nowrap items-center gap-0.5 xl:gap-1">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  data-active={active ? 'true' : undefined}
                  className={`nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1.5 text-[11px] font-medium transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 xl:px-2.5 xl:text-xs ${
                    active
                      ? 'border-[#C9A962]/50 bg-[#C9A962]/15 font-semibold text-[#F5E6B3]'
                      : 'border-transparent text-slate-300 hover:bg-[#1E293B] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {onOpenFullMock && (
              <button
                type="button"
                onClick={onOpenFullMock}
                className="nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2 py-1.5 text-[11px] font-medium text-slate-200 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-[#1E293B] hover:text-[#F5E6B3] xl:px-2.5 xl:text-xs"
              >
                <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
                <span>Full Mock (100Q)</span>
              </button>
            )}

            {onOpenLiveNews && (
              <button
                type="button"
                onClick={onOpenLiveNews}
                className="nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C9A962]/40 bg-[#1E293B]/90 px-2 py-1.5 text-[11px] font-medium text-[#F5E6B3] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-[#1E293B] xl:px-2.5 xl:text-xs"
              >
                <span
                  aria-hidden="true"
                  className="live-beacon h-2 w-2 shrink-0 rounded-full bg-[#10B981]"
                />
                <Newspaper className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
                <span>Live News</span>
              </button>
            )}
          </div>

          {/* Secondary Utilities Slot */}
          <div className="ml-1 flex shrink-0 flex-nowrap items-center gap-1 border-l border-slate-700/60 pl-2">
            <button
              type="button"
              onClick={() => handleNavigate('research')}
              data-active={activeView === 'research' ? 'true' : undefined}
              className={`nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1.5 text-[11px] font-medium transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 xl:px-2.5 xl:text-xs ${
                activeView === 'research'
                  ? 'border-[#C9A962]/50 bg-[#C9A962]/15 font-semibold text-[#F5E6B3]'
                  : 'border-transparent text-slate-300 hover:bg-[#1E293B] hover:text-white'
              }`}
            >
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span>Policy Hub</span>
            </button>

            <button
              type="button"
              onClick={onReportIssue}
              className="nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-1.5 text-[11px] font-medium text-amber-200 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-amber-500/20 xl:px-2.5 xl:text-xs"
            >
              <MailPlus className="h-3.5 w-3.5 shrink-0" />
              <span>Report Issue</span>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
