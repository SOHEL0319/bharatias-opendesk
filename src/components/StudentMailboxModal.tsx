import { FormEvent, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  CheckCircle2,
  Clock,
  Inbox,
  LoaderCircle,
  LogIn,
  Mail,
  MessageSquareText,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { auth, isFirebaseConfigured, StudentProfile } from '../lib/firebase';
import {
  flushQueuedLocalTickets,
  getQueuedLocalTickets,
  QueuedLocalTicket,
  saveQueuedTicketLocally,
  StudentTicket,
  StudentTicketCategory,
  StudentTicketStatus,
  submitStudentTicket,
  subscribeToMyTickets,
} from '../services/ticketService';

interface StudentMailboxModalProps {
  studentProfile: StudentProfile;
  pageContext: string;
  initialTab?: 'submit' | 'my_tickets';
  onGoogleLogin?: () => void;
  onClose: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: StudentTicketCategory; label: string }> = [
  { value: 'content_mistake', label: 'Textbook or content mistake' },
  { value: 'portal_bug', label: 'Portal bug or technical issue' },
  { value: 'ai_eval_issue', label: 'AI evaluation issue' },
  { value: 'other', label: 'Other feedback' },
];

const STATUS_META: Record<
  StudentTicketStatus,
  { label: string; badgeClass: string }
> = {
  open: {
    label: 'Open',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  in_progress: {
    label: 'In Progress',
    badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  },
  resolved: {
    label: 'Solved',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
};

export function StudentMailboxModal({
  studentProfile,
  pageContext,
  initialTab = 'submit',
  onGoogleLogin,
  onClose,
}: StudentMailboxModalProps) {
  const activeUid = auth?.currentUser?.uid || studentProfile.uid || '';
  const isAuthenticated = Boolean(auth?.currentUser?.uid);

  const [activeTab, setActiveTab] = useState<'submit' | 'my_tickets'>(initialTab);
  const [category, setCategory] = useState<StudentTicketCategory>('content_mistake');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  const [myTickets, setMyTickets] = useState<StudentTicket[]>([]);
  const [myTicketsLoading, setMyTicketsLoading] = useState<boolean>(
    Boolean(isFirebaseConfigured && activeUid && isAuthenticated),
  );
  const [myTicketsError, setMyTicketsError] = useState<string | null>(null);
  const [queuedTickets, setQueuedTickets] = useState<QueuedLocalTicket[]>(() =>
    getQueuedLocalTickets(),
  );
  const [flushingQueue, setFlushingQueue] = useState(false);
  const [flushSummary, setFlushSummary] = useState<string | null>(null);
  const { isClosing, requestClose } = useAnimatedPresence(true, 190);
  const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

  const runQueueFlush = useCallback(async () => {
    const pending = getQueuedLocalTickets();
    setQueuedTickets(pending);
    if (pending.length === 0 || !auth?.currentUser?.uid || !isFirebaseConfigured) return;

    setFlushingQueue(true);
    try {
      const result = await flushQueuedLocalTickets();
      setQueuedTickets(getQueuedLocalTickets());
      if (result.flushedCount > 0) {
        setFlushSummary(
          `Synced ${result.flushedCount} queued offline report${result.flushedCount === 1 ? '' : 's'} to M.R.S. Admin Desk.`,
        );
      }
    } finally {
      setFlushingQueue(false);
    }
  }, []);

  useEffect(() => {
    void runQueueFlush();
    const handleOnline = () => {
      void runQueueFlush();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [runQueueFlush, isAuthenticated]);

  useEffect(() => {
    if (!isFirebaseConfigured || !isAuthenticated || !activeUid) {
      setMyTicketsLoading(false);
      return;
    }
    setMyTicketsLoading(true);
    setMyTicketsError(null);
    const unsubscribe = subscribeToMyTickets(
      activeUid,
      (tickets) => {
        setMyTickets(tickets);
        setMyTicketsLoading(false);
      },
      (subError) => {
        setMyTicketsError(subError.message || 'Unable to load your tickets right now.');
        setMyTicketsLoading(false);
      },
    );
    return () => unsubscribe();
  }, [activeUid, isAuthenticated]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setQueuedNotice(null);

    const fullContext = `${pageContext} · ${window.location.pathname}`;
    try {
      if (!auth?.currentUser?.uid) {
        saveQueuedTicketLocally({
          studentName: studentProfile.displayName,
          studentEmail: studentProfile.email,
          rollId: studentProfile.aspirantRollId,
          category,
          pageContext: fullContext,
          subject: subject.trim(),
          description: description.trim(),
          reason: 'Google sign-in required for ticket ownership',
        });
        setQueuedTickets(getQueuedLocalTickets());
        setError(
          'Please sign in with your Google account to submit support tickets. Your draft was saved locally and will auto-send after sign-in.',
        );
        return;
      }

      await submitStudentTicket({
        studentName: studentProfile.displayName,
        studentEmail: studentProfile.email,
        rollId: studentProfile.aspirantRollId,
        category,
        pageContext: fullContext,
        subject,
        description,
      });
      setSubject('');
      setDescription('');
      setCategory('content_mistake');
      setSubmitted(true);
    } catch (submitError) {
      const rawMessage =
        submitError instanceof Error
          ? submitError.message
          : 'Your report could not be submitted. Please try again.';
      const isOfflineOrPermission =
        (typeof navigator !== 'undefined' && navigator.onLine === false) ||
        /permission|insufficient|unavailable|network|offline/i.test(rawMessage) ||
        (typeof submitError === 'object' &&
          submitError !== null &&
          'code' in submitError &&
          ['permission-denied', 'unavailable'].includes(
            String((submitError as { code?: unknown }).code),
          ));

      if (isOfflineOrPermission) {
        saveQueuedTicketLocally({
          studentName: studentProfile.displayName,
          studentEmail: studentProfile.email,
          rollId: studentProfile.aspirantRollId,
          category,
          pageContext: fullContext,
          subject: subject.trim(),
          description: description.trim(),
          reason: rawMessage,
        });
        setQueuedTickets(getQueuedLocalTickets());
        setQueuedNotice(
          'You appear offline or Firestore is temporarily unreachable, so your report was queued safely in this browser and will auto-submit when connectivity returns.',
        );
      } else {
        setError(rawMessage);
      }
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className={`${isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'} fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5`}
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && handleClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-mailbox-title"
        className={`${isClosing ? 'anim-modal-out' : 'anim-modal-in'} my-0 flex max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-2xl flex-col overflow-y-auto rounded-xl border border-amber-500/30 bg-zinc-950 text-slate-100 shadow-2xl`}
      >
        <header className="border-b border-amber-500/25 px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-amber-400">
                  Student Support Mailbox
                </p>
                <h1 id="student-mailbox-title" className="font-editorial text-lg font-bold">
                  Support &amp; Ticket Tracker
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close student mailbox"
              className="btn-close-spin inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('submit');
                setSubmitted(false);
              }}
              className={`btn-luxury inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-bold ${
                activeTab === 'submit'
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              <span>Report an Issue</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('my_tickets')}
              className={`btn-luxury inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-bold ${
                activeTab === 'my_tickets'
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Inbox className="h-3.5 w-3.5" />
              <span>My Tickets</span>
              <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-300">
                {myTickets.length}
              </span>
              {queuedTickets.length > 0 && (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-200">
                  +{queuedTickets.length} queued
                </span>
              )}
            </button>
          </div>
        </header>

        {flushSummary && (
          <div className="mx-4 mt-4 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-200 sm:mx-6">
            <span>{flushSummary}</span>
            <button
              type="button"
              onClick={() => setFlushSummary(null)}
              className="text-[11px] font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'my_tickets' ? (
          <div className="anim-fade-up space-y-4 p-4 sm:p-6">
            {!isAuthenticated && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-4 text-xs text-amber-100">
                <p className="font-bold">Sign in with Google to track your submitted tickets</p>
                <p className="mt-1 text-zinc-300">
                  Ticket ownership is tied strictly to your verified Google account.
                </p>
                {onGoogleLogin && (
                  <button
                    type="button"
                    onClick={onGoogleLogin}
                    className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-md border border-amber-400/60 bg-amber-500 px-3.5 text-xs font-extrabold text-zinc-950 hover:bg-amber-400"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign in with Google</span>
                  </button>
                )}
              </div>
            )}

            {queuedTickets.length > 0 && (
              <div className="rounded-lg border border-amber-500/35 bg-zinc-900/90 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Queued Offline Drafts ({queuedTickets.length})</span>
                  </p>
                  {isAuthenticated && (
                    <button
                      type="button"
                      disabled={flushingQueue}
                      onClick={() => void runQueueFlush()}
                      className="btn-luxury inline-flex min-h-8 items-center gap-1 rounded border border-amber-500/50 bg-amber-500/15 px-2.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${flushingQueue ? 'animate-spin' : ''}`} />
                      <span>{flushingQueue ? 'Syncing…' : 'Sync Queued Now'}</span>
                    </button>
                  )}
                </div>
                <ul className="mt-2 space-y-2">
                  {queuedTickets.map((qItem) => (
                    <li
                      key={qItem.localId}
                      className="rounded border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
                    >
                      <p className="font-bold text-white">{qItem.subject}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-400">
                        {qItem.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {myTicketsError && (
              <p
                role="alert"
                className="rounded border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200"
              >
                {myTicketsError}
              </p>
            )}

            {myTicketsLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-zinc-400">
                <LoaderCircle className="h-4 w-4 animate-spin text-amber-400" />
                <span>Loading your support tickets…</span>
              </div>
            ) : myTickets.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-800 px-4 py-10 text-center text-xs text-zinc-400">
                No tickets submitted from this Google account yet.
              </div>
            ) : (
              <div className="space-y-3">
                {myTickets.map((ticket) => {
                  const statusMeta = STATUS_META[ticket.status] ?? STATUS_META.open;
                  const createdLabel = ticket.createdAt
                    ? new Intl.DateTimeFormat('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(ticket.createdAt.toDate())
                    : 'Just now';
                  return (
                    <article
                      key={ticket.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-900/75 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded border px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            <span className="font-mono-code text-[10px] text-zinc-400">
                              {createdLabel}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-sm font-bold text-white">
                            {ticket.subject}
                          </h3>
                        </div>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
                        {ticket.description}
                      </p>
                      {ticket.adminNote ? (
                        <div className="mt-3 rounded-md border border-emerald-500/35 bg-emerald-950/35 p-3 text-xs">
                          <p className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            <MessageSquareText className="h-3.5 w-3.5" />
                            <span>M.R.S. Admin Reply</span>
                          </p>
                          <p className="mt-1 whitespace-pre-wrap leading-relaxed text-emerald-100">
                            {ticket.adminNote}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-2 font-mono-code text-[10px] text-zinc-500">
                          Awaiting founder triage review.
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : submitted ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-base font-extrabold text-white">Report received</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-300">
              Thank you for helping improve BharatIAS OpenDesk. Your report is now in the M.R.S.
              Admin Desk inbox.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setActiveTab('my_tickets');
                }}
                className="min-h-10 rounded-md border border-amber-500/50 bg-amber-500/15 px-4 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
              >
                Track in My Tickets
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="btn-luxury min-h-10 rounded-md border border-zinc-700 bg-zinc-900 px-4 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
              >
                Close mailbox
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="anim-fade-up space-y-4 p-4 sm:p-6">
            {!isAuthenticated && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-100">
                <div>
                  <p className="font-bold">Google Sign-In required to submit live tickets</p>
                  <p className="mt-0.5 text-[11px] text-zinc-300">
                    Reports are authenticated strictly with your Google account (never anonymous).
                  </p>
                </div>
                {onGoogleLogin && (
                  <button
                    type="button"
                    onClick={onGoogleLogin}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md border border-amber-400/60 bg-amber-500 px-3 text-xs font-extrabold text-zinc-950 hover:bg-amber-400"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign in with Google</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="min-w-0 border border-zinc-800 bg-zinc-900/70 px-3 py-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wide text-zinc-500">
                  Reporting as
                </p>
                <p className="mt-1 truncate text-xs font-bold text-white">
                  {studentProfile.displayName}
                </p>
                <p className="mt-0.5 truncate font-mono-code text-[10px] text-amber-300">
                  {studentProfile.aspirantRollId}
                </p>
              </div>
              <div className="min-w-0 border border-zinc-800 bg-zinc-900/70 px-3 py-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wide text-zinc-500">
                  Page context captured
                </p>
                <p className="mt-1 line-clamp-2 text-xs font-semibold text-zinc-200">
                  {pageContext}
                </p>
                <p className="mt-0.5 truncate font-mono-code text-[9px] text-zinc-500">
                  {window.location.pathname}
                </p>
              </div>
            </div>

            <label className="block text-xs font-bold text-zinc-200">
              Issue category
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as StudentTicketCategory)}
                className="mt-1.5 min-h-11 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-amber-500"
              >
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-bold text-zinc-200">
              Subject
              <input
                required
                maxLength={200}
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Brief summary of the issue"
                className="mt-1.5 min-h-11 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm font-normal text-white outline-none placeholder:text-zinc-500 focus:border-amber-500"
              />
            </label>
            <label className="block text-xs font-bold text-zinc-200">
              Details
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={6}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What happened? Include the correct fact or steps to reproduce the bug."
                className="mt-1.5 w-full resize-y rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm font-normal leading-relaxed text-white outline-none placeholder:text-zinc-500 focus:border-amber-500"
              />
              <span className="mt-1 block text-right text-[9px] font-normal text-zinc-500">
                {description.length}/2000
              </span>
            </label>
            {error && (
              <p
                role="alert"
                className="border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs leading-relaxed text-rose-200"
              >
                {error}
              </p>
            )}
            {queuedNotice && (
              <p
                role="status"
                className="border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs leading-relaxed text-amber-200"
              >
                {queuedNotice}
              </p>
            )}
            <div className="flex flex-col gap-3 border-t border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-zinc-400">
                Your name, email, roll ID, and page context are attached for follow-up.
              </p>
              <button
                type="submit"
                disabled={busy || subject.trim().length === 0 || description.trim().length < 10}
                className="btn-luxury btn-gold-sweep inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-md border border-amber-400/60 bg-amber-500 px-4 text-xs font-extrabold text-zinc-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
              >
                {busy ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                {busy ? 'Submitting…' : 'Submit report'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>,
    document.body,
  );
}
