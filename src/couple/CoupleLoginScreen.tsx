import { Heart, Lock, LogOut, Sparkles } from 'lucide-react';
import { SpecialAtmosphere } from '../components/SpecialAtmosphere';

interface CoupleLoginScreenProps {
  mode: 'login' | 'unauthorized';
  unauthorizedEmail?: string | null;
  authLoading: boolean;
  isSigningIn: boolean;
  authError: string | null;
  onGoogleLogin: () => void;
  onSignOut: () => void;
}

export function CoupleLoginScreen({
  mode,
  unauthorizedEmail,
  authLoading,
  isSigningIn,
  authError,
  onGoogleLogin,
  onSignOut,
}: CoupleLoginScreenProps) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#09090b] px-4 py-10 text-zinc-100">
      <SpecialAtmosphere active />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/15 bg-zinc-900/75 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
        <div
          aria-hidden="true"
          className="mb-6 h-1 w-full rounded-full bg-gradient-to-r from-[#ff4d8d] via-fuchsia-400 to-[#38bdf8]"
        />

        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#ff4d8d]/40 bg-gradient-to-br from-[#ff4d8d]/20 to-[#38bdf8]/20 shadow-lg">
            {mode === 'unauthorized' ? (
              <Lock className="h-7 w-7 text-[#ff4d8d]" />
            ) : (
              <Heart className="special-heartbeat-pulse h-7 w-7 fill-[#ff4d8d] text-[#ff4d8d]" />
            )}
          </div>

          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#38bdf8]/35 bg-[#38bdf8]/10 px-3 py-1 font-mono-code text-[10px] font-bold uppercase tracking-widest text-[#7dd3fc]">
            <Sparkles className="h-3 w-3" />
            <span>{mode === 'unauthorized' ? 'Private Access Gate' : 'Just For Us Two'}</span>
          </span>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
            {mode === 'unauthorized' ? 'Private Access Only' : 'Our Private IAS Desk'}
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-zinc-300">
            {mode === 'unauthorized'
              ? `Signed in as ${unauthorizedEmail || 'this account'}. This quiet sanctuary is reserved strictly for two authorized accounts.`
              : 'Your calm, personal 730-level UPSC study space — filled with daily encouragement, unlocked surprises, and heartfelt milestones.'}
          </p>
        </div>

        {authError && (
          <div className="mt-5 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-medium text-rose-200">
            {authError}
          </div>
        )}

        <div className="mt-6 space-y-3">
          {mode === 'unauthorized' ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4" />
              <span>Switch Google Account</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authLoading || isSigningIn}
              onClick={onGoogleLogin}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#ff4d8d] to-[#38bdf8] px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60 active:scale-[0.98]"
            >
              <Heart className="h-4 w-4 fill-white" />
              <span>{isSigningIn || authLoading ? 'Verifying session…' : 'Continue with Google'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
