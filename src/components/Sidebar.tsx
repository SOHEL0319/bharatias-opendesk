import { useState } from 'react';
import {
  BarChart3,
  BookMarked,
  Briefcase,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Cpu,
  Gift,
  Headphones,
  Info,
  Landmark,
  LayoutDashboard,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { sanitizeAssetUrl } from '../utils/security';
import { AppView } from './Navbar';

interface SidebarProps {
  activeView: AppView;
  admin: boolean;
  onNavigate: (view: AppView) => void;
  onOpenFullMock?: () => void;
  onOpenLiveNews?: () => void;
  onOpenConnectAi?: () => void;
  onOpenAdmin: () => void;
  specialPartnerActive?: boolean;
  specialAdminActive?: boolean;
  onOpenSpecialSurprise?: () => void;
  onOpenSpecialStudio?: () => void;
}

interface SidebarNavItem {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  active?: boolean;
  badgeDot?: boolean;
  onClick: () => void;
}

export function Sidebar({
  activeView,
  admin,
  onNavigate,
  onOpenFullMock,
  onOpenLiveNews,
  onOpenConnectAi,
  onOpenAdmin,
  specialPartnerActive = false,
  specialAdminActive = false,
  onOpenSpecialSurprise,
  onOpenSpecialStudio,
}: SidebarProps) {
  // Desktop starts expanded; tablet can toggle smoothly anytime
  const [collapsed, setCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerWidth < 1024 : false,
  );

  const studyItems: SidebarNavItem[] = [
    {
      id: 'daily',
      label: 'Level Desk',
      icon: LayoutDashboard,
      active: activeView === 'daily',
      onClick: () => onNavigate('daily'),
    },
    {
      id: 'roadmap',
      label: '730-Level Map',
      icon: CalendarDays,
      active: activeView === 'roadmap',
      onClick: () => onNavigate('roadmap'),
    },
    {
      id: 'maps',
      label: 'Visual Maps',
      icon: Compass,
      active: activeView === 'maps',
      onClick: () => onNavigate('maps'),
    },
    {
      id: 'library',
      label: 'Open Library',
      icon: BookMarked,
      active: activeView === 'library',
      onClick: () => onNavigate('library'),
    },
    {
      id: 'research',
      label: 'Policy Hub',
      icon: Landmark,
      active: activeView === 'research',
      onClick: () => onNavigate('research'),
    },
    {
      id: 'progress',
      label: 'My Progress',
      icon: BarChart3,
      active: activeView === 'progress',
      onClick: () => onNavigate('progress'),
    },
  ];

  const practiceItems: SidebarNavItem[] = [
    {
      id: 'mains',
      label: 'Mains Pad',
      icon: PenTool,
      active: activeView === 'mains',
      onClick: () => onNavigate('mains'),
    },
    {
      id: 'cases',
      label: 'Case Files',
      icon: Briefcase,
      active: activeView === 'cases',
      onClick: () => onNavigate('cases'),
    },
    {
      id: 'interview',
      label: 'Interview Board',
      icon: ClipboardList,
      active: activeView === 'interview',
      onClick: () => onNavigate('interview'),
    },
    ...(onOpenFullMock
      ? [
          {
            id: 'full_mock',
            label: 'Full Mock (100Q)',
            icon: ClipboardCheck,
            onClick: onOpenFullMock,
          },
        ]
      : []),
  ];

  const updateItems: SidebarNavItem[] = onOpenLiveNews
    ? [
        {
          id: 'live_news',
          label: 'Live News',
          icon: Newspaper,
          badgeDot: true,
          onClick: onOpenLiveNews,
        },
      ]
    : [];

  const moreItems: SidebarNavItem[] = [
    ...(onOpenConnectAi && !specialPartnerActive
      ? [
          {
            id: 'connect_ai',
            label: 'Connect AI',
            icon: Cpu,
            onClick: onOpenConnectAi,
          },
        ]
      : []),
    {
      id: 'refer',
      label: 'Share',
      icon: Share2,
      active: activeView === 'refer',
      onClick: () => onNavigate('refer'),
    },
    {
      id: 'support',
      label: 'Help & Support',
      icon: Headphones,
      active: activeView === 'support',
      onClick: () => onNavigate('support'),
    },
    {
      id: 'about',
      label: 'About Us',
      icon: Info,
      active: activeView === 'about',
      onClick: () => onNavigate('about'),
    },
    {
      id: 'privacy',
      label: 'Privacy Policy',
      icon: ShieldCheck,
      active: activeView === 'privacy',
      onClick: () => onNavigate('privacy'),
    },
  ];

  const renderNavButton = (item: SidebarNavItem) => {
    const Icon = item.icon;
    const isActive = Boolean(item.active);

    return (
      <button
        key={item.id}
        type="button"
        onClick={item.onClick}
        title={collapsed ? item.label : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={`group relative flex min-h-[42px] w-full items-center rounded-xl text-left text-[13px] transition-colors duration-200 active:scale-[0.98] ${
          collapsed ? 'justify-center px-2' : 'gap-3 px-3'
        } ${
          isActive
            ? 'border-l-2 border-indigo-600 bg-indigo-50 font-semibold text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
            : 'font-medium text-slate-600 hover:bg-indigo-50/60 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300'
        }`}
      >
        <span className="relative flex shrink-0 items-center justify-center">
          <Icon
            className={`h-4 w-4 transition-colors ${
              isActive
                ? 'text-indigo-600 dark:text-indigo-300'
                : 'text-slate-400 group-hover:text-indigo-600 dark:text-slate-400 dark:group-hover:text-indigo-300'
            }`}
            strokeWidth={1.75}
          />
          {item.badgeDot && (
            <span
              aria-hidden="true"
              className="live-beacon absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
            />
          )}
        </span>
        {!collapsed && <span className="min-w-0 truncate">{item.label}</span>}
      </button>
    );
  };

  const renderGroup = (title: string, items: SidebarNavItem[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1">
        {!collapsed ? (
          <p className="px-3 pb-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {title}
          </p>
        ) : (
          <div className="mx-3 my-2 border-t border-slate-200/70 dark:border-slate-800" />
        )}
        {items.map(renderNavButton)}
      </div>
    );
  };

  return (
    <aside
      aria-label="Workspace Sidebar"
      className={`sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-slate-200/80 bg-white transition-[width] duration-200 ease-out md:flex dark:border-slate-800 dark:bg-slate-900 ${
        collapsed ? 'w-[76px]' : 'w-64'
      }`}
    >
      {/* Top Brand Block */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-slate-200/70 dark:border-slate-800 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        {!collapsed && (
          <button
            type="button"
            onClick={() => {
              onNavigate('daily');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="Go to BharatIAS Home"
            className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl py-1 pr-1.5 text-left transition active:scale-[0.98]"
          >
            <img
              src={sanitizeAssetUrl('/ias-opendesk-logo.png') ?? undefined}
              alt="BharatIAS OpenDesk"
              className="h-9 w-9 shrink-0 rounded-full border border-slate-200 bg-white object-contain p-0.5 shadow-xs dark:border-slate-700"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-base font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                BharatIAS
              </p>
              <p className="truncate font-mono-code text-[10px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#C9A962]">
                OpenDesk
              </p>
            </div>
          </button>
        )}

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>
      </div>

      {/* Scrollable Main Navigation Groups */}
      <div className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {renderGroup('STUDY', studyItems)}
        {renderGroup('PRACTICE', practiceItems)}
        {renderGroup('UPDATES', updateItems)}
      </div>

      {/* Bottom MORE Group & Compact Admin Link */}
      <div className="shrink-0 space-y-2 border-t border-slate-200/70 px-3 py-3 dark:border-slate-800">
        {renderGroup('MORE', moreItems)}
        {specialPartnerActive &&
          onOpenSpecialSurprise &&
          renderNavButton({
            id: 'special_surprise',
            label: 'Open When...',
            icon: Gift,
            onClick: onOpenSpecialSurprise,
          })}
        {specialAdminActive &&
          onOpenSpecialStudio &&
          renderNavButton({
            id: 'special_studio',
            label: 'Surprise Studio',
            icon: Sparkles,
            onClick: onOpenSpecialStudio,
          })}
        {admin &&
          renderNavButton({
            id: 'admin',
            label: 'Admin',
            icon: Shield,
            onClick: onOpenAdmin,
          })}
      </div>
    </aside>
  );
}
