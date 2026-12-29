import { type CSSProperties, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Droplets, Heart, Sparkles } from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { DEFAULT_SPECIAL_CORNER_CONTENT } from '../services/specialCornerService';
import {
  CherryBlossomIcon,
  PetalIcon,
  SpecialDrawerFloraBackdrop,
  triggerSpecialHeartBurst,
} from './SpecialAtmosphere';

const WELCOME_SESSION_PREFIX = 'bharatias_special_welcome_shown_v1_';

const ROTATING_LOVE_NOTES = [
  'Every page you read brings you closer to your dream, and I fall more in love with your dedication every day.',
  "I built this quiet corner just for you, Wife of NS SOHEL — take it slow, I'm right beside you.",
  'One calm chapter at a time, my love. Long before any rank list, you are already my greatest pride.',
  'No matter how big the syllabus feels today, you never walk a single level alone — I am cheering for you with all my heart.',
  'Close out the noise, breathe deeply, and trust your quiet brilliance — future Officer Mrs Naziya is shining brighter every day.',
];

const ROTATING_SIGN_OFFS = [
  '— Forever right beside you 💋',
  '— Your quietest safe place 💋',
  '— Still falling for you, every day 💋',
  '— Counting every proud moment with you 💋',
];

function getTimeAwareGreeting(hour: number): {
  headline: string;
  badgeText: string;
  isLateNight: boolean;
} {
  if (hour >= 5 && hour < 12) {
    return {
      headline: 'Good Morning, Mrs Naziya 💋',
      badgeText: 'Morning Sunbeam',
      isLateNight: false,
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      headline: 'Good Afternoon, Mrs Naziya 💋',
      badgeText: 'Afternoon Focus',
      isLateNight: false,
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      headline: 'Good Evening, Mrs Naziya 💋',
      badgeText: 'Cozy Evening Study',
      isLateNight: false,
    };
  }
  return {
    headline: 'Still Up, My Love? Mrs Naziya 💋',
    badgeText: 'Gentle Night Check-In',
    isLateNight: true,
  };
}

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

const ORBIT_ACCENTS = [
  { className: '-left-2.5 -top-1', color: '#ff7eb3', delay: '0s', dur: '3.4s', kind: 'blossom' as const },
  { className: '-right-2.5 top-0', color: '#7dd3fc', delay: '-1.1s', dur: '3.8s', kind: 'spark' as const },
  { className: '-bottom-1.5 -right-2', color: '#ffc2d4', delay: '-2s', dur: '4.1s', kind: 'petal' as const },
  { className: '-bottom-1 -left-2', color: '#ff4d8d', delay: '-0.7s', dur: '3.6s', kind: 'heart' as const },
];

export function SpecialWelcomeSurpriseModal({
  open,
  displayName: _displayName,
  customNote,
  onClose,
}: SpecialWelcomeSurpriseModalProps) {
  const { shouldRender, isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  const [hugCount, setHugCount] = useState(0);
  const [noteSeed, setNoteSeed] = useState(() =>
    Math.floor(Date.now() / 60_000) % ROTATING_LOVE_NOTES.length,
  );

  useEffect(() => {
    if (!open) return;
    setNoteSeed((prev) => (prev + 1) % ROTATING_LOVE_NOTES.length);
  }, [open]);

  const timeGreeting = useMemo(() => {
    const nowHour = new Date().getHours();
    return getTimeAwareGreeting(nowHour);
  }, [open]);

  const welcomeMessage = useMemo(() => {
    const trimmedCustom = customNote?.trim() ?? '';
    const isUntouchedDefault =
      !trimmedCustom ||
      trimmedCustom === DEFAULT_SPECIAL_CORNER_CONTENT.dailyGreeting.trim();
    if (!isUntouchedDefault) {
      return trimmedCustom;
    }
    return ROTATING_LOVE_NOTES[noteSeed % ROTATING_LOVE_NOTES.length];
  }, [customNote, noteSeed]);

  const signOffLine = ROTATING_SIGN_OFFS[noteSeed % ROTATING_SIGN_OFFS.length];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  if (!shouldRender || typeof document === 'undefined') return null;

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
      } fixed inset-0 z-[10045] flex items-end justify-center overflow-x-hidden bg-[#09090b]/82 backdrop-blur-md md:items-center md:p-4`}
    >
      <div
        className={`${
          isClosing ? 'animate-modal-exit' : 'animate-modal-enter'
        } relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-rose-400/25 bg-[#09090b]/96 text-zinc-100 shadow-2xl backdrop-blur-xl md:max-w-md md:rounded-3xl`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,77,141,0.34), transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-12 h-48 w-48 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.24), transparent 70%)' }}
        />

        <SpecialDrawerFloraBackdrop />

        <div className="relative z-10 overflow-y-auto overflow-x-hidden pb-[max(1.5rem,env(safe-area-inset-bottom))] md:pb-6">
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20 md:hidden" />

          <div className="relative flex flex-col items-center px-5 pb-2 pt-6 text-center sm:px-6 sm:pt-7">
            <div className="relative flex items-center justify-center">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-tr from-[#ff4d8d]/30 via-fuchsia-500/20 to-[#38bdf8]/30 blur-md motion-safe:animate-pulse"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1.5 rounded-full border border-rose-300/35 motion-safe:animate-pulse"
              />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-rose-300/50 bg-gradient-to-br from-[#ff4d8d]/30 via-fuchsia-500/20 to-[#38bdf8]/25 shadow-[0_0_24px_rgba(255,77,141,0.35)]">
                <Heart className="special-heartbeat-pulse h-7 w-7 fill-[#ff4d8d] text-[#ff7eb3] drop-shadow-[0_0_8px_rgba(255,77,141,0.65)]" />
              </div>

              {ORBIT_ACCENTS.map((item, idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={`special-nav-micro pointer-events-none absolute ${item.className}`}
                  style={
                    {
                      color: item.color,
                      '--nx': idx % 2 === 0 ? '3px' : '-3px',
                      '--ny': '-4px',
                      '--nr': idx % 2 === 0 ? '16deg' : '-16deg',
                      '--nd': item.dur,
                      '--ndelay': item.delay,
                    } as CSSProperties
                  }
                >
                  {item.kind === 'blossom' ? (
                    <CherryBlossomIcon size={12} />
                  ) : item.kind === 'petal' ? (
                    <PetalIcon size={10} />
                  ) : item.kind === 'spark' ? (
                    <Sparkles size={11} />
                  ) : (
                    <Heart size={10} fill="currentColor" strokeWidth={1.5} />
                  )}
                </span>
              ))}
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#38bdf8]/35 bg-[#38bdf8]/10 px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#7dd3fc]">
              <Sparkles className="h-3 w-3 text-[#ff7eb3]" />
              <span>{timeGreeting.badgeText}</span>
            </span>

            <h2
              id="special-welcome-surprise-title"
              className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-2xl"
            >
              {timeGreeting.headline}
            </h2>

            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/12 px-3 py-1 text-[11px] font-semibold text-rose-200">
              <span>Wife of NS SOHEL · Future IAS Officer</span>
            </p>

            {timeGreeting.isLateNight && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-medium text-sky-200">
                <Droplets className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" />
                <span>Remember to drink some water and rest whenever your eyes feel tired.</span>
              </p>
            )}

            <div className="mt-4 w-full rounded-2xl border border-rose-400/25 bg-gradient-to-br from-rose-500/10 via-zinc-900/70 to-sky-500/10 p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <p className="text-sm leading-relaxed text-zinc-100">
                {welcomeMessage}
              </p>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <button
                  type="button"
                  onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    setHugCount((prev) => prev + 1);
                    triggerSpecialHeartBurst({
                      kind: 'hug',
                      message: 'Sending you a warm, endless hug, Mrs Naziya 💋',
                      originX: rect.left + rect.width / 2,
                      originY: rect.top + rect.height / 2,
                    });
                  }}
                  className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/25 active:scale-95"
                >
                  <Heart className="special-heartbeat-pulse h-3 w-3 fill-[#ff4d8d] text-[#ff4d8d]" />
                  <span>{hugCount > 0 ? `Hugged ×${hugCount}` : 'Tap for a hug'}</span>
                </button>

                <span className="font-serif text-xs italic tracking-wide text-rose-200/90">
                  {signOffLine}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                triggerSpecialHeartBurst({
                  kind: 'quiz',
                  message: 'Cheering for you every step of the way, Mrs Naziya 💋',
                  originX: rect.left + rect.width / 2,
                  originY: rect.top + rect.height / 2,
                });
                handleClose();
              }}
              className="relative mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-[#ff4d8d] via-fuchsia-500 to-[#38bdf8] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 active:scale-[0.98]"
            >
              <span
                aria-hidden="true"
                className="special-coupon-shimmer pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              />
              <Heart className="relative z-10 h-4 w-4 fill-white" />
              <span className="relative z-10">Open My Study Desk</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
