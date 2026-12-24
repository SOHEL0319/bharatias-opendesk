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
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-colors dark:border-slate-800/80 dark:bg-[#0F172A]/90 md:hidden"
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
              className={`relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold transition-all duration-200 active:scale-[0.97] ${
                item.active
                  ? 'bg-[#0F172A] text-[#F5E6B3] shadow-xs dark:bg-[#C9A962]/20 dark:text-[#F5E6B3]'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-0.5 rounded-full transition-all duration-200 ${
                  item.active ? 'w-5 bg-[#C9A962]' : 'w-0 bg-transparent'
                }`}
              />
              <Icon
                className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                  item.active ? 'scale-105 text-[#C9A962]' : ''
                }`}
                strokeWidth={1.75}
              />
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
