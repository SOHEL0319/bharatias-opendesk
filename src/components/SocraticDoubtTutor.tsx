import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpenCheck, LoaderCircle, Send, Sparkles, Trash2, WifiOff, X } from 'lucide-react';
import { AcademicStage, RotationSubjectUnit } from '../types/curriculum';
import {
  BYOK_REQUIRED_MESSAGE,
  ByokRequiredError,
  ensureConnectedAI,
  getConnectedAI,
  isManagedPartnerAccount,
  subscribeAIConnectionChange,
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

  const introPrefix =
    isFoundation || academicStage === 'class-10-12'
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
    `UPSC Prelims Trap Watch: ${sn.prelimsTrapNote}`,
    '',
    '2 Quick Check Questions:',
    `1. How would you distinguish "${unit.subheadings[0] ?? unit.topicFocus}" from common statement traps in ${unit.freeBookChapter}?`,
    `2. Can you explain "${matchedGlossary?.term ?? unit.topicFocus}" in two crisp lines without looking back at your notes?`,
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
      if (!isManagedPartnerAccount()) {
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
      const partnerWarmthNote = isManagedPartnerAccount()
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
      if (requestError instanceof ByokRequiredError && !isManagedPartnerAccount()) {
        setMentorMode('offline_rubric');
        setStatusNotice(requestError.message);
        triggerConnectAIModal('byok_required', 'AI Mentor Chat');
        return;
      }
      setMentorMode('offline_rubric');
      const reason =
        requestError instanceof Error ? requestError.message : 'Connected AI unavailable';
      setStatusNotice(`Switched to Offline Rubric Mode (${reason}).`);
      const fallbackText = buildOfflineSocraticReply(
        studentQuestion,
        unit,
        isFoundation,
        academicStage,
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
      className={`${
        darkMode ? 'dark ' : ''
      }fixed inset-0 z-[9999] overflow-hidden overscroll-none bg-slate-950/45 backdrop-blur-[2px]`}
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <aside
        className="fixed inset-y-0 right-0 z-50 flex h-dvh max-h-dvh w-full max-w-md flex-col overflow-hidden border-l border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-100"
        role="dialog"
        aria-modal="true"
        aria-label="Ask Your Mentor"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-zinc-950">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <BookOpenCheck className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Ask Your Mentor
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-code text-[9px] font-bold uppercase ${
                    mentorMode === 'live_ai'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  {mentorMode === 'live_ai' ? (
                    <>
                      <Sparkles className="h-2.5 w-2.5" strokeWidth={1.75} />
                      <span>LIVE AI</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-2.5 w-2.5" strokeWidth={1.75} />
                      <span>Offline Rubric</span>
                    </>
                  )}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Level {dayNumber} · {unit.gsPaper} ·{' '}
                {isFoundation ? 'Foundation mode (10–12)' : unit.subject}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearThread}
                disabled={busy}
                title="Clear conversation thread"
                aria-label="Clear tutor conversation"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tutor"
              className="btn-close-spin inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </header>

        <div className="shrink-0 border-b border-slate-100 bg-slate-50/70 p-3 sm:px-4 dark:border-white/5 dark:bg-zinc-900/60">
          <div className="rounded-xl border border-slate-200/80 border-l-4 border-l-indigo-500 bg-white px-3.5 py-2.5 shadow-xs dark:border-white/10 dark:border-l-indigo-400 dark:bg-zinc-900">
            <p className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Topic lock
            </p>
            <p className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-white">
              {unit.topicFocus}
            </p>
            {initialSectionFocus && (
              <p className="mt-1 font-mono-code text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
                Section Focus: {initialSectionFocus}
              </p>
            )}
          </div>
        </div>

        <div
          ref={messagesContainerRef}
          className="mentor-scrollbar flex-1 min-h-0 space-y-4 overflow-y-auto overscroll-contain bg-slate-50/40 px-4 py-4 dark:bg-zinc-950"
          aria-live="polite"
        >
          {messages.length === 0 && (
            <div className="rounded-xl border border-slate-200/80 border-l-4 border-l-indigo-500 bg-white p-3.5 text-xs leading-relaxed text-slate-600 shadow-xs dark:border-white/10 dark:border-l-indigo-400 dark:bg-zinc-900 dark:text-zinc-300">
              Ask about this unit. I&apos;ll explain the concept clearly, flag a likely Prelims trap, and finish with two quick checks.
            </div>
          )}
          {messages.map((message, index) => (
            <article
              key={`${message.role}-${index}`}
              className={`animate-fade-in-up max-w-[92%] whitespace-pre-wrap rounded-2xl border p-3.5 text-xs leading-relaxed shadow-xs ${
                message.role === 'student'
                  ? 'ml-auto rounded-br-sm border-indigo-600 bg-indigo-600 text-white'
                  : 'rounded-bl-sm border-slate-200/80 bg-white text-slate-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200'
              }`}
            >
              <p
                className={`mb-1 font-mono-code text-[9px] font-bold uppercase tracking-wider ${
                  message.role === 'student'
                    ? 'text-indigo-100'
                    : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {message.role === 'student'
                  ? 'Your doubt'
                  : message.mode === 'offline_rubric'
                    ? 'Mentor · Offline Rubric'
                    : 'Mentor · Live AI'}
              </p>
              {message.text}
            </article>
          ))}
          {busy && (
            <p className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-zinc-300">
              <LoaderCircle className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
              Thinking through the topic…
            </p>
          )}
          {statusNotice && (
            <p
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200"
            >
              {statusNotice}
            </p>
          )}
        </div>

        <form
          onSubmit={askMentor}
          className="shrink-0 border-t border-slate-200/80 bg-white p-3.5 dark:border-white/10 dark:bg-zinc-950"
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
              placeholder="Ask a doubt about this topic…"
              className="min-h-[56px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:bg-zinc-900"
            />
            <button
              type="submit"
              disabled={busy || !question.trim()}
              aria-label="Send question"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Send</span>
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-slate-500 dark:text-zinc-400">
            Questions stay topic-locked to this unit. AI responses can contain errors; verify
            constitutional details.
          </p>
        </form>
      </aside>
    </div>
  );

  return createPortal(drawerContent, document.body);
}
