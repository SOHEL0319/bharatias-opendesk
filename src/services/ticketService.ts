import { signInAnonymously } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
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

export function saveQueuedTicketLocally(ticket: Omit<QueuedLocalTicket, 'localId' | 'savedAt'>): QueuedLocalTicket {
  const entry: QueuedLocalTicket = {
    ...ticket,
    localId: `local_ticket_${Date.now()}`,
    savedAt: new Date().toISOString(),
  };
  try {
    const raw = localStorage.getItem(LOCAL_TICKET_QUEUE_KEY);
    const existing = raw ? (JSON.parse(raw) as QueuedLocalTicket[]) : [];
    const next = [entry, ...(Array.isArray(existing) ? existing : [])].slice(0, 20);
    localStorage.setItem(LOCAL_TICKET_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in private browsing.
  }
  return entry;
}

function requireFirestore() {
  if (!db) throw new Error('Student issue mailbox is unavailable because Firestore is not configured.');
  return db;
}

export async function ensureStudentTicketAuth(): Promise<string> {
  if (!auth) throw new Error('Student issue mailbox is unavailable because Firebase Auth is not configured.');
  const existingUid = auth.currentUser?.uid;
  if (existingUid) return existingUid;

  try {
    const credential = await signInAnonymously(auth);
    return credential.user.uid;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String(error.code)
        : '';
    if (code === 'auth/operation-not-allowed') {
      throw new Error('Anonymous Firebase sign-in is disabled. Enable the Anonymous provider in Firebase Console → Authentication → Sign-in method.');
    }
    throw error;
  }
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
  if (!auth?.currentUser?.uid) {
    await ensureStudentTicketAuth();
  }
  const activeUser = auth?.currentUser;
  if (!activeUser?.uid) {
    throw new Error('Please sign in with your Google account before submitting a report.');
  }

  // Always match request.auth.token.email cleanly when a verified/token email exists
  const cleanEmail = (activeUser.email ?? input.studentEmail ?? '').trim().slice(0, 254);
  const cleanSubject = input.subject.trim().slice(0, 200);
  const cleanDescription = input.description.trim().slice(0, 2000);
  if (!cleanSubject || !cleanDescription) {
    throw new Error('Please fill in both Subject and Details before submitting.');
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

export function subscribeToAllTickets(
  onChange: (tickets: StudentTicket[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const ticketsQuery = query(collection(requireFirestore(), 'student_tickets'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    ticketsQuery,
    (snapshot) => onChange(snapshot.docs.map((ticketDoc) => ({
      id: ticketDoc.id,
      ...(ticketDoc.data() as Omit<StudentTicket, 'id'>),
    }))),
    (error) => onError?.(error),
  );
}

export function subscribeToMyTickets(
  uid: string,
  onChange: (tickets: StudentTicket[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const ticketsQuery = query(
    collection(requireFirestore(), 'student_tickets'),
    where('uid', '==', uid),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(
    ticketsQuery,
    (snapshot) => onChange(snapshot.docs.map((ticketDoc) => ({
      id: ticketDoc.id,
      ...(ticketDoc.data() as Omit<StudentTicket, 'id'>),
    }))),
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