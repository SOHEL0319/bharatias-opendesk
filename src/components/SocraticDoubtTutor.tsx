import { FormEvent, useEffect, useState } from 'react';
import { BookOpenCheck, LoaderCircle, Send, Sparkles, Trash2, WifiOff, X } from 'lucide-react';
import { AcademicStage, RotationSubjectUnit } from '../types/curriculum';
import { generateGeminiText } from '../services/geminiFreeTier';
import { isLiveGeminiAvailable } from '../services/mainsExaminerAgent';
import { parseSafeJson } from '../utils/security';

interface SocraticDoubtTutorProps {
  uid?: string | null;
  dayNumber: number;
  unit: RotationSubjectUnit;
  isSchoolFoundationMode: boolean;
  academicStage?: AcademicStage;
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
  onClose,
  darkMode,
}: SocraticDoubtTutorProps) {
  const storageKey = getSocraticThreadStorageKey(uid, dayNumber, unit.unitId);
  const [messages, setMessages] = useState<TutorMessage[]>(() => loadStoredThread(storageKey));
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [mentorMode, setMentorMode] = useState<'live_ai' | 'offline_rubric'>(() =>
    isLiveGeminiAvailable() ? 'live_ai' : 'offline_rubric',
  );

  useEffect(() => {
    setMessages(loadStoredThread(storageKey));
    setStatusNotice(null);
  }, [storageKey]);

  useEffect(() => {
    try {
      if (messages.length === 0) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, JSON.stringify(messages.slice(-MAX_PERSISTED_MESSAGES)));
      }
    } catch {
      // Ignore storage failures in restricted mode
    }
  }, [storageKey, messages]);

  const handleClearThread = () => {
    if (busy) return;
    setMessages([]);
    setStatusNotice(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
  };

  const isFoundation = isSchoolFoundationMode || academicStage === 'class-10-12';

  const askMentor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const studentQuestion = question.trim();
    if (!studentQuestion || busy) return;
    setQuestion('');
    setStatusNotice(null);
    setMessages((previous) => [...previous, { role: 'student', text: studentQuestion }]);
    setBusy(true);
    try {
      const history = messages
        .slice(-8)
        .map((message) => `${message.role === 'student' ? 'Aspirant' : 'Mentor'}: ${message.text}`)
        .join('\n');
      const prompt = `You are Ask Your Mentor, a Socratic UPSC tutor. Stay strictly within this active Level and unit. If a requested point is not supported by the source context, say so and give only a clearly labeled constitutional/general clarification.
ACTIVE LEVEL: ${dayNumber}
ACTIVE UNIT CONTEXT:
${buildUnitExcerpt(unit)}
CADRE & LEVEL ADAPTATION: ${buildStageGuidance(academicStage, isFoundation)}
RESPONSE RULES: Plain structured English; answer the doubt directly; show the reasoning in short steps; call out a relevant UPSC Prelims trap; end with exactly 2 quick follow-up check questions. Do not invent article numbers or facts.
RECENT CONVERSATION:
${history || '(none)'}
ASPIRANT DOUBT: ${studentQuestion}`;
      const result = await generateGeminiText(prompt);
      setMentorMode('live_ai');
      setMessages((previous) => [
        ...previous,
        { role: 'mentor', text: result.text, mode: 'live_ai' },
      ]);
    } catch (requestError) {
      setMentorMode('offline_rubric');
      const reason =
        requestError instanceof Error ? requestError.message : 'Live Gemini unavailable';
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

  return (
    <div
      className="fixed inset-0 z-[9999] flex justify-end bg-[#0F172A]/45"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <aside
        className={`flex h-full w-full max-w-[440px] flex-col border-l shadow-2xl ${
          darkMode
            ? 'border-slate-700 bg-slate-950 text-slate-100'
            : 'border-slate-200 bg-[#FAF9F6] text-[#0F172A]'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Ask Your Mentor"
      >
        <header className="flex items-center justify-between border-b border-slate-700 bg-[#0F172A] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-5 w-5 text-amber-300" />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-sm font-extrabold">Ask Your Mentor</h2>
                <span
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-code text-[9px] font-bold uppercase ${
                    mentorMode === 'live_ai'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-200'
                  }`}
                >
                  {mentorMode === 'live_ai' ? (
                    <>
                      <Sparkles className="h-2.5 w-2.5" />
                      <span>Live AI Mentor</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-2.5 w-2.5" />
                      <span>Offline Rubric Mode</span>
                    </>
                  )}
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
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
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-[11px] font-bold text-slate-300 transition hover:bg-slate-700 hover:text-white disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tutor"
              className="rounded-md p-2 text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div
          className={`border-b px-4 py-3 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
          }`}
        >
          <p className="text-[9px] font-bold uppercase text-[#B45309] dark:text-amber-300">
            Topic lock
          </p>
          <p className="mt-0.5 text-xs font-bold">{unit.topicFocus}</p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {messages.length === 0 && (
            <div
              className={`border-l-2 border-[#B45309] p-3 text-xs leading-relaxed ${
                darkMode ? 'bg-slate-900 text-slate-200' : 'bg-white text-slate-700'
              }`}
            >
              Ask about this unit. I’ll explain the concept, flag a likely Prelims trap, and finish
              with two quick checks.
            </div>
          )}
          {messages.map((message, index) => (
            <article
              key={`${message.role}-${index}`}
              className={`max-w-[94%] whitespace-pre-wrap rounded-md border p-3 text-xs leading-relaxed ${
                message.role === 'student'
                  ? darkMode
                    ? 'ml-auto border-amber-700/50 bg-amber-950/30 text-slate-100'
                    : 'ml-auto border-[#B45309]/30 bg-amber-50 text-[#0F172A]'
                  : darkMode
                    ? 'border-slate-800 bg-slate-900 text-slate-100'
                    : 'border-slate-200 bg-white text-slate-800'
              }`}
            >
              <p className="mb-1 text-[9px] font-extrabold uppercase text-[#B45309] dark:text-amber-300">
                {message.role === 'student'
                  ? 'Your doubt'
                  : message.mode === 'offline_rubric'
                    ? 'Mentor · Offline Rubric Mode'
                    : 'Mentor · Live AI'}
              </p>
              {message.text}
            </article>
          ))}
          {busy && (
            <p className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-300">
              <LoaderCircle className="h-4 w-4 animate-spin text-[#B45309]" />
              Thinking through the topic…
            </p>
          )}
          {statusNotice && (
            <p
              role="status"
              className={`rounded border p-2 text-[11px] ${
                darkMode
                  ? 'border-amber-800 bg-amber-950/30 text-amber-200'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              {statusNotice}
            </p>
          )}
        </div>

        <form
          onSubmit={askMentor}
          className={`border-t p-3 ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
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
              placeholder="Ask a doubt about this topic…"
              className={`min-h-[64px] flex-1 resize-y rounded-md border px-3 py-2 text-xs outline-none focus:border-[#B45309] focus:ring-2 focus:ring-[#B45309]/20 ${
                darkMode
                  ? 'border-slate-700 bg-slate-950 text-slate-100'
                  : 'border-slate-300 bg-[#FAF9F6] text-[#0F172A]'
              }`}
            />
            <button
              type="submit"
              disabled={busy || !question.trim()}
              aria-label="Send question"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#0F172A] text-amber-300 disabled:opacity-40 dark:bg-[#B45309] dark:text-white"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-[9px] text-slate-500 dark:text-slate-400">
            Questions stay topic-locked to this unit. AI responses can contain errors; verify
            constitutional details.
          </p>
        </form>
      </aside>
    </div>
  );
}
