import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Gift,
  Heart,
  Mail,
  MailOpen,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { SpecialCornerContent } from '../services/specialCornerService';
import { triggerSpecialHeartBurst } from './SpecialAtmosphere';

interface SpecialSurpriseDrawerProps {
  open: boolean;
  content: SpecialCornerContent;
  onClose: () => void;
}

function formatHeartbeatTime(iso: string): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(parsed));
  } catch {
    return null;
  }
}

export function SpecialSurpriseDrawer({
  open,
  content,
  onClose,
}: SpecialSurpriseDrawerProps) {
  const { shouldRender, isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  const [scratchedRevealed, setScratchedRevealed] = useState(false);
  const [scratchVersion, setScratchVersion] = useState(0);
  const [openEnvelopeId, setOpenEnvelopeId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const moveCounterRef = useRef(0);

  const paintScratchFoil = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(132, container.clientHeight);
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#ff4d8d');
    grad.addColorStop(0.5, '#d946ef');
    grad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let x = -height; x < width + height; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 14, 0);
      ctx.lineTo(x - height + 14, height);
      ctx.lineTo(x - height, height);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(9, 9, 11, 0.24)';
    ctx.fillRect(width / 2 - 108, height / 2 - 18, 216, 36);

    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Scratch with finger or mouse', width / 2, height / 2);
  }, []);

  useEffect(() => {
    if (!open || scratchedRevealed) return;
    const raf = window.requestAnimationFrame(() => {
      paintScratchFoil();
    });
    const observer =
      typeof ResizeObserver !== 'undefined' && containerRef.current
        ? new ResizeObserver(() => {
            if (!isDrawingRef.current) {
              paintScratchFoil();
            }
          })
        : null;
    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [open, scratchedRevealed, scratchVersion, paintScratchFoil]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  const checkScratchRatio = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || scratchedRevealed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const { width, height } = canvas;
      const pixels = ctx.getImageData(0, 0, width, height).data;
      let totalSampled = 0;
      let clearedSampled = 0;
      const step = 16;
      for (let i = 3; i < pixels.length; i += 4 * step) {
        totalSampled += 1;
        if (pixels[i] < 40) {
          clearedSampled += 1;
        }
      }
      if (totalSampled > 0 && clearedSampled / totalSampled >= 0.45) {
        setScratchedRevealed(true);
        const rect = canvas.getBoundingClientRect();
        triggerSpecialHeartBurst({
          kind: 'hug',
          originX: rect.left + rect.width / 2,
          originY: rect.top + rect.height / 2,
        });
      }
    } catch {
    }
  }, [scratchedRevealed]);

  const eraseAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || scratchedRevealed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const dpr = canvas.width / Math.max(1, rect.width);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 42;

    if (lastPointRef.current) {
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    lastPointRef.current = { x, y };
  };

  if (!shouldRender || typeof document === 'undefined') return null;

  const heartbeatFormatted = formatHeartbeatTime(content.lastHeartbeatAt);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="special-surprise-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`${
        isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      } fixed inset-0 z-[10030] flex items-end justify-center overflow-x-hidden bg-[#09090b]/75 backdrop-blur-md md:items-center md:p-4`}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-exit' : 'animate-modal-enter'
        } relative max-h-[88dvh] w-full overflow-y-auto overflow-x-hidden rounded-t-3xl border border-white/15 bg-[#09090b]/95 text-zinc-100 shadow-2xl backdrop-blur-xl pb-[max(1.5rem,env(safe-area-inset-bottom))] md:max-w-lg md:rounded-3xl md:pb-6`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,77,141,0.22), transparent 70%)' }}
        />

        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 md:hidden" />

        <header className="relative flex items-center justify-between gap-3 border-b border-white/10 px-5 pb-4 pt-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#ff4d8d]/40 bg-[#ff4d8d]/15 text-[#ff4d8d]">
              <Gift className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#38bdf8]">
                <Sparkles className="h-3 w-3" />
                <span>Private Pocket Corner</span>
              </span>
              <h2
                id="special-surprise-drawer-title"
                className="truncate text-base font-bold text-white md:text-lg"
              >
                Open When &amp; Daily Surprise
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Surprise Drawer"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="relative space-y-5 px-5 py-5 md:px-6">
          {heartbeatFormatted && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#ff4d8d]/30 bg-[#ff4d8d]/10 px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-2 font-medium text-[#ffb3cd]">
                <Heart className="special-heartbeat-pulse h-3.5 w-3.5 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]" />
                <span>Fresh heartbeat sent for you</span>
              </span>
              <span className="shrink-0 font-mono-code text-[10px] font-semibold text-zinc-300">
                {heartbeatFormatted}
              </span>
            </div>
          )}

          <section aria-label="Scratch-to-Reveal Card" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                Scratch-to-Reveal Surprise
              </span>
              <button
                type="button"
                onClick={() => {
                  if (scratchedRevealed) {
                    setScratchedRevealed(false);
                    setScratchVersion((v) => v + 1);
                  } else {
                    setScratchedRevealed(true);
                    triggerSpecialHeartBurst({ kind: 'hug' });
                  }
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-[11px] font-semibold text-zinc-200 transition hover:bg-white/10"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{scratchedRevealed ? 'Reset Foil' : 'Reveal Now'}</span>
              </button>
            </div>

            <div
              ref={containerRef}
              className="relative min-h-[144px] w-full overflow-hidden rounded-2xl border border-[#ff4d8d]/35 bg-zinc-900/95 p-4 shadow-inner"
            >
              <div className="flex min-h-[112px] flex-col justify-center gap-2.5 text-center">
                <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-3 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                  <Sparkles className="h-3 w-3" />
                  <span>{content.scratchCouponTag}</span>
                </div>
                <p className="text-sm font-medium leading-relaxed text-white">
                  {content.scratchNote}
                </p>
              </div>

              {!scratchedRevealed && (
                <canvas
                  ref={canvasRef}
                  onPointerDown={(e) => {
                    isDrawingRef.current = true;
                    lastPointRef.current = null;
                    moveCounterRef.current = 0;
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                    }
                    eraseAt(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!isDrawingRef.current) return;
                    eraseAt(e.clientX, e.clientY);
                    moveCounterRef.current += 1;
                    if (moveCounterRef.current % 6 === 0) {
                      checkScratchRatio();
                    }
                  }}
                  onPointerUp={() => {
                    isDrawingRef.current = false;
                    lastPointRef.current = null;
                    checkScratchRatio();
                  }}
                  onPointerCancel={() => {
                    isDrawingRef.current = false;
                    lastPointRef.current = null;
                  }}
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer touch-none select-none rounded-2xl"
                />
              )}
            </div>
          </section>

          <section aria-label="Open When Envelopes" className="space-y-2.5">
            <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              Open When Envelopes
            </p>

            <div className="space-y-2.5">
              {content.openWhenNotes.map((note) => {
                const isOpen = openEnvelopeId === note.id;
                return (
                  <div
                    key={note.id}
                    className={`overflow-hidden rounded-2xl border transition-colors ${
                      isOpen
                        ? 'border-[#ff4d8d]/45 bg-white/[0.06]'
                        : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setOpenEnvelopeId((prev) => (prev === note.id ? null : note.id));
                      }}
                      className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition active:scale-[0.99]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                            isOpen
                              ? 'border-[#ff4d8d]/40 bg-[#ff4d8d]/20 text-[#ff85b3]'
                              : 'border-[#38bdf8]/30 bg-[#38bdf8]/10 text-[#7dd3fc]'
                          }`}
                        >
                          {isOpen ? (
                            <MailOpen className="h-4 w-4" />
                          ) : (
                            <Mail className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">
                            {note.title}
                          </p>
                          <p className="truncate text-[11px] text-zinc-400">
                            {note.prompt}
                          </p>
                        </div>
                      </div>

                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#ff85b3]' : ''
                        }`}
                      />
                    </button>

                    <div className="anim-accordion" data-open={isOpen ? 'true' : 'false'}>
                      <div className="anim-accordion-inner">
                        <div className="border-t border-white/10 px-4 py-3.5 text-sm leading-relaxed text-zinc-200">
                          {note.message}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}
