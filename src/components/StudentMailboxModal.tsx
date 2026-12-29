import { FormEvent, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import {
  CheckCircle2,
  Clock,
  Heart,
  Inbox,
  LoaderCircle,
  LogIn,
  Mail,
  MessageSquareText,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { useSpecialPartnerMode } from '../hooks/useSpecialPartnerMode';
import { PartnerHeartbeatLoader } from './PartnerHeartbeatLoader';
import { auth, isFirebaseConfigured, StudentProfile } from '../lib/firebase';
import {
  flushQueuedLocalTickets,
  formatTicketError,
  getQueuedLocalTickets,
  QueuedLocalTicket,
  saveQueuedTicketLocally,
  StudentTicket,
  StudentTicketCategory,
  StudentTicketStatus,
  submitStudentTicket,
  subscribeToMyTickets,
} from '../services/ticketService';

const MIN_SUBJECT_LENGTH = 3;
const MIN_DETAILS_LENGTH = 5;

interface StudentMailboxModalProps {
  studentProfile: StudentProfile;
  pageContext: string;
  initialTab?: 'submit' | 'my_tickets';
  initialCategory?: StudentTicketCategory;
  initialSubject?: string;
  initialDescription?: string;
  darkMode?: boolean;
  onGoogleLogin?: () => void;
  onClose: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: StudentTicketCategory; label: string }> = [
  { value: 'content_mistake', label: 'Textbook or content mistake' },
  { value: 'portal_bug', label: 'Portal bug or technical issue' },
  { value: 'ai_eval_issue', label: 'AI evaluation issue' },
  { value: 'other', label: 'Other feedback' },
];

const PARTNER_NOTE_MOODS: Array<{ id: string; label: string; firestoreCategory: StudentTicketCategory }> = [
  { id: 'missing_you', label: 'Just missing you right now', firestoreCategory: 'other' },
  { id: 'virtual_hug', label: 'Send me a virtual hug', firestoreCategory: 'other' },
  { id: 'cheer_up', label: 'Feeling tired — cheer me up', firestoreCategory: 'other' },
  { id: 'happy_win', label: 'Share a happy thought or win', firestoreCategory: 'other' },
  { id: 'wish_for_us', label: 'A little wish for us', firestoreCategory: 'other' },
];

const STATUS_META: Record<
  StudentTicketStatus,
  { label: string; badgeClass: string }
> = {
  open: {
    label: 'Open',
    badgeClass:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300',
  },
  in_progress: {
    label: 'In Progress',
    badgeClass:
      'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300',
  },
  resolved: {
    label: 'Solved',
    badgeClass:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
};

export function StudentMailboxModal({
  studentProfile,
  pageContext,
  initialTab = 'submit',
  initialCategory = 'content_mistake',
  initialSubject = '',
  initialDescription = '',
  darkMode = false,
  onGoogleLogin,
  onClose,
}: StudentMailboxModalProps) {
  const partnerActive = useSpecialPartnerMode();
  const activeUid = auth?.currentUser?.uid || studentProfile.uid || '';
  const isAuthenticated = Boolean(auth?.currentUser?.uid);

  const [activeTab, setActiveTab] = useState<'submit' | 'my_tickets'>(initialTab);
  const [category, setCategory] = useState<StudentTicketCategory>(initialCategory);
  const [partnerMoodId, setPartnerMoodId] = useState<string>(PARTNER_NOTE_MOODS[0].id);
  const [subject, setSubject] = useState(initialSubject);
  const [description, setDescription] = useState(initialDescription);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitToast, setSubmitToast] = useState<string | null>(null);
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
        setMyTicketsError(formatTicketError(subError, 'Unable to load your tickets right now.'));
        setMyTicketsLoading(false);
      },
    );
    return () => unsubscribe();
  }, [activeUid, isAuthenticated]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setQueuedNotice(null);
    setSubmitToast(null);

    const trimmedSubject = subject.trim();
    const trimmedDescription = description.trim();
    if (trimmedSubject.length < MIN_SUBJECT_LENGTH || trimmedDescription.length < MIN_DETAILS_LENGTH) {
      const missing: string[] = [];
      if (trimmedSubject.length < MIN_SUBJECT_LENGTH) {
        missing.push(`Subject (at least ${MIN_SUBJECT_LENGTH} characters)`);
      }
      if (trimmedDescription.length < MIN_DETAILS_LENGTH) {
        missing.push(`Details (at least ${MIN_DETAILS_LENGTH} characters)`);
      }
      setError(
        partnerActive
          ? `Please add ${missing.join(' and ')} before sending your note, love.`
          : `Please complete ${missing.join(' and ')} before submitting your report.`,
      );
      return;
    }

    const selectedPartnerMood =
      PARTNER_NOTE_MOODS.find((item) => item.id === partnerMoodId) ?? PARTNER_NOTE_MOODS[0];
    const effectiveCategory: StudentTicketCategory = partnerActive
      ? selectedPartnerMood.firestoreCategory
      : category;
    const effectivePageContext = partnerActive
      ? `Private Love Mailbox · ${selectedPartnerMood.label}`
      : `${pageContext} · ${window.location.pathname}`;
    const effectiveSenderName = partnerActive ? 'Mrs Naziya 💋' : studentProfile.displayName;

    setBusy(true);
    try {
      if (!auth?.currentUser?.uid) {
        saveQueuedTicketLocally({
          studentName: effectiveSenderName,
          studentEmail: studentProfile.email,
          rollId: studentProfile.aspirantRollId,
          category: effectiveCategory,
          pageContext: effectivePageContext,
          subject: trimmedSubject,
          description: trimmedDescription,
          reason: 'Google sign-in required for ticket ownership',
        });
        setQueuedTickets(getQueuedLocalTickets());
        setError(
          partnerActive
            ? 'Sign in with Google first so your note arrives safely, love. Your draft is tucked safely here.'
            : 'Please sign in with your Google account to submit support tickets. Your draft was saved locally and will auto-send after sign-in.',
        );
        return;
      }

      await submitStudentTicket({
        studentName: effectiveSenderName,
        studentEmail: studentProfile.email,
        rollId: studentProfile.aspirantRollId,
        category: effectiveCategory,
        pageContext: effectivePageContext,
        subject: trimmedSubject,
        description: trimmedDescription,
      });
      setSubject('');
      setDescription('');
      setCategory('content_mistake');
      setPartnerMoodId(PARTNER_NOTE_MOODS[0].id);
      setSubmitToast(
        partnerActive
          ? 'Sent with all my love! Your note is tucked safely in My Sent Notes.'
          : 'Report submitted! Your ticket is now live in My Tickets and sent to M.R.S. Admin Desk.',
      );
      setActiveTab('my_tickets');
    } catch (submitError) {
      const exactReason = formatTicketError(
        submitError,
        'Your report could not be submitted. Please try again.',
      );
      const errorCode =
        typeof submitError === 'object' && submitError !== null && 'code' in submitError
          ? String((submitError as { code?: unknown }).code ?? '')
          : '';
      const isNetworkOrOffline =
        (typeof navigator !== 'undefined' && navigator.onLine === false) ||
        errorCode === 'unavailable' ||
        /unavailable|network|offline|failed to fetch/i.test(exactReason);

      if (isNetworkOrOffline) {
        saveQueuedTicketLocally({
          studentName: effectiveSenderName,
          studentEmail: studentProfile.email,
          rollId: studentProfile.aspirantRollId,
          category: effectiveCategory,
          pageContext: effectivePageContext,
          subject: trimmedSubject,
          description: trimmedDescription,
          reason: exactReason,
        });
        setQueuedTickets(getQueuedLocalTickets());
        setQueuedNotice(
          partnerActive
            ? 'You seem offline right now, love. Your sweet note is saved safely here and will send automatically once you reconnect.'
            : `Offline or network issue (${exactReason}). Your report was queued safely in this browser and will auto-submit when connectivity returns.`,
        );
      } else {
        setError(`Could not submit report: ${exactReason}`);
      }
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className={`${partnerActive ? 'partner-theme ' : ''}${darkMode ? 'dark ' : ''}${
        isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
      } fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-slate-900/55 p-3 backdrop-blur-sm sm:p-5`}
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && handleClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-mailbox-title"
        className={`${
          isClosing ? 'anim-modal-out' : 'anim-modal-in'
        } my-0 flex max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-2xl flex-col overflow-hidden shadow-2xl ${
          partnerActive
            ? 'rounded-3xl border border-rose-200/75 bg-[#fff9fb] text-slate-900 dark:border-rose-500/25 dark:bg-zinc-950 dark:text-slate-100'
            : 'rounded-2xl border border-slate-200/80 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
        }`}
      >
        <header
          className={`shrink-0 border-b px-4 py-4 sm:px-6 ${
            partnerActive
              ? 'border-rose-200/70 bg-white/95 backdrop-blur-md dark:border-rose-500/20 dark:bg-zinc-950/95'
              : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 items-center justify-center ${
                  partnerActive
                    ? 'rounded-2xl border border-rose-200/80 bg-rose-50 text-[#ff4d8d] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                    : 'rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                }`}
              >
                {partnerActive ? (
                  <Heart className="special-heartbeat-pulse h-5 w-5 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
                ) : (
                  <Mail className="h-5 w-5" strokeWidth={1.75} />
                )}
              </span>
              <div>
                <p
                  className={`font-mono-code text-[10px] font-bold uppercase tracking-wider ${
                    partnerActive
                      ? 'text-[#ff4d8d] dark:text-rose-300'
                      : 'text-indigo-600 dark:text-indigo-400'
                  }`}
                >
                  {partnerActive ? 'PRIVATE LOVE MAILBOX' : 'Student Support Mailbox'}
                </p>
                <h1
                  id="student-mailbox-title"
                  className="text-lg font-bold tracking-tight text-slate-900 dark:text-white"
                >
                  {partnerActive ? 'Whisper a Note to Me' : <>Support &amp; Ticket Tracker</>}
                </h1>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label={partnerActive ? 'Close love mailbox' : 'Close student mailbox'}
              className={`btn-close-spin inline-flex h-10 w-10 shrink-0 items-center justify-center border transition ${
                partnerActive
                  ? 'rounded-full border-rose-200/80 bg-white text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-zinc-900 dark:text-rose-300'
                  : 'rounded-xl border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div
            className={`mt-3.5 inline-flex flex-wrap items-center gap-1.5 border p-1 ${
              partnerActive
                ? 'rounded-2xl border-rose-200/75 bg-rose-50/70 dark:border-rose-500/20 dark:bg-zinc-900/90'
                : 'rounded-xl border-slate-200/80 bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setActiveTab('submit');
                setSubmitToast(null);
              }}
              className={`inline-flex min-h-9 items-center gap-1.5 px-3.5 text-xs font-semibold transition-all ${
                partnerActive ? 'rounded-xl' : 'rounded-lg'
              } ${
                activeTab === 'submit'
                  ? partnerActive
                    ? 'bg-gradient-to-r from-[#ff4d8d] to-[#f472b6] text-white shadow-[0_4px_14px_rgba(255,77,141,0.26)]'
                    : 'bg-indigo-600 text-white shadow-xs'
                  : partnerActive
                    ? 'text-slate-600 hover:text-rose-700 dark:text-slate-300 dark:hover:text-rose-200'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {partnerActive ? (
                <Heart className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              <span>{partnerActive ? 'Send a Love Note' : 'Report an Issue'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('my_tickets')}
              className={`inline-flex min-h-9 items-center gap-1.5 px-3.5 text-xs font-semibold transition-all ${
                partnerActive ? 'rounded-xl' : 'rounded-lg'
              } ${
                activeTab === 'my_tickets'
                  ? partnerActive
                    ? 'bg-gradient-to-r from-[#ff4d8d] to-[#f472b6] text-white shadow-[0_4px_14px_rgba(255,77,141,0.26)]'
                    : 'bg-indigo-600 text-white shadow-xs'
                  : partnerActive
                    ? 'text-slate-600 hover:text-rose-700 dark:text-slate-300 dark:hover:text-rose-200'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Inbox className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{partnerActive ? 'My Sent Notes' : 'My Tickets'}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono-code text-[10px] font-bold ${
                  activeTab === 'my_tickets'
                    ? 'bg-white/25 text-white'
                    : partnerActive
                      ? 'bg-white text-rose-700 dark:bg-zinc-800 dark:text-rose-200'
                      : 'bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {myTickets.length}
              </span>
              {queuedTickets.length > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-mono-code text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  +{queuedTickets.length} queued
                </span>
              )}
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {submitToast && (
            <div
              role="status"
              className="mx-4 mt-4 flex items-center justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 shadow-xs dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 sm:mx-6"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" strokeWidth={2} />
                <span>{submitToast}</span>
              </span>
              <button
                type="button"
                onClick={() => setSubmitToast(null)}
                className="shrink-0 text-[11px] font-bold underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {flushSummary && (
            <div className="mx-4 mt-4 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 sm:mx-6">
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
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
                  <p className="font-bold">Sign in with Google to track your submitted tickets</p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    Ticket ownership is tied strictly to your verified Google account.
                  </p>
                  {onGoogleLogin && (
                    <button
                      type="button"
                      onClick={onGoogleLogin}
                      className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <LogIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Sign in with Google</span>
                    </button>
                  )}
                </div>
              )}

              {queuedTickets.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-800 dark:bg-amber-950/30">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Queued Offline Drafts ({queuedTickets.length})</span>
                    </p>
                    {isAuthenticated && (
                      <button
                        type="button"
                        disabled={flushingQueue}
                        onClick={() => void runQueueFlush()}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {partnerActive && flushingQueue ? (
                          <PartnerHeartbeatLoader compact />
                        ) : (
                          <RefreshCw
                            className={`h-3 w-3 ${flushingQueue ? 'animate-spin' : ''}`}
                            strokeWidth={1.75}
                          />
                        )}
                        <span>{flushingQueue ? 'Syncing…' : 'Sync Queued Now'}</span>
                      </button>
                    )}
                  </div>
                  <ul className="mt-2 space-y-2">
                    {queuedTickets.map((qItem) => (
                      <li
                        key={qItem.localId}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <p className="font-semibold text-slate-900 dark:text-white">{qItem.subject}</p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600 dark:text-slate-400">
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
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  {myTicketsError}
                </p>
              )}

              {myTicketsLoading ? (
                partnerActive ? (
                  <div className="py-10">
                    <PartnerHeartbeatLoader size="md" label="Opening your sent notes…" />
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2 py-12 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <LoaderCircle className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                    <span>Loading your support tickets…</span>
                  </div>
                )
              ) : myTickets.length === 0 ? (
                <div
                  className={`flex flex-col items-center justify-center border px-6 py-10 text-center ${
                    partnerActive
                      ? 'rounded-3xl border-rose-200/75 bg-white/90 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-rose-500/25 dark:bg-zinc-900/75'
                      : 'rounded-2xl border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40'
                  }`}
                >
                  <span
                    className={`flex h-12 w-12 items-center justify-center ${
                      partnerActive
                        ? 'rounded-2xl border border-rose-200/80 bg-rose-50 text-[#ff4d8d] dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'
                        : 'rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                    }`}
                  >
                    {partnerActive ? (
                      <Heart className="special-heartbeat-pulse h-5 w-5 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
                    ) : (
                      <Inbox className="h-6 w-6" strokeWidth={1.75} />
                    )}
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                    {partnerActive ? 'No notes sent yet' : 'No tickets submitted yet'}
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                    {partnerActive ? (
                      <>
                        Want to whisper a thought to me? Switch to{' '}
                        <button
                          type="button"
                          onClick={() => setActiveTab('submit')}
                          className="font-semibold text-[#ff4d8d] underline underline-offset-2 hover:text-rose-700 dark:text-rose-300"
                        >
                          Send a Love Note
                        </button>
                        .
                      </>
                    ) : (
                      <>
                        No tickets submitted yet. Need help? Switch to{' '}
                        <button
                          type="button"
                          onClick={() => setActiveTab('submit')}
                          className="font-semibold text-indigo-600 underline underline-offset-2 hover:text-indigo-700 dark:text-indigo-400"
                        >
                          Report an Issue
                        </button>
                        .
                      </>
                    )}
                  </p>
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
                        className={`border p-4 shadow-xs ${
                          partnerActive
                            ? 'rounded-2xl border-rose-200/75 bg-white/95 dark:border-rose-500/25 dark:bg-zinc-900/80'
                            : 'rounded-xl border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono-code text-[10px] font-bold uppercase ${statusMeta.badgeClass}`}
                              >
                                {statusMeta.label}
                              </span>
                              <span className="font-mono-code text-[10px] text-slate-500 dark:text-slate-400">
                                {createdLabel}
                              </span>
                            </div>
                            <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                              {ticket.subject}
                            </h3>
                          </div>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {ticket.description}
                        </p>
                        {ticket.adminNote ? (
                          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-800 dark:bg-emerald-950/35">
                            <p className="inline-flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                              <MessageSquareText className="h-3.5 w-3.5" strokeWidth={1.75} />
                              <span>{partnerActive ? 'Reply From My Heart' : 'M.R.S. Admin Reply'}</span>
                            </p>
                            <p className="mt-1 whitespace-pre-wrap leading-relaxed text-emerald-900 dark:text-emerald-100">
                              {ticket.adminNote}
                            </p>
                          </div>
                        ) : (
                          <p className="mt-2 font-mono-code text-[10px] text-slate-400 dark:text-slate-500">
                            {partnerActive ? 'Saved safely for me to read.' : 'Awaiting academic triage review.'}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form noValidate onSubmit={handleSubmit} className="anim-fade-up space-y-4 p-4 sm:p-6">
              {!isAuthenticated && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
                  <div>
                    <p className="font-bold">Google Sign-In required to submit live tickets</p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      Reports are authenticated strictly with your Google account (never anonymous).
                    </p>
                  </div>
                  {onGoogleLogin && (
                    <button
                      type="button"
                      onClick={onGoogleLogin}
                      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <LogIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Sign in with Google</span>
                    </button>
                  )}
                </div>
              )}

              {partnerActive ? (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200/75 bg-rose-50/55 p-3.5 dark:border-rose-500/25 dark:bg-rose-500/10">
                  <div className="min-w-0">
                    <p className="font-mono-code text-[10px] font-bold uppercase tracking-wide text-[#ff4d8d] dark:text-rose-300">
                      Writing as
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold text-slate-900 dark:text-white">
                      Mrs Naziya 💋
                    </p>
                  </div>
                  <Heart className="special-heartbeat-pulse h-5 w-5 shrink-0 fill-[#ff4d8d] text-[#ff4d8d]" strokeWidth={1.75} />
                </div>
              ) : (
                <div className="grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="min-w-0">
                    <p className="font-mono-code text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Reporting as
                    </p>
                    <p className="mt-0.5 truncate text-xs font-bold text-slate-900 dark:text-white">
                      {studentProfile.displayName}
                    </p>
                    <p className="mt-0.5 truncate font-mono-code text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                      {studentProfile.aspirantRollId}
                    </p>
                  </div>
                  <div className="min-w-0 border-t border-slate-200/70 pt-2.5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3 dark:border-slate-700/70">
                    <p className="font-mono-code text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Page context
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {pageContext}
                    </p>
                    <p className="mt-0.5 truncate font-mono-code text-[10px] text-slate-400 dark:text-slate-500">
                      {window.location.pathname}
                    </p>
                  </div>
                </div>
              )}

              {partnerActive ? (
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  What&apos;s on your heart?
                  <select
                    value={partnerMoodId}
                    onChange={(event) => setPartnerMoodId(event.target.value)}
                    className="mt-1.5 h-10 w-full rounded-2xl border border-rose-200/80 bg-white/95 px-3 text-sm font-normal text-slate-900 outline-none transition focus:border-[#ff4d8d] focus:ring-2 focus:ring-rose-400/20 dark:border-rose-500/30 dark:bg-zinc-900 dark:text-slate-100"
                  >
                    {PARTNER_NOTE_MOODS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Issue category
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value as StudentTicketCategory)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {CATEGORY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Subject
                <input
                  required
                  minLength={MIN_SUBJECT_LENGTH}
                  maxLength={200}
                  value={subject}
                  onChange={(event) => {
                    setSubject(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={
                    partnerActive
                      ? 'A sweet title for your note...'
                      : 'Brief summary of the issue'
                  }
                  className={`mt-1.5 h-10 w-full border px-3 text-sm font-normal text-slate-900 outline-none transition placeholder:text-slate-400 dark:text-slate-100 ${
                    partnerActive
                      ? 'rounded-2xl border-rose-200/80 bg-white/95 focus:border-[#ff4d8d] focus:ring-2 focus:ring-rose-400/20 dark:border-rose-500/30 dark:bg-zinc-900'
                      : 'rounded-lg border-slate-200 bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                />
                {subject.trim().length > 0 && subject.trim().length < MIN_SUBJECT_LENGTH && (
                  <span className="mt-1 block text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    Add at least {MIN_SUBJECT_LENGTH} characters for the subject.
                  </span>
                )}
              </label>

              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {partnerActive ? 'Message' : 'Details'}
                <textarea
                  required
                  minLength={MIN_DETAILS_LENGTH}
                  maxLength={2000}
                  rows={5}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={
                    partnerActive
                      ? 'Tell me everything on your heart, my love...'
                      : 'What happened? Include the correct fact or steps to reproduce the bug.'
                  }
                  className={`mt-1.5 w-full resize-y border px-3 py-2.5 text-sm font-normal leading-relaxed text-slate-900 outline-none transition placeholder:text-slate-400 dark:text-slate-100 ${
                    partnerActive
                      ? 'rounded-2xl border-rose-200/80 bg-white/95 focus:border-[#ff4d8d] focus:ring-2 focus:ring-rose-400/20 dark:border-rose-500/30 dark:bg-zinc-900'
                      : 'rounded-lg border-slate-200 bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800'
                  }`}
                />
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-medium ${
                      description.trim().length >= MIN_DETAILS_LENGTH
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : partnerActive
                          ? 'text-rose-600 dark:text-rose-300'
                          : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {description.trim().length >= MIN_DETAILS_LENGTH
                      ? partnerActive
                        ? 'Ready to send, love'
                        : 'Ready to submit'
                      : `Add at least ${MIN_DETAILS_LENGTH} characters to submit`}
                  </span>
                  <span className="font-mono-code text-[10px] font-normal text-slate-400">
                    {description.length}/2000
                  </span>
                </div>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  {error}
                </p>
              )}
              {queuedNotice && (
                <p
                  role="status"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
                    partnerActive
                      ? 'border-rose-200/80 bg-rose-50/75 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                      : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                  }`}
                >
                  {queuedNotice}
                </p>
              )}

              <div
                className={`flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between ${
                  partnerActive
                    ? 'border-rose-200/70 dark:border-rose-500/20'
                    : 'border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {partnerActive
                    ? 'Sent privately straight to my heart.'
                    : 'Your name, email, roll ID, and page context are attached for follow-up.'}
                </p>
                <button
                  type="submit"
                  disabled={busy}
                  className={`inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 px-5 text-xs font-semibold text-white shadow-xs transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${
                    partnerActive
                      ? 'rounded-2xl bg-gradient-to-r from-[#ff4d8d] via-[#ec4899] to-[#f472b6] shadow-[0_6px_18px_rgba(255,77,141,0.25)] hover:brightness-105'
                      : 'rounded-xl bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {busy ? (
                    partnerActive ? (
                      <PartnerHeartbeatLoader compact />
                    ) : (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    )
                  ) : partnerActive ? (
                    <Heart className="h-3.5 w-3.5 fill-white" strokeWidth={1.75} />
                  ) : (
                    <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  <span>
                    {busy
                      ? partnerActive
                        ? 'Sending with love...'
                        : 'Submitting...'
                      : partnerActive
                        ? 'Send With All My Love 💋'
                        : 'Submit report'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>,
    document.body,
  );
}
