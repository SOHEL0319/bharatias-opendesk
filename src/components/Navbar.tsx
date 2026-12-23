import { useEffect, useState } from 'react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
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
  PieChart,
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
  onOpenSyllabusTracker?: () => void;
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
  onOpenSyllabusTracker,
  onOpenSaved,
  savedBookmarksCount = 0,
  onOpenFullMock,
  onOpenProfile,
  onReportIssue,
  onSignOut,
  onToggleTheme,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { shouldRender: renderDrawer, isClosing: drawerClosing } = useAnimatedPresence(
    drawerOpen,
    170,
  );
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
        {/* Top Row: Brand & Account Bar */}
        <div className="flex h-14 min-w-0 items-center justify-between gap-1.5 sm:h-16 sm:gap-2.5">
          {/* Left Wordmark with subtle hover shine */}
          <div className="group flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <img
              src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
              alt="BharatIAS OpenDesk"
              className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-0.5 shadow-xs transition-all duration-200 group-hover:scale-[1.03] group-hover:shadow-[0_0_16px_rgba(201,169,98,0.45)] sm:h-9 sm:w-9"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight text-white transition-colors duration-200 group-hover:text-[#F5E6B3] sm:text-base lg:text-lg">
                BharatIAS <span className="text-[#C9A962]">OpenDesk</span>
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

          {/* Right Account & Quick Icon Controls */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <div className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-[#C9A962]/50 bg-[#C9A962]/10 px-1.5 font-mono-code text-[10px] font-extrabold text-[#F5E6B3] sm:h-9 sm:gap-1.5 sm:px-2.5 sm:text-[11px]">
              <Flame className="h-3 w-3 shrink-0 text-[#C9A962] sm:h-3.5 sm:w-3.5" />
              <span className="whitespace-nowrap sm:hidden">{levelLabel}</span>
              <span className="hidden whitespace-nowrap sm:inline">
                {rankLabel} · {levelLabel}
              </span>
            </div>

            {!isOnline && (
              <span
                title="Offline Mode: Cached notes, quizzes, and local backup remain available"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-amber-400/60 bg-amber-950/70 px-2 font-mono-code text-[10px] font-bold uppercase tracking-wider text-amber-200 sm:h-9"
              >
                <WifiOff className="h-3.5 w-3.5 text-amber-300" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}

            {admin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="btn-gold-sweep hidden min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C9A962]/60 bg-[#1E293B] px-2.5 text-xs font-extrabold text-[#F5E6B3] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962] lg:inline-flex"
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
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-[#1E293B] px-2 text-xs font-bold text-[#F5E6B3] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 sm:px-2.5"
              >
                <Bookmark className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
                <span className="hidden xl:inline">Saved</span>
                <span className="rounded-full bg-[#C9A962] px-1.5 py-px font-mono-code text-[10px] font-extrabold text-[#0F172A]">
                  {savedBookmarksCount}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenMarksCard}
              title="View & Print Official Marks Card"
              aria-label="View and Print Official Marks Card"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#1E293B] text-[#C9A962] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-slate-700"
            >
              <Award className="h-4 w-4" />
            </button>

            {onOpenCertificates && (
              <button
                type="button"
                onClick={onOpenCertificates}
                title="Rank & Grand Completion Certificates"
                aria-label="Rank and Grand Completion Certificates"
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#1E293B] text-amber-200 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-slate-700 sm:inline-flex"
              >
                <GraduationCap className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle dark mode"
              title="Toggle theme"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#1E293B] text-amber-300 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-slate-700"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((open) => !open)}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              className={`${drawerOpen ? 'btn-close-spin' : ''} inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#1E293B] text-amber-300 transition hover:border-[#C9A962]/60 lg:hidden`}
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Hamburger Drawer */}
        {renderDrawer && (
          <div
            className={`${
              drawerClosing ? 'anim-panel-close' : 'anim-panel-open'
            } space-y-3 border-t border-slate-800 px-1 py-3 lg:hidden`}
          >
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onOpenProfile();
                  setDrawerOpen(false);
                }}
                title="Edit your cadre profile"
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md text-left"
              >
                {renderAvatarCircle('h-8 w-8')}
                <div className="min-w-0 flex-1">
                  <p className="truncate whitespace-nowrap text-xs font-bold text-white">
                    {resolvedDisplayName}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <p className="font-mono-code whitespace-nowrap text-[11px] text-amber-300">
                      {studentProfile.aspirantRollId}
                      {cloudSyncing ? ' · Sync' : ''}
                    </p>
                    <span className="rounded border border-amber-400/40 bg-amber-400/15 px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wider text-amber-200">
                      {ACADEMIC_STAGE_SHORT_CHIPS[studentProfile.cadre.academicStage]}
                    </span>
                  </div>
                  <p className="whitespace-nowrap text-[8px] font-bold uppercase tracking-wide text-slate-400">
                    Profile · Edit cadre
                  </p>
                </div>
              </button>
              {admin && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAdmin();
                    setDrawerOpen(false);
                  }}
                  className="btn-gold-sweep inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C9A962]/60 bg-[#1E293B] px-3 text-xs font-extrabold text-[#F5E6B3]"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#C9A962]" />
                  <span>Admin Control</span>
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-700 text-slate-300"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>

            <nav
              aria-label="Mobile and tablet navigation"
              className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-3"
            >
              {PRIMARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-3 text-left text-xs font-semibold ${
                      active
                        ? 'border-[#C9A962]/70 bg-[#C9A962]/15 text-[#F5E6B3]'
                        : 'border-slate-700 bg-[#1E293B] text-slate-200 hover:bg-slate-800'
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
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C9A962]/45 bg-[#1E293B] px-3 text-left text-xs font-bold text-slate-100"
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
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C9A962]/55 bg-[#1E293B] px-3 text-left text-xs font-bold text-[#F5E6B3]"
                >
                  <span
                    aria-hidden="true"
                    className="live-beacon h-2 w-2 shrink-0 rounded-full bg-[#10B981]"
                  />
                  <Newspaper className="h-4 w-4 shrink-0 text-[#C9A962]" />
                  <span>Live News</span>
                </button>
              )}

              {onOpenSyllabusTracker && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenSyllabusTracker();
                    setDrawerOpen(false);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C9A962]/45 bg-[#1E293B] px-3 text-left text-xs font-bold text-slate-100"
                >
                  <PieChart className="h-4 w-4 shrink-0 text-[#C9A962]" />
                  <span>Syllabus Tracker</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleNavigate('research')}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-3 text-left text-xs font-semibold ${
                  activeView === 'research'
                    ? 'border-[#C9A962]/70 bg-[#C9A962]/15 text-[#F5E6B3]'
                    : 'border-slate-700 bg-[#1E293B] text-slate-200 hover:bg-slate-800'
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
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 text-left text-xs font-semibold text-amber-200"
              >
                <MailPlus className="h-4 w-4 shrink-0" />
                <span>Report Issue</span>
              </button>

              {onOpenCertificates && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenCertificates();
                    setDrawerOpen(false);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-amber-500/60 bg-amber-500/10 px-3 text-left text-xs font-bold text-amber-200 sm:col-span-2 md:col-span-3"
                >
                  <GraduationCap className="h-4 w-4 shrink-0" />
                  <span>Rank &amp; Grand Certificates</span>
                </button>
              )}
            </nav>
          </div>
        )}

        {/* Second Row: Strict Single-Line Desktop/Tablet Nav Strip (zero wrapping onto a 3rd row) */}
        <nav
          aria-label="Primary Navigation"
          className="no-scrollbar hidden items-center justify-between gap-2 overflow-x-auto border-t border-slate-800/80 py-1.5 lg:flex lg:flex-nowrap"
        >
          <div className="flex flex-nowrap items-center gap-1">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  data-active={active ? 'true' : undefined}
                  className={`nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs font-medium transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 ${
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
                className="nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-[#1E293B] hover:text-[#F5E6B3]"
              >
                <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
                <span>Full Mock (100Q)</span>
              </button>
            )}

            {onOpenLiveNews && (
              <button
                type="button"
                onClick={onOpenLiveNews}
                className="nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C9A962]/40 bg-[#1E293B]/90 px-2.5 py-1.5 text-xs font-medium text-[#F5E6B3] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-[#1E293B]"
              >
                <span
                  aria-hidden="true"
                  className="live-beacon h-2 w-2 shrink-0 rounded-full bg-[#10B981]"
                />
                <Newspaper className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
                <span>Live News</span>
              </button>
            )}

            {onOpenSyllabusTracker && (
              <button
                type="button"
                onClick={onOpenSyllabusTracker}
                className="nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-[#1E293B] hover:text-[#F5E6B3]"
              >
                <PieChart className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
                <span>Syllabus Tracker</span>
              </button>
            )}
          </div>

          {/* Right-aligned Secondary Utilities Slot */}
          <div className="ml-auto flex shrink-0 flex-nowrap items-center gap-1 border-l border-slate-800/80 pl-2">
            <button
              type="button"
              onClick={() => handleNavigate('research')}
              data-active={activeView === 'research' ? 'true' : undefined}
              className={`nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-xs font-medium transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 ${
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
              className="nav-link-underline inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition-all duration-200 hover:-translate-y-[1px] hover:border-[#C9A962]/60 hover:bg-amber-500/20"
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
