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
  shape: 'heart' | 'spark';
}

const SPECIAL_BURST_EVENT = 'bharatias:special-burst';

const AMBIENT_HEARTS = [
  { left: '6%', size: 16, delay: '0s', duration: '18s', drift: '14px', opacity: 0.09, color: '#ff4d8d' },
  { left: '16%', size: 12, delay: '-5s', duration: '21s', drift: '-16px', opacity: 0.07, color: '#38bdf8' },
  { left: '28%', size: 18, delay: '-9s', duration: '19s', drift: '18px', opacity: 0.08, color: '#ff4d8d' },
  { left: '41%', size: 13, delay: '-3s', duration: '23s', drift: '-12px', opacity: 0.07, color: '#f472b6' },
  { left: '56%', size: 15, delay: '-11s', duration: '20s', drift: '16px', opacity: 0.08, color: '#38bdf8' },
  { left: '69%', size: 14, delay: '-7s', duration: '17s', drift: '-14px', opacity: 0.09, color: '#ff4d8d' },
  { left: '81%', size: 17, delay: '-2s', duration: '22s', drift: '12px', opacity: 0.07, color: '#38bdf8' },
  { left: '91%', size: 12, delay: '-14s', duration: '18s', drift: '-18px', opacity: 0.09, color: '#ff4d8d' },
];

const BURST_PALETTE = ['#ff4d8d', '#fb7185', '#38bdf8', '#f59e0b', '#f472b6'];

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
      const count = detail.kind === 'quiz' ? 28 : detail.kind === 'unit' ? 18 : 14;
      const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
      const defaultX = detail.kind === 'quiz' ? vw * 0.5 : vw * 0.5;
      const defaultY = detail.kind === 'quiz' ? vh * 0.42 : vh * 0.25;
      const originX = typeof detail.originX === 'number' ? detail.originX : defaultX;
      const originY = typeof detail.originY === 'number' ? detail.originY : defaultY;

      const batch: BurstParticle[] = Array.from({ length: count }, (_, idx) => {
        const angle =
          detail.kind === 'quiz'
            ? (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.35
            : -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
        const speed =
          detail.kind === 'quiz' ? 95 + Math.random() * 145 : 70 + Math.random() * 105;
        return {
          id: Date.now() * 1000 + idCounter++,
          x: originX + (Math.random() - 0.5) * 24,
          y: originY + (Math.random() - 0.5) * 18,
          px: Math.round(Math.cos(angle) * speed),
          py: Math.round(Math.sin(angle) * speed - (detail.kind === 'quiz' ? 30 : 10)),
          pr: Math.round((Math.random() - 0.5) * 110),
          pd: detail.kind === 'quiz' ? 1350 : 1050,
          size: idx % 3 === 0 ? 18 : 14,
          color: BURST_PALETTE[idx % BURST_PALETTE.length],
          shape: detail.kind === 'quiz' && idx % 3 === 1 ? 'spark' : 'heart',
        };
      });

      setParticles((prev) => [...prev.slice(-60), ...batch]);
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
          style={{ background: 'radial-gradient(circle, rgba(255,77,141,0.12), transparent 70%)' }}
        />
        <div
          className="special-orb-drift absolute -bottom-24 -left-24 h-80 w-80 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.11), transparent 70%)' }}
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
              key={idx}
              className="special-float-heart absolute"
              style={style}
            >
              <Heart
                size={item.size}
                fill="currentColor"
                strokeWidth={1.5}
              />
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
