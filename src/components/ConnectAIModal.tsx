import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  Infinity as InfinityIcon,
  KeyRound,
  Loader2,
  Lock,
  Sparkles,
  Unplug,
  X,
  XCircle,
} from 'lucide-react';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  BYOK_REQUIRED_MESSAGE,
  ConnectAIReason,
  ConnectedAIConfig,
  DailyAIUsageSnapshot,
  disconnectAI,
  GEMINI_FREE_BYOK_MODELS,
  GEMINI_KEY_PORTAL_URL,
  getConnectedAI,
  getDailyAIUsage,
  isConnectedAIStatusHydrated,
  isGoogleAiStudioKeyFormat,
  OPENROUTER_DEFAULT_MODEL,
  OPENROUTER_FREE_MODELS,
  saveConnectedAI,
  startOpenRouterOAuth,
  subscribeAIConnectionChange,
  syncConnectedAIStatus,
  validateGeminiApiKey,
} from '../services/aiConnectionService';
import { sanitizeHttpsUrl } from '../utils/security';

interface ConnectAIModalProps {
  open: boolean;
  darkMode?: boolean;
  reason?: ConnectAIReason;
  sourceModule?: string;
  oauthFeedback?: { status: 'connected' | 'error'; message: string } | null;
  onClose: () => void;
}

type ModalScreen = 1 | 2 | 3;

const BENEFITS = [
  {
    icon: InfinityIcon,
    title: 'Direct student control',
    description:
      'Power Mains Pad, Governance Case Files, Interview Board & AI Mentor directly with your personal quota.',
  },
  {
    icon: KeyRound,
    title: '100% free tiers supported',
    description:
      'Connect OpenRouter ($0 :free models) or Google AI Studio Gemini in seconds—no credit card required.',
  },
  {
    icon: Lock,
    title: 'AES-256-GCM server encryption',
    description:
      'Keys are encrypted server-side under your account with zero plaintext stored in browser storage.',
  },
];

export function ConnectAIModal({
  open,
  darkMode = false,
  reason = 'manual',
  sourceModule,
  oauthFeedback = null,
  onClose,
}: ConnectAIModalProps) {
  const [connected, setConnected] = useState<ConnectedAIConfig | null>(() => getConnectedAI());
  const [usage, setUsage] = useState<DailyAIUsageSnapshot>(() => getDailyAIUsage());
  const [screen, setScreen] = useState<ModalScreen>(() => (getConnectedAI() ? 3 : 1));
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [allowSetupWhileConnected, setAllowSetupWhileConnected] = useState(false);
  const [geminiInput, setGeminiInput] = useState('');
  const [selectedGeminiModel, setSelectedGeminiModel] = useState<string>(GEMINI_FREE_BYOK_MODELS[0]);
  const [selectedOpenRouterModel, setSelectedOpenRouterModel] = useState<string>(
    OPENROUTER_DEFAULT_MODEL,
  );
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [validating, setValidating] = useState(false);
  const [oauthRedirecting, setOauthRedirecting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const { isClosing, requestClose } = useAnimatedPresence(open, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  useEffect(() => {
    const refresh = () => {
      setConnected(getConnectedAI());
      setUsage(getDailyAIUsage());
    };
    refresh();
    return subscribeAIConnectionChange(refresh);
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const current = getConnectedAI();
    setConnected(current);
    setUsage(getDailyAIUsage());
    setAllowSetupWhileConnected(false);
    setFeedback(
      oauthFeedback
        ? { ok: oauthFeedback.status === 'connected', text: oauthFeedback.message }
        : null,
    );
    setGeminiInput('');
    setShowGeminiKey(false);

    if (oauthFeedback?.status === 'error') {
      setCheckingStatus(false);
      setScreen(2);
      void syncConnectedAIStatus();
      return () => {
        active = false;
      };
    }

    if (current) {
      setCheckingStatus(false);
      setScreen(3);
      void syncConnectedAIStatus();
      return () => {
        active = false;
      };
    }

    const fallbackScreen: ModalScreen =
      reason === 'byok_required' || reason === 'quota_exceeded' || reason === 'rate_limited'
        ? 2
        : 1;

    if (isConnectedAIStatusHydrated()) {
      setCheckingStatus(false);
      setScreen(fallbackScreen);
      void syncConnectedAIStatus();
    } else {
      setCheckingStatus(true);
      void syncConnectedAIStatus()
        .then((synced) => {
          if (!active) return;
          if (synced) {
            setConnected(synced);
            setScreen(3);
          } else {
            setScreen(fallbackScreen);
          }
        })
        .finally(() => {
          if (active) setCheckingStatus(false);
        });
    }

    return () => {
      active = false;
    };
  }, [open, oauthFeedback, reason]);

  useEffect(() => {
    if (!open) return;
    if (connected && !allowSetupWhileConnected && oauthFeedback?.status !== 'error') {
      setScreen(3);
    } else if (!connected && screen === 3) {
      setAllowSetupWhileConnected(false);
      setScreen(
        reason === 'byok_required' || reason === 'quota_exceeded' || reason === 'rate_limited'
          ? 2
          : 1,
      );
    }
  }, [open, connected, allowSetupWhileConnected, oauthFeedback, reason, screen]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleClose]);

  if (!open || typeof document === 'undefined') return null;

  const connectedQuotaCap = 100;
  const connectedPct = Math.min(
    100,
    Math.round((usage.connectedUsed / connectedQuotaCap) * 100),
  );

  const handleOpenRouterConnect = async () => {
    setFeedback(null);
    setOauthRedirecting(true);
    try {
      await startOpenRouterOAuth(selectedOpenRouterModel);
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
      const result = await validateGeminiApiKey(geminiInput, selectedGeminiModel);
      if (!result.ok) {
        setFeedback({ ok: false, text: result.message });
        return;
      }
      const saved = await saveConnectedAI({
        provider: 'gemini',
        connectionMethod: 'byok',
        apiKey: geminiInput.trim(),
        model: result.model || selectedGeminiModel,
      });
      setAllowSetupWhileConnected(false);
      setConnected(saved);
      setUsage(getDailyAIUsage());
      setFeedback({
        ok: true,
        text: `Google AI Studio key verified cleanly on ${saved.model}.`,
      });
      setScreen(3);
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Unable to encrypt and store API key.',
      });
    } finally {
      setValidating(false);
    }
  };

  const handleDisconnect = async () => {
    await disconnectAI();
    setAllowSetupWhileConnected(false);
    setConnected(null);
    setUsage(getDailyAIUsage());
    setFeedback({
      ok: true,
      text: 'Encrypted personal AI key removed from your account.',
    });
    setScreen(2);
  };

  const trimmedGeminiInput = geminiInput.trim();
  const isGoogleKeyDetected = isGoogleAiStudioKeyFormat(trimmedGeminiInput);
  const isNonGoogleInput =
    trimmedGeminiInput.length >= 6 && !trimmedGeminiInput.startsWith('AIza');

  const showByokPromptBanner =
    !connected &&
    (reason === 'byok_required' || reason === 'quota_exceeded' || reason === 'rate_limited');

  const modalMarkup = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-ai-title"
      className={`${isClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'} fixed inset-0 z-[9999] flex items-end justify-center bg-slate-950/60 p-2 backdrop-blur-sm sm:items-center sm:p-5 ${
        darkMode ? 'dark' : ''
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className={`${isClosing ? 'animate-modal-exit' : 'animate-modal-enter'} flex max-h-[92dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 text-slate-900 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/95 dark:text-zinc-100`}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200/60 px-6 pb-4 pt-6 dark:border-white/10">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-indigo-600 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100">
              <Cpu className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2
                id="connect-ai-title"
                className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100"
              >
                {screen === 1
                  ? 'Connect your AI'
                  : screen === 2
                    ? 'Choose a provider'
                    : 'Connected AI'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                {screen === 1
                  ? 'Strict BYOK mode · Account-isolated AES-GCM'
                  : screen === 2
                    ? 'Link OpenRouter or validate a free Gemini key'
                    : 'Encrypted server-side AI connection'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Connect AI modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {checkingStatus && !connected ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-zinc-300" />
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                Restoring your encrypted AI connection…
              </p>
            </div>
          ) : (
            <>
          {showByokPromptBanner && (
            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/80 px-4 py-3 text-xs leading-relaxed text-indigo-900 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-200">
              {sourceModule && (
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  {sourceModule}
                </p>
              )}
              <p>{BYOK_REQUIRED_MESSAGE}</p>
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                feedback.ok
                  ? 'border-emerald-200/80 bg-emerald-50/80 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300'
                  : 'border-rose-200/80 bg-rose-50/80 text-rose-800 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300'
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
            <div className="space-y-5">
              <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setScreen(1)}
                  className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm transition dark:bg-zinc-800 dark:text-zinc-100"
                >
                  OpenDesk BYOK Policy
                </button>
                <button
                  type="button"
                  onClick={() => setScreen(connected ? 3 : 2)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  Your Connected AI
                </button>
              </div>

              <div className="rounded-xl border border-slate-200/60 bg-slate-50 p-4 dark:border-white/5 dark:bg-zinc-900/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                    Personal key status
                  </span>
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {connected ? 'Connected' : 'Required to run AI'}
                  </span>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      connected ? 'bg-indigo-600 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-zinc-700'
                    }`}
                    style={{ width: connected ? '100%' : '0%' }}
                  />
                </div>

                <p className="mt-2.5 text-[11px] text-slate-500 dark:text-zinc-400">
                  {BYOK_REQUIRED_MESSAGE}
                </p>
              </div>

              <div className="space-y-3">
                {BENEFITS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/70 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300">
                        <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </div>
                      <p className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                        <strong className="font-semibold text-slate-900 dark:text-zinc-100">
                          {item.title}
                        </strong>{' '}
                        — {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  if (connected) {
                    setAllowSetupWhileConnected(false);
                    setScreen(3);
                  } else {
                    setScreen(2);
                  }
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                <span>{connected ? 'View Connected AI' : 'Connect AI now'}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          )}

          {screen === 2 && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setAllowSetupWhileConnected(false);
                  setScreen(connected ? 3 : 1);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>

              <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-4 dark:border-white/10 dark:bg-zinc-900/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200">
                    OpenRouter
                  </span>
                  <span className="text-[11px] font-medium text-indigo-600 dark:text-emerald-400">
                    OAuth PKCE · $0 Free Models
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                  1-click browser sign-in with OpenRouter. Free models only — no credit card required.
                </p>
                <div className="mt-3 space-y-2.5">
                  <select
                    value={selectedOpenRouterModel}
                    onChange={(e) => setSelectedOpenRouterModel(e.target.value)}
                    aria-label="Free OpenRouter model"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200"
                  >
                    {OPENROUTER_FREE_MODELS.map((model) => (
                      <option key={model} value={model}>
                        {model} ($0 Free)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleOpenRouterConnect()}
                    disabled={oauthRedirecting}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                  >
                    {oauthRedirecting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <KeyRound className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {oauthRedirecting ? 'Redirecting to OpenRouter…' : 'Connect with OpenRouter'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-4 dark:border-white/10 dark:bg-zinc-900/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200">
                    Google Gemini
                  </span>
                  <a
                    href={sanitizeHttpsUrl(GEMINI_KEY_PORTAL_URL) ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 transition hover:text-indigo-700 dark:text-zinc-300 dark:hover:text-white"
                  >
                    <span>Get free API key</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <p className="mt-2 text-[11px] text-slate-500 dark:text-zinc-400">
                  Free models only — no credit card required. Encrypted on server for your UID.
                </p>

                <div className="mt-2.5 space-y-2.5">
                  <div className="relative">
                    <input
                      type={showGeminiKey ? 'text' : 'password'}
                      autoComplete="off"
                      value={geminiInput}
                      onChange={(e) => setGeminiInput(e.target.value)}
                      placeholder="Paste Google AI Studio key (AIza...)"
                      className={`h-10 w-full rounded-xl border bg-white px-3 pr-10 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 ${
                        isNonGoogleInput
                          ? 'border-amber-400 focus:border-amber-500 focus:ring-amber-500/20'
                          : isGoogleKeyDetected
                            ? 'border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/20'
                            : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-white/10 dark:focus:border-white/30 dark:focus:ring-white/10'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowGeminiKey((s) => !s)}
                      aria-label={showGeminiKey ? 'Hide API key' : 'Show API key'}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200"
                    >
                      {showGeminiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {isGoogleKeyDetected && (
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Google AI Studio key detected — click Validate &amp; connect Gemini.
                    </p>
                  )}

                  {isNonGoogleInput && (
                    <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      Google AI Studio keys start with &ldquo;AIza...&rdquo; — verify your key from aistudio.google.com/app/apikey.
                    </p>
                  )}

                  <select
                    value={selectedGeminiModel}
                    onChange={(e) => setSelectedGeminiModel(e.target.value)}
                    aria-label="Preferred Gemini model"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200"
                  >
                    {GEMINI_FREE_BYOK_MODELS.map((model) => (
                      <option key={model} value={model}>
                        {model}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => void handleValidateAndSaveGemini()}
                    disabled={validating || trimmedGeminiInput.length < 16}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-900 shadow-2xs transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                  >
                    {validating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {validating ? 'Validating & encrypting…' : 'Validate & connect Gemini'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {screen === 3 && connected && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setScreen(1)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  OpenDesk BYOK Policy
                </button>
                <button
                  type="button"
                  onClick={() => setScreen(3)}
                  className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm transition dark:bg-zinc-800 dark:text-zinc-100"
                >
                  Your Connected AI
                </button>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-200/60 bg-slate-50 p-4 dark:border-white/10 dark:bg-zinc-900/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-100">
                    {connected.provider === 'openrouter' ? 'OpenRouter' : 'Gemini'}
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>Connected · AES-256 Encrypted</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                      Masked Key (Account-Scoped)
                    </p>
                    <p className="mt-1 inline-block rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 font-mono-code text-xs font-medium text-slate-800 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-200">
                      {connected.maskedKey}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                      Model
                    </p>
                    <p className="mt-1 truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      {connected.model}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-zinc-400">
                      Local daily usage
                    </span>
                    <span className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                      {usage.connectedUsed} calls today
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-emerald-400"
                      style={{ width: `${Math.max(usage.connectedUsed > 0 ? 6 : 0, connectedPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setAllowSetupWhileConnected(true);
                    setScreen(2);
                  }}
                  className="text-xs font-medium text-slate-500 transition hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  Switch provider
                </button>

                  <button
                    type="button"
                    onClick={() => void handleDisconnect()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:border-white/10 dark:bg-zinc-900 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  >
                  <Unplug className="h-3.5 w-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalMarkup, document.body);
}
