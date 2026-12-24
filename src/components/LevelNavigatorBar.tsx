import { KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Lock, Star } from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { RankTierId, RankTierMeta } from '../data/rankSystem';
import { AppUserState, DayCurriculum } from '../types/curriculum';

interface LevelNavigatorBarProps {
  dayData: DayCurriculum;
  activeMasterLevel: number | null;
  activeRank: RankTierMeta;
  effectiveUnlockedDay: number;
  effectiveUnlockedMaster: number;
  userState: AppUserState;
  isAdmin: boolean;
  darkMode: boolean;
  canGoNext: boolean;
  dropUp?: boolean;
  onSelectDay: (day: number) => void;
  onSelectMasterLevel?: (masterLevel: number | null) => void;
}

function getCompactTierPillClass(tierId: RankTierId, darkMode: boolean): string {
  if (darkMode) {
    switch (tierId) {
      case 'gold':
        return 'border-amber-500/60 bg-slate-800 text-amber-300 hover:border-amber-400';
      case 'platinum':
        return 'border-cyan-500/60 bg-slate-800 text-cyan-300 hover:border-cyan-400';
      case 'diamond':
        return 'border-sky-500/60 bg-slate-800 text-sky-300 hover:border-sky-400';
      case 'heroic':
        return 'border-rose-500/60 bg-slate-800 text-rose-300 hover:border-rose-400';
      case 'master':
        return 'border-amber-400 bg-[#0F172A] text-amber-300 hover:border-amber-300';
    }
  }

  switch (tierId) {
    case 'gold':
      return 'border-amber-400 bg-amber-50/80 text-[#0F172A] hover:border-amber-500';
    case 'platinum':
      return 'border-cyan-400 bg-slate-50 text-[#0F172A] hover:border-cyan-500';
    case 'diamond':
      return 'border-indigo-300 bg-sky-50/80 text-[#0F172A] hover:border-indigo-400';
    case 'heroic':
      return 'border-rose-300 bg-rose-50/80 text-[#0F172A] hover:border-rose-400';
    case 'master':
      return 'border-amber-500 bg-[#0F172A] text-amber-300 hover:bg-[#1E293B]';
  }
}

export function LevelNavigatorBar({
  dayData,
  activeMasterLevel,
  activeRank,
  effectiveUnlockedDay,
  effectiveUnlockedMaster,
  userState,
  isAdmin,
  darkMode,
  canGoNext,
  dropUp = false,
  onSelectDay,
  onSelectMasterLevel,
}: LevelNavigatorBarProps) {
  const [open, setOpen] = useState(false);
  const { shouldRender: renderMenu, isClosing: menuClosing } = useAnimatedPresence(open, 170);

  const dropdownWrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const activeRowRef = useRef<HTMLButtonElement>(null);

  const isCurrentPassed = activeMasterLevel
    ? Boolean(userState.masterProgress[activeMasterLevel]?.completed)
    : Boolean(userState.dayProgress[dayData.day]?.completed);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownWrapRef.current && !dropdownWrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      activeRowRef.current?.scrollIntoView({ block: 'nearest' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  const handleBarKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft' && !open) {
      if (activeMasterLevel) {
        onSelectMasterLevel?.(null);
      } else if (dayData.day > 1) {
        onSelectDay(dayData.day - 1);
      }
    } else if (event.key === 'ArrowRight' && !open && canGoNext) {
      if (activeMasterLevel) {
        onSelectMasterLevel?.(activeMasterLevel + 1);
      } else {
        onSelectDay(dayData.day + 1);
      }
    }
  };

  const unlockedDaysCount = isAdmin ? 730 : effectiveUnlockedDay;
  const unlockedMasterCount = isAdmin ? 5 : effectiveUnlockedMaster;
  const nextLockedDay = !isAdmin && effectiveUnlockedDay < 730 ? effectiveUnlockedDay + 1 : null;

  return (
    <div
      onKeyDown={handleBarKeyDown}
      className="inline-flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-2.5"
    >
      {activeMasterLevel ? (
        <button
          type="button"
          onClick={() => onSelectMasterLevel?.(null)}
          className={`inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-3 text-xs font-bold transition active:scale-[0.97] sm:h-10 sm:px-3.5 ${
            darkMode
              ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
              : 'border-slate-300 bg-[#FAF9F6] text-[#0F172A] hover:bg-slate-100'
          }`}
        >
          <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
          <span>LVL {dayData.day}</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={dayData.day <= 1}
          onClick={() => onSelectDay(dayData.day - 1)}
          aria-label="Previous level"
          className={`inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-3 text-xs font-bold transition active:scale-[0.97] disabled:opacity-40 sm:h-10 sm:px-3.5 ${
            darkMode
              ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
              : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A] hover:bg-slate-100'
          }`}
        >
          <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
          <span>Prev</span>
        </button>
      )}

      {/* Compact LVL Pill + Lightweight Dropdown */}
      <div ref={dropdownWrapRef} className="relative w-auto shrink-0">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label="Select unlocked level"
          className={`inline-flex h-9 w-auto shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 font-mono-code text-xs font-extrabold transition active:scale-[0.97] sm:h-10 sm:px-3.5 ${getCompactTierPillClass(
            activeRank.id,
            darkMode,
          )}`}
        >
          <span>{activeMasterLevel ? `M${activeMasterLevel}` : `LVL ${dayData.day}`}</span>
          {isCurrentPassed && (
            <Star
              className="h-3 w-3 shrink-0 fill-amber-500 text-amber-500"
              aria-label="Passed"
            />
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {renderMenu && (
          <div
            role="listbox"
            aria-label="Unlocked levels"
            className={`${menuClosing ? 'anim-panel-close' : 'anim-panel-open'} absolute left-1/2 z-50 max-h-64 w-48 -translate-x-1/2 overflow-y-auto rounded-xl border py-1 shadow-xl ${
              dropUp ? 'bottom-full mb-2' : 'top-full mt-1.5'
            } ${
              darkMode
                ? 'border-slate-700 bg-slate-900 text-slate-100'
                : 'border-slate-200 bg-white text-[#0F172A]'
            }`}
          >
            {Array.from({ length: unlockedDaysCount }, (_, idx) => idx + 1).map((d) => {
              const passed = Boolean(userState.dayProgress[d]?.completed);
              const isActive = !activeMasterLevel && d === dayData.day;

              return (
                <button
                  key={d}
                  ref={isActive ? activeRowRef : undefined}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => {
                    onSelectMasterLevel?.(null);
                    onSelectDay(d);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left font-mono-code text-xs transition ${
                    isActive
                      ? darkMode
                        ? 'bg-amber-950/50 font-extrabold text-amber-300'
                        : 'bg-amber-50 font-extrabold text-[#B45309]'
                      : darkMode
                        ? 'font-semibold text-slate-200 hover:bg-slate-800'
                        : 'font-semibold text-[#0F172A] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <span>LVL {d}</span>
                  {passed && (
                    <span className="ml-2 shrink-0 text-amber-500" aria-label="Passed">
                      ★
                    </span>
                  )}
                </button>
              );
            })}

            {unlockedMasterCount > 0 &&
              Array.from({ length: unlockedMasterCount }, (_, idx) => idx + 1).map((m) => {
                const passed = Boolean(userState.masterProgress[m]?.completed);
                const isActive = activeMasterLevel === m;

                return (
                  <button
                    key={`m-${m}`}
                    ref={isActive ? activeRowRef : undefined}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      onSelectMasterLevel?.(m);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left font-mono-code text-xs transition ${
                      isActive
                        ? darkMode
                          ? 'bg-amber-950/50 font-extrabold text-amber-300'
                          : 'bg-amber-50 font-extrabold text-[#B45309]'
                        : darkMode
                          ? 'font-semibold text-slate-200 hover:bg-slate-800'
                          : 'font-semibold text-[#0F172A] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <span>Master {m}</span>
                    {passed && (
                      <span className="ml-2 shrink-0 text-amber-500" aria-label="Passed">
                        ★
                      </span>
                    )}
                  </button>
                );
              })}

            {nextLockedDay && (
              <div
                aria-disabled="true"
                className="flex items-center gap-1.5 border-t border-slate-100 px-3 py-2 font-mono-code text-xs font-semibold text-slate-400 dark:border-slate-800 dark:text-slate-500"
              >
                <Lock className="h-3 w-3 shrink-0" />
                <span>LVL {nextLockedDay}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Next Level Button */}
      <button
        type="button"
        disabled={!canGoNext}
        onClick={() => {
          if (activeMasterLevel) {
            onSelectMasterLevel?.(activeMasterLevel + 1);
          } else {
            onSelectDay(dayData.day + 1);
          }
        }}
        title={
          canGoNext
            ? activeMasterLevel
              ? `Go to Master Level ${activeMasterLevel + 1}`
              : `Go to Level ${dayData.day + 1}`
            : 'Clear current assessment (≥65%) to unlock next level'
        }
        className={`inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-3 text-xs font-bold transition active:scale-[0.97] sm:h-10 sm:gap-1.5 sm:px-3.5 ${
          canGoNext
            ? 'bg-[#0F172A] text-white hover:bg-[#1E293B] dark:bg-[#B45309] dark:hover:bg-amber-700'
            : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-500'
        }`}
      >
        {!canGoNext && <Lock className="h-3 w-3 shrink-0" />}
        <span className="hidden sm:inline">
          {activeMasterLevel ? 'Next Master' : 'Next Level'}
        </span>
        <span className="sm:hidden">Next</span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
      </button>
    </div>
  );
}
