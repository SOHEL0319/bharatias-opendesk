import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { getRankForLevel, MASTER_RANK_META } from '../data/rankSystem';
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

export interface StudentDirectoryRecord {
  uid: string;
  displayName: string;
  email: string;
  rollId: string;
  currentLevel: number;
  unlockedUpToDay: number;
  completedLevelsCount: number;
  progressPercent: number;
  rankTier: string;
  isOnline: boolean;
  lastActiveMs: number;
  dataSource: 'users_and_presence' | 'presence_only' | 'users_only';
}

export interface StudentDirectorySnapshot {
  students: StudentDirectoryRecord[];
  usersReadNotice: string | null;
}

function toTimestampMs(value: unknown): number {
  if (!value) return 0;
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'object' && value !== null && 'toMillis' in value && typeof (value as { toMillis?: unknown }).toMillis === 'function') {
    return Number((value as { toMillis: () => number }).toMillis()) || 0;
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function resolveRankTierLabel(levelNumber: number, fallbackTier?: string): string {
  if (levelNumber > 730) return MASTER_RANK_META.shortLabel;
  if (fallbackTier && fallbackTier.trim()) return fallbackTier.trim();
  return getRankForLevel(Math.max(1, levelNumber)).shortLabel;
}

export function subscribeToStudentDirectory(
  onChange: (snapshot: StudentDirectorySnapshot) => void,
  onError?: (error: Error) => void,
): { unsubscribe: Unsubscribe; refreshUsers: () => Promise<void> } {
  const firestore = requireFirestore();
  let presenceDocs: ActiveStudentPresence[] = [];
  const profileByUid = new Map<string, Record<string, unknown>>();
  const progressByUid = new Map<string, Record<string, unknown>>();
  let usersReadNotice: string | null = null;

  const emitMerged = () => {
    const now = Date.now();
    const cutoff = now - PRESENCE_ACTIVE_WINDOW_MS;
    const presenceByUid = new Map<string, ActiveStudentPresence>();
    for (const p of presenceDocs) {
      if (p.uid) presenceByUid.set(p.uid, p);
    }

    const allUids = new Set<string>([
      ...presenceByUid.keys(),
      ...profileByUid.keys(),
      ...progressByUid.keys(),
    ]);

    const records: StudentDirectoryRecord[] = [];
    for (const uid of allUids) {
      const presence = presenceByUid.get(uid);
      const profile = profileByUid.get(uid);
      const progress = progressByUid.get(uid);

      const displayName =
        (typeof profile?.displayName === 'string' && profile.displayName.trim()) ||
        (typeof presence?.displayName === 'string' && presence.displayName.trim()) ||
        'UPSC Aspirant';
      const email =
        (typeof profile?.email === 'string' && profile.email.trim()) ||
        (typeof presence?.email === 'string' && presence.email.trim()) ||
        '';
      const rollId =
        (typeof profile?.aspirantRollId === 'string' && profile.aspirantRollId.trim()) ||
        (typeof presence?.rollId === 'string' && presence.rollId.trim()) ||
        '—';

      const progressCurrent =
        typeof progress?.currentDay === 'number' ? progress.currentDay : 0;
      const unlockedUpToDay =
        typeof progress?.unlockedUpToDay === 'number'
          ? progress.unlockedUpToDay
          : Math.max(1, presence?.currentDay ?? 1);
      const currentLevel = Math.max(
        1,
        progressCurrent,
        presence?.currentDay ?? 1,
        unlockedUpToDay,
      );

      const completedArray = Array.isArray(progress?.completedDays)
        ? progress.completedDays.filter((d) => typeof d === 'number')
        : null;
      const completedLevelsCount = completedArray
        ? Math.min(730, completedArray.length)
        : Math.max(0, Math.min(730, currentLevel - 1));
      const progressPercent = Math.min(
        100,
        Math.round((completedLevelsCount / 730) * 100),
      );

      const presenceMs = presence?.lastSeen?.toMillis() ?? 0;
      const profileMs = toTimestampMs(profile?.lastActiveAt) || toTimestampMs(profile?.cadreUpdatedAt);
      const progressMs = toTimestampMs(progress?.updatedAt);
      const lastActiveMs = Math.max(presenceMs, profileMs, progressMs);

      const isOnline = Boolean(
        presence && presence.status === 'online' && presenceMs >= cutoff,
      );

      const hasUsers = Boolean(profile || progress);
      const hasPresence = Boolean(presence);

      records.push({
        uid,
        displayName,
        email,
        rollId,
        currentLevel,
        unlockedUpToDay,
        completedLevelsCount,
        progressPercent,
        rankTier: resolveRankTierLabel(currentLevel, presence?.rankTier),
        isOnline,
        lastActiveMs,
        dataSource:
          hasUsers && hasPresence
            ? 'users_and_presence'
            : hasUsers
              ? 'users_only'
              : 'presence_only',
      });
    }

    onChange({
      students: records.sort((a, b) => b.lastActiveMs - a.lastActiveMs),
      usersReadNotice,
    });
  };

  const refreshUsers = async () => {
    try {
      const [profileSnap, progressSnap] = await Promise.all([
        getDocs(collectionGroup(firestore, 'profile')),
        getDocs(collectionGroup(firestore, 'progress')),
      ]);
      profileByUid.clear();
      progressByUid.clear();

      for (const snap of profileSnap.docs) {
        const uid = snap.ref.parent.parent?.id;
        if (uid) profileByUid.set(uid, snap.data());
      }
      for (const snap of progressSnap.docs) {
        const uid = snap.ref.parent.parent?.id;
        if (uid) progressByUid.set(uid, snap.data());
      }
      usersReadNotice = null;
    } catch {
      usersReadNotice =
        'Showing all tracked students from active_students. Deploy updated firestore.rules to also merge offline users/*/progress records.';
    }
    emitMerged();
  };

  void refreshUsers();
  const refreshTimerId = window.setInterval(emitMerged, 15_000);
  const unsubPresence = onSnapshot(
    collection(firestore, ACTIVE_STUDENTS_COLLECTION),
    (snapshot) => {
      presenceDocs = snapshot.docs.map((d) => d.data() as ActiveStudentPresence);
      emitMerged();
    },
    (error) => onError?.(error),
  );

  return {
    unsubscribe: () => {
      window.clearInterval(refreshTimerId);
      unsubPresence();
    },
    refreshUsers,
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