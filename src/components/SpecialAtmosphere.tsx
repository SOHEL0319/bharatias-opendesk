import { type CSSProperties, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Heart, Sparkles } from 'lucide-react';

export type SpecialBurstKind = 'hug' | 'unit' | 'quiz';

export interface SpecialBurstDetail {
  kind: SpecialBurstKind;
  message?: string;
  originX?: number;
  originY?: number;
}

interface BurstParticle {
  id: number;
  x: number;
  y: number;
  px: number;
  py: number;
  pr: number;
  pd: number;
  size: number;
  color: string;
  shape: 'heart' | 'petal' | 'blossom' | 'spark';
}

const SPECIAL_BURST_EVENT = 'bharatias:special-burst';

const AMBIENT_HEARTS = [
  { left: '5%', size: 15, delay: '0s', duration: '18s', drift: '14px', opacity: 0.16, color: '#ff4d8d', desktopOnly: false },
  { left: '17%', size: 12, delay: '-6s', duration: '21s', drift: '-14px', opacity: 0.13, color: '#38bdf8', desktopOnly: true },
  { left: '29%', size: 16, delay: '-11s', duration: '19s', drift: '16px', opacity: 0.15, color: '#ff4d8d', desktopOnly: false },
  { left: '43%', size: 13, delay: '-3s', duration: '22s', drift: '-12px', opacity: 0.13, color: '#f472b6', desktopOnly: true },
  { left: '58%', size: 15, delay: '-14s', duration: '20s', drift: '16px', opacity: 0.14, color: '#38bdf8', desktopOnly: false },
  { left: '72%', size: 14, delay: '-8s', duration: '18s', drift: '-16px', opacity: 0.15, color: '#ff4d8d', desktopOnly: true },
  { left: '84%', size: 16, delay: '-4s', duration: '19s', drift: '12px', opacity: 0.16, color: '#ff4d8d', desktopOnly: false },
  { left: '95%', size: 12, delay: '-12s', duration: '21s', drift: '-14px', opacity: 0.13, color: '#38bdf8', desktopOnly: true },
];

const AMBIENT_BLOSSOMS = [
  { left: '9%', size: 19, delay: '-2s', duration: '23s', drift: '28px', opacity: 0.21, color: '#ff7eb3', desktopOnly: false },
  { left: '22%', size: 16, delay: '-10s', duration: '25s', drift: '-24px', opacity: 0.18, color: '#ffc2d4', desktopOnly: true },
  { left: '36%', size: 20, delay: '-5s', duration: '22s', drift: '30px', opacity: 0.2, color: '#fdf2f8', desktopOnly: false },
  { left: '51%', size: 17, delay: '-15s', duration: '24s', drift: '-26px', opacity: 0.18, color: '#ff7eb3', desktopOnly: true },
  { left: '64%', size: 19, delay: '-7s', duration: '23s', drift: '24px', opacity: 0.21, color: '#ffc2d4', desktopOnly: false },
  { left: '77%', size: 16, delay: '-12s', duration: '25s', drift: '-22px', opacity: 0.18, color: '#fdf2f8', desktopOnly: true },
  { left: '89%', size: 18, delay: '-4s', duration: '21s', drift: '-20px', opacity: 0.22, color: '#ff7eb3', desktopOnly: false },
];

const AMBIENT_PETALS = [
  { left: '7%', size: 13, delay: '-1s', duration: '16s', sway: '30px', opacity: 0.24, color: '#ffc2d4', desktopOnly: false },
  { left: '19%', size: 11, delay: '-7s', duration: '19s', sway: '-26px', opacity: 0.21, color: '#ff7eb3', desktopOnly: true },
  { left: '31%', size: 12, delay: '-12s', duration: '17s', sway: '28px', opacity: 0.23, color: '#fdf2f8', desktopOnly: false },
  { left: '46%', size: 13, delay: '-4s', duration: '20s', sway: '-30px', opacity: 0.2, color: '#ffc2d4', desktopOnly: true },
  { left: '60%', size: 12, delay: '-9s', duration: '18s', sway: '26px', opacity: 0.24, color: '#ff7eb3', desktopOnly: false },
  { left: '74%', size: 11, delay: '-15s', duration: '17s', sway: '-24px', opacity: 0.21, color: '#fdf2f8', desktopOnly: true },
  { left: '85%', size: 13, delay: '-3s', duration: '19s', sway: '22px', opacity: 0.23, color: '#ffc2d4', desktopOnly: false },
  { left: '94%', size: 11, delay: '-11s', duration: '16s', sway: '-22px', opacity: 0.21, color: '#ff7eb3', desktopOnly: true },
];

const BURST_PALETTE = [
  '#ff4d8d',
  '#ff7eb3',
  '#ffc2d4',
  '#fdf2f8',
  '#38bdf8',
  '#f59e0b',
];

export function CherryBlossomIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 2.2C13.6 4.1 13.9 7.3 12 9.4C10.1 7.3 10.4 4.1 12 2.2Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <path
        d="M21.3 8.9C19.9 11 16.9 12.2 14.3 11.1C15.5 8.7 18.6 7.9 21.3 8.9Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <path
        d="M17.8 20.1C15.3 19.6 13.1 17 13.3 14.2C15.9 14.5 17.8 17.2 17.8 20.1Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <path
        d="M6.2 20.1C6.2 17.2 8.1 14.5 10.7 14.2C10.9 17 8.7 19.6 6.2 20.1Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <path
        d="M2.7 8.9C5.4 7.9 8.5 8.7 9.7 11.1C7.1 12.2 4.1 11 2.7 8.9Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <circle cx="12" cy="12" r="2.1" fill="#fde047" fillOpacity="0.88" />
    </svg>
  );
}

export function PetalIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M10 2C13.6 5.2 15.6 9.8 14 14C12.8 16.9 11.2 18 10 18C8.8 18 7.2 16.9 6 14C4.4 9.8 6.4 5.2 10 2Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
    </svg>
  );
}

export function SpecialNavbarFloraAccent({
  variant = 'rose',
}: {
  variant?: 'rose' | 'cyan' | 'gold';
}) {
  const petalColor =
    variant === 'cyan' ? '#38bdf8' : variant === 'gold' ? '#ff7eb3' : '#ffc2d4';
  const blossomColor = variant === 'cyan' ? '#ffc2d4' : '#ff7eb3';
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-visible"
    >
      <span
        className="special-nav-micro absolute -left-0.5 -top-1"
        style={
          {
            color: blossomColor,
            '--nx': '-2px',
            '--ny': '-4px',
            '--nr': '-16deg',
            '--nd': '3.4s',
            '--ndelay': '0s',
          } as CSSProperties
        }
      >
        <CherryBlossomIcon size={9} />
      </span>
      <span
        className="special-nav-micro absolute -bottom-0.5 -right-0.5"
        style={
          {
            color: petalColor,
            '--nx': '2px',
            '--ny': '-3px',
            '--nr': '20deg',
            '--nd': '3.9s',
            '--ndelay': '-1.3s',
          } as CSSProperties
        }
      >
        <PetalIcon size={8} />
      </span>
      <span
        className="special-nav-micro hidden sm:inline-flex absolute -right-1 -top-1"
        style={
          {
            color: '#ff4d8d',
            '--nx': '2px',
            '--ny': '-4px',
            '--nr': '14deg',
            '--nd': '4.2s',
            '--ndelay': '-2.1s',
          } as CSSProperties
        }
      >
        <Heart size={7} fill="currentColor" strokeWidth={1.5} />
      </span>
    </span>
  );
}

const DRAWER_FLORA_RISING = [
  { left: '12%', bottom: '8%', kind: 'blossom' as const, size: 15, color: '#ff7eb3', drift: '14px', dur: '11s', delay: '-2s', opacity: 0.19 },
  { left: '72%', bottom: '12%', kind: 'heart' as const, size: 11, color: '#ff4d8d', drift: '-12px', dur: '12s', delay: '-6s', opacity: 0.16 },
  { left: '38%', bottom: '20%', kind: 'blossom' as const, size: 14, color: '#ffc2d4', drift: '12px', dur: '13s', delay: '-4s', opacity: 0.18 },
  { left: '84%', bottom: '32%', kind: 'heart' as const, size: 10, color: '#f472b6', drift: '-10px', dur: '10.5s', delay: '-8s', opacity: 0.14 },
  { left: '22%', bottom: '44%', kind: 'blossom' as const, size: 13, color: '#ff7eb3', drift: '10px', dur: '12.5s', delay: '-1s', opacity: 0.17 },
];

const DRAWER_PETALS_FALLING = [
  { left: '18%', top: '4%', size: 10, color: '#ffc2d4', drift: '14px', dur: '9.5s', delay: '-1s', opacity: 0.21 },
  { left: '54%', top: '2%', size: 11, color: '#ff7eb3', drift: '-14px', dur: '11s', delay: '-5s', opacity: 0.19 },
  { left: '86%', top: '8%', size: 9, color: '#fdf2f8', drift: '-10px', dur: '10s', delay: '-3s', opacity: 0.18 },
  { left: '34%', top: '14%', size: 10, color: '#ff7eb3', drift: '12px', dur: '12s', delay: '-7s', opacity: 0.2 },
  { left: '68%', top: '20%', size: 9, color: '#ffc2d4', drift: '-12px', dur: '10.5s', delay: '-2.5s', opacity: 0.16 },
];

export function SpecialDrawerFloraBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      <div
        className="absolute -right-12 -top-12 h-40 w-40 rounded-full blur-2xl"
        style={{ background: 'radial-gradient(circle, rgba(255,77,141,0.14), transparent 70%)' }}
      />
      <div
        className="absolute -bottom-14 -left-10 h-40 w-40 rounded-full blur-2xl"
        style={{ background: 'radial-gradient(circle, rgba(244,114,182,0.12), transparent 70%)' }}
      />

      {DRAWER_FLORA_RISING.map((item, idx) => (
        <span
          key={`drawer-rise-${idx}`}
          className="special-drawer-flora absolute"
          style={
            {
              left: item.left,
              bottom: item.bottom,
              color: item.color,
              '--df-drift': item.drift,
              '--df-dur': item.dur,
              '--df-delay': item.delay,
              '--df-opacity': item.opacity,
            } as CSSProperties
          }
        >
          {item.kind === 'blossom' ? (
            <CherryBlossomIcon size={item.size} />
          ) : (
            <Heart size={item.size} fill="currentColor" strokeWidth={1.5} />
          )}
        </span>
      ))}

      {DRAWER_PETALS_FALLING.map((item, idx) => (
        <span
          key={`drawer-petal-${idx}`}
          className="special-drawer-petal absolute"
          style={
            {
              left: item.left,
              top: item.top,
              color: item.color,
              '--df-drift': item.drift,
              '--df-dur': item.dur,
              '--df-delay': item.delay,
              '--df-opacity': item.opacity,
            } as CSSProperties
          }
        >
          <PetalIcon size={item.size} />
        </span>
      ))}
    </div>
  );
}

export function SpecialDrawerLoveCard({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-rose-300/60 bg-gradient-to-br from-rose-50/90 via-white/85 to-pink-50/90 shadow-xs backdrop-blur-md dark:border-rose-500/30 dark:from-rose-950/35 dark:via-slate-900/80 dark:to-pink-950/30 ${
        compact ? 'p-2.5' : 'p-3'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/20 to-pink-500/20 text-[#ff4d8d] ring-1 ring-rose-300/50 dark:ring-rose-500/30">
          <Heart className="special-heartbeat-pulse h-4 w-4 fill-current" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-extrabold tracking-tight text-slate-900 dark:text-white">
            Mrs Naziya 💋
          </p>
          <p className="truncate text-[10px] font-medium text-rose-700/90 dark:text-rose-200/85">
            Wife of NS SOHEL · Future IAS Officer
          </p>
        </div>
      </div>
    </div>
  );
}

export function triggerSpecialHeartBurst(detail: SpecialBurstDetail = { kind: 'hug' }): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<SpecialBurstDetail>(SPECIAL_BURST_EVENT, { detail }));
}

export function SpecialAtmosphere({ active }: { active: boolean }) {
  const [particles, setParticles] = useState<BurstParticle[]>([]);
  const [toastText, setToastText] = useState<string | null>(null);

  useEffect(() => {
    if (!active) {
      setParticles([]);
      setToastText(null);
      return;
    }

    let idCounter = 1;
    let toastTimer: number | null = null;
    const cleanupTimers = new Set<number>();

    const onBurst = (event: Event) => {
      const custom = event as CustomEvent<SpecialBurstDetail>;
      const detail = custom.detail ?? { kind: 'hug' };
      const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
      const compactMobile = vw < 768;
      const count =
        detail.kind === 'quiz'
          ? compactMobile
            ? 20
            : 30
          : detail.kind === 'unit'
            ? compactMobile
              ? 12
              : 18
            : compactMobile
              ? 10
              : 14;
      const defaultX = vw * 0.5;
      const defaultY = detail.kind === 'quiz' ? vh * 0.42 : vh * 0.25;
      const originX = typeof detail.originX === 'number' ? detail.originX : defaultX;
      const originY = typeof detail.originY === 'number' ? detail.originY : defaultY;

      const batch: BurstParticle[] = Array.from({ length: count }, (_, idx) => {
        const angle =
          detail.kind === 'quiz'
            ? (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.35
            : -Math.PI / 2 + (Math.random() - 0.5) * 2.15;
        const speed =
          detail.kind === 'quiz' ? 95 + Math.random() * 145 : 70 + Math.random() * 105;

        const mod = idx % 4;
        const shape: BurstParticle['shape'] =
          mod === 0
            ? 'heart'
            : mod === 1
              ? 'petal'
              : mod === 2
                ? 'blossom'
                : detail.kind === 'quiz'
                  ? 'spark'
                  : 'petal';

        return {
          id: Date.now() * 1000 + idCounter++,
          x: originX + (Math.random() - 0.5) * 24,
          y: originY + (Math.random() - 0.5) * 18,
          px: Math.round(Math.cos(angle) * speed),
          py: Math.round(Math.sin(angle) * speed - (detail.kind === 'quiz' ? 30 : 10)),
          pr: Math.round((Math.random() - 0.5) * 140),
          pd: detail.kind === 'quiz' ? 1380 : 1080,
          size: idx % 3 === 0 ? 18 : 14,
          color: BURST_PALETTE[idx % BURST_PALETTE.length],
          shape,
        };
      });

      setParticles((prev) => [...prev.slice(-48), ...batch]);
      const removeIds = new Set(batch.map((p) => p.id));
      const cleanupTimer = window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => !removeIds.has(p.id)));
        cleanupTimers.delete(cleanupTimer);
      }, 1450);
      cleanupTimers.add(cleanupTimer);

      if (detail.message) {
        setToastText(detail.message);
        if (toastTimer) window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
          setToastText(null);
        }, 3600);
      }
    };

    window.addEventListener(SPECIAL_BURST_EVENT, onBurst);
    return () => {
      window.removeEventListener(SPECIAL_BURST_EVENT, onBurst);
      if (toastTimer) window.clearTimeout(toastTimer);
      cleanupTimers.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, [active]);

  if (!active || typeof document === 'undefined') return null;

  return createPortal(
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="special-orb-drift absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,77,141,0.14), transparent 70%)' }}
        />
        <div
          className="special-orb-drift absolute -bottom-24 -left-24 h-80 w-80 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.12), transparent 70%)' }}
        />

        {AMBIENT_HEARTS.map((item, idx) => {
          const style: CSSProperties = {
            left: item.left,
            bottom: '-28px',
            color: item.color,
            '--heart-delay': item.delay,
            '--heart-duration': item.duration,
            '--heart-drift': item.drift,
            '--heart-opacity': item.opacity,
          } as CSSProperties;
          return (
            <span
              key={`heart-${idx}`}
              className={`special-float-heart absolute ${item.desktopOnly ? 'hidden md:inline-flex' : 'inline-flex'}`}
              style={style}
            >
              <Heart size={item.size} fill="currentColor" strokeWidth={1.5} />
            </span>
          );
        })}

        {AMBIENT_BLOSSOMS.map((item, idx) => {
          const style: CSSProperties = {
            left: item.left,
            bottom: '-30px',
            color: item.color,
            '--petal-delay': item.delay,
            '--petal-duration': item.duration,
            '--petal-drift': item.drift,
            '--petal-opacity': item.opacity,
          } as CSSProperties;
          return (
            <span
              key={`blossom-${idx}`}
              className={`special-float-blossom absolute ${item.desktopOnly ? 'hidden md:inline-flex' : 'inline-flex'}`}
              style={style}
            >
              <CherryBlossomIcon size={item.size} />
            </span>
          );
        })}

        {AMBIENT_PETALS.map((item, idx) => {
          const style: CSSProperties = {
            left: item.left,
            top: '-24px',
            color: item.color,
            '--petal-delay': item.delay,
            '--petal-duration': item.duration,
            '--petal-sway': item.sway,
            '--petal-opacity': item.opacity,
          } as CSSProperties;
          return (
            <span
              key={`petal-${idx}`}
              className={`special-petal-fall absolute ${item.desktopOnly ? 'hidden md:inline-flex' : 'inline-flex'}`}
              style={style}
            >
              <PetalIcon size={item.size} />
            </span>
          );
        })}
      </div>

      {particles.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[10060] overflow-hidden"
        >
          {particles.map((particle) => {
            const style: CSSProperties = {
              left: `${particle.x}px`,
              top: `${particle.y}px`,
              color: particle.color,
              '--px': `${particle.px}px`,
              '--py': `${particle.py}px`,
              '--pr': `${particle.pr}deg`,
              '--pd': `${particle.pd}ms`,
            } as CSSProperties;
            return (
              <span
                key={particle.id}
                className="special-particle-fly absolute -translate-x-1/2 -translate-y-1/2"
                style={style}
              >
                {particle.shape === 'heart' ? (
                  <Heart size={particle.size} fill="currentColor" />
                ) : particle.shape === 'blossom' ? (
                  <CherryBlossomIcon size={particle.size} />
                ) : particle.shape === 'petal' ? (
                  <PetalIcon size={particle.size} />
                ) : (
                  <Sparkles size={particle.size} />
                )}
              </span>
            );
          })}
        </div>
      )}

      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 z-[10065] flex w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 justify-center md:bottom-6"
        >
          <div className="animate-modal-enter inline-flex items-center gap-2 rounded-full border border-[#ff4d8d]/35 bg-[#09090b]/92 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl ring-1 ring-[#38bdf8]/25">
            <Heart className="h-3.5 w-3.5 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]" />
            <span className="truncate">{toastText}</span>
          </div>
        </div>
      )}
    </>,
    document.body,
  );
}
