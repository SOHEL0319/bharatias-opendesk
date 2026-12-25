import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

export type StudentTicketCategory = 'content_mistake' | 'portal_bug' | 'ai_eval_issue' | 'other';
export type StudentTicketStatus = 'open' | 'in_progress' | 'resolved';

export interface StudentTicket {
  id: string;
  uid: string;
  studentName: string;
  studentEmail: string;
  rollId?: string;
  category: StudentTicketCategory;
  pageContext: string;
  subject: string;
  description: string;
  status: StudentTicketStatus;
  adminNote: string;
  createdAt: Timestamp | null;
}

const LOCAL_TICKET_QUEUE_KEY = 'bharatias_local_ticket_queue_v1';

export interface QueuedLocalTicket {
  localId: string;
  studentName: string;
  studentEmail: string;
  rollId: string;
  category: StudentTicketCategory;
  pageContext: string;
  subject: string;
  description: string;
  savedAt: string;
  reason: string;
}

export function getQueuedLocalTickets(): QueuedLocalTicket[] {
  try {
    const raw = localStorage.getItem(LOCAL_TICKET_QUEUE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QueuedLocalTicket =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as QueuedLocalTicket).localId === 'string' &&
        typeof (item as QueuedLocalTicket).subject === 'string',
    );
  } catch {
    return [];
  }
}

export function saveQueuedTicketLocally(
  ticket: Omit<QueuedLocalTicket, 'localId' | 'savedAt'>,
): QueuedLocalTicket {
  const entry: QueuedLocalTicket = {
    ...ticket,
    localId: `local_ticket_${Date.now()}`,
    savedAt: new Date().toISOString(),
  };
  try {
    const existing = getQueuedLocalTickets();
    const next = [entry, ...existing].slice(0, 20);
    localStorage.setItem(LOCAL_TICKET_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in private browsing.
  }
  return entry;
}

export function removeQueuedLocalTicket(localId: string): void {
  try {
    const remaining = getQueuedLocalTickets().filter((item) => item.localId !== localId);
    if (remaining.length === 0) {
      localStorage.removeItem(LOCAL_TICKET_QUEUE_KEY);
    } else {
      localStorage.setItem(LOCAL_TICKET_QUEUE_KEY, JSON.stringify(remaining));
    }
  } catch {
    // Ignore storage errors cleanly.
  }
}

function requireFirestore() {
  if (!db) {
    throw new Error('Student issue mailbox is unavailable because Firestore is not configured.');
  }
  return db;
}

export function formatTicketError(
  error: unknown,
  fallback = 'Unable to complete support ticket request.',
): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').trim()
      : '';
  const message = error instanceof Error ? error.message.trim() : '';
  if (code && message && !message.toLowerCase().includes(code.toLowerCase())) {
    return `${message} (${code})`;
  }
  return message || (code ? `Firestore error (${code})` : fallback);
}

export async function submitStudentTicket(input: {
  studentName: string;
  studentEmail: string;
  rollId?: string;
  category: StudentTicketCategory;
  pageContext: string;
  subject: string;
  description: string;
}): Promise<string> {
  const activeUser = auth?.currentUser;
  if (!activeUser?.uid) {
    throw new Error('Please sign in with your Google account before submitting a report.');
  }

  // Always match request.auth.token.email cleanly when a verified/token email exists
  const cleanEmail = (activeUser.email ?? input.studentEmail ?? '').trim().slice(0, 254);
  const cleanSubject = input.subject.trim().slice(0, 200);
  const cleanDescription = input.description.trim().slice(0, 2000);
  if (cleanSubject.length < 3) {
    throw new Error('Please enter a Subject with at least 3 characters.');
  }
  if (cleanDescription.length < 5) {
    throw new Error('Please add at least 5 characters in Details before submitting.');
  }

  const docRef = await addDoc(collection(requireFirestore(), 'student_tickets'), {
    uid: activeUser.uid,
    studentName: (input.studentName || 'UPSC Aspirant').trim().slice(0, 120),
    studentEmail: cleanEmail,
    rollId: (input.rollId ?? '').trim().slice(0, 64),
    category: input.category,
    pageContext: input.pageContext.trim().slice(0, 500),
    subject: cleanSubject,
    description: cleanDescription,
    status: 'open' satisfies StudentTicketStatus,
    adminNote: '',
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

let flushInFlight: Promise<{ flushedCount: number; remainingCount: number }> | null = null;

export async function flushQueuedLocalTickets(): Promise<{
  flushedCount: number;
  remainingCount: number;
}> {
  if (flushInFlight) return flushInFlight;

  flushInFlight = (async () => {
    const queued = getQueuedLocalTickets();
    if (queued.length === 0) {
      return { flushedCount: 0, remainingCount: 0 };
    }
    if (!auth?.currentUser?.uid || !db) {
      return { flushedCount: 0, remainingCount: queued.length };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { flushedCount: 0, remainingCount: queued.length };
    }

    let flushedCount = 0;
    const stillQueued: QueuedLocalTicket[] = [];
    for (const item of queued) {
      if (!item.subject?.trim() || !item.description?.trim()) {
        continue;
      }
      try {
        await submitStudentTicket({
          studentName: item.studentName,
          studentEmail: item.studentEmail,
          rollId: item.rollId,
          category: item.category,
          pageContext: item.pageContext,
          subject: item.subject,
          description: item.description,
        });
        flushedCount += 1;
      } catch {
        stillQueued.push(item);
      }
    }

    try {
      if (stillQueued.length === 0) {
        localStorage.removeItem(LOCAL_TICKET_QUEUE_KEY);
      } else {
        localStorage.setItem(LOCAL_TICKET_QUEUE_KEY, JSON.stringify(stillQueued));
      }
    } catch {
      // Ignore storage errors cleanly.
    }

    return { flushedCount, remainingCount: stillQueued.length };
  })();

  try {
    return await flushInFlight;
  } finally {
    flushInFlight = null;
  }
}

export function subscribeToAllTickets(
  onChange: (tickets: StudentTicket[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  if (!db || !auth?.currentUser) return () => {};
  // Subscribe without Firestore orderBy so pending serverTimestamp docs and rules never block reads.
  const ticketsQuery = query(collection(db, 'student_tickets'));
  return onSnapshot(
    ticketsQuery,
    (snapshot) =>
      onChange(
        sortTicketsNewestFirst(
          snapshot.docs.map((ticketDoc) => ({
            id: ticketDoc.id,
            ...(ticketDoc.data() as Omit<StudentTicket, 'id'>),
          })),
        ),
      ),
    (error) => onError?.(error),
  );
}

function sortTicketsNewestFirst(tickets: StudentTicket[]): StudentTicket[] {
  const pendingFallbackMs = Date.now() + 60_000;
  return [...tickets].sort((a, b) => {
    const msA =
      typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : pendingFallbackMs;
    const msB =
      typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : pendingFallbackMs;
    return msB - msA;
  });
}

export function subscribeToMyTickets(
  uid: string,
  onChange: (tickets: StudentTicket[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return () => {};
  // Query only by uid equality and sort client-side so Firestore never blocks on a composite index.
  const ticketsQuery = query(
    collection(db, 'student_tickets'),
    where('uid', '==', uid),
  );
  return onSnapshot(
    ticketsQuery,
    (snapshot) =>
      onChange(
        sortTicketsNewestFirst(
          snapshot.docs.map((ticketDoc) => ({
            id: ticketDoc.id,
            ...(ticketDoc.data() as Omit<StudentTicket, 'id'>),
          })),
        ),
      ),
    (error) => onError?.(error),
  );
}

export async function resolveStudentTicket(
  ticketId: string,
  status: StudentTicketStatus,
  adminNote: string,
): Promise<void> {
  await updateDoc(doc(requireFirestore(), 'student_tickets', ticketId), {
    status,
    adminNote: adminNote.trim(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteStudentTicket(ticketId: string): Promise<void> {
  await deleteDoc(doc(requireFirestore(), 'student_tickets', ticketId));
}
