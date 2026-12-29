import { Gift, Heart, MailOpen, Sparkles } from 'lucide-react';
import { CouplePortalState } from './coupleStorage';

interface CoupleNotesVaultViewProps {
  coupleState: CouplePortalState;
  darkMode: boolean;
}

interface KeepsakeItem {
  id: string;
  kind: 'coupon' | 'scratch' | 'envelope';
  badge: string;
  title: string;
  body: string;
  timestamp: string;
}

function formatDate(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function CoupleNotesVaultView({
  coupleState,
  darkMode,
}: CoupleNotesVaultViewProps) {
  const items: KeepsakeItem[] = [];

  for (const trophy of coupleState.memoryTrophies) {
    items.push({
      id: `trophy-${trophy.id}`,
      kind: 'coupon',
      badge: `Level ${trophy.levelNumber} Date Coupon`,
      title: trophy.couponTitle,
      body: `${trophy.loveNote}${trophy.couponDescription ? `\n\nReward: ${trophy.couponDescription}` : ''}`,
      timestamp: trophy.unlockedAt,
    });
  }

  for (const entry of Object.values(coupleState.scratchedLevels)) {
    items.push({
      id: `scratch-${entry.levelNumber}`,
      kind: 'scratch',
      badge: `Level ${entry.levelNumber} · ${entry.tag}`,
      title: 'Scratched Mini Love Note',
      body: entry.note,
      timestamp: entry.revealedAt,
    });
  }

  for (const env of Object.values(coupleState.openedEnvelopes)) {
    items.push({
      id: `env-${env.levelNumber}`,
      kind: 'envelope',
      badge: `Level ${env.levelNumber} Envelope`,
      title: env.title,
      body: env.message,
      timestamp: env.openedAt,
    });
  }

  items.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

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
        <p className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#38bdf8]">
          Read-Only Keepsake Shelf
        </p>
        <h2 className="mt-1 text-xl font-extrabold tracking-tight">Our Notes &amp; Date Coupons</h2>
        <p className="mt-1 text-xs leading-relaxed opacity-75">
          Every mini scratch card, envelope, love note, and romantic date coupon you unlock stays preserved here forever.
        </p>
      </section>

      {items.length === 0 ? (
        <div className={`rounded-3xl border p-8 text-center ${surface}`}>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#ff4d8d]/35 bg-[#ff4d8d]/15 text-[#ff4d8d]">
            <Heart className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-bold">No Unlocked Notes Yet</p>
          <p className="mt-1 text-xs leading-relaxed opacity-75">
            Finish Unit 02 to reveal your first Scratch Card, Unit 03 to open your first Envelope, and pass Prelims Gate for your first Date Coupon.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article key={item.id} className={`rounded-2xl border p-4 sm:p-5 ${surface}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-code text-[10px] font-bold ${
                    item.kind === 'coupon'
                      ? 'border-[#ff4d8d]/40 bg-[#ff4d8d]/15 text-[#ff4d8d]'
                      : item.kind === 'scratch'
                        ? 'border-fuchsia-400/35 bg-fuchsia-500/15 text-fuchsia-300'
                        : 'border-[#38bdf8]/40 bg-[#38bdf8]/15 text-[#38bdf8]'
                  }`}
                >
                  {item.kind === 'coupon' ? (
                    <Gift className="h-3 w-3" />
                  ) : item.kind === 'scratch' ? (
                    <Sparkles className="h-3 w-3" />
                  ) : (
                    <MailOpen className="h-3 w-3" />
                  )}
                  <span>{item.badge}</span>
                </span>
                <span className="font-mono-code text-[10px] opacity-65">
                  {formatDate(item.timestamp)}
                </span>
              </div>

              <h3 className="mt-2.5 text-sm font-bold sm:text-base">{item.title}</h3>
              <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed opacity-90 sm:text-sm">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
