import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { sanitizeHttpsUrl } from '../utils/security';

const PODCASTS_COLLECTION = 'ias_podcasts';
const ACTIVE_STUDENTS_COLLECTION = 'active_students';
const PRESENCE_HEARTBEAT_MS = 45_000;
const PRESENCE_ACTIVE_WINDOW_MS = 90_000;

export interface IasPodcast {
  id: string;
  title: string;
  speaker: string;
  videoId: string;
  embedUrl: string;
  isLive: boolean;
  isActive: boolean;
  createdAt: Timestamp | null;
}

export interface ActiveStudentPresence {
  uid: string;
  displayName: string;
  email: string;
  rollId: string;
  currentDay: number;
  rankTier: string;
  status: 'online' | 'offline';
  lastSeen: Timestamp | null;
}

function requireFirestore() {
  if (!db) throw new Error('Firestore is not configured. Check VITE_FIREBASE_* settings.');
  return db;
}

export function parseYouTubeVideoId(rawUrl: string): string {
  const safeUrl = sanitizeHttpsUrl(rawUrl);
  if (!safeUrl) throw new Error('Enter a secure HTTPS YouTube URL.');
  let url: URL;
  try {
    url = new URL(safeUrl);
  } catch {
    throw new Error('Enter a valid YouTube video, live, shorts, or embed URL.');
  }

  const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
  let videoId = '';
  if (hostname === 'youtu.be') {
    videoId = url.pathname.split('/').filter(Boolean)[0] ?? '';
  } else if (hostname === 'youtube.com' || hostname === 'm.youtube.com') {
    if (url.pathname === '/watch') videoId = url.searchParams.get('v') ?? '';
    else if (/^\/(live|shorts|embed)\//.test(url.pathname)) {
      videoId = url.pathname.split('/').filter(Boolean)[1] ?? '';
    }
  }

  if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    throw new Error('Could not find a valid 11-character YouTube video ID in that URL.');
  }
  return videoId;
}

export function subscribeToPodcasts(
  onChange: (podcasts: IasPodcast[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const firestore = requireFirestore();
  return onSnapshot(
    collection(firestore, PODCASTS_COLLECTION),
    (snapshot) => {
      const podcasts = snapshot.docs
        .map((podcastDoc) => ({ id: podcastDoc.id, ...podcastDoc.data() }) as IasPodcast)
        .filter((podcast) => podcast.isActive === true)
        .sort((first, second) => (second.createdAt?.toMillis() ?? 0) - (first.createdAt?.toMillis() ?? 0));
      onChange(podcasts);
    },
    (error) => onError?.(error),
  );
}

export async function publishPodcast(input: {
  title: string;
  speaker: string;
  youtubeUrl: string;
  isLive: boolean;
}): Promise<void> {
  const firestore = requireFirestore();
  const videoId = parseYouTubeVideoId(input.youtubeUrl);
  await addDoc(collection(firestore, PODCASTS_COLLECTION), {
    title: input.title.trim(),
    speaker: input.speaker.trim(),
    videoId,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    isLive: input.isLive,
    isActive: true,
    createdAt: serverTimestamp(),
  });
}

export async function setPodcastActive(podcastId: string, isActive: boolean): Promise<void> {
  await updateDoc(doc(requireFirestore(), PODCASTS_COLLECTION, podcastId), { isActive });
}

export async function deletePodcast(podcastId: string): Promise<void> {
  await deleteDoc(doc(requireFirestore(), PODCASTS_COLLECTION, podcastId));
}

export async function updateStudentPresence(student: {
  uid: string;
  displayName: string;
  email: string;
  rollId: string;
  currentDay: number;
  rankTier: string;
}): Promise<void> {
  const firestore = requireFirestore();
  await setDoc(doc(firestore, ACTIVE_STUDENTS_COLLECTION, student.uid), {
    ...student,
    status: 'online',
    lastSeen: serverTimestamp(),
  }, { merge: true });
}

export async function markStudentOffline(uid: string): Promise<void> {
  await setDoc(doc(requireFirestore(), ACTIVE_STUDENTS_COLLECTION, uid), {
    status: 'offline',
    lastSeen: serverTimestamp(),
  }, { merge: true });
}

export function startStudentPresenceHeartbeat(student: {
  uid: string;
  displayName: string;
  email: string;
  rollId: string;
  currentDay: number;
  rankTier: string;
}): () => void {
  const beat = () => {
    void updateStudentPresence(student).catch((error: unknown) => {
      console.warn('[BharatIAS presence] Heartbeat update failed.', error);
    });
  };
  beat();
  const intervalId = window.setInterval(beat, PRESENCE_HEARTBEAT_MS);
  const markOffline = () => {
    void markStudentOffline(student.uid).catch(() => {
      // beforeunload writes are best effort; stale records expire from the active count.
    });
  };
  window.addEventListener('beforeunload', markOffline);
  return () => {
    window.clearInterval(intervalId);
    window.removeEventListener('beforeunload', markOffline);
    markOffline();
  };
}

export function subscribeToActiveStudents(
  onChange: (students: ActiveStudentPresence[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const firestore = requireFirestore();
  const activeQuery = query(collection(firestore, ACTIVE_STUDENTS_COLLECTION), where('status', '==', 'online'));
  let onlineRecords: ActiveStudentPresence[] = [];
  const emitCurrentFellows = () => {
    const cutoff = Date.now() - PRESENCE_ACTIVE_WINDOW_MS;
    onChange(onlineRecords.filter((student) => (student.lastSeen?.toMillis() ?? 0) >= cutoff));
  };
  const timerId = window.setInterval(emitCurrentFellows, 15_000);
  const unsubscribe = onSnapshot(
    activeQuery,
    (snapshot) => {
      onlineRecords = snapshot.docs.map((presenceDoc) => presenceDoc.data() as ActiveStudentPresence);
      emitCurrentFellows();
    },
    (error) => onError?.(error),
  );
  return () => {
    window.clearInterval(timerId);
    unsubscribe();
  };
}

export function subscribeToAllPodcasts(
  onChange: (podcasts: IasPodcast[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const firestore = requireFirestore();
  return onSnapshot(
    collection(firestore, PODCASTS_COLLECTION),
    (snapshot) => {
      onChange(snapshot.docs
        .map((podcastDoc) => ({ id: podcastDoc.id, ...podcastDoc.data() }) as IasPodcast)
        .sort((first, second) => (second.createdAt?.toMillis() ?? 0) - (first.createdAt?.toMillis() ?? 0)));
    },
    (error) => onError?.(error),
  );
}