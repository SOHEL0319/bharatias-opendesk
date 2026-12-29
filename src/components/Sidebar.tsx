import { type CSSProperties, useState } from 'react';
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
  Heart,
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
import {
  PARTNER_ACTION_LABELS,
  PARTNER_VIEW_TITLES,
} from '../utils/specialMode';
import { AppView } from './Navbar';
import {
  SpecialDrawerFloraBackdrop,
  SpecialDrawerLoveCard,
} from './SpecialAtmosphere';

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
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.daily : 'Level Desk',
      icon: LayoutDashboard,
      active: activeView === 'daily',
      onClick: () => onNavigate('daily'),
    },
    {
      id: 'roadmap',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.roadmap : '730-Level Map',
      icon: CalendarDays,
      active: activeView === 'roadmap',
      onClick: () => onNavigate('roadmap'),
    },
    {
      id: 'maps',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.maps : 'Visual Maps',
      icon: Compass,
      active: activeView === 'maps',
      onClick: () => onNavigate('maps'),
    },
    {
      id: 'library',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.library : 'Open Library',
      icon: BookMarked,
      active: activeView === 'library',
      onClick: () => onNavigate('library'),
    },
    {
      id: 'research',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.research : 'Policy Hub',
      icon: Landmark,
      active: activeView === 'research',
      onClick: () => onNavigate('research'),
    },
    {
      id: 'progress',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.progress : 'My Progress',
      icon: BarChart3,
      active: activeView === 'progress',
      onClick: () => onNavigate('progress'),
    },
  ];

  const practiceItems: SidebarNavItem[] = [
    {
      id: 'mains',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.mains : 'Mains Pad',
      icon: PenTool,
      active: activeView === 'mains',
      onClick: () => onNavigate('mains'),
    },
    {
      id: 'cases',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.cases : 'Case Files',
      icon: Briefcase,
      active: activeView === 'cases',
      onClick: () => onNavigate('cases'),
    },
    {
      id: 'interview',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.interview : 'Interview Board',
      icon: ClipboardList,
      active: activeView === 'interview',
      onClick: () => onNavigate('interview'),
    },
    ...(onOpenFullMock
      ? [
          {
            id: 'full_mock',
            label: specialPartnerActive ? PARTNER_ACTION_LABELS.fullMock : 'Full Mock (100Q)',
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
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.refer : 'Share',
      icon: Share2,
      active: activeView === 'refer',
      onClick: () => onNavigate('refer'),
    },
    {
      id: 'support',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.support : 'Help & Support',
      icon: Headphones,
      active: activeView === 'support',
      onClick: () => onNavigate('support'),
    },
    {
      id: 'about',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.about : 'About Us',
      icon: Info,
      active: activeView === 'about',
      onClick: () => onNavigate('about'),
    },
    {
      id: 'privacy',
      label: specialPartnerActive ? PARTNER_VIEW_TITLES.privacy : 'Privacy Policy',
      icon: ShieldCheck,
      active: activeView === 'privacy',
      onClick: () => onNavigate('privacy'),
    },
  ];

  const renderNavButton = (item: SidebarNavItem, itemIndex = 0) => {
    const Icon = item.icon;
    const isActive = Boolean(item.active);
    const partnerItemStyle = specialPartnerActive
      ? ({ '--item-idx': itemIndex } as CSSProperties)
      : undefined;

    return (
      <button
        key={item.id}
        type="button"
        onClick={item.onClick}
        title={collapsed ? item.label : undefined}
        aria-current={isActive ? 'page' : undefined}
        style={partnerItemStyle}
        className={`${specialPartnerActive ? 'special-drawer-item special-nav-row' : ''} group relative flex min-h-[42px] w-full items-center overflow-hidden rounded-xl text-left text-[13px] transition-colors duration-200 active:scale-[0.98] ${
          collapsed ? 'justify-center px-2' : 'gap-3 px-3'
        } ${
          isActive
            ? specialPartnerActive
              ? 'bg-gradient-to-r from-rose-50 via-pink-50/85 to-white/70 font-semibold text-rose-700 ring-1 ring-rose-200/80 shadow-xs dark:from-rose-500/15 dark:via-pink-500/10 dark:to-transparent dark:text-rose-200 dark:ring-rose-500/30'
              : 'border-l-2 border-indigo-600 bg-indigo-50 font-semibold text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
            : specialPartnerActive
              ? 'font-medium text-slate-600 hover:bg-rose-50/80 hover:text-rose-700 dark:text-slate-300 dark:hover:bg-rose-500/12 dark:hover:text-rose-200'
              : 'font-medium text-slate-600 hover:bg-indigo-50/60 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300'
        }`}
      >
        {isActive && specialPartnerActive && (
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
        <span className="relative flex shrink-0 items-center justify-center">
          <Icon
            className={`h-4 w-4 transition-all ${specialPartnerActive ? 'special-nav-icon' : ''} ${
              isActive
                ? specialPartnerActive
                  ? 'text-[#ff4d8d] dark:text-rose-300'
                  : 'text-indigo-600 dark:text-indigo-300'
                : specialPartnerActive
                  ? 'text-slate-400 group-hover:text-[#ff4d8d] dark:text-slate-400 dark:group-hover:text-rose-300'
                  : 'text-slate-400 group-hover:text-indigo-600 dark:text-slate-400 dark:group-hover:text-indigo-300'
            }`}
            strokeWidth={1.75}
          />
          {item.badgeDot && (
            <span
              aria-hidden="true"
              className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900 ${
                specialPartnerActive ? 'special-live-halo' : 'live-beacon'
              }`}
            />
          )}
        </span>
        {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
        {!collapsed && specialPartnerActive && item.id === 'daily' && (
          <Heart
            aria-hidden="true"
            className="special-heartbeat-pulse h-2.5 w-2.5 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]"
          />
        )}
      </button>
    );
  };

  const renderGroup = (title: string, items: SidebarNavItem[], startIndex = 0) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1">
        {!collapsed ? (
          <p
            style={specialPartnerActive ? ({ '--item-idx': startIndex } as CSSProperties) : undefined}
            className={`${specialPartnerActive ? 'special-drawer-item' : ''} px-3 pb-1 font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500`}
          >
            {title}
          </p>
        ) : (
          <div className="mx-3 my-2 border-t border-slate-200/70 dark:border-slate-800" />
        )}
        {items.map((item, idx) => renderNavButton(item, startIndex + idx))}
      </div>
    );
  };

  return (
    <aside
      aria-label="Workspace Sidebar"
      className={`sticky top-0 z-30 hidden h-screen shrink-0 flex-col overflow-hidden border-r ${
        specialPartnerActive
          ? 'border-rose-200/75 bg-white/95 dark:border-rose-500/20 dark:bg-slate-950/95'
          : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
      } transition-[width] duration-200 ease-out md:flex ${
        collapsed ? 'w-[76px]' : 'w-64'
      }`}
    >
      {specialPartnerActive && <SpecialDrawerFloraBackdrop />}
      <div className="relative z-10 flex h-full flex-col">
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
        {specialPartnerActive && !collapsed && <SpecialDrawerLoveCard compact />}
        {renderGroup('STUDY', studyItems, 0)}
        {renderGroup('PRACTICE', practiceItems, studyItems.length)}
        {renderGroup('UPDATES', updateItems, studyItems.length + practiceItems.length)}
      </div>

      {/* Bottom MORE Group & Compact Admin Link */}
      <div className="shrink-0 space-y-2 border-t border-slate-200/70 px-3 py-3 dark:border-slate-800">
        {renderGroup('MORE', moreItems, studyItems.length + practiceItems.length + updateItems.length)}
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
        {specialPartnerActive && !collapsed && (
          <p className="pt-1 text-center text-[11px] font-medium text-rose-500/85 dark:text-rose-300/85">
            Made with love for my darling 💋
          </p>
        )}
      </div>
      </div>
    </aside>
  );
}
