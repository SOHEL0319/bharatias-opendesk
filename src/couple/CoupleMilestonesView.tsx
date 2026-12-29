import { Award, Flame, Gift, Heart, Sparkles, Trophy } from 'lucide-react';
import { AppUserState } from '../types/curriculum';
import { CouplePortalState } from './coupleStorage';

interface CoupleMilestonesViewProps {
  userState: AppUserState;
  coupleState: CouplePortalState;
  darkMode: boolean;
  onSelectLevel: (day: number) => void;
}

function formatEarnedDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(parsed));
  } catch {
    return '';
  }
}

export function CoupleMilestonesView({
  userState,
  coupleState,
  darkMode,
  onSelectLevel,
}: CoupleMilestonesViewProps) {
  const completedLevels = Object.values(userState.dayProgress).filter((d) => d.completed).length;
  const pct = ((completedLevels / 730) * 100).toFixed(1);
  const trophies = [...coupleState.memoryTrophies].sort((a, b) => b.levelNumber - a.levelNumber);

  const surface = darkMode
    ? 'border-white/10 bg-zinc-900/75 text-zinc-100 backdrop-blur-xl'
    : 'border-rose-200/80 bg-white/85 text-slate-900 shadow-sm backdrop-blur-xl';

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 pb-28 md:pb-12">
      <section className={`relative overflow-hidden rounded-3xl border p-5 sm:p-6 ${surface}`}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ff4d8d] via-fuchsia-400 to-[#38bdf8]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#ff4d8d]">
              Progress &amp; Milestones
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight">
              Our 730-Level Journey
            </h2>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d8d]/35 bg-[#ff4d8d]/15 px-3 py-1 font-mono-code text-xs font-bold text-[#ff4d8d]">
            <Flame className="h-3.5 w-3.5" />
            <span>{userState.studyStreakDays} Day Streak</span>
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div
            className={`rounded-2xl border p-3 text-center ${
              darkMode ? 'border-white/10 bg-[#09090b]/70' : 'border-rose-100 bg-rose-50/70'
            }`}
          >
            <p className="font-mono-code text-lg font-extrabold text-[#ff4d8d]">
              {completedLevels}
            </p>
            <p className="text-[11px] opacity-75">Levels Cleared</p>
          </div>
          <div
            className={`rounded-2xl border p-3 text-center ${
              darkMode ? 'border-white/10 bg-[#09090b]/70' : 'border-rose-100 bg-rose-50/70'
            }`}
          >
            <p className="font-mono-code text-lg font-extrabold text-[#38bdf8]">
              {userState.unlockedUpToDay}
            </p>
            <p className="text-[11px] opacity-75">Active Level</p>
          </div>
          <div
            className={`rounded-2xl border p-3 text-center ${
              darkMode ? 'border-white/10 bg-[#09090b]/70' : 'border-rose-100 bg-rose-50/70'
            }`}
          >
            <p className="font-mono-code text-lg font-extrabold text-emerald-400">
              {trophies.length}
            </p>
            <p className="text-[11px] opacity-75">Memory Trophies</p>
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="opacity-80">730-Level Campaign Mastery</span>
            <span className="font-mono-code font-bold text-[#ff4d8d]">{pct}%</span>
          </div>
          <div
            className={`h-2 w-full overflow-hidden rounded-full ${
              darkMode ? 'bg-zinc-800' : 'bg-rose-100'
            }`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] transition-[width] duration-500"
              style={{ width: `${Math.max(3, Number(pct))}%` }}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="flex items-center gap-2 text-base font-bold">
            <Trophy className="h-4 w-4 text-[#ff4d8d]" />
            <span>Love &amp; Milestones Shelf</span>
          </h3>
          <span className="font-mono-code text-xs opacity-70">{trophies.length} earned</span>
        </div>

        {trophies.length === 0 ? (
          <div className={`rounded-3xl border p-8 text-center ${surface}`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#ff4d8d]/35 bg-[#ff4d8d]/15 text-[#ff4d8d]">
              <Heart className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-bold">Your First Memory Trophy Awaits</p>
            <p className="mt-1 text-xs leading-relaxed opacity-75">
              Finish Units 01–03 and pass a Prelims Gate Quiz to unlock your first permanent Memory Trophy &amp; date coupon here.
            </p>
            <button
              type="button"
              onClick={() => onSelectLevel(userState.currentDay)}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Resume Level {userState.currentDay}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {trophies.map((trophy) => (
              <article
                key={trophy.id}
                className={`relative overflow-hidden rounded-2xl border p-4 ${surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff4d8d]/35 bg-[#ff4d8d]/15 px-2.5 py-0.5 font-mono-code text-[10px] font-bold text-[#ff4d8d]">
                    <Award className="h-3 w-3" />
                    <span>
                      Level {trophy.levelNumber} · {trophy.scorePercent}%
                    </span>
                  </span>
                  <span className="font-mono-code text-[10px] opacity-65">
                    {formatEarnedDate(trophy.unlockedAt)}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed opacity-90">{trophy.loveNote}</p>

                <div
                  className={`mt-3 rounded-xl border p-3 ${
                    darkMode
                      ? 'border-[#38bdf8]/30 bg-[#38bdf8]/10'
                      : 'border-sky-200 bg-sky-50/80'
                  }`}
                >
                  <p className="flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#38bdf8]">
                    <Gift className="h-3 w-3" />
                    <span>Earned Reward</span>
                  </p>
                  <p className="mt-1 text-xs font-bold">{trophy.couponTitle}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
