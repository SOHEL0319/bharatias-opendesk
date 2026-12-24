import {
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  collection,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { parseYouTubeVideoId } from './podcastAndPresenceService';
import { sanitizeHttpsUrl } from '../utils/security';

export interface TopicOverride {
  overrideKey: string;
  levelId: string;
  topicId: string;
  topicTitle: string;
  videoUrl: string;
  videoId: string;
  videoTitle: string;
  bookTitle: string;
  bookAuthor: string;
  bookChapter: string;
  bookUrl: string;
  updatedBy: string;
  updatedAt: Timestamp | null;
}

export type TopicOverridePayload = Omit<TopicOverride, 'overrideKey' | 'videoId' | 'updatedAt'> & {
  videoId?: string;
};

function requireFirestore() {
  if (!db) throw new Error('Firestore is not configured. Check VITE_FIREBASE_* settings.');
  return db;
}

export function getTopicOverrideKey(levelId: string, topicId: string): string {
  return `${levelId}__${topicId}`;
}

export function subscribeTopicOverrides(
  callback: (overrides: Record<string, TopicOverride>) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  if (!db || !auth?.currentUser) return () => {};
  return onSnapshot(
    collection(db, 'topic_overrides'),
    (snapshot) => {
      const overrides: Record<string, TopicOverride> = {};
      snapshot.docs.forEach((overrideDoc) => {
        overrides[overrideDoc.id] = {
          overrideKey: overrideDoc.id,
          ...(overrideDoc.data() as Omit<TopicOverride, 'overrideKey'>),
        };
      });
      callback(overrides);
    },
    (error) => onError?.(error),
  );
}

export async function saveTopicOverride(payload: TopicOverridePayload): Promise<void> {
  const levelId = payload.levelId.trim();
  const topicId = payload.topicId.trim();
  if (!levelId || !topicId) throw new Error('Choose a level and topic before saving.');

  const rawVideoUrl = payload.videoUrl.trim();
  const videoUrl = rawVideoUrl ? sanitizeHttpsUrl(rawVideoUrl) : '';
  if (rawVideoUrl && !videoUrl) throw new Error('Topic video links must use HTTPS.');
  const videoId = videoUrl ? parseYouTubeVideoId(videoUrl) : '';
  const bookUrl = payload.bookUrl.trim();
  if (bookUrl && !sanitizeHttpsUrl(bookUrl)) {
    throw new Error('Reference links must use HTTPS.');
  }
  const overrideKey = getTopicOverrideKey(levelId, topicId);
  const { videoId: _providedVideoId, ...rest } = payload;
  void _providedVideoId;

  await setDoc(doc(requireFirestore(), 'topic_overrides', overrideKey), {
    ...rest,
    levelId,
    topicId,
    videoUrl,
    videoId,
    videoTitle: payload.videoTitle.trim(),
    bookTitle: payload.bookTitle.trim(),
    bookAuthor: payload.bookAuthor.trim(),
    bookChapter: payload.bookChapter.trim(),
    bookUrl,
    updatedAt: serverTimestamp(),
  });
}

export async function resetTopicOverride(overrideKey: string): Promise<void> {
  await deleteDoc(doc(requireFirestore(), 'topic_overrides', overrideKey));
}