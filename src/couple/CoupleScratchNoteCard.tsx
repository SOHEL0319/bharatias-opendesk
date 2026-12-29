import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { triggerSpecialHeartBurst } from '../components/SpecialAtmosphere';

interface CoupleScratchNoteCardProps {
  levelNumber: number;
  tag: string;
  note: string;
  alreadyRevealed: boolean;
  darkMode: boolean;
  onRevealed: () => void;
}

export function CoupleScratchNoteCard({
  levelNumber,
  tag,
  note,
  alreadyRevealed,
  darkMode,
  onRevealed,
}: CoupleScratchNoteCardProps) {
  const [revealed, setRevealed] = useState(alreadyRevealed);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const moveCountRef = useRef(0);

  useEffect(() => {
    setRevealed(alreadyRevealed);
  }, [alreadyRevealed, levelNumber]);

  const paintFoil = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(120, container.clientHeight);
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
    grad.addColorStop(0.5, '#e879f9');
    grad.addColorStop(1, '#38bdf8');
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

    ctx.fillStyle = 'rgba(9, 9, 11, 0.28)';
    ctx.fillRect(width / 2 - 115, height / 2 - 18, 230, 36);
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Scratch to reveal your mini love note', width / 2, height / 2);
  }, []);

  useEffect(() => {
    if (revealed) return;
    const raf = window.requestAnimationFrame(() => paintFoil());
    const observer =
      typeof ResizeObserver !== 'undefined' && containerRef.current
        ? new ResizeObserver(() => {
            if (!isDrawingRef.current) paintFoil();
          })
        : null;
    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [revealed, levelNumber, paintFoil]);

  const completeReveal = useCallback(() => {
    setRevealed(true);
    onRevealed();
    const rect = containerRef.current?.getBoundingClientRect();
    triggerSpecialHeartBurst({
      kind: 'hug',
      message: 'Mini love note saved to Our Notes',
      originX: rect ? rect.left + rect.width / 2 : undefined,
      originY: rect ? rect.top + rect.height / 2 : undefined,
    });
  }, [onRevealed]);

  const checkScratchProgress = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let total = 0;
      let cleared = 0;
      const step = 16;
      for (let i = 3; i < pixels.length; i += 4 * step) {
        total += 1;
        if (pixels[i] < 40) cleared += 1;
      }
      if (total > 0 && cleared / total >= 0.42) {
        completeReveal();
      }
    } catch {
    }
  }, [revealed, completeReveal]);

  const eraseAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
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

  return (
    <div
      className={`animate-modal-enter rounded-2xl border p-4 backdrop-blur-xl ${
        darkMode
          ? 'border-[#ff4d8d]/35 bg-zinc-900/90 text-zinc-100'
          : 'border-rose-200 bg-white/90 text-slate-900 shadow-sm'
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#ff4d8d]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Unit 02 Reward · {tag}</span>
        </span>
        {!revealed && (
          <button
            type="button"
            onClick={completeReveal}
            className="min-h-[34px] rounded-full border border-[#ff4d8d]/35 bg-[#ff4d8d]/10 px-3 text-[11px] font-semibold text-[#ff4d8d] transition hover:bg-[#ff4d8d]/20"
          >
            Reveal
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        className={`relative min-h-[124px] w-full overflow-hidden rounded-2xl border p-4 ${
          darkMode
            ? 'border-white/10 bg-[#09090b]/90'
            : 'border-rose-100 bg-rose-50/70'
        }`}
      >
        <div className="flex min-h-[92px] flex-col items-center justify-center gap-2 text-center">
          <span className="rounded-full border border-[#38bdf8]/40 bg-[#38bdf8]/15 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#38bdf8]">
            {tag}
          </span>
          <p className="text-sm font-medium leading-relaxed">{note}</p>
        </div>

        {!revealed && (
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              isDrawingRef.current = true;
              lastPointRef.current = null;
              moveCountRef.current = 0;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
              }
              eraseAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!isDrawingRef.current) return;
              eraseAt(e.clientX, e.clientY);
              moveCountRef.current += 1;
              if (moveCountRef.current % 6 === 0) checkScratchProgress();
            }}
            onPointerUp={() => {
              isDrawingRef.current = false;
              lastPointRef.current = null;
              checkScratchProgress();
            }}
            onPointerCancel={() => {
              isDrawingRef.current = false;
              lastPointRef.current = null;
            }}
            className="absolute inset-0 z-10 h-full w-full cursor-pointer touch-none select-none rounded-2xl"
          />
        )}
      </div>
    </div>
  );
}
