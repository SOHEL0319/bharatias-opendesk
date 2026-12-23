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
  PenTool,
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
  onOpenMainsPad?: () => void;
  onOpenFullMock?: () => void;
  onOpenProfile: () => void;
  onReportIssue: () => void;
  onSignOut: () => void;
  onToggleTheme: () => void;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'daily', label: 'Level Desk', icon: LayoutDashboard },
  { id: 'maps', label: 'Visual Maps', icon: Compass },
  { id: 'library', label: 'Open Library', icon: BookMarked },
  { id: 'research', label: 'Policy Hub', icon: FileText },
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
  onOpenMainsPad,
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
  const [scrolled, setScrolled] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.scrollY > 12 : false,
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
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
        className={`${sizeClass} shrink-0 rounded-full border border-amber-500/60 object-cover`}
      />
    ) : (
      <span
        className={`inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-full border border-amber-500/60 bg-[#0F172A] font-mono-code text-[10px] font-extrabold text-amber-300`}
      >
        {initials}
      </span>
    );

  const handleNavigate = (view: AppView) => {
    onNavigate(view);
    setDrawerOpen(false);
  };

  const candidateDossier = (
    <div className="flex min-w-0 items-center gap-2.5 rounded-lg border border-slate-700 bg-[#1E293B] px-2.5 py-1.5">
      <button
        type="button"
        onClick={onOpenProfile}
        title="Edit your cadre profile"
        aria-label="Edit your cadre profile"
        className="flex min-w-0 items-center gap-2.5 rounded-md text-left hover:text-amber-200"
      >
        {renderAvatarCircle('h-7 w-7')}
        <div className="hidden min-w-0 flex-col leading-tight md:flex">
          <span className="max-w-[78px] truncate whitespace-nowrap text-[10px] font-bold text-white lg:max-w-[130px] lg:text-[11px]" title={resolvedDisplayName}>
            {resolvedDisplayName}
          </span>
          <div className="flex items-center gap-1">
            <span className="font-mono-code whitespace-nowrap text-[9px] text-amber-300 lg:text-[11px]">
              {studentProfile.aspirantRollId}{cloudSyncing ? ' · Sync' : ''}
            </span>
            <span className="rounded border border-amber-400/40 bg-amber-400/15 px-1 py-px text-[8px] font-extrabold uppercase tracking-wider text-amber-200">
              {ACADEMIC_STAGE_SHORT_CHIPS[studentProfile.cadre.academicStage]}
            </span>
          </div>
          <span className="whitespace-nowrap text-[8px] font-bold uppercase tracking-wide text-slate-400">Profile</span>
        </div>
      </button>
      <button
        type="button"
        onClick={onSignOut}
        title="Sign out"
        aria-label="Sign out"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center whitespace-nowrap rounded-md text-slate-400 hover:bg-slate-700 hover:text-rose-300"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <header
      className={`sticky top-0 z-30 w-full max-w-full overflow-x-hidden border-b text-white transition-all duration-300 ${
        scrolled
          ? 'border-[#C9A962]/60 bg-[#0F172A]/90 shadow-md backdrop-blur-md'
          : 'border-[#B45309]/50 bg-[#0F172A] shadow-sm'
      }`}
    >
      <div className="mx-auto max-w-7xl px-2.5 sm:px-6">
        <div className="flex h-14 min-w-0 items-center justify-between gap-1.5 sm:h-16 sm:gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <img
              src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
              alt="BharatIAS OpenDesk"
              className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-0.5 transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_16px_rgba(201,169,98,0.4)] sm:h-10 sm:w-10"
              onError={(event) => { event.currentTarget.style.display = 'none'; }}
            />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight text-white sm:text-base lg:text-lg">
                BharatIAS <span className="text-amber-400">OpenDesk</span>
              </h1>
              <p className="hidden truncate text-[9px] font-semibold uppercase tracking-wide text-slate-300 md:block">
                AN INITIATIVE BY M.R.S. — MINDS REIMAGINING SOCIETY
                <img
                  src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
                  alt=""
                  onError={(event) => { event.currentTarget.style.display = 'none'; }}
                  className="ml-1 hidden h-4 w-4 rounded object-cover align-middle lg:inline-block"
                />
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <div className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-amber-500/50 bg-amber-500/10 px-1.5 font-mono-code text-[10px] font-extrabold text-amber-300 sm:h-9 sm:gap-1.5 sm:px-2 sm:text-[11px]">
              <Flame className="h-3 w-3 shrink-0 text-amber-400 sm:h-3.5 sm:w-3.5" />
              <span className="whitespace-nowrap sm:hidden">{levelLabel}</span>
              <span className="hidden whitespace-nowrap sm:inline">{rankLabel} • {levelLabel}</span>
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
                className="btn-luxury btn-gold-sweep nav-cta-pulse hidden min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#B45309] bg-[#1E293B] px-3 text-xs font-extrabold text-amber-300 hover:bg-slate-700 lg:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Admin Control</span>
              </button>
            )}

            <div className="hidden shrink-0 md:flex">{candidateDossier}</div>

            <button
              type="button"
              onClick={onOpenMarksCard}
              title="View & Print Marks Card"
              aria-label="View & Print Marks Card"
              className={`btn-luxury ${!admin ? 'nav-cta-pulse' : ''} inline-flex h-8 w-8 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-[#B45309] bg-[#1E293B] text-amber-300 hover:bg-slate-700 sm:h-9 sm:w-9`}
            >
              <Award className="h-4 w-4" />
            </button>
            {onOpenCertificates && (
              <button
                type="button"
                onClick={onOpenCertificates}
                title="Rank & Grand Completion Certificates"
                aria-label="Rank and Grand Completion Certificates"
                className="btn-luxury hidden h-8 w-8 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-amber-500/60 bg-[#1E293B] text-amber-200 hover:bg-slate-700 sm:inline-flex sm:h-9 sm:w-9"
              >
                <GraduationCap className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle dark mode"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-slate-700 bg-[#1E293B] text-amber-300 transition hover:bg-slate-700 sm:h-9 sm:w-9"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((open) => !open)}
              aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={drawerOpen}
              className={`${drawerOpen ? 'btn-close-spin' : ''} inline-flex h-10 w-10 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-slate-700 bg-[#1E293B] text-amber-300 transition sm:h-9 sm:w-9 lg:hidden`}
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {renderDrawer && (
          <div className={`${drawerClosing ? 'anim-panel-close' : 'anim-panel-open'} space-y-3 border-t border-slate-800 px-1 py-3 lg:hidden`}>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => { onOpenProfile(); setDrawerOpen(false); }}
                title="Edit your cadre profile"
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md text-left"
              >
                {renderAvatarCircle('h-8 w-8')}
                <div className="min-w-0 flex-1">
                  <p className="truncate whitespace-nowrap text-xs font-bold text-white">{resolvedDisplayName}</p>
                  <div className="flex items-center gap-1.5">
                    <p className="font-mono-code whitespace-nowrap text-[11px] text-amber-300">{studentProfile.aspirantRollId}{cloudSyncing ? ' · Sync' : ''}</p>
                    <span className="rounded border border-amber-400/40 bg-amber-400/15 px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wider text-amber-200">
                      {ACADEMIC_STAGE_SHORT_CHIPS[studentProfile.cadre.academicStage]}
                    </span>
                  </div>
                  <p className="whitespace-nowrap text-[8px] font-bold uppercase tracking-wide text-slate-400">Profile · Edit cadre</p>
                </div>
              </button>
              {admin && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAdmin();
                    setDrawerOpen(false);
                  }}
                  className="btn-luxury btn-gold-sweep inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#B45309] bg-amber-500/15 px-3 text-xs font-extrabold text-amber-300 hover:bg-amber-500/25"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Admin Control</span>
                </button>
              )}
              <button type="button" onClick={onSignOut} aria-label="Sign out" className="inline-flex h-10 w-10 shrink-0 items-center justify-center whitespace-nowrap rounded-md border border-slate-700 text-slate-300">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
            <p className="flex flex-wrap items-center gap-1.5 break-words text-[9px] font-semibold uppercase tracking-wide text-slate-400">
              <img
                src={sanitizeAssetUrl('/mrs-logo.png') ?? undefined}
                alt=""
                onError={(event) => { event.currentTarget.style.display = 'none'; }}
                className="h-4 w-4 shrink-0 rounded object-cover"
              />
              <span>AN INITIATIVE BY M.R.S. — MINDS REIMAGINING SOCIETY</span>
            </p>
            <nav aria-label="Mobile and tablet navigation" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <div key={item.id} className="contents">
                    <button
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-md border px-3 text-left text-xs font-semibold ${active ? 'border-amber-500/70 bg-amber-500/15 text-amber-300' : 'border-slate-700 bg-[#1E293B] text-slate-200 hover:bg-slate-800'}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                {item.id === 'library' && (
                  <>
                    {onOpenLiveNews && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenLiveNews();
                          setDrawerOpen(false);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C9A962]/60 bg-[#1E293B] px-3 text-left text-xs font-bold text-[#F5E6B3] hover:border-[#C9A962]"
                      >
                        <span
                          aria-hidden="true"
                          className="live-beacon h-2 w-2 shrink-0 rounded-full bg-emerald-400"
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
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C9A962]/50 bg-[#1E293B] px-3 text-left text-xs font-bold text-slate-100 hover:border-[#C9A962] hover:text-[#C9A962]"
                      >
                        <PieChart className="h-4 w-4 shrink-0 text-[#C9A962]" />
                        <span>Syllabus Tracker</span>
                      </button>
                    )}
                    {onOpenMainsPad && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenMainsPad();
                          setDrawerOpen(false);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C9A962]/50 bg-[#1E293B] px-3 text-left text-xs font-bold text-slate-100 hover:border-[#C9A962]"
                      >
                        <PenTool className="h-4 w-4 shrink-0 text-[#C9A962]" />
                        <span>Mains Pad</span>
                      </button>
                    )}
                    {onOpenFullMock && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenFullMock();
                          setDrawerOpen(false);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C9A962]/50 bg-[#1E293B] px-3 text-left text-xs font-bold text-slate-100 hover:border-[#C9A962]"
                      >
                        <FileCheck2 className="h-4 w-4 shrink-0 text-[#C9A962]" />
                        <span>Full Mock (100Q)</span>
                      </button>
                    )}
                    {onOpenSaved && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenSaved();
                          setDrawerOpen(false);
                        }}
                        className="inline-flex min-h-[44px] items-center justify-between gap-2 rounded-md border border-[#C9A962]/50 bg-[#1E293B] px-3 text-left text-xs font-bold text-slate-100 hover:border-[#C9A962]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Bookmark className="h-4 w-4 shrink-0 text-[#C9A962]" />
                          <span>Saved</span>
                        </span>
                        <span className="rounded-full bg-[#C9A962] px-1.5 py-0.5 font-mono-code text-[10px] font-extrabold text-[#0F172A]">
                          {savedBookmarksCount}
                        </span>
                      </button>
                    )}
                    {item.id === 'library' && (
                      <button
                        type="button"
                        onClick={() => { onReportIssue(); setDrawerOpen(false); }}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 text-left text-xs font-semibold text-amber-200"
                      >
                        <MailPlus className="h-4 w-4 shrink-0" /> Report Issue
                      </button>
                    )}
                  </>
                )}
                  </div>
                );
              })}
              {admin && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAdmin();
                    setDrawerOpen(false);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#B45309] bg-amber-500/15 px-3 text-left text-xs font-extrabold text-amber-300 sm:col-span-2 md:col-span-3"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Admin Control Dashboard</span>
                </button>
              )}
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

        <nav
          aria-label="Primary Navigation"
          className="no-scrollbar flex snap-x snap-mandatory items-center gap-1.5 overflow-x-auto border-t border-slate-800/80 py-2 sm:flex-wrap sm:gap-1.5 sm:overflow-visible"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <div key={item.id} className="contents">
                <button
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  data-active={active ? 'true' : undefined}
                  className={`btn-luxury nav-link-underline inline-flex min-h-[40px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-xs font-semibold sm:min-h-[44px] lg:min-h-9 ${active ? 'border-amber-500/70 bg-amber-500/15 text-amber-300' : 'border-transparent text-slate-300 hover:border-slate-700 hover:bg-[#1E293B] hover:text-white'}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
                {item.id === 'library' && (
                  <button
                    type="button"
                    onClick={onReportIssue}
                    className="btn-luxury nav-link-underline inline-flex min-h-[40px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 sm:min-h-[44px] lg:min-h-9"
                  >
                    <MailPlus className="h-3.5 w-3.5 shrink-0" />
                    <span>Report Issue</span>
                  </button>
                )}
              </div>
            );
          })}
          {onOpenLiveNews && (
            <button
              type="button"
              onClick={onOpenLiveNews}
              className="btn-luxury nav-link-underline inline-flex min-h-[40px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C9A962]/55 bg-[#1E293B] px-2.5 text-xs font-bold text-[#F5E6B3] hover:border-[#C9A962] hover:bg-slate-700 sm:min-h-[44px] lg:min-h-9"
            >
              <span
                aria-hidden="true"
                className="live-beacon h-2 w-2 shrink-0 rounded-full bg-emerald-400"
              />
              <Newspaper className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
              <span>Live News</span>
            </button>
          )}
          {onOpenSyllabusTracker && (
            <button
              type="button"
              onClick={onOpenSyllabusTracker}
              className="btn-luxury nav-link-underline inline-flex min-h-[40px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C9A962]/45 bg-[#1E293B] px-2.5 text-xs font-bold text-[#F5F2EB] hover:border-[#C9A962] hover:text-[#C9A962] sm:min-h-[44px] lg:min-h-9"
            >
              <PieChart className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
              <span>Syllabus Tracker</span>
            </button>
          )}
          {onOpenMainsPad && (
            <button
              type="button"
              onClick={onOpenMainsPad}
              className="btn-luxury nav-link-underline inline-flex min-h-[40px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C9A962]/45 bg-[#1E293B] px-2.5 text-xs font-semibold text-[#F5F2EB] hover:border-[#C9A962] hover:text-[#C9A962] sm:min-h-[44px] lg:min-h-9"
            >
              <PenTool className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
              <span>Mains Pad</span>
            </button>
          )}
          {onOpenFullMock && (
            <button
              type="button"
              onClick={onOpenFullMock}
              className="btn-luxury nav-link-underline inline-flex min-h-[40px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C9A962]/45 bg-[#1E293B] px-2.5 text-xs font-semibold text-[#F5F2EB] hover:border-[#C9A962] hover:text-[#C9A962] sm:min-h-[44px] lg:min-h-9"
            >
              <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
              <span>Full Mock (100Q)</span>
            </button>
          )}
          {onOpenSaved && (
            <button
              type="button"
              onClick={onOpenSaved}
              className="btn-luxury nav-link-underline inline-flex min-h-[40px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-md border border-[#C9A962]/55 bg-[#1E293B] px-2.5 text-xs font-bold text-[#F5E6B3] hover:border-[#C9A962] sm:min-h-[44px] lg:min-h-9"
            >
              <Bookmark className="h-3.5 w-3.5 shrink-0 text-[#C9A962]" />
              <span>Saved</span>
              <span className="rounded-full bg-[#C9A962] px-1.5 py-0.5 font-mono-code text-[10px] font-extrabold text-[#0F172A]">
                {savedBookmarksCount}
              </span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
