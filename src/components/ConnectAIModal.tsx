import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  Unplug,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { GEMINI_UNIFIED_MODELS } from '../config/aiConfig';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  ConnectAIReason,
  ConnectedAIConfig,
  DailyAIUsageSnapshot,
  disconnectAI,
  GEMINI_KEY_PORTAL_URL,
  getConnectedAI,
  getDailyAIUsage,
  maskApiKey,
  saveConnectedAI,
  startOpenRouterOAuth,
  subscribeAIConnectionChange,
  validateGeminiApiKey,
} from '../services/aiConnectionService';
import { sanitizeHttpsUrl } from '../utils/security';

interface ConnectAIModalProps {
  open: boolean;
  reason?: ConnectAIReason;
  sourceModule?: string;
  oauthFeedback?: { status: 'connected' | 'error'; message: string } | null;
  onClose: () => void;
}

type ModalScreen = 1 | 2 | 3;

const BENEFITS = [
  'Continue Mains evaluation, Governance Case Files, Interview Board & AI Mentor beyond daily limits',
  'Zero-trust local privacy: API keys stay strictly inside this browser localStorage',
  'Instant OpenRouter OAuth PKCE or free Google AI Studio Gemini Flash / Flash-Lite support',
];

export function ConnectAIModal({
  open,
  reason = 'manual',
  sourceModule,
  oauthFeedback = null,
  onClose,
}: ConnectAIModalProps) {
  const [connected, setConnected] = useState<ConnectedAIConfig | null>(() => getConnectedAI());
  const [usage, setUsage] = useState<DailyAIUsageSnapshot>(() => getDailyAIUsage());
  const [screen, setScreen] = useState<ModalScreen>(() => (getConnectedAI() ? 3 : 1));
  const [geminiInput, setGeminiInput] = useState('');
  const [selectedGeminiModel, setSelectedGeminiModel] = useState<string>(GEMINI_UNIFIED_MODELS[0]);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [validating, setValidating] = useState(false);
  const [oauthRedirecting, setOauthRedirecting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const { isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  useEffect(() => {
    const refresh = () => {
      const nextConn = getConnectedAI();
      setConnected(nextConn);
      setUsage(getDailyAIUsage());
    };
    refresh();
    return subscribeAIConnectionChange(refresh);
  }, []);

  useEffect(() => {
    if (!open) return;
    const current = getConnectedAI();
    setConnected(current);
    setUsage(getDailyAIUsage());
    setFeedback(
      oauthFeedback
        ? { ok: oauthFeedback.status === 'connected', text: oauthFeedback.message }
        : null,
    );
    if (oauthFeedback?.status === 'error') {
      setScreen(2);
    } else if (current) {
      setScreen(3);
    } else {
      setScreen(1);
    }
    setGeminiInput('');
    setShowGeminiKey(false);
  }, [open, oauthFeedback]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  if (!open || typeof document === 'undefined') return null;

  const freePct = Math.min(
    100,
    Math.round((usage.freeUsed / Math.max(1, usage.freeLimit)) * 100),
  );
  const connectedQuotaCap = 100;
  const connectedPct = Math.min(
    100,
    Math.round((usage.connectedUsed / connectedQuotaCap) * 100),
  );

  const handleOpenRouterConnect = async () => {
    setFeedback(null);
    setOauthRedirecting(true);
    try {
      await startOpenRouterOAuth();
    } catch (err) {
      setOauthRedirecting(false);
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Unable to launch OpenRouter OAuth.',
      });
    }
  };

  const handleValidateAndSaveGemini = async () => {
    setFeedback(null);
    setValidating(true);
    try {
      const result = await validateGeminiApiKey(geminiInput);
      if (!result.ok) {
        setFeedback({ ok: false, text: result.message });
        return;
      }
      const saved = saveConnectedAI({
        provider: 'gemini',
        connectionMethod: 'byok',
        apiKey: geminiInput.trim(),
        model: result.model || selectedGeminiModel,
      });
      setConnected(saved);
      setUsage(getDailyAIUsage());
      setFeedback({ ok: true, text: result.message });
      setScreen(3);
    } finally {
      setValidating(false);
    }
  };

  const handleDisconnect = () => {
    disconnectAI();
    setConnected(null);
    setUsage(getDailyAIUsage());
    setFeedback({ ok: true, text: 'Personal AI disconnected. Switched back to OpenDesk Free Quota.' });
    setScreen(1);
  };

  const modalMarkup = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-ai-title"
      className={`${isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'} fixed inset-0 z-[9999] flex items-end justify-center bg-[#060E1A]/80 p-2 backdrop-blur-sm sm:items-center sm:p-5`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={`${isClosing ? 'animate-modal-exit' : 'animate-modal-enter'} flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#0B192C] text-slate-100 shadow-[0_28px_70px_rgba(0,0,0,0.65)]`}
      >
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[#A67C20] via-[#D4AF37] to-[#F3E3B3]"
        />

        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[#D4AF37]/20 px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#D4AF37]">
              <Sparkles className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
                BHARATIAS OPENDESK · AI ENGINE
              </p>
              <h2 id="connect-ai-title" className="text-lg font-bold tracking-tight text-white">
                {screen === 1
                  ? 'Free Quota & Connect AI'
                  : screen === 2
                    ? '1-Click AI Connection'
                    : 'Connected AI Account'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Connect AI modal"
            className="btn-close-spin inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-[#07111F] text-slate-300 transition hover:border-[#D4AF37]/50 hover:text-[#D4AF37]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {(reason === 'quota_exceeded' || reason === 'rate_limited') && !connected && (
            <div className="rounded-xl border border-[#D4AF37]/45 bg-[#D4AF37]/10 px-4 py-3 text-xs leading-relaxed text-[#F5E6B3]">
              <p className="font-bold text-[#D4AF37]">
                {reason === 'quota_exceeded'
                  ? `Daily Free Quota Reached${sourceModule ? ` (${sourceModule})` : ''}`
                  : `Shared AI Rate Limit Reached${sourceModule ? ` (${sourceModule})` : ''}`}
              </p>
              <p className="mt-1 text-slate-200">
                Connect your free OpenRouter account or Google AI Studio Gemini key below to keep evaluating immediately with zero interruption.
              </p>
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                feedback.ok
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {screen === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 rounded-xl border border-slate-700/80 bg-[#07111F] p-1">
                <button
                  type="button"
                  onClick={() => setScreen(1)}
                  className="rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-bold text-[#0B192C] shadow-xs transition"
                >
                  OpenDesk Free Quota
                </button>
                <button
                  type="button"
                  onClick={() => setScreen(connected ? 3 : 2)}
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-300 transition hover:text-[#D4AF37]"
                >
                  Your Connected AI
                </button>
              </div>

              <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0F223D] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Remaining Daily Count
                  </span>
                  <span
                    className={`font-mono-code text-sm font-extrabold ${
                      usage.freeRemaining > 0 ? 'text-[#D4AF37]' : 'text-rose-400'
                    }`}
                  >
                    {usage.freeRemaining} / {usage.freeLimit} left today
                  </span>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#07111F]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      usage.freeRemaining > 0 ? 'bg-[#D4AF37]' : 'bg-rose-500'
                    }`}
                    style={{ width: `${freePct}%` }}
                  />
                </div>

                <p className="mt-2 text-[11px] text-slate-300">
                  {usage.freeUsed} of {usage.freeLimit} shared daily mentor calls used on this device ({usage.date} IST).
                </p>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-slate-700/80 bg-[#07111F]/80 p-4">
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
                  Why Connect Personal AI
                </p>
                {BENEFITS.map((item) => (
                  <div key={item} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setScreen(2);
                }}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-extrabold text-[#0B192C] shadow-md transition hover:bg-[#E4C152] active:scale-[0.99]"
              >
                <Zap className="h-4 w-4" strokeWidth={2} />
                <span>Connect AI now</span>
              </button>
            </div>
          )}

          {screen === 2 && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setScreen(connected ? 3 : 1);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 transition hover:text-[#D4AF37]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>

              <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0F223D] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
                    Option 1 · 1-Click OAuth PKCE
                  </span>
                  <span className="rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 px-2 py-0.5 font-mono-code text-[10px] font-bold text-[#F3E3B3]">
                    Recommended
                  </span>
                </div>
                <h3 className="mt-1.5 text-sm font-bold text-white">
                  Connect with OpenRouter
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Authorizes directly in your browser using OAuth PKCE—no manual key copying needed, with free Gemini &amp; Llama models supported.
                </p>
                <button
                  type="button"
                  onClick={() => void handleOpenRouterConnect()}
                  disabled={oauthRedirecting}
                  className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2.5 text-xs font-extrabold text-[#0B192C] transition hover:bg-[#E4C152] disabled:opacity-60"
                >
                  {oauthRedirecting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  <span>
                    {oauthRedirecting ? 'Redirecting to OpenRouter…' : 'Connect OpenRouter via OAuth'}
                  </span>
                </button>
              </div>

              <div className="rounded-2xl border border-slate-700/80 bg-[#0F223D] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
                    Option 2 · Gemini Free Key
                  </span>
                  <a
                    href={sanitizeHttpsUrl(GEMINI_KEY_PORTAL_URL) ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/35 bg-[#07111F] px-2.5 py-1 text-[11px] font-semibold text-[#F3E3B3] transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                  >
                    <span>aistudio.google.com/app/apikey</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <p className="mt-1.5 text-xs text-slate-300">
                  Paste your personal Google AI Studio key—validated automatically on Gemini Flash / Flash-Lite.
                </p>

                <div className="mt-3 space-y-2.5">
                  <div className="relative">
                    <input
                      type={showGeminiKey ? 'text' : 'password'}
                      autoComplete="off"
                      value={geminiInput}
                      onChange={(e) => setGeminiInput(e.target.value)}
                      placeholder="AIzaSy..."
                      className="font-mono-code h-11 w-full rounded-xl border border-slate-700 bg-[#07111F] px-3.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-[#D4AF37] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowGeminiKey((s) => !s)}
                      aria-label={showGeminiKey ? 'Hide API key' : 'Show API key'}
                      className="absolute right-3 top-3 text-slate-400 hover:text-[#D4AF37]"
                    >
                      {showGeminiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  <select
                    value={selectedGeminiModel}
                    onChange={(e) => setSelectedGeminiModel(e.target.value)}
                    aria-label="Preferred Gemini model"
                    className="h-10 w-full rounded-xl border border-slate-700 bg-[#07111F] px-3 text-xs font-semibold text-slate-200 focus:border-[#D4AF37] focus:outline-none"
                  >
                    {GEMINI_UNIFIED_MODELS.map((model) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => void handleValidateAndSaveGemini()}
                    disabled={validating || geminiInput.trim().length < 16}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37] bg-[#07111F] px-4 py-2.5 text-xs font-bold text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-[#0B192C] disabled:opacity-50"
                  >
                    {validating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}
                    <span>
                      {validating ? 'Validating Gemini Key…' : 'Validate & Connect Gemini'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {screen === 3 && connected && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 rounded-xl border border-slate-700/80 bg-[#07111F] p-1">
                <button
                  type="button"
                  onClick={() => setScreen(1)}
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-300 transition hover:text-[#D4AF37]"
                >
                  OpenDesk Free Quota
                </button>
                <button
                  type="button"
                  onClick={() => setScreen(3)}
                  className="rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-bold text-[#0B192C] shadow-xs transition"
                >
                  Your Connected AI
                </button>
              </div>

              <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#0F223D] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/15 px-3 py-1 font-mono-code text-[11px] font-bold uppercase text-[#F3E3B3]">
                    <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
                    <span>
                      {connected.provider === 'openrouter'
                        ? `OpenRouter (${connected.connectionMethod.toUpperCase()})`
                        : 'Google Gemini BYOK'}
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono-code text-[10px] font-bold uppercase text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Active</span>
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-slate-700/70 bg-[#07111F] p-3.5 sm:grid-cols-2">
                  <div>
                    <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-400">
                      Masked Key (Local Only)
                    </p>
                    <p className="font-mono-code mt-1 text-sm font-bold text-white">
                      {maskApiKey(connected.apiKey)}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono-code text-[10px] font-semibold uppercase text-slate-400">
                      Active Model
                    </p>
                    <p className="font-mono-code mt-1 truncate text-xs font-bold text-[#D4AF37]">
                      {connected.model}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-slate-300">
                      Local Daily Usage ({usage.date} IST)
                    </span>
                    <span className="font-mono-code font-bold text-[#D4AF37]">
                      {usage.connectedUsed} calls today
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#07111F]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-emerald-400 transition-all duration-300"
                      style={{ width: `${Math.max(usage.connectedUsed > 0 ? 8 : 0, connectedPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setScreen(2);
                  }}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl border border-slate-700 bg-[#07111F] px-4 text-xs font-semibold text-slate-200 transition hover:border-[#D4AF37]/50 hover:text-[#D4AF37]"
                >
                  Switch Key / Provider
                </button>

                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
                >
                  <Unplug className="h-3.5 w-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalMarkup, document.body);
}
