import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpenCheck,
  Heart,
  LoaderCircle,
  Send,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import { AcademicStage, RotationSubjectUnit } from '../types/curriculum';
import {
  BYOK_REQUIRED_MESSAGE,
  ByokRequiredError,
  ensureConnectedAI,
  getConnectedAI,
  isManagedPartnerAccount,
  subscribeAIConnectionChange,
  syncConnectedAIStatus,
  triggerConnectAIModal,
} from '../services/aiConnectionService';
import { generateGeminiText } from '../services/geminiFreeTier';
import { parseSafeJson } from '../utils/security';

interface SocraticDoubtTutorProps {
  uid?: string | null;
  dayNumber: number;
  unit: RotationSubjectUnit;
  isSchoolFoundationMode: boolean;
  academicStage?: AcademicStage;
  initialSectionFocus?: string | null;
  onClose: () => void;
  darkMode: boolean;
}

interface TutorMessage {
  role: 'student' | 'mentor';
  text: string;
  mode?: 'live_ai' | 'offline_rubric';
}

const MAX_PERSISTED_MESSAGES = 40;

function getSocraticThreadStorageKey(
  uid: string | null | undefined,
  dayNumber: number,
  unitId: string,
): string {
  const safeUid = (uid || 'local').replace(/[^a-zA-Z0-9_-]/g, '');
  const safeUnit = (unitId || 'unit').replace(/[^a-zA-Z0-9_-]/g, '');
  return `bharatias_socratic_thread_v1_${safeUid}_L${dayNumber}_${safeUnit}`;
}

function loadStoredThread(storageKey: string): TutorMessage[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = parseSafeJson(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is TutorMessage =>
          typeof m === 'object' &&
          m !== null &&
          (m.role === 'student' || m.role === 'mentor') &&
          typeof m.text === 'string',
      )
      .slice(-MAX_PERSISTED_MESSAGES);
  } catch {
    return [];
  }
}

function buildUnitExcerpt(unit: RotationSubjectUnit): string {
  const note = unit.shortNotes;
  return [
    `Topic: ${unit.topicFocus}`,
    `Subject and GS paper: ${unit.subject}, ${unit.gsPaper}`,
    `Textbook/source: ${unit.freeBookChapter}; ${note.detailedStudyNote?.authoritativeCitation ?? ''}`,
    `Summary: ${note.plainEnglishSummary}`,
    `Analogy: ${note.everydayAnalogy}`,
    `Key factual anchors / articles: ${note.detailedStudyNote?.statutoryOrEmpiricalAnchors.join('; ') ?? ''}`,
    `Prelims traps: ${note.prelimsTrapNote}`,
    `High-yield facts: ${note.crispRevisionBullets.join('; ')}`,
    `Glossary: ${note.keyTermsGlossary.map((item) => `${item.term}: ${item.meaning}`).join('; ')}`,
    `Text excerpt: ${note.detailedStudyNote?.overviewParagraphs.join('\n') ?? ''}`,
  ].join('\n');
}

function buildStageGuidance(stage: AcademicStage | undefined, isFoundation: boolean): string {
  if (isFoundation || stage === 'class-10-12') {
    return 'Class 10–12 Foundation: use plain beginner-friendly language, concrete NCERT examples, and one familiar everyday analogy while staying 100% factually accurate.';
  }
  if (stage === 'ug-final') {
    return 'UG Final / Mains Cadre: give full constitutional/statutory precision, empirical benchmarks, and analytical UPSC Mains perspective alongside Prelims checks.';
  }
  return 'UG Core Cadre: balance conceptual clarity with UPSC Prelims & Mains precision.';
}

function buildOfflineSocraticReply(
  studentQuestion: string,
  unit: RotationSubjectUnit,
  isFoundation: boolean,
  academicStage?: AcademicStage,
  partnerActive = false,
): string {
  const sn = unit.shortNotes;
  const qTokens = studentQuestion
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);

  const scoreMatch = (text: string) => {
    const lower = text.toLowerCase();
    return qTokens.reduce((acc, tok) => acc + (lower.includes(tok) ? 1 : 0), 0);
  };

  const matchedBullets = [...sn.crispRevisionBullets]
    .sort((a, b) => scoreMatch(b) - scoreMatch(a))
    .slice(0, 3);
  const matchedGlossary = [...sn.keyTermsGlossary].sort(
    (a, b) => scoreMatch(`${b.term} ${b.meaning}`) - scoreMatch(`${a.term} ${a.meaning}`),
  )[0];

  const introPrefix = partnerActive
    ? `Hey Mrs Naziya 💋 — here is a calm, topic-locked study note (${unit.freeBookChapter}):`
    : isFoundation || academicStage === 'class-10-12'
      ? `Simple Foundation Breakdown (${unit.freeBookChapter}):`
      : `Topic-Locked Mentor Breakdown (${unit.freeBookChapter}):`;

  const lines = [
    introPrefix,
    sn.plainEnglishSummary,
    '',
    `Think of it this way: ${sn.everydayAnalogy}`,
    '',
    'Key Steps & Exam Anchors:',
    ...matchedBullets.map((b, i) => `${i + 1}. ${b}`),
    ...(matchedGlossary ? ['', `Key Term — ${matchedGlossary.term}: ${matchedGlossary.meaning}`] : []),
    '',
    `Trap Watch: ${sn.prelimsTrapNote}`,
    '',
    '2 Quick Check Questions:',
    `1. How would you distinguish "${unit.subheadings[0] ?? unit.topicFocus}" from common statement traps in ${unit.freeBookChapter}?`,
    `2. Can you explain "${matchedGlossary?.term ?? unit.topicFocus}" in two crisp lines without looking back at your notes?`,
    ...(partnerActive ? ['', 'Take it one gentle step at a time — so proud of you, love.'] : []),
  ];

  return lines.join('\n');
}

export function SocraticDoubtTutor({
  uid = null,
  dayNumber,
  unit,
  isSchoolFoundationMode,
  academicStage,
  initialSectionFocus = null,
  onClose,
  darkMode,
}: SocraticDoubtTutorProps) {
  const partnerActive = useSpecialPartnerMode() || isManagedPartnerAccount();
  const storageKey = getSocraticThreadStorageKey(uid, dayNumber, unit.unitId);
  const [messages, setMessages] = useState<TutorMessage[]>(() => loadStoredThread(storageKey));
  const [question, setQuestion] = useState(() =>
    initialSectionFocus
      ? `Explain "${initialSectionFocus}" clearly with exam steps and UPSC Prelims traps.`
      : '',
  );
  const [busy, setBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [mentorMode, setMentorMode] = useState<'live_ai' | 'offline_rubric'>(() =>
    getConnectedAI() ? 'live_ai' : 'offline_rubric',
  );
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncConnection = () => {
      setMentorMode(getConnectedAI() ? 'live_ai' : 'offline_rubric');
    };
    syncConnection();
    void ensureConnectedAI();
    void syncConnectedAIStatus();
    return subscribeAIConnectionChange(syncConnection);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    const backdropEl = backdropRef.current;
    if (!backdropEl) return;

    const handleWheel = (event: WheelEvent) => {
      const target = event.target as Node | null;
      const messagesEl = messagesContainerRef.current;
      if (messagesEl && target && messagesEl.contains(target)) {
        const hasScrollableContent = messagesEl.scrollHeight > messagesEl.clientHeight;
        if (!hasScrollableContent) {
          event.preventDefault();
          return;
        }
        const atTop = event.deltaY < 0 && messagesEl.scrollTop <= 0;
        const atBottom =
          event.deltaY > 0 &&
          messagesEl.scrollTop + messagesEl.clientHeight >= messagesEl.scrollHeight - 1;
        if (atTop || atBottom) {
          event.preventDefault();
        }
        return;
      }
      if (target instanceof HTMLTextAreaElement && target.scrollHeight > target.clientHeight) {
        return;
      }
      event.preventDefault();
    };

    const handleTouchMove = (event: TouchEvent) => {
      const target = event.target as Node | null;
      const messagesEl = messagesContainerRef.current;
      if (messagesEl && target && messagesEl.contains(target)) {
        if (messagesEl.scrollHeight <= messagesEl.clientHeight) {
          event.preventDefault();
        }
        return;
      }
      if (target instanceof HTMLTextAreaElement && target.scrollHeight > target.clientHeight) {
        return;
      }
      event.preventDefault();
    };

    backdropEl.addEventListener('wheel', handleWheel, { passive: false });
    backdropEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => {
      backdropEl.removeEventListener('wheel', handleWheel);
      backdropEl.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  useEffect(() => {
    setMessages(loadStoredThread(storageKey));
    setStatusNotice(null);
  }, [storageKey]);

  useEffect(() => {
    if (initialSectionFocus) {
      setQuestion(
        `Explain "${initialSectionFocus}" clearly with exam steps and UPSC Prelims traps.`,
      );
    }
  }, [initialSectionFocus]);

  useEffect(() => {
    try {
      if (messages.length === 0) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, JSON.stringify(messages.slice(-MAX_PERSISTED_MESSAGES)));
      }
    } catch {
    }
  }, [storageKey, messages]);

  useEffect(() => {
    const scrollEl = messagesContainerRef.current;
    if (!scrollEl) return;
    scrollEl.scrollTo({
      top: scrollEl.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages.length, busy, statusNotice]);

  const handleClearThread = () => {
    if (busy) return;
    setMessages([]);
    setStatusNotice(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {
    }
  };

  const isFoundation = isSchoolFoundationMode || academicStage === 'class-10-12';

  const askMentor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const studentQuestion = question.trim();
    if (!studentQuestion || busy) return;
    if (!(await ensureConnectedAI())) {
      setMentorMode('offline_rubric');
      if (partnerActive || isManagedPartnerAccount()) {
        setStatusNotice('Guided Study Note · Offline mode');
        const fallbackText = buildOfflineSocraticReply(
          studentQuestion,
          unit,
          isFoundation,
          academicStage,
          true,
        );
        setQuestion('');
        setMessages((previous) => [
          ...previous,
          { role: 'student', text: studentQuestion },
          { role: 'mentor', text: fallbackText, mode: 'offline_rubric' },
        ]);
      } else {
        setStatusNotice(BYOK_REQUIRED_MESSAGE);
        triggerConnectAIModal('byok_required', 'AI Mentor Chat');
      }
      return;
    }
    setQuestion('');
    setStatusNotice(null);
    setMessages((previous) => [...previous, { role: 'student', text: studentQuestion }]);
    setBusy(true);
    try {
      const history = messages
        .slice(-8)
        .map((message) => `${message.role === 'student' ? 'Aspirant' : 'Mentor'}: ${message.text}`)
        .join('\n');
      const partnerWarmthNote = partnerActive
        ? '\nTONE: Address her warmly as Mrs Naziya ("Hey Mrs Naziya, welcome back love"), celebrate her focus, turn tricky points into joyful clarity, reassure gently without harshness, and close with a short sweet note of pride & encouragement.'
        : '';
      const prompt = `You are Ask Your Mentor, a Socratic UPSC tutor. Stay strictly within this active Level and unit. If a requested point is not supported by the source context, say so and give only a clearly labeled constitutional/general clarification.${partnerWarmthNote}
ACTIVE LEVEL: ${dayNumber}
ACTIVE UNIT CONTEXT:
${buildUnitExcerpt(unit)}
CADRE & LEVEL ADAPTATION: ${buildStageGuidance(academicStage, isFoundation)}
RESPONSE RULES: Plain structured English; answer the doubt directly; show the reasoning in short steps; call out a relevant UPSC Prelims trap; end with exactly 2 quick follow-up check questions. Do not invent article numbers or facts.
RECENT CONVERSATION:
${history || '(none)'}
ASPIRANT DOUBT: ${studentQuestion}`;
      const result = await generateGeminiText(prompt, { sourceModule: 'AI Mentor Chat' });
      setMentorMode('live_ai');
      setMessages((previous) => [
        ...previous,
        { role: 'mentor', text: result.text, mode: 'live_ai' },
      ]);
    } catch (requestError) {
      if (requestError instanceof ByokRequiredError && !partnerActive) {
        setMentorMode('offline_rubric');
        setStatusNotice(requestError.message);
        triggerConnectAIModal('byok_required', 'AI Mentor Chat');
        return;
      }
      setMentorMode('offline_rubric');
      const reason =
        requestError instanceof Error ? requestError.message : 'Connected AI unavailable';
      setStatusNotice(
        partnerActive
          ? 'Guided Study Note · Offline mode'
          : `Switched to Offline Rubric Mode (${reason}).`,
      );
      const fallbackText = buildOfflineSocraticReply(
        studentQuestion,
        unit,
        isFoundation,
        academicStage,
        partnerActive,
      );
      setMessages((previous) => [
        ...previous,
        { role: 'mentor', text: fallbackText, mode: 'offline_rubric' },
      ]);
    } finally {
      setBusy(false);
    }
  };

  if (typeof document === 'undefined') return null;

  const drawerContent = (
    <div
      ref={backdropRef}
      className={`${partnerActive ? 'partner-theme ' : ''}${
        darkMode ? 'dark ' : ''
      }fixed inset-0 z-[9999] overflow-hidden overscroll-none bg-slate-950/45 backdrop-blur-[2px]`}
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex h-dvh max-h-dvh w-full max-w-md flex-col overflow-hidden border-l shadow-2xl ${
          partnerActive
            ? 'border-rose-200/70 bg-[#fff9fb] text-slate-900 dark:border-rose-500/20 dark:bg-zinc-950 dark:text-zinc-100'
            : 'border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-100'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={partnerActive ? 'Your Gentle Mentor' : 'Ask Your Mentor'}
      >
        <header
          className={`flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3.5 ${
            partnerActive
              ? 'border-rose-200/70 bg-white/95 backdrop-blur-md dark:border-rose-500/20 dark:bg-zinc-950/95'
              : 'border-slate-200/80 bg-white dark:border-white/10 dark:bg-zinc-950'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {partnerActive ? (
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50 text-rose-500 shadow-xs dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                <Heart className="special-heartbeat-pulse h-4 w-4 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
                <Sparkles className="absolute -right-1 -top-1 h-3 w-3 text-[#ff4d8d]" strokeWidth={2} />
              </span>
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                <BookOpenCheck className="h-4 w-4" strokeWidth={1.75} />
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {partnerActive ? 'Your Gentle Mentor' : 'Ask Your Mentor'}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-code text-[9px] font-bold uppercase ${
                    partnerActive
                      ? mentorMode === 'live_ai'
                        ? 'border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                        : 'border-rose-200/80 bg-rose-50/90 text-rose-600 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300'
                      : mentorMode === 'live_ai'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  {mentorMode === 'live_ai' ? (
                    <>
                      {partnerActive ? (
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]" />
                      ) : (
                        <Sparkles className="h-2.5 w-2.5" strokeWidth={1.75} />
                      )}
                      <span>{partnerActive ? 'Online · Ready for you' : 'LIVE AI'}</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-2.5 w-2.5" strokeWidth={1.75} />
                      <span>Offline Rubric</span>
                    </>
                  )}
                </span>
              </div>
              <p
                className={
                  partnerActive
                    ? 'mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-zinc-400'
                    : 'truncate text-[11px] text-slate-500 dark:text-zinc-400'
                }
              >
                {partnerActive
                  ? `Level ${dayNumber} · ${unit.gsPaper} · Beside you, love`
                  : `Level ${dayNumber} · ${unit.gsPaper} · ${isFoundation ? 'Foundation mode (10–12)' : unit.subject}`}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearThread}
                disabled={busy}
                title="Clear conversation thread"
                aria-label="Clear tutor conversation"
                className={`inline-flex min-h-[36px] items-center gap-1 border px-2.5 text-[11px] font-semibold transition disabled:opacity-40 ${
                  partnerActive
                    ? 'rounded-full border-rose-200/80 bg-white/95 text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-300'
                    : 'rounded-xl border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tutor"
              className={`btn-close-spin inline-flex h-9 w-9 items-center justify-center border transition ${
                partnerActive
                  ? 'rounded-full border-rose-200/80 bg-white/95 text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-300'
                  : 'rounded-xl border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </header>

        <div
          className={`shrink-0 border-b p-3 sm:px-4 ${
            partnerActive
              ? 'border-rose-200/50 bg-rose-50/40 dark:border-rose-500/15 dark:bg-zinc-900/60'
              : 'border-slate-100 bg-slate-50/70 dark:border-white/5 dark:bg-zinc-900/60'
          }`}
        >
          <div
            className={
              partnerActive
                ? 'rounded-3xl border border-rose-200/70 border-l-4 border-l-[#ff4d8d] bg-white/90 px-4 py-3 shadow-[0_6px_20px_rgba(244,114,182,0.08)] backdrop-blur-md dark:border-rose-500/25 dark:border-l-[#ff4d8d] dark:bg-zinc-900/85'
                : 'rounded-xl border border-slate-200/80 border-l-4 border-l-indigo-500 bg-white px-3.5 py-2.5 shadow-xs dark:border-white/10 dark:border-l-indigo-400 dark:bg-zinc-900'
            }
          >
            <p
              className={`font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                partnerActive
                  ? 'text-[#ff4d8d] dark:text-rose-300'
                  : 'text-indigo-600 dark:text-indigo-400'
              }`}
            >
              {partnerActive ? "Today's Focus Topic" : 'Topic lock'}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-white">
              {unit.topicFocus}
            </p>
            {initialSectionFocus && (
              <p
                className={`mt-1 font-mono-code text-[10px] font-medium ${
                  partnerActive
                    ? 'text-rose-700 dark:text-rose-300'
                    : 'text-indigo-600 dark:text-indigo-300'
                }`}
              >
                Section Focus: {initialSectionFocus}
              </p>
            )}
          </div>
        </div>

        <div
          ref={messagesContainerRef}
          className={`mentor-scrollbar flex-1 min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 ${
            partnerActive ? 'bg-[#fff9fb] dark:bg-zinc-950' : 'bg-slate-50/40 dark:bg-zinc-950'
          }`}
          aria-live="polite"
        >
          {messages.length === 0 && (
            <div
              className={
                partnerActive
                  ? 'rounded-3xl border border-rose-200/70 border-l-4 border-l-[#ff4d8d] bg-white/95 p-4 text-xs leading-6 text-slate-600 shadow-[0_6px_20px_rgba(244,114,182,0.07)] dark:border-rose-500/25 dark:border-l-[#ff4d8d] dark:bg-zinc-900/85 dark:text-zinc-300'
                  : 'rounded-xl border border-slate-200/80 border-l-4 border-l-indigo-500 bg-white p-3.5 text-xs leading-relaxed text-slate-600 shadow-xs dark:border-white/10 dark:border-l-indigo-400 dark:bg-zinc-900 dark:text-zinc-300'
              }
            >
              {partnerActive
                ? "Ask me anything about this chapter, love. I'll walk through each idea gently, flag any tricky Prelims trap, and leave two calm check questions."
                : <>Ask about this unit. I&apos;ll explain the concept clearly, flag a likely Prelims trap, and finish with two quick checks.</>}
            </div>
          )}
          {messages.map((message, index) => (
            <article
              key={`${message.role}-${index}`}
              className={`animate-fade-in-up max-w-[92%] whitespace-pre-wrap border p-3.5 text-xs shadow-xs ${
                partnerActive
                  ? message.role === 'student'
                    ? 'ml-auto rounded-3xl rounded-br-md border-rose-400/50 bg-gradient-to-r from-[#ff4d8d] to-[#f472b6] leading-relaxed text-white shadow-[0_6px_18px_rgba(255,77,141,0.22)]'
                    : 'rounded-3xl rounded-bl-md border-rose-200/60 bg-white/95 p-4 leading-6 text-slate-700 shadow-[0_6px_22px_rgba(244,114,182,0.08)] dark:border-rose-500/25 dark:bg-zinc-900/90 dark:text-zinc-200'
                  : message.role === 'student'
                    ? 'ml-auto rounded-2xl rounded-br-sm border-indigo-600 bg-indigo-600 leading-relaxed text-white'
                    : 'rounded-2xl rounded-bl-sm border-slate-200/80 bg-white leading-relaxed text-slate-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200'
              }`}
            >
              <p
                className={`mb-1.5 font-mono-code text-[9px] font-bold uppercase tracking-wider ${
                  partnerActive
                    ? message.role === 'student'
                      ? 'text-rose-100'
                      : 'text-[#ff4d8d] dark:text-rose-300'
                    : message.role === 'student'
                      ? 'text-indigo-100'
                      : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {partnerActive
                  ? message.role === 'student'
                    ? 'Your question'
                    : message.mode === 'offline_rubric'
                      ? 'Your Gentle Mentor · Guided Note'
                      : 'Your Gentle Mentor · Live AI'
                  : message.role === 'student'
                    ? 'Your doubt'
                    : message.mode === 'offline_rubric'
                      ? 'Mentor · Offline Rubric'
                      : 'Mentor · Live AI'}
              </p>
              {message.text}
            </article>
          ))}
          {busy && (
            partnerActive ? (
              <PartnerHeartbeatLoader
                compact
                label="Thinking through this chapter with you…"
                className="text-xs font-semibold text-rose-700 dark:text-rose-200"
              />
            ) : (
              <p className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-300">
                <LoaderCircle className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                <span>Thinking through the topic…</span>
              </p>
            )
          )}
          {statusNotice && (
            <p
              role="status"
              className={
                partnerActive
                  ? 'flex items-center gap-2 rounded-2xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-2.5 text-[11px] font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                  : 'rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200'
              }
            >
              {partnerActive && (
                <Heart className="h-3.5 w-3.5 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
              )}
              <span>{statusNotice}</span>
            </p>
          )}
        </div>

        <form
          onSubmit={askMentor}
          className={`shrink-0 border-t p-3.5 ${
            partnerActive
              ? 'border-rose-200/70 bg-white/95 dark:border-rose-500/20 dark:bg-zinc-950'
              : 'border-slate-200/80 bg-white dark:border-white/10 dark:bg-zinc-950'
          }`}
        >
          <label htmlFor="mentor-question" className="sr-only">
            Ask a question about this reading unit
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id="mentor-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              rows={2}
              maxLength={1200}
              placeholder={
                partnerActive
                  ? 'Ask me anything about this topic, love...'
                  : 'Ask a doubt about this topic…'
              }
              className={`min-h-[56px] flex-1 resize-none border px-3.5 py-2.5 text-xs text-slate-900 outline-none transition dark:text-zinc-100 ${
                partnerActive
                  ? 'rounded-2xl border-rose-200/80 bg-rose-50/40 placeholder:text-rose-400/85 focus:border-[#ff4d8d] focus:bg-white focus:ring-2 focus:ring-rose-400/20 dark:border-rose-500/25 dark:bg-zinc-900 dark:focus:bg-zinc-900'
                  : 'rounded-xl border-slate-200 bg-slate-50 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-zinc-900 dark:focus:bg-zinc-900'
              }`}
            />
            <button
              type="submit"
              disabled={busy || !question.trim()}
              aria-label="Send question"
              className={`inline-flex h-10 shrink-0 items-center gap-1.5 px-4 text-xs font-semibold text-white transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 ${
                partnerActive
                  ? 'rounded-2xl bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-[#f472b6] shadow-[0_6px_18px_rgba(255,77,141,0.25)] hover:brightness-105'
                  : 'rounded-xl bg-indigo-600 shadow-xs hover:bg-indigo-700'
              }`}
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Send</span>
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-slate-500 dark:text-zinc-400">
            {partnerActive
              ? 'Staying focused on this chapter together. Always verify constitutional articles.'
              : 'Questions stay topic-locked to this unit. AI responses can contain errors; verify constitutional details.'}
          </p>
        </form>
      </aside>
    </div>
  );

  return createPortal(drawerContent, document.body);
}
