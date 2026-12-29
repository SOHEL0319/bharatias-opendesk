import { FormEvent, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Eye,
  Heart,
  Loader2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  normalizeSpecialCornerContent,
  saveSpecialCornerContent,
  sendFreshSpecialHeartbeat,
  SpecialCornerContent,
} from '../services/specialCornerService';
import { triggerSpecialHeartBurst } from './SpecialAtmosphere';

interface AdminSurpriseStudioProps {
  open: boolean;
  content: SpecialCornerContent;
  adminEmail: string;
  previewAsPartner: boolean;
  onTogglePreviewAsPartner: () => void;
  onClose: () => void;
}

export function AdminSurpriseStudio({
  open,
  content,
  adminEmail,
  previewAsPartner,
  onTogglePreviewAsPartner,
  onClose,
}: AdminSurpriseStudioProps) {
  const { shouldRender, isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  const [draft, setDraft] = useState<SpecialCornerContent>(() => content);
  const [saving, setSaving] = useState(false);
  const [sendingHeartbeat, setSendingHeartbeat] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(content);
      setStatusMessage(null);
    }
  }, [open, content]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  if (!shouldRender || typeof document === 'undefined') return null;

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setStatusMessage(null);
    try {
      const normalized = normalizeSpecialCornerContent(draft);
      const result = await saveSpecialCornerContent(normalized, adminEmail);
      setDraft(normalized);
      setStatusMessage(
        result.syncedToCloud
          ? 'Saved & synced live to Firestore + Preview.'
          : 'Saved locally (Firestore will sync when cloud write access is active).',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSendHeartbeat = async () => {
    if (sendingHeartbeat) return;
    setSendingHeartbeat(true);
    setStatusMessage(null);
    try {
      const result = await sendFreshSpecialHeartbeat(draft, adminEmail);
      setDraft(result.content);
      triggerSpecialHeartBurst({
        kind: 'hug',
        message: 'Fresh heartbeat ping updated for her',
      });
      setStatusMessage(
        result.syncedToCloud
          ? 'Fresh heartbeat timestamp synced live.'
          : 'Fresh heartbeat saved locally.',
      );
    } finally {
      setSendingHeartbeat(false);
    }
  };

  const updateOpenWhenMessage = (index: number, nextMessage: string) => {
    setDraft((prev) => {
      const nextNotes = prev.openWhenNotes.map((item, idx) =>
        idx === index ? { ...item, message: nextMessage } : item,
      ) as SpecialCornerContent['openWhenNotes'];
      return { ...prev, openWhenNotes: nextNotes };
    });
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-surprise-studio-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`${
        isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      } fixed inset-0 z-[10040] flex items-end justify-center overflow-x-hidden bg-[#09090b]/75 backdrop-blur-md md:items-center md:p-4`}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-exit' : 'animate-modal-enter'
        } relative max-h-[88dvh] w-full overflow-y-auto overflow-x-hidden rounded-t-3xl border border-white/15 bg-[#09090b]/95 text-zinc-100 shadow-2xl backdrop-blur-xl pb-[max(1.5rem,env(safe-area-inset-bottom))] md:max-w-lg md:rounded-3xl md:pb-6`}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 md:hidden" />

        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-5 pb-4 pt-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#ff4d8d]/40 bg-[#ff4d8d]/15 text-[#ff4d8d]">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#38bdf8]">
                Admin Only
              </p>
              <h2
                id="admin-surprise-studio-title"
                className="truncate text-base font-bold text-white md:text-lg"
              >
                Surprise Studio
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Admin Surprise Studio"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={(e) => void handleSave(e)} className="space-y-4 px-5 py-5 md:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white">Preview as Her</p>
              <p className="text-[11px] text-zinc-400">
                Test floating hearts, daily banner, confetti &amp; drawer live.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={previewAsPartner}
              onClick={onTogglePreviewAsPartner}
              className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition active:scale-95 ${
                previewAsPartner
                  ? 'border-[#ff4d8d]/50 bg-[#ff4d8d]/20 text-[#ffb3cd]'
                  : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{previewAsPartner ? 'Preview ON' : 'Preview OFF'}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="special-admin-daily-greeting"
              className="block font-mono-code text-[11px] font-bold uppercase tracking-wider text-zinc-300"
            >
              Daily Love Note Banner
            </label>
            <textarea
              id="special-admin-daily-greeting"
              rows={2}
              value={draft.dailyGreeting}
              onChange={(e) => setDraft((prev) => ({ ...prev, dailyGreeting: e.target.value }))}
              className="w-full rounded-xl border border-white/15 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d8d] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="special-admin-coupon-tag"
                className="block font-mono-code text-[11px] font-bold uppercase tracking-wider text-zinc-300"
              >
                Scratch Card Coupon Badge
              </label>
              <input
                id="special-admin-coupon-tag"
                type="text"
                value={draft.scratchCouponTag}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, scratchCouponTag: e.target.value }))
                }
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-zinc-900/90 px-3.5 text-sm text-white focus:border-[#38bdf8] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="special-admin-scratch-note"
                className="block font-mono-code text-[11px] font-bold uppercase tracking-wider text-zinc-300"
              >
                Scratch-to-Reveal Secret Message
              </label>
              <textarea
                id="special-admin-scratch-note"
                rows={2}
                value={draft.scratchNote}
                onChange={(e) => setDraft((prev) => ({ ...prev, scratchNote: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white focus:border-[#ff4d8d] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            <p className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-zinc-300">
              4 &ldquo;Open When...&rdquo; Envelopes
            </p>
            {draft.openWhenNotes.map((note, idx) => (
              <div
                key={note.id}
                className="space-y-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3"
              >
                <label
                  htmlFor={`special-admin-note-${note.id}`}
                  className="block text-xs font-semibold text-[#7dd3fc]"
                >
                  {idx + 1}. {note.title}
                </label>
                <textarea
                  id={`special-admin-note-${note.id}`}
                  rows={2}
                  value={note.message}
                  onChange={(e) => updateOpenWhenMessage(idx, e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs leading-relaxed text-zinc-100 focus:border-[#ff4d8d] focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="special-admin-easter-egg"
              className="block font-mono-code text-[11px] font-bold uppercase tracking-wider text-zinc-300"
            >
              Secret 5-Tap Easter Egg Love Letter
            </label>
            <textarea
              id="special-admin-easter-egg"
              rows={4}
              value={draft.easterEggLetter}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, easterEggLetter: e.target.value }))
              }
              className="w-full rounded-xl border border-white/15 bg-zinc-900/90 px-3.5 py-2.5 text-xs leading-relaxed text-white focus:border-[#ff4d8d] focus:outline-none"
            />
          </div>

          {statusMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{statusMessage}</span>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={() => void handleSendHeartbeat()}
              disabled={sendingHeartbeat}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-[#ff4d8d]/45 bg-[#ff4d8d]/15 px-4 py-3 text-xs font-bold text-[#ffb3cd] transition hover:bg-[#ff4d8d]/25 disabled:opacity-60 active:scale-[0.98]"
            >
              {sendingHeartbeat ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Heart className="h-4 w-4 fill-current" />
              )}
              <span>Send Fresh Heartbeat</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60 active:scale-[0.98]"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Save &amp; Sync Surprises</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
