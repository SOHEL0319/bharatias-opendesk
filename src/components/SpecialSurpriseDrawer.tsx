import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Gift,
  Heart,
  Mail,
  MailOpen,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  DEFAULT_SPECIAL_CORNER_CONTENT,
  SpecialCornerContent,
} from '../services/specialCornerService';
import {
  advanceToNextSpecialGift,
  getSpecialGiftById,
  hydrateSpecialGiftDeckFromCloud,
  loadOrRotateSessionGiftDeck,
  SpecialGiftDeckState,
  toggleFavoriteSpecialGift,
} from '../utils/specialGiftCatalog';
import {
  SpecialDrawerFloraBackdrop,
  triggerSpecialHeartBurst,
} from './SpecialAtmosphere';

interface SpecialSurpriseDrawerProps {
  open: boolean;
  uid?: string | null;
  content: SpecialCornerContent;
  onClose: () => void;
}

type SealTone = 'rose' | 'sky' | 'amber' | 'violet';

interface EnvelopeEntry {
  id: string;
  title: string;
  prompt: string;
  message: string;
  tone: SealTone;
}

const SEAL_TONE_CLASSES: Record<
  SealTone,
  {
    closedSeal: string;
    openSeal: string;
    cardOpen: string;
    chevron: string;
    borderTop: string;
  }
> = {
  rose: {
    closedSeal:
      'border-rose-300/45 bg-rose-500/15 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.24)]',
    openSeal:
      'border-rose-300/65 bg-rose-500/30 text-white shadow-[0_0_16px_rgba(244,63,94,0.38)]',
    cardOpen:
      'border-rose-400/45 bg-gradient-to-br from-rose-500/12 via-white/[0.04] to-pink-500/10',
    chevron: 'text-rose-300',
    borderTop: 'border-rose-400/20',
  },
  sky: {
    closedSeal:
      'border-sky-300/45 bg-sky-500/15 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.22)]',
    openSeal:
      'border-sky-300/65 bg-sky-500/30 text-white shadow-[0_0_16px_rgba(56,189,248,0.36)]',
    cardOpen:
      'border-sky-400/45 bg-gradient-to-br from-sky-500/12 via-white/[0.04] to-rose-500/10',
    chevron: 'text-sky-300',
    borderTop: 'border-sky-400/20',
  },
  amber: {
    closedSeal:
      'border-amber-300/45 bg-amber-500/15 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.2)]',
    openSeal:
      'border-amber-300/65 bg-amber-500/30 text-white shadow-[0_0_16px_rgba(251,191,36,0.34)]',
    cardOpen:
      'border-amber-400/45 bg-gradient-to-br from-amber-500/12 via-white/[0.04] to-rose-500/10',
    chevron: 'text-amber-300',
    borderTop: 'border-amber-400/20',
  },
  violet: {
    closedSeal:
      'border-violet-300/45 bg-violet-500/15 text-violet-200 shadow-[0_0_12px_rgba(167,139,250,0.24)]',
    openSeal:
      'border-violet-300/65 bg-violet-500/30 text-white shadow-[0_0_16px_rgba(167,139,250,0.38)]',
    cardOpen:
      'border-violet-400/45 bg-gradient-to-br from-violet-500/12 via-white/[0.04] to-rose-500/10',
    chevron: 'text-violet-300',
    borderTop: 'border-violet-400/20',
  },
};

const EXTRA_ENVELOPES: readonly EnvelopeEntry[] = [
  {
    id: 'chapter_done',
    title: 'Open when you finish a chapter',
    prompt: 'A quiet victory note between study blocks',
    message:
      'Look at you turning heavy pages into real confidence! Take a calm pause right now, stretch your hands, sip water, and smile — NS SOHEL is proud of every single unit you just mastered.',
    tone: 'violet',
  },
  {
    id: 'instant_smile',
    title: 'Open when you just want a smile',
    prompt: 'Zero occasion needed — just for you',
    message:
      'Remember that long before any exam result, you are already the sweetest blessing in my life. Whenever study stress tries to whisper doubts, trade it for a warm smile — I adore you endlessly, Mrs Naziya 💋.',
    tone: 'sky',
  },
];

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
  uid,
  content,
  onClose,
}: SpecialSurpriseDrawerProps) {
  const { shouldRender, isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  const [deck, setDeck] = useState<SpecialGiftDeckState>(() =>
    loadOrRotateSessionGiftDeck(uid),
  );
  const [scratchedRevealed, setScratchedRevealed] = useState(false);
  const [scratchVersion, setScratchVersion] = useState(0);
  const [openEnvelopeId, setOpenEnvelopeId] = useState<string | null>(null);
  const [showFavorites, setShowFavorites] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const moveCounterRef = useRef(0);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setDeck(loadOrRotateSessionGiftDeck(uid));
    void hydrateSpecialGiftDeckFromCloud(uid).then((merged) => {
      if (active && merged) {
        setDeck(merged);
      }
    });
    return () => {
      active = false;
    };
  }, [open, uid]);

  const currentGift = useMemo(
    () => getSpecialGiftById(deck.currentGiftId),
    [deck.currentGiftId],
  );
  const isCurrentFavorite = deck.favoriteIds.includes(currentGift.id);
  const favoriteGifts = useMemo(
    () => deck.favoriteIds.map((id) => getSpecialGiftById(id)),
    [deck.favoriteIds],
  );
  const hasCustomAdminScratch =
    content.scratchNote.trim() !== DEFAULT_SPECIAL_CORNER_CONTENT.scratchNote.trim();

  const envelopes = useMemo<EnvelopeEntry[]>(() => {
    const tones: SealTone[] = ['rose', 'sky', 'amber', 'violet'];
    const base = content.openWhenNotes.map((note, idx) => ({
      id: note.id,
      title: note.title,
      prompt: note.prompt,
      message: note.message,
      tone: tones[idx % tones.length],
    }));
    const merged: EnvelopeEntry[] = [
      ...base.slice(0, 3),
      EXTRA_ENVELOPES[0],
      ...base.slice(3),
      EXTRA_ENVELOPES[1],
    ];
    return merged;
  }, [content.openWhenNotes]);

  const paintScratchFoil = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(156, container.clientHeight);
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
    grad.addColorStop(0, '#fb7185');
    grad.addColorStop(0.35, '#ff4d8d');
    grad.addColorStop(0.7, '#f472b6');
    grad.addColorStop(1, '#e879f9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    for (let x = -height; x < width + height; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 12, 0);
      ctx.lineTo(x - height + 12, height);
      ctx.lineTo(x - height, height);
      ctx.closePath();
      ctx.fill();
    }

    const badgeWidth = Math.min(228, width - 32);
    const badgeHeight = 38;
    const bx = (width - badgeWidth) / 2;
    const by = (height - badgeHeight) / 2;

    ctx.fillStyle = 'rgba(15, 10, 20, 0.34)';
    ctx.beginPath();
    ctx.roundRect(bx, by, badgeWidth, badgeHeight, 19);
    ctx.fill();

    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#fff1f5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Scratch to unwrap your gift 💋', width / 2, height / 2);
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

  const fireCardBurst = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    triggerSpecialHeartBurst({
      kind: 'hug',
      originX: rect ? rect.left + rect.width / 2 : undefined,
      originY: rect ? rect.top + rect.height / 2 : undefined,
    });
  }, []);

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
      if (totalSampled > 0 && clearedSampled / totalSampled >= 0.42) {
        setScratchedRevealed(true);
        fireCardBurst();
      }
    } catch {
    }
  }, [scratchedRevealed, fireCardBurst]);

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

  const handleNextSurprise = () => {
    const nextDeck = advanceToNextSpecialGift(uid);
    setDeck(nextDeck);
    setScratchedRevealed(false);
    setScratchVersion((v) => v + 1);
  };

  const handleToggleFavorite = () => {
    const nextDeck = toggleFavoriteSpecialGift(uid, currentGift.id);
    setDeck(nextDeck);
    if (!isCurrentFavorite) {
      fireCardBurst();
    }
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
        } relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-rose-300/25 bg-gradient-to-b from-[#150c18]/95 via-[#0e0913]/95 to-[#09090b]/98 text-zinc-100 shadow-2xl backdrop-blur-xl md:max-w-lg md:rounded-3xl`}
      >
        <SpecialDrawerFloraBackdrop />

        <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden pb-[max(1.5rem,env(safe-area-inset-bottom))] md:pb-6">
          <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-rose-200/25 md:hidden" />

          <header className="relative flex items-start justify-between gap-3 border-b border-white/10 px-5 pb-4 pt-3.5 md:px-6">
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-rose-400/40 bg-gradient-to-br from-rose-500/25 to-pink-500/15 text-[#ff6fa5] shadow-xs">
                <Gift className="special-heartbeat-pulse h-5 w-5" />
              </span>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold uppercase tracking-widest text-rose-300/90">
                  <Sparkles className="h-3 w-3" />
                  <span>Private Pocket Corner</span>
                </span>
                <h2
                  id="special-surprise-drawer-title"
                  className="text-base font-extrabold leading-snug text-white md:text-lg"
                >
                  Gifts for Mrs Naziya 💋
                </h2>
                <p className="mt-0.5 text-[11px] font-medium text-rose-200/90 drop-shadow-[0_0_8px_rgba(255,77,141,0.35)]">
                  A fresh surprise every time you visit
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Surprise Drawer"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-zinc-300 transition hover:bg-rose-500/15 hover:text-white active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="relative space-y-5 px-5 py-5 md:px-6">
            {heartbeatFormatted && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#ff4d8d]/30 bg-[#ff4d8d]/10 px-3.5 py-2.5 text-xs backdrop-blur-xs">
                <span className="flex items-center gap-2 font-medium text-[#ffb3cd]">
                  <Heart className="special-heartbeat-pulse h-3.5 w-3.5 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]" />
                  <span>Fresh heartbeat sent for you</span>
                </span>
                <span className="shrink-0 font-mono-code text-[10px] font-semibold text-zinc-300">
                  {heartbeatFormatted}
                </span>
              </div>
            )}

            <section aria-label="Scratch-to-Reveal Card" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-1 font-mono-code text-[10px] font-bold tracking-wide text-rose-200">
                  <Sparkles className="h-3 w-3 text-[#ff7eb3]" />
                  <span>Gift #{currentGift.id} of 5,000+</span>
                </span>

                <button
                  type="button"
                  onClick={handleNextSurprise}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 text-[11px] font-semibold text-rose-100 transition hover:border-rose-400/40 hover:bg-rose-500/15 active:scale-95"
                >
                  <RefreshCw className="h-3 w-3 text-rose-300" />
                  <span>Next Surprise</span>
                </button>
              </div>

              <div
                ref={containerRef}
                className="relative min-h-[168px] w-full overflow-hidden rounded-3xl border border-rose-300/35 bg-gradient-to-br from-rose-950/65 via-[#1c0f1e]/92 to-slate-900/95 p-5 shadow-xl"
              >
                <span
                  aria-hidden="true"
                  className="special-coupon-shimmer pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/12 to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-3 top-1/2 z-20 h-6 w-6 -translate-y-1/2 rounded-full border border-rose-300/35 bg-[#100914]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-3 top-1/2 z-20 h-6 w-6 -translate-y-1/2 rounded-full border border-rose-300/35 bg-[#100914]"
                />

                <div className="relative z-10 flex min-h-[126px] flex-col items-center justify-center gap-2.5 px-2 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-300/40 bg-rose-500/20 px-2.5 py-0.5 font-mono-code text-[10px] font-bold tracking-wider text-rose-200">
                      <Gift className="special-heartbeat-pulse h-3 w-3 text-[#ff7eb3]" />
                      <span>Gift #{currentGift.id} / 5,000+</span>
                    </span>
                    <span className="inline-flex items-center rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#7dd3fc]">
                      {currentGift.category}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-rose-100">
                    {currentGift.title}
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-100 sm:text-[13px]">
                    {currentGift.message}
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
                    className="absolute inset-0 z-10 h-full w-full cursor-pointer touch-none select-none rounded-3xl"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (scratchedRevealed) {
                        setScratchedRevealed(false);
                        setScratchVersion((v) => v + 1);
                      } else {
                        setScratchedRevealed(true);
                        fireCardBurst();
                      }
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 text-[11px] font-semibold text-zinc-200 transition hover:bg-white/10 active:scale-95"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{scratchedRevealed ? 'Reset Foil' : 'Reveal Now'}</span>
                  </button>

                  {scratchedRevealed && (
                    <button
                      type="button"
                      onClick={handleToggleFavorite}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition active:scale-95 ${
                        isCurrentFavorite
                          ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                          : 'border-white/15 bg-white/[0.06] text-zinc-200 hover:border-rose-400/35 hover:bg-rose-500/10'
                      }`}
                    >
                      <Heart
                        className={`h-3 w-3 ${
                          isCurrentFavorite
                            ? 'fill-[#ff4d8d] text-[#ff4d8d]'
                            : 'text-rose-300'
                        }`}
                      />
                      <span>{isCurrentFavorite ? 'Saved to Favorites' : 'Save to Favorites'}</span>
                    </button>
                  )}
                </div>

                {favoriteGifts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowFavorites((prev) => !prev)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-rose-400/25 bg-rose-500/10 px-3 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/20"
                  >
                    <Heart className="h-3 w-3 fill-[#ff4d8d] text-[#ff4d8d]" />
                    <span>Favorites ({favoriteGifts.length})</span>
                  </button>
                )}
              </div>

              {showFavorites && favoriteGifts.length > 0 && (
                <div className="space-y-2 rounded-2xl border border-rose-400/25 bg-white/[0.04] p-3">
                  <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-rose-200">
                    Your Saved Love Coupons &amp; Gifts
                  </p>
                  <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                    {favoriteGifts.map((fav) => (
                      <div
                        key={fav.id}
                        className="rounded-xl border border-white/10 bg-zinc-950/60 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-rose-200">
                            Gift #{fav.id} · {fav.title}
                          </span>
                          <span className="font-mono-code text-[10px] text-sky-300">
                            {fav.category}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed text-zinc-200">
                          {fav.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {hasCustomAdminScratch && (
                <div className="rounded-2xl border border-rose-300/25 bg-white/[0.04] px-3.5 py-2.5 text-xs leading-relaxed text-rose-100">
                  <span className="mr-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#ff7eb3]">
                    {content.scratchCouponTag}:
                  </span>
                  <span>{content.scratchNote}</span>
                </div>
              )}
            </section>

            <section aria-label="Open When Envelopes" className="space-y-2.5">
              <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-rose-200/90">
                Open When Envelopes
              </p>

              <div className="space-y-2.5">
                {envelopes.map((note) => {
                  const isOpen = openEnvelopeId === note.id;
                  const seal = SEAL_TONE_CLASSES[note.tone];
                  return (
                    <div
                      key={note.id}
                      className={`overflow-hidden rounded-2xl border backdrop-blur-xs transition-colors ${
                        isOpen
                          ? seal.cardOpen
                          : 'border-white/10 bg-white/[0.035] hover:border-rose-300/25'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => {
                          setOpenEnvelopeId((prev) => (prev === note.id ? null : note.id));
                        }}
                        className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition active:scale-[0.99]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all ${
                              isOpen ? seal.openSeal : seal.closedSeal
                            }`}
                          >
                            {isOpen ? (
                              <MailOpen className="h-4 w-4" />
                            ) : (
                              <Mail className="h-4 w-4" />
                            )}
                            <Heart
                              aria-hidden="true"
                              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 fill-current"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold leading-snug text-white">
                              {note.title}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                              {note.prompt}
                            </p>
                          </div>
                        </div>

                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                            isOpen ? `rotate-180 ${seal.chevron}` : ''
                          }`}
                        />
                      </button>

                      <div className="anim-accordion" data-open={isOpen ? 'true' : 'false'}>
                        <div className="anim-accordion-inner">
                          <div
                            className={`border-t px-4 py-3.5 text-sm leading-relaxed text-zinc-100 ${seal.borderTop}`}
                          >
                            {note.message}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <p className="pt-1 text-center text-[11px] font-medium text-rose-300/80">
              Made with love for my darling 💋
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
