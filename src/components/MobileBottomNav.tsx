import { BookOpen, CalendarDays, ClipboardCheck, Compass } from 'lucide-react';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { AppView } from './Navbar';

interface MobileBottomNavProps {
  activeView: AppView;
  isFullMockOpen: boolean;
  onNavigate: (view: AppView) => void;
  onOpenTests: () => void;
}

export function MobileBottomNav({
  activeView,
  isFullMockOpen,
  onNavigate,
  onOpenTests,
}: MobileBottomNavProps) {
  const partnerActive = useSpecialPartnerMode();

  const items: Array<{
    id: 'study' | 'roadmap' | 'maps' | 'tests';
    label: string;
    icon: typeof BookOpen;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'study',
      label: partnerActive ? 'Desk' : 'Study',
      icon: BookOpen,
      active: !isFullMockOpen && activeView === 'daily',
      onClick: () => onNavigate('daily'),
    },
    {
      id: 'roadmap',
      label: partnerActive ? 'Journey' : 'Roadmap',
      icon: CalendarDays,
      active: !isFullMockOpen && activeView === 'roadmap',
      onClick: () => onNavigate('roadmap'),
    },
    {
      id: 'maps',
      label: partnerActive ? 'Mindscapes' : 'Maps',
      icon: Compass,
      active: !isFullMockOpen && activeView === 'maps',
      onClick: () => onNavigate('maps'),
    },
    {
      id: 'tests',
      label: partnerActive ? 'Mocks' : 'Tests',
      icon: ClipboardCheck,
      active: isFullMockOpen,
      onClick: onOpenTests,
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className={`fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-colors md:hidden ${
        partnerActive
          ? 'border-rose-200/75 bg-white/95 dark:border-rose-500/20 dark:bg-slate-950/95'
          : 'border-slate-200/80 bg-white/95 dark:border-slate-800 dark:bg-slate-900/95'
      }`}
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              className={`btn-press select-pill flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] ${
                item.active
                  ? partnerActive
                    ? 'font-semibold text-[#ff4d8d] dark:text-rose-300'
                    : 'font-semibold text-indigo-600 dark:text-indigo-400'
                  : partnerActive
                    ? 'font-medium text-slate-500 hover:bg-rose-50/70 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-200'
                    : 'font-medium text-slate-500 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200'
              }`}
            >
              <span
                className={`select-pill inline-flex h-7 w-11 items-center justify-center rounded-xl ${
                  item.active
                    ? partnerActive
                      ? 'scale-105 bg-rose-50 text-[#ff4d8d] ring-1 ring-rose-200/70 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30'
                      : 'scale-105 bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                    : ''
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={item.active ? 2 : 1.75} />
              </span>
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
