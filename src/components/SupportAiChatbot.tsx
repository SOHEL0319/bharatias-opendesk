import { FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LifeBuoy, Send, Sparkles, X } from 'lucide-react';
import { StudentTicketCategory } from '../services/ticketService';
import { generateGeminiText } from '../services/geminiFreeTier';

export interface SupportTicketPrefill {
  category?: StudentTicketCategory;
  subject?: string;
  description?: string;
}

interface SupportAiChatbotProps {
  open: boolean;
  darkMode?: boolean;
  onToggle: () => void;
  onClose: () => void;
  onReportAsTicket: (prefill: SupportTicketPrefill) => void;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  ticketPrefill?: SupportTicketPrefill;
}

const QUICK_PROMPTS = [
  'How does the 730-level roadmap work?',
  "My reminder notification isn't showing",
  'How to download my notes?',
  'I found a mistake in a question',
];

function matchLocalSupportAnswer(query: string): {
  text: string;
  ticketPrefill?: SupportTicketPrefill;
} | null {
  const q = query.toLowerCase();

  if (q.includes('730') || q.includes('roadmap') || q.includes('unlock') || q.includes('level')) {
    return {
      text:
        'BharatIAS spans 730 progressive levels across 4 ranks—Gold (1–180), Platinum (181–420), Diamond (421–570), and Heroic (571–730)—followed by Master 1–5. Score >= 65.0% in each level quiz gate to unlock the next level. Meanwhile, Mains Pad (750 Questions) and Case Files (350 Mystery Cases) are open from Day 1.',
    };
  }

  if (q.includes('reminder') || q.includes('notification') || q.includes('popup')) {
    return {
      text:
        'Go to Study -> My Progress and click "Send Test Reminder". You will always see an immediate in-app reminder banner at the top. For Windows/Chrome OS popups: click the site settings icon in Chrome address bar -> Notifications -> Allow, and check Windows Settings -> System -> Notifications -> Google Chrome (keep Do Not Disturb off).',
      ticketPrefill: {
        category: 'portal_bug',
        subject: 'Daily Study Reminder notification issue',
        description: `User asked: "${query}" — requesting assistance with reminder notifications.`,
      },
    };
  }

  if (q.includes('download') || q.includes('notes') || q.includes('export') || q.includes('report')) {
    return {
      text:
        'Inside Level Desk, tap "Download Notes" at the top right or "Download" under your Micro-Note Editor to save a clean BharatIAS-Level-XXX-Notes.txt file directly—no print dialog needed. For your Weekly Study Report, visit Study -> My Progress and click "Download Weekly Report".',
    };
  }

  if (q.includes('mistake') || q.includes('wrong') || q.includes('error') || q.includes('bug') || q.includes('issue') || q.includes('ticket')) {
    return {
      text:
        'Thanks for flagging that! You can send the exact level number, question, or issue directly to our academic team so we review and fix it promptly. Tap "Report as Ticket" below to open a pre-filled support ticket.',
      ticketPrefill: {
        category: q.includes('mistake') || q.includes('question') ? 'content_mistake' : 'portal_bug',
        subject: 'Issue / Question mistake flagged via AI Assistant',
        description: `Details shared in Help Assistant:\n"${query}"`,
      },
    };
  }

  if (q.includes('offline') || q.includes('pwa') || q.includes('install') || q.includes('app')) {
    return {
      text:
        'BharatIAS OpenDesk works as an installable PWA: use Chrome menu -> "Install app" on Android/Desktop or Safari Share -> "Add to Home Screen" on iOS. Your notes, bookmarks, and study progress save locally offline and sync automatically when reconnected.',
    };
  }

  return null;
}

export function SupportAiChatbot({
  open,
  darkMode = false,
  onToggle,
  onClose,
  onReportAsTicket,
}: SupportAiChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am the BharatIAS AI Assistant. Ask anything about the 730-level roadmap, notes, reminders, or reporting an issue.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 140);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isTyping]);

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || isTyping) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const localMatch = matchLocalSupportAnswer(clean);
    if (localMatch) {
      window.setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            text: localMatch.text,
            ticketPrefill: localMatch.ticketPrefill,
          },
        ]);
        setIsTyping(false);
      }, 360);
      return;
    }

    try {
      const aiReply = await generateGeminiText(
        [
          'You are the concise, helpful BharatIAS AI Support Assistant for UPSC aspirants.',
          'Platform facts: 730 levels (Gold 1-180, Platinum 181-420, Diamond 421-570, Heroic 571-730, Master 1-5), >=65.0% quiz gate pass criterion, Mains Pad (750 Questions), Case Files (350 Mystery Cases), Visual Maps, Open Library, Policy Hub, My Progress (reminders & weekly report). Completely free, zero paywalls.',
          `Student question: "${clean}"`,
          'Reply in 2-4 crisp plain sentences (no markdown walls). Suggest opening a Support Ticket if they need human review.',
        ].join('\n'),
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: aiReply.text.trim(),
          ticketPrefill: {
            category: 'other',
            subject: clean.slice(0, 120),
            description: `Asked AI Assistant:\n"${clean}"\n\nNeeds human support follow-up.`,
          },
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: 'I could not reach live AI right now, but you can browse the FAQs on this page or tap "Report as Ticket" below so our academic team helps you directly.',
          ticketPrefill: {
            category: 'other',
            subject: clean.slice(0, 120),
            description: `Support inquiry:\n"${clean}"`,
          },
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className={darkMode ? 'dark' : undefined}>
      {/* Floating Bottom-Right Chat Panel */}
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="BharatIAS AI Assistant"
          className="modal-fade-slide-in fixed inset-x-3 bottom-20 z-40 flex h-[72dvh] max-h-[72dvh] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 md:inset-x-auto md:right-6 md:bottom-24 md:h-[520px] md:max-h-[76dvh] md:w-[380px]"
        >
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    BharatIAS AI Assistant
                  </h3>
                  <span
                    aria-label="Online"
                    className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse"
                  />
                </div>
                <p className="font-mono-code text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  Instant portal guide · Free help
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Assistant"
              className="btn-close-spin inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </header>

          {/* Scrollable Message Thread */}
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4 dark:bg-slate-950/50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`animate-fade-in-up flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                    msg.role === 'user'
                      ? 'rounded-br-sm bg-indigo-600 text-white'
                      : 'rounded-bl-sm border border-slate-200/80 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.role === 'assistant' && msg.ticketPrefill && (
                    <button
                      type="button"
                      onClick={() => onReportAsTicket(msg.ticketPrefill!)}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                    >
                      <LifeBuoy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Report as Ticket</span>
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* Quick Prompt Suggestion Chips on Start */}
            {messages.length === 1 && !isTyping && (
              <div className="animate-fade-in-up flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void sendPrompt(chip)}
                    className="rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-left text-[11px] font-medium text-indigo-700 shadow-xs transition hover:border-indigo-400 hover:bg-indigo-50 active:scale-[0.98] dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-500/15"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {/* 3-Dot Animated Typing Indicator */}
            {isTyping && (
              <div className="animate-fade-in-up flex items-start">
                <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-indigo-500" style={{ animationDelay: '0ms' }} />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-indigo-500" style={{ animationDelay: '150ms' }} />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-indigo-500" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Bottom Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-2 border-t border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about BharatIAS..."
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Send</span>
            </button>
          </form>
        </section>
      )}

      {/* Single Floating Action Button (FAB) — bottom-20 clears mobile bottom nav; md:bottom-6 sits below md:bottom-24 panel */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={open ? 'Close BharatIAS AI Assistant' : 'Open BharatIAS AI Assistant'}
        className={`${
          open ? 'hidden md:flex' : 'flex'
        } fixed right-4 bottom-20 z-40 h-13 w-13 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition-transform hover:bg-indigo-700 active:scale-95 sm:h-14 sm:w-14 md:right-6 md:bottom-6`}
      >
        {open ? (
          <X className="h-5 w-5" strokeWidth={1.75} />
        ) : (
          <Sparkles className="h-5 w-5" strokeWidth={1.75} />
        )}
        <span
          aria-hidden="true"
          className="absolute top-0 right-0 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-900"
        />
      </button>
    </div>,
    document.body,
  );
}
