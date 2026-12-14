import { FormEvent, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, LoaderCircle, Mail, Send, X } from 'lucide-react';
import { auth, StudentProfile } from '../lib/firebase';
import {
  ensureStudentTicketAuth,
  saveQueuedTicketLocally,
  StudentTicketCategory,
  submitStudentTicket,
} from '../services/ticketService';

interface StudentMailboxModalProps {
  studentProfile: StudentProfile;
  pageContext: string;
  onClose: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: StudentTicketCategory; label: string }> = [
  { value: 'content_mistake', label: 'Textbook or content mistake' },
  { value: 'portal_bug', label: 'Portal bug or technical issue' },
  { value: 'ai_eval_issue', label: 'AI evaluation issue' },
  { value: 'other', label: 'Other feedback' },
];

export function StudentMailboxModal({ studentProfile, pageContext, onClose }: StudentMailboxModalProps) {
  const [category, setCategory] = useState<StudentTicketCategory>('content_mistake');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setQueuedNotice(null);

    const fullContext = `${pageContext} · ${window.location.pathname}`;
    try {
      if (!auth?.currentUser?.uid) {
        await ensureStudentTicketAuth();
      }
      if (!auth?.currentUser?.uid) {
        saveQueuedTicketLocally({
          studentName: studentProfile.displayName,
          studentEmail: studentProfile.email,
          rollId: studentProfile.aspirantRollId,
          category,
          pageContext: fullContext,
          subject: subject.trim(),
          description: description.trim(),
          reason: 'Not signed into Firebase Auth',
        });
        setError('Please sign in with Google to send reports to M.R.S. Admin Desk. Your report draft was saved locally in this browser.');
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
      const isPermissionDenied =
        /permission|insufficient/i.test(rawMessage) ||
        (typeof submitError === 'object' &&
          submitError !== null &&
          'code' in submitError &&
          String((submitError as { code?: unknown }).code) === 'permission-denied');

      if (isPermissionDenied) {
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
        setQueuedNotice(
          'Your report could not reach live Firestore yet (Missing/insufficient permissions — ensure Firestore rules are deployed or re-sign in), so it has been queued safely in your browser.',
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
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section role="dialog" aria-modal="true" aria-labelledby="student-mailbox-title" className="my-0 flex max-h-[88dvh] w-[calc(100vw-1.5rem)] max-w-2xl flex-col overflow-y-auto rounded-xl border border-amber-500/30 bg-zinc-950 text-slate-100 shadow-2xl">
        <header className="flex items-center justify-between border-b border-amber-500/25 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300"><Mail className="h-5 w-5" /></span>
            <div>
              <p className="font-mono-code text-[9px] font-extrabold uppercase tracking-wider text-amber-400">Student Support Mailbox</p>
              <h1 id="student-mailbox-title" className="font-editorial text-lg font-bold">Report an Issue</h1>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close student mailbox" className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-zinc-700 text-zinc-300 hover:bg-zinc-800"><X className="h-4 w-4" /></button>
        </header>

        {submitted ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-300"><CheckCircle2 className="h-7 w-7" /></span>
            <h2 className="mt-4 text-base font-extrabold text-white">Report received</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-300">Thank you for helping improve BharatIAS OpenDesk. Your report is now in the M.R.S. Admin Desk inbox.</p>
            <button type="button" onClick={onClose} className="mt-6 min-h-10 rounded-md border border-amber-500/50 bg-amber-500/10 px-4 text-xs font-bold text-amber-200 hover:bg-amber-500/20">Close mailbox</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="min-w-0 border border-zinc-800 bg-zinc-900/70 px-3 py-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wide text-zinc-500">Reporting as</p>
                <p className="mt-1 truncate text-xs font-bold text-white">{studentProfile.displayName}</p>
                <p className="mt-0.5 truncate font-mono-code text-[10px] text-amber-300">{studentProfile.aspirantRollId}</p>
              </div>
              <div className="min-w-0 border border-zinc-800 bg-zinc-900/70 px-3 py-2.5">
                <p className="text-[9px] font-bold uppercase tracking-wide text-zinc-500">Page context captured</p>
                <p className="mt-1 line-clamp-2 text-xs font-semibold text-zinc-200">{pageContext}</p>
                <p className="mt-0.5 truncate font-mono-code text-[9px] text-zinc-500">{window.location.pathname}</p>
              </div>
            </div>

            <label className="block text-xs font-bold text-zinc-200">Issue category
              <select value={category} onChange={(event) => setCategory(event.target.value as StudentTicketCategory)} className="mt-1.5 min-h-11 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-amber-500">
                {CATEGORY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="block text-xs font-bold text-zinc-200">Subject
              <input required maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Brief summary of the issue" className="mt-1.5 min-h-11 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm font-normal text-white outline-none placeholder:text-zinc-500 focus:border-amber-500" />
            </label>
            <label className="block text-xs font-bold text-zinc-200">Details
              <textarea required minLength={10} maxLength={2000} rows={6} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What happened? Include the correct fact or steps to reproduce the bug." className="mt-1.5 w-full resize-y rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm font-normal leading-relaxed text-white outline-none placeholder:text-zinc-500 focus:border-amber-500" />
              <span className="mt-1 block text-right text-[9px] font-normal text-zinc-500">{description.length}/2000</span>
            </label>
            {error && <p role="alert" className="border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs leading-relaxed text-rose-200">{error}</p>}
            {queuedNotice && <p role="status" className="border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs leading-relaxed text-amber-200">{queuedNotice}</p>}
            <div className="flex flex-col gap-3 border-t border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-zinc-400">Your name, email, roll ID, and page context are attached for follow-up.</p>
              <button type="submit" disabled={busy || subject.trim().length === 0 || description.trim().length < 10} className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-md border border-amber-400/60 bg-amber-500 px-4 text-xs font-extrabold text-zinc-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto">
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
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