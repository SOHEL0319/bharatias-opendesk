import { type CSSProperties, useCallback, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Heart, Sparkles } from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  CherryBlossomIcon,
  PetalIcon,
  triggerSpecialHeartBurst,
} from './SpecialAtmosphere';

const WELCOME_SESSION_PREFIX = 'bharatias_special_welcome_shown_v1_';

const ROTATING_WELCOME_NOTES = [
  "Hey Mrs Naziya, welcome back love — I'm cheering for you every step of the way today.",
  'Welcome back, Mrs Naziya! Calm focus and one level at a time — your IAS dream is waiting.',
  'So proud of you for showing up today, Mrs Naziya. Wife of NS SOHEL, future IAS Officer!',
  'Take a gentle breath, Mrs Naziya love — every small study session brings us closer.',
];

export function hasShownSpecialWelcomeInSession(uid: string): boolean {
  if (typeof window === 'undefined' || !uid) return true;
  try {
    return window.sessionStorage.getItem(`${WELCOME_SESSION_PREFIX}${uid}`) === '1';
  } catch {
    return false;
  }
}

export function markSpecialWelcomeShownInSession(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.sessionStorage.setItem(`${WELCOME_SESSION_PREFIX}${uid}`, '1');
  } catch {
  }
}

export function clearSpecialWelcomeSessionFlag(uid: string | null | undefined): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.sessionStorage.removeItem(`${WELCOME_SESSION_PREFIX}${uid}`);
  } catch {
  }
}

interface SpecialWelcomeSurpriseModalProps {
  open: boolean;
  displayName?: string;
  customNote?: string;
  onClose: () => void;
}

const MODAL_PETALS = [
  { left: '12%', top: '16%', delay: '0s', duration: '3.6s', color: '#ff7eb3', kind: 'blossom' as const },
  { left: '84%', top: '18%', delay: '-1.2s', duration: '4.1s', color: '#ffc2d4', kind: 'petal' as const },
  { left: '20%', top: '72%', delay: '-2.1s', duration: '3.9s', color: '#38bdf8', kind: 'heart' as const },
  { left: '80%', top: '70%', delay: '-0.8s', duration: '3.5s', color: '#ff4d8d', kind: 'blossom' as const },
];

export function SpecialWelcomeSurpriseModal({
  open,
  displayName,
  customNote,
  onClose,
}: SpecialWelcomeSurpriseModalProps) {
  const { shouldRender, isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  const welcomeMessage = useMemo(() => {
    const dayIndex = Math.floor(Date.now() / 86_400_000) % ROTATING_WELCOME_NOTES.length;
    const rotated = ROTATING_WELCOME_NOTES[dayIndex];
    if (customNote && customNote.trim().length > 0) {
      return customNote.trim();
    }
    return rotated;
  }, [customNote]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  if (!shouldRender || typeof document === 'undefined') return null;

  const greetingName = displayName?.trim() || 'Mrs Naziya';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="special-welcome-surprise-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className={`${
        isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      } fixed inset-0 z-[10045] flex items-end justify-center overflow-x-hidden bg-[#09090b]/80 backdrop-blur-md md:items-center md:p-4`}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-exit' : 'animate-modal-enter'
        } relative max-h-[88dvh] w-full overflow-y-auto overflow-x-hidden rounded-t-3xl border border-white/15 bg-[#09090b]/95 text-zinc-100 shadow-2xl backdrop-blur-xl pb-[max(1.5rem,env(safe-area-inset-bottom))] md:max-w-md md:rounded-3xl md:pb-6`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,77,141,0.34), transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.24), transparent 70%)' }}
        />

        {MODAL_PETALS.map((item, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="special-nav-micro pointer-events-none absolute"
            style={
              {
                left: item.left,
                top: item.top,
                color: item.color,
                '--nx': idx % 2 === 0 ? '4px' : '-4px',
                '--ny': '-6px',
                '--nr': idx % 2 === 0 ? '20deg' : '-20deg',
                '--nd': item.duration,
                '--ndelay': item.delay,
              } as CSSProperties
            }
          >
            {item.kind === 'blossom' ? (
              <CherryBlossomIcon size={15} />
            ) : item.kind === 'petal' ? (
              <PetalIcon size={12} />
            ) : (
              <Heart size={12} fill="currentColor" strokeWidth={1.5} />
            )}
          </span>
        ))}

        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 md:hidden" />

        <div className="relative flex flex-col items-center px-6 pb-2 pt-7 text-center">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[#ff4d8d]/45 bg-gradient-to-br from-[#ff4d8d]/25 via-fuchsia-500/15 to-[#38bdf8]/20 shadow-lg">
            <Heart className="special-heartbeat-pulse h-8 w-8 fill-[#ff4d8d] text-[#ff4d8d]" />
          </div>

          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#38bdf8]/35 bg-[#38bdf8]/10 px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#7dd3fc]">
            <Sparkles className="h-3 w-3 text-[#ff7eb3]" />
            <span>For You Today</span>
          </span>

          <h2
            id="special-welcome-surprise-title"
            className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
          >
            Welcome Back, {greetingName}
          </h2>

          <p className="mt-2.5 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-sm leading-relaxed text-zinc-200">
            {welcomeMessage}
          </p>

          <button
            type="button"
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              triggerSpecialHeartBurst({
                kind: 'quiz',
                message: 'Cheering for you every step of the way',
                originX: rect.left + rect.width / 2,
                originY: rect.top + rect.height / 2,
              });
              handleClose();
            }}
            className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4d8d] via-fuchsia-500 to-[#38bdf8] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 active:scale-[0.98]"
          >
            <Heart className="h-4 w-4 fill-white" />
            <span>Open My Study Desk</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
