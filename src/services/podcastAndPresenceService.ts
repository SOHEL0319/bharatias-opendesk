import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { getDayCurriculum } from '../data/curriculum730';
import { getRankForLevel, MASTER_LEVEL_SPECS, MASTER_RANK_META } from '../data/rankSystem';
import { auth, db, syncProfileProgressMetadata } from '../lib/firebase';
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
  const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
  let videoId = '';
  if (hostname === 'youtu.be') {
    videoId = cleanPath.split('/').filter(Boolean)[0] ?? '';
  } else if (
    hostname === 'youtube.com' ||
    hostname === 'm.youtube.com' ||
    hostname === 'youtube-nocookie.com'
  ) {
    if (cleanPath === '/watch') videoId = url.searchParams.get('v') ?? '';
    else if (/^\/(live|shorts|embed)\//.test(cleanPath)) {
      videoId = cleanPath.split('/').filter(Boolean)[1] ?? '';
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
  if (!db || !auth?.currentUser) return () => {};
  return onSnapshot(
    collection(db, PODCASTS_COLLECTION),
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
  if (!db || !auth?.currentUser || auth.currentUser.uid !== student.uid) return;
  const clampedDay = Math.max(1, Math.min(735, Math.round(student.currentDay || 1)));
  const cleanEmail = (auth.currentUser.email || student.email || '').trim().slice(0, 254);
  await setDoc(doc(db, ACTIVE_STUDENTS_COLLECTION, student.uid), {
    uid: student.uid,
    displayName: (student.displayName || 'UPSC Aspirant').trim().slice(0, 120),
    email: cleanEmail,
    rollId: (student.rollId || '—').trim().slice(0, 64),
    currentDay: clampedDay,
    rankTier: (student.rankTier || 'Gold').trim().slice(0, 80),
    status: 'online',
    lastSeen: serverTimestamp(),
  }, { merge: true });
  void syncProfileProgressMetadata(student.uid, {
    currentLevel: clampedDay,
    tier: student.rankTier,
    rollId: student.rollId,
  }).catch(() => {
    // Profile metadata sync is best-effort if older Firestore rules are live
  });
}

export async function markStudentOffline(uid: string): Promise<void> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== uid) return;
  await updateDoc(doc(db, ACTIVE_STUDENTS_COLLECTION, uid), {
    status: 'offline',
    lastSeen: serverTimestamp(),
  }).catch(() => {
    // Ignore if presence document was not created yet or rules deny update
  });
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

export interface StudentDayScoreSummary {
  completed: boolean;
  bestScorePercent: number;
  lastScorePercent: number;
  attempts: number;
  completedAt?: string;
}

export interface StudentDirectoryRecord {
  uid: string;
  displayName: string;
  email: string;
  rollId: string;
  currentLevel: number;
  unlockedUpToDay: number;
  unlockedMasterLevel: number;
  completedLevelsCount: number;
  completedDays: number[];
  dayProgress: Record<number, StudentDayScoreSummary>;
  progressPercent: number;
  currentTopicTitle: string;
  rankTier: 'Gold' | 'Platinum' | 'Diamond' | 'Heroic' | 'Master';
  rankTierFull: string;
  isOnline: boolean;
  lastActiveMs: number;
  dataSource: 'users_and_presence' | 'presence_only' | 'users_only';
}

export const DIRECTORY_PAGE_SIZE = 50;
export const DIRECTORY_MAX_LIMIT = 1000;

export interface StudentDirectorySnapshot {
  students: StudentDirectoryRecord[];
  usersReadNotice: string | null;
  hasMoreUsers: boolean;
  loadedLimit: number;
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

function normalizeRankTierBucket(
  levelNumber: number,
  fallbackTier?: string,
): { bucket: 'Gold' | 'Platinum' | 'Diamond' | 'Heroic' | 'Master'; full: string } {
  const lower = (fallbackTier ?? '').toLowerCase();
  if (levelNumber > 730 || lower.includes('master')) {
    return { bucket: 'Master', full: MASTER_RANK_META.shortLabel };
  }
  const rank = getRankForLevel(Math.max(1, levelNumber));
  if (rank.id === 'gold') return { bucket: 'Gold', full: rank.shortLabel };
  if (rank.id === 'platinum') return { bucket: 'Platinum', full: rank.shortLabel };
  if (rank.id === 'diamond') return { bucket: 'Diamond', full: rank.shortLabel };
  return { bucket: 'Heroic', full: rank.shortLabel };
}

function resolveCurrentTopicTitle(levelNumber: number): string {
  if (levelNumber > 730) {
    const masterIdx = Math.max(0, Math.min(4, levelNumber - 731));
    return MASTER_LEVEL_SPECS[masterIdx]?.title ?? `Master Level ${masterIdx + 1}`;
  }
  try {
    return getDayCurriculum(Math.max(1, Math.min(730, levelNumber))).topicTitle;
  } catch {
    return `Level ${levelNumber}`;
  }
}

export function subscribeToStudentDirectory(
  onChange: (snapshot: StudentDirectorySnapshot) => void,
  onError?: (error: Error) => void,
): {
  unsubscribe: Unsubscribe;
  refreshUsers: () => Promise<void>;
  loadMoreUsers: () => Promise<void>;
} {
  if (!db || !auth?.currentUser) {
    return {
      unsubscribe: () => {},
      refreshUsers: async () => {},
      loadMoreUsers: async () => {},
    };
  }
  const firestore = db;
  let presenceDocs: ActiveStudentPresence[] = [];
  const profileByUid = new Map<string, Record<string, unknown>>();
  const progressByUid = new Map<string, Record<string, unknown>>();
  let usersReadNotice: string | null = null;
  let currentLimit = DIRECTORY_PAGE_SIZE;
  let hasMoreUsers = false;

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
        (typeof profile?.rollId === 'string' && profile.rollId.trim()) ||
        (typeof presence?.rollId === 'string' && presence.rollId.trim()) ||
        '—';

      const progressCurrent =
        typeof progress?.currentDay === 'number' ? progress.currentDay : 0;
      const profileLevel =
        typeof profile?.currentLevel === 'number' ? profile.currentLevel : 0;
      const unlockedUpToDay =
        typeof progress?.unlockedUpToDay === 'number'
          ? progress.unlockedUpToDay
          : Math.max(1, presence?.currentDay ?? 1, profileLevel);
      const currentLevel = Math.max(
        1,
        progressCurrent,
        profileLevel,
        presence?.currentDay ?? 1,
        unlockedUpToDay,
      );

      const rawDayProgress =
        typeof progress?.dayProgress === 'object' && progress.dayProgress !== null
          ? (progress.dayProgress as Record<string, Record<string, unknown>>)
          : {};
      const parsedDayProgress: Record<number, StudentDayScoreSummary> = {};
      for (const [k, rec] of Object.entries(rawDayProgress)) {
        const dayNum = Number(k);
        if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 730 || typeof rec !== 'object' || !rec) {
          continue;
        }
        parsedDayProgress[dayNum] = {
          completed: Boolean(rec.completed),
          bestScorePercent: typeof rec.bestScorePercent === 'number' ? rec.bestScorePercent : 0,
          lastScorePercent: typeof rec.lastScorePercent === 'number' ? rec.lastScorePercent : 0,
          attempts: typeof rec.attempts === 'number' ? rec.attempts : 0,
          completedAt: typeof rec.completedAt === 'string' ? rec.completedAt : undefined,
        };
      }

      const completedDaysFromArray = Array.isArray(progress?.completedDays)
        ? progress.completedDays.filter((d): d is number => typeof d === 'number' && d >= 1 && d <= 730)
        : [];
      const completedDaysFromMap = Object.entries(parsedDayProgress)
        .filter(([, rec]) => rec.completed)
        .map(([d]) => Number(d));
      const completedSet = new Set<number>([...completedDaysFromArray, ...completedDaysFromMap]);
      const completedDays = [...completedSet].sort((a, b) => a - b);

      const completedLevelsCount =
        completedDays.length > 0 || progress
          ? Math.min(730, completedDays.length)
          : Math.max(0, Math.min(730, currentLevel - 1));

      const unlockedMasterLevel =
        currentLevel > 730
          ? Math.max(1, Math.min(5, currentLevel - 730))
          : completedLevelsCount >= 730
            ? 1
            : 0;
      const effectiveCompletedUnits =
        completedLevelsCount + (unlockedMasterLevel > 1 ? unlockedMasterLevel - 1 : 0);
      const progressPercent = Math.min(
        100,
        Math.round((effectiveCompletedUnits / 730) * 100),
      );

      const presenceMs = presence?.lastSeen?.toMillis() ?? 0;
      const profileMs = Math.max(
        toTimestampMs(profile?.lastSeen),
        toTimestampMs(profile?.lastActiveAt),
        toTimestampMs(profile?.cadreUpdatedAt),
      );
      const progressMs = toTimestampMs(progress?.updatedAt);
      const lastActiveMs = Math.max(presenceMs, profileMs, progressMs);

      const isOnline = Boolean(
        presence && presence.status === 'online' && presenceMs >= cutoff,
      );

      const profileTier = typeof profile?.tier === 'string' ? profile.tier : undefined;
      const tierInfo = normalizeRankTierBucket(currentLevel, presence?.rankTier || profileTier);

      const hasUsers = Boolean(profile || progress);
      const hasPresence = Boolean(presence);

      records.push({
        uid,
        displayName,
        email,
        rollId,
        currentLevel,
        unlockedUpToDay,
        unlockedMasterLevel,
        completedLevelsCount,
        completedDays,
        dayProgress: parsedDayProgress,
        progressPercent,
        currentTopicTitle: resolveCurrentTopicTitle(currentLevel),
        rankTier: tierInfo.bucket,
        rankTierFull: tierInfo.full,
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
      hasMoreUsers,
      loadedLimit: currentLimit,
    });
  };

  const refreshUsers = async (requestedLimit = currentLimit) => {
    const safeLimit = Math.max(DIRECTORY_PAGE_SIZE, Math.min(DIRECTORY_MAX_LIMIT, requestedLimit));
    currentLimit = safeLimit;
    try {
      const [profileSnap, progressSnap] = await Promise.all([
        getDocs(query(collectionGroup(firestore, 'profile'), limit(safeLimit))),
        getDocs(query(collectionGroup(firestore, 'progress'), limit(safeLimit))),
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
      hasMoreUsers =
        (profileSnap.docs.length >= safeLimit || progressSnap.docs.length >= safeLimit) &&
        safeLimit < DIRECTORY_MAX_LIMIT;
      usersReadNotice = null;
    } catch {
      hasMoreUsers = false;
      usersReadNotice =
        'Showing all tracked students from active_students. Deploy updated firestore.rules to also merge offline users/*/progress records.';
    }
    emitMerged();
  };

  void refreshUsers(DIRECTORY_PAGE_SIZE);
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
    refreshUsers: () => refreshUsers(currentLimit),
    loadMoreUsers: () => refreshUsers(Math.min(DIRECTORY_MAX_LIMIT, currentLimit + DIRECTORY_PAGE_SIZE)),
  };
}

export function subscribeToAllPodcasts(
  onChange: (podcasts: IasPodcast[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  if (!db || !auth?.currentUser) return () => {};
  return onSnapshot(
    collection(db, PODCASTS_COLLECTION),
    (snapshot) => {
      onChange(snapshot.docs
        .map((podcastDoc) => ({ id: podcastDoc.id, ...podcastDoc.data() }) as IasPodcast)
        .sort((first, second) => (second.createdAt?.toMillis() ?? 0) - (first.createdAt?.toMillis() ?? 0)));
    },
    (error) => onError?.(error),
  );
}

const ANNOUNCEMENT_COLLECTION = 'podcasts';
const ANNOUNCEMENT_DOC_ID = 'live_announcement';
const ANNOUNCEMENT_LOCAL_KEY = 'bharatias_live_announcement_v1';

export interface LiveAnnouncement {
  text: string;
  active: boolean;
  updatedBy: string;
  updatedAtIso: string;
}

export function subscribeToLiveAnnouncement(
  onChange: (announcement: LiveAnnouncement | null) => void,
): Unsubscribe {
  if (typeof window !== 'undefined') {
    try {
      const cachedRaw = window.localStorage.getItem(ANNOUNCEMENT_LOCAL_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as LiveAnnouncement;
        if (parsed.active && parsed.text) onChange(parsed);
      }
    } catch {
      // ignore invalid local announcement
    }
  }

  if (!db || !auth?.currentUser) return () => {};
  return onSnapshot(
    doc(db, ANNOUNCEMENT_COLLECTION, ANNOUNCEMENT_DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      const data = snap.data() as Partial<LiveAnnouncement>;
      if (!data.active || !data.text?.trim()) {
        onChange(null);
        return;
      }
      const item: LiveAnnouncement = {
        text: data.text.trim(),
        active: true,
        updatedBy: data.updatedBy || 'Founder',
        updatedAtIso: data.updatedAtIso || new Date().toISOString(),
      };
      onChange(item);
    },
    () => {
      // preserve offline/local state if listener denied
    },
  );
}

export async function publishLiveAnnouncement(
  text: string,
  updatedBy: string,
): Promise<{ syncedToFirestore: boolean }> {
  const clean = text.trim().slice(0, 280);
  if (!clean) throw new Error('Enter an announcement message before publishing.');
  const payload: LiveAnnouncement = {
    text: clean,
    active: true,
    updatedBy,
    updatedAtIso: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ANNOUNCEMENT_LOCAL_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota error
    }
  }

  if (db && auth?.currentUser) {
    try {
      await setDoc(doc(db, ANNOUNCEMENT_COLLECTION, ANNOUNCEMENT_DOC_ID), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return { syncedToFirestore: true };
    } catch {
      return { syncedToFirestore: false };
    }
  }

  return { syncedToFirestore: false };
}

export async function clearLiveAnnouncement(updatedBy: string): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(ANNOUNCEMENT_LOCAL_KEY);
    } catch {
      // ignore
    }
  }

  if (db && auth?.currentUser) {
    try {
      await setDoc(doc(db, ANNOUNCEMENT_COLLECTION, ANNOUNCEMENT_DOC_ID), {
        text: '',
        active: false,
        updatedBy,
        updatedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore offline clear errors
    }
  }
}