import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckSquare,
  Clock,
  FileText,
  Loader2,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import { generateGeminiText } from '../services/geminiFreeTier';

interface MainsWritingPadModalProps {
  open: boolean;
  scope: string;
  initialPrompt?: string;
  onClose: () => void;
}

type WordLimitMode = 150 | 250;

interface SavedMainsPadDraft {
  id: string;
  prompt: string;
  mode: WordLimitMode;
  body: string;
  updatedAt: string;
}

interface MainsAiFeedback {
  structure: string;
  contentDepth: string;
  improvementTips: string;
  sourceLabel: string;
}

const STRUCTURE_CHECKLIST = [
  'Intro: Crisp definition / constitutional or data hook (20–30 words)',
  'Context / Constitutional Link: Art., Act, ARC report, or Supreme Court principle',
  'Body Dimensions: Multi-stakeholder points with numbered sub-headings',
  'Challenges & Constraints: Institutional, fiscal, or execution bottlenecks',
  'Way Forward: Practical administrative & citizen-centric conclusion',
] as const;

const SAMPLE_MAINS_PROMPTS: Array<{ label: string; mode: WordLimitMode; prompt: string }> = [
  {
    label: 'GS-II Polity (150W)',
    mode: 150,
    prompt:
      'Analyze how the doctrine of Constitutional Morality balances individual Fundamental Rights against majoritarian legislative intent.',
  },
  {
    label: 'GS-III Economy (250W)',
    mode: 250,
    prompt:
      'Shifting public expenditure from untargeted revenue subsidies toward capital infrastructure accelerates inclusive growth. Discuss fiscal challenges and reforms.',
  },
  {
    label: 'GS-IV Ethics (150W)',
    mode: 150,
    prompt:
      '“Rules provide procedural consistency, whereas constitutional empathy ensures administrative justice.” Examine with civil service illustrations.',
  },
];

function getDraftsStorageKey(scope: string): string {
  const safe = scope.trim() || 'local';
  return `bharatias_mains_pad_drafts_v1_${safe}`;
}

function loadDrafts(scope: string): SavedMainsPadDraft[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getDraftsStorageKey(scope));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedMainsPadDraft[]) : [];
  } catch {
    return [];
  }
}

function persistDrafts(scope: string, drafts: SavedMainsPadDraft[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getDraftsStorageKey(scope),
      JSON.stringify(drafts.slice(0, 25)),
    );
  } catch {
    // ignore storage quota errors
  }
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function parseMainsFeedbackJson(rawText: string, modelLabel: string): MainsAiFeedback {
  const cleaned = rawText
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned) as Partial<{
    structure: string;
    contentDepth: string;
    improvementTips: string;
  }>;
  if (!parsed.structure || !parsed.contentDepth || !parsed.improvementTips) {
    throw new Error('Incomplete feedback schema');
  }
  return {
    structure: String(parsed.structure).trim(),
    contentDepth: String(parsed.contentDepth).trim(),
    improvementTips: String(parsed.improvementTips).trim(),
    sourceLabel: `Live AI Mentor (${modelLabel})`,
  };
}

function buildOfflineMainsFeedback(
  body: string,
  mode: WordLimitMode,
): MainsAiFeedback {
  const words = countWords(body);
  const hasConstitutionalLink =
    /\b(article|art\.|schedule|act|committee|supreme court|arc|commission|niti|constitution)\b/i.test(
      body,
    );
  const hasWayForward =
    /\b(way forward|reform|conclusion|recommend|suggest|should|strengthen)\b/i.test(body);

  return {
    structure:
      words >= Math.round(mode * 0.7) && words <= Math.round(mode * 1.15)
        ? `Word count discipline is strong (${words} / ${mode} target words). Ensure crisp numbered sub-headings for fast examiner scanning.`
        : `Current draft length is ${words} words against the ${mode}-word target. Aim within ±10% of the limit (${Math.round(mode * 0.9)}–${Math.round(mode * 1.1)} words).`,
    contentDepth: hasConstitutionalLink
      ? 'Includes explicit constitutional/institutional references, strengthening analytical authority.'
      : 'Add 1–2 concrete constitutional articles, statutory Acts, committee findings (e.g., 2nd ARC/Finance Commission), or Indian case data.',
    improvementTips: hasWayForward
      ? 'Good concluding orientation; close with a 2-line citizen-centric synthesis tying back to SDG/constitutional goals.'
      : 'Add a brief "Challenges & Way Forward" sub-section before your concluding sentence so the answer feels complete.',
    sourceLabel: 'Deterministic Mains Rubric (AI Proxy Offline)',
  };
}

export function MainsWritingPadModal({
  open,
  scope,
  initialPrompt,
  onClose,
}: MainsWritingPadModalProps) {
  const partnerActive = useSpecialPartnerMode();
  const [mode, setMode] = useState<WordLimitMode>(150);
  const [promptText, setPromptText] = useState<string>(
    () => initialPrompt || SAMPLE_MAINS_PROMPTS[0].prompt,
  );
  const [draftBody, setDraftBody] = useState('');
  const [activeDraftId, setActiveDraftId] = useState<string>(() => `draft_${Date.now()}`);
  const [savedDrafts, setSavedDrafts] = useState<SavedMainsPadDraft[]>(() => loadDrafts(scope));

  const targetSeconds = mode === 150 ? 7 * 60 : 11 * 60;
  const [secondsLeft, setSecondsLeft] = useState<number>(targetSeconds);
  const [timerRunning, setTimerRunning] = useState(false);

  const [showChecklist, setShowChecklist] = useState(true);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [evaluating, setEvaluating] = useState(false);
  const [feedback, setFeedback] = useState<MainsAiFeedback | null>(null);

  useEffect(() => {
    if (!open) return;
    setSavedDrafts(loadDrafts(scope));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, scope, onClose]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Auto-save active non-empty draft locally
  useEffect(() => {
    if (!open || draftBody.trim().length < 5) return;
    const timer = window.setTimeout(() => {
      setSavedDrafts((prev) => {
        const entry: SavedMainsPadDraft = {
          id: activeDraftId,
          prompt: promptText.trim() || 'Custom Mains Practice Question',
          mode,
          body: draftBody,
          updatedAt: new Date().toISOString(),
        };
        const next = [entry, ...prev.filter((d) => d.id !== activeDraftId)];
        persistDrafts(scope, next);
        return next;
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [open, activeDraftId, promptText, mode, draftBody, scope]);

  const wordCount = useMemo(() => countWords(draftBody), [draftBody]);

  if (!open || typeof document === 'undefined') return null;

  const switchMode = (nextMode: WordLimitMode) => {
    setMode(nextMode);
    setTimerRunning(false);
    setSecondsLeft(nextMode === 150 ? 7 * 60 : 11 * 60);
  };

  const handleSaveManualDraft = () => {
    const entry: SavedMainsPadDraft = {
      id: activeDraftId,
      prompt: promptText.trim() || 'Custom Mains Practice Question',
      mode,
      body: draftBody,
      updatedAt: new Date().toISOString(),
    };
    const next = [entry, ...savedDrafts.filter((d) => d.id !== activeDraftId)];
    persistDrafts(scope, next);
    setSavedDrafts(next);
  };

  const handleNewDraft = () => {
    setActiveDraftId(`draft_${Date.now()}`);
    setDraftBody('');
    setFeedback(null);
    setTimerRunning(false);
    setSecondsLeft(mode === 150 ? 7 * 60 : 11 * 60);
  };

  const handleDeleteDraft = (id: string) => {
    const next = savedDrafts.filter((d) => d.id !== id);
    persistDrafts(scope, next);
    setSavedDrafts(next);
  };

  const handleGetEvaluation = async () => {
    if (draftBody.trim().length < 25 || evaluating) return;
    setEvaluating(true);
    const prompt = [
      'You are an experienced UPSC Civil Services Mains Examiner.',
      `Question (${mode} words target): "${promptText}"`,
      `Candidate Draft (${wordCount} words): """${draftBody.trim()}"""`,
      'Return strictly valid JSON with keys: {"structure": "...", "contentDepth": "...", "improvementTips": "..."} (max 40 words each, crisp and actionable, English only).',
    ].join('\n');

    try {
      const res = await generateGeminiText(prompt, { jsonResponse: true });
      setFeedback(parseMainsFeedbackJson(res.text, res.model));
    } catch {
      setFeedback(buildOfflineMainsFeedback(draftBody, mode));
    } finally {
      setEvaluating(false);
    }
  };

  const wordStatusClass =
    wordCount > mode + 20
      ? 'text-rose-700'
      : wordCount >= Math.round(mode * 0.85)
        ? 'text-emerald-700'
        : 'text-[#0F172A]';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Smart Mains Answer Writing Pad"
      style={{ colorScheme: 'light' }}
      className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F8F6F1] text-[#0F172A]"
    >
      <div className="modal-fade-slide-in flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="sticky top-0 z-10 shrink-0 border-b border-[#E5E0D5] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:px-6">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B48A3E] bg-amber-50 px-2.5 py-0.5 font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                  <PenTool className="h-3 w-3 shrink-0 text-[#B48A3E]" />
                  <span>Mains Answer Writing Studio</span>
                </span>
                <span className="font-mono-code text-[11px] font-semibold text-[#64748B]">
                  Auto-Saves Drafts Locally
                </span>
              </div>
              <h2 className="font-editorial mt-1 truncate text-base font-bold text-[#0F172A] sm:text-xl">
                Smart UPSC Mains Answer Pad ({mode} Words · {mode === 150 ? '10 Marks' : '15 Marks'})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => switchMode(150)}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 font-mono-code text-xs transition-all duration-150 ${
                  mode === 150
                    ? 'border-[#B48A3E] bg-[#C9A962] font-semibold text-[#0F172A]'
                    : 'border-[#E5E0D5] bg-white font-semibold text-[#475569] hover:border-[#C9A962]'
                }`}
              >
                150W · 7m
              </button>
              <button
                type="button"
                onClick={() => switchMode(250)}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 font-mono-code text-xs transition-all duration-150 ${
                  mode === 250
                    ? 'border-[#B48A3E] bg-[#C9A962] font-semibold text-[#0F172A]'
                    : 'border-[#E5E0D5] bg-white font-semibold text-[#475569] hover:border-[#C9A962]'
                }`}
              >
                250W · 11m
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Mains Pad"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 py-2 text-xs font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
                <span className="hidden sm:inline">Close</span>
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
          <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 pb-8 lg:grid-cols-3">
            {/* Main Editor Column */}
            <div className="space-y-4 lg:col-span-2">
              {/* Question Prompt Selector */}
              <div className="rounded-2xl border border-[#E5E0D5] border-l-4 border-l-[#C9A962] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[#B48A3E]">
                    Question Prompt (Editable or Quick Sample)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SAMPLE_MAINS_PROMPTS.map((sp) => (
                      <button
                        key={sp.label}
                        type="button"
                        onClick={() => {
                          setPromptText(sp.prompt);
                          switchMode(sp.mode);
                        }}
                        className="rounded-lg border border-[#E5E0D5] bg-[#F8F6F1] px-2 py-0.5 text-[10px] font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A]"
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] px-3 py-2 text-sm font-semibold text-[#0F172A] focus:border-[#C9A962] focus:outline-none"
                />
              </div>

              {/* Live Timer & Word Counter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E0D5] bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                <div className="flex items-center gap-2.5">
                  <Clock className={`h-4 w-4 ${secondsLeft <= 60 ? 'text-rose-600' : 'text-[#B48A3E]'}`} />
                  <span className={`font-mono-code text-base font-extrabold ${secondsLeft === 0 ? 'text-rose-700' : 'text-[#0F172A]'}`}>
                    {formatTimer(secondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E5E0D5] bg-[#F8F6F1] px-2.5 text-xs font-semibold text-[#0F172A] hover:border-[#C9A962]"
                  >
                    {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{timerRunning ? 'Pause' : 'Start'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setSecondsLeft(targetSeconds);
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E5E0D5] bg-white px-2.5 text-xs font-semibold text-[#475569] hover:border-[#C9A962]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`font-mono-code text-sm font-extrabold ${wordStatusClass}`}>
                    {wordCount} / {mode} words
                  </span>
                </div>
              </div>

              {/* Writing Textarea */}
              <div className="rounded-2xl border border-[#E5E0D5] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                <textarea
                  rows={12}
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  placeholder={`Write your structured ${mode}-word UPSC Mains answer here (Intro → Constitutional/Data Link → Body → Challenges → Way Forward)…`}
                  className="w-full resize-y rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] p-4 text-sm leading-[1.8] text-[#0F172A] placeholder:text-[#64748B] focus:border-[#C9A962] focus:outline-none"
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleGetEvaluation()}
                      disabled={evaluating || draftBody.trim().length < 25}
                      className="btn-gold-sweep inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#1E293B] active:scale-[0.98] disabled:opacity-50"
                    >
                      {evaluating ? (
                        partnerActive ? (
                          <PartnerHeartbeatLoader compact />
                        ) : (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C9A962]" />
                        )
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-[#C9A962]" />
                      )}
                      <span>{evaluating ? 'Evaluating Draft…' : 'Get AI Evaluation'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveManualDraft}
                      disabled={draftBody.trim().length < 5}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:border-[#C9A962] hover:text-[#0F172A] disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5 text-[#B48A3E]" />
                      <span>Save Draft</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleNewDraft}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-[#F8F6F1] px-3 py-1.5 text-xs font-semibold text-[#475569] hover:border-[#C9A962]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>New Blank Sheet</span>
                  </button>
                </div>

                {feedback && (
                  <div className="mt-4 space-y-2.5 rounded-xl border border-[#C9A962]/60 bg-[#F8F6F1] p-4 text-xs leading-relaxed">
                    <p className="font-mono-code text-[10px] font-extrabold uppercase tracking-wider text-[#B48A3E]">
                      {feedback.sourceLabel}
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div className="rounded-lg border border-[#E5E0D5] bg-white p-3">
                        <p className="font-bold text-[#0F172A]">Structure</p>
                        <p className="mt-1 text-[#475569]">{feedback.structure}</p>
                      </div>
                      <div className="rounded-lg border border-[#E5E0D5] bg-white p-3">
                        <p className="font-bold text-[#0F172A]">Content Depth</p>
                        <p className="mt-1 text-[#475569]">{feedback.contentDepth}</p>
                      </div>
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3">
                        <p className="font-bold text-[#B48A3E]">Improvement Tips</p>
                        <p className="mt-1 text-[#475569]">{feedback.improvementTips}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar: Structure Checklist + Saved Drafts */}
            <aside className="space-y-4">
              <div className="rounded-2xl border border-[#E5E0D5] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                <button
                  type="button"
                  onClick={() => setShowChecklist((s) => !s)}
                  className="flex w-full items-center justify-between gap-2 text-left"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#B48A3E]">
                    <CheckSquare className="h-3.5 w-3.5" />
                    <span>Structure Checklist</span>
                  </span>
                  <span className="text-xs font-semibold text-[#64748B]">
                    {showChecklist ? 'Hide' : 'Show'}
                  </span>
                </button>

                {showChecklist && (
                  <div className="mt-3 space-y-2">
                    {STRUCTURE_CHECKLIST.map((step, idx) => {
                      const done = Boolean(checkedSteps[idx]);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                          }
                          className={`flex w-full items-start gap-2 rounded-xl border p-2.5 text-left text-xs transition ${
                            done
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : 'border-[#E5E0D5] bg-[#F8F6F1] text-[#475569] hover:border-[#C9A962]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                              done
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-[#B48A3E] bg-white text-transparent'
                            }`}
                          >
                            ✓
                          </span>
                          <span>{step}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#E5E0D5] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                <p className="font-mono-code text-[11px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                  Saved Drafts ({savedDrafts.length})
                </p>

                {savedDrafts.length === 0 ? (
                  <p className="mt-2 text-xs text-[#64748B]">
                    Start typing above to auto-save your answer drafts locally.
                  </p>
                ) : (
                  <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                    {savedDrafts.map((d) => (
                      <div
                        key={d.id}
                        className={`rounded-xl border p-2.5 text-xs ${
                          d.id === activeDraftId
                            ? 'border-[#C9A962] bg-amber-50/60'
                            : 'border-[#E5E0D5] bg-[#F8F6F1]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveDraftId(d.id);
                            setPromptText(d.prompt);
                            setMode(d.mode);
                            setDraftBody(d.body);
                            setFeedback(null);
                          }}
                          className="w-full text-left"
                        >
                          <p className="line-clamp-2 font-bold text-[#0F172A]">{d.prompt}</p>
                          <p className="mt-1 font-mono-code text-[10px] text-[#64748B]">
                            {d.mode}W · {countWords(d.body)} words ·{' '}
                            {new Intl.DateTimeFormat('en-IN', { dateStyle: 'short' }).format(
                              new Date(d.updatedAt),
                            )}
                          </p>
                        </button>
                        <div className="mt-1.5 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleDeleteDraft(d.id)}
                            aria-label="Delete saved draft"
                            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
