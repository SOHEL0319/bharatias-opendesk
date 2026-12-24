import { BookOpen, CalendarDays, ClipboardCheck, Compass } from 'lucide-react';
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
  const items: Array<{
    id: 'study' | 'roadmap' | 'maps' | 'tests';
    label: string;
    icon: typeof BookOpen;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'study',
      label: 'Study',
      icon: BookOpen,
      active: !isFullMockOpen && activeView === 'daily',
      onClick: () => onNavigate('daily'),
    },
    {
      id: 'roadmap',
      label: 'Roadmap',
      icon: CalendarDays,
      active: !isFullMockOpen && activeView === 'roadmap',
      onClick: () => onNavigate('roadmap'),
    },
    {
      id: 'maps',
      label: 'Maps',
      icon: Compass,
      active: !isFullMockOpen && activeView === 'maps',
      onClick: () => onNavigate('maps'),
    },
    {
      id: 'tests',
      label: 'Tests',
      icon: ClipboardCheck,
      active: isFullMockOpen,
      onClick: onOpenTests,
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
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
              className={`flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] transition-all duration-200 active:scale-[0.97] ${
                item.active
                  ? 'font-semibold text-indigo-600 dark:text-indigo-400'
                  : 'font-medium text-slate-500 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200'
              }`}
            >
              <span
                className={`inline-flex h-7 w-11 items-center justify-center rounded-xl transition-colors ${
                  item.active
                    ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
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
