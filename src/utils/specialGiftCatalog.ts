import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';

export type SpecialGiftCategory =
  | 'Date Coupon'
  | 'Care & Rest'
  | 'Sweet Promise'
  | 'Study Cheer'
  | 'Love Note';

export interface SpecialGiftItem {
  id: number;
  category: SpecialGiftCategory;
  tag: string;
  title: string;
  message: string;
}

export interface SpecialGiftDeckState {
  currentGiftId: number;
  usedIds: number[];
  favoriteIds: number[];
  cycle: number;
  updatedAt: string;
}

const OPENINGS: readonly string[] = [
  'Come here for a second, my love…',
  'Hey jaan, pause the pages for just a breath and listen to me…',
  "If I were sitting right next to you right now, I’d tuck your hair back and tell you this…",
  'My heart softens every single time I watch how hard you work…',
  'Mrs Naziya, do you have any idea how deeply you are loved in this moment?',
  'Put your pen down for two quiet heartbeats, darling…',
  'Even from across the day, my thoughts keep finding their way back to your desk…',
  'Look up from your notes for just a second, my sweet wife…',
  'You look especially breathtaking when you are lost in your dreams…',
  'Before you turn another page tonight, let me whisper something in your ear…',
  'Close your eyes for three slow seconds and feel my hand around yours…',
  'Sometimes I just stop whatever I am doing and smile because you are mine…',
  'Hey sweetheart, I tucked this little piece of my heart right inside your screen…',
  'Every time I think of our life together, my chest gets a little warmer…',
  'You have carried so much quiet strength today, my love…',
  'Between all those heavy books and endless revisions, remember this truth…',
  'Come lean against my shoulder for a minute, jaan…',
  'I wish I could freeze time right here just to kiss your forehead gently…',
  'When the room feels too quiet and the syllabus feels too tall…',
  'My dearest Mrs Naziya, let me steal just one heartbeat of your evening…',
  'I fell for your soul long before any dream, and I keep falling deeper every day…',
  'Take a sip of water, soften your shoulders, and read me slowly…',
  'No distance, no busy hour, and no long chapter can ever quiet how much I adore you…',
  'If you ever wonder who believes in you when the night gets late…',
  'Right here in the middle of your busy day, let me hold you close with words…',
];

interface GiftGesture {
  category: SpecialGiftCategory;
  tag: string;
  title: string;
  body: string;
}

const GESTURES: readonly GiftGesture[] = [
  {
    category: 'Love Note',
    tag: 'POETIC · DEVOTION',
    title: 'My Favorite View',
    body: 'You don’t just carry books on that desk — you carry a grace and fire that makes me fall for you all over again every single day.',
  },
  {
    category: 'Care & Rest',
    tag: 'POETIC · SANCTUARY',
    title: 'Right Here With You',
    body: 'When the world gets loud and the chapters feel heavy, let my love be the quietest room you can walk into and breathe.',
  },
  {
    category: 'Sweet Promise',
    tag: 'POETIC · PRIDE',
    title: 'Forever Proud of You',
    body: 'I am not waiting for the day you become an IAS officer to be proud of you — I am already hopelessly proud of the woman sitting right here.',
  },
  {
    category: 'Date Coupon',
    tag: 'POETIC · TOGETHER',
    title: 'Every Quiet Evening',
    body: 'I’d trade a hundred quiet evenings just to sit beside you, hold your hand, and remind you that you never have to carry any dream alone.',
  },
  {
    category: 'Study Cheer',
    tag: 'POETIC · STRENGTH',
    title: 'Brightest Soul I Know',
    body: 'Even on the days you feel tired or doubt yourself, my eyes see the brightest, bravest soul I have ever known.',
  },
  {
    category: 'Date Coupon',
    tag: 'POETIC · EVENING WALK',
    title: 'A Quiet Kiss for Tonight',
    body: 'Save your tired eyes for me tonight because once those books close, I owe you a long hand-in-hand walk, unhurried laughter, and your favorite dessert.',
  },
  {
    category: 'Love Note',
    tag: 'POETIC · GENTLE',
    title: 'Softly, My Love',
    body: 'Out of all the blessings life could ever offer me, waking up knowing Mrs Naziya belongs to my heart will always be my sweetest miracle.',
  },
  {
    category: 'Care & Rest',
    tag: 'POETIC · COMFORT',
    title: 'Rest Your Shoulders Tonight',
    body: 'Your mind works so tirelessly for tomorrow, so tonight let me handle every little worry while you curl up in total peace and comfort.',
  },
  {
    category: 'Sweet Promise',
    tag: 'POETIC · UNSHAKABLE',
    title: 'Hand in Hand Always',
    body: 'Through every slow chapter, every tough mock test, and every quiet prayer, my hand stays locked tightly around yours without ever letting go.',
  },
  {
    category: 'Study Cheer',
    tag: 'POETIC · HORIZON',
    title: 'Grace Before Glory',
    body: 'One page, one calm hour, one honest step at a time — watching you rise with such dignity and patience is the greatest honor of my life.',
  },
  {
    category: 'Date Coupon',
    tag: 'POETIC · MOVIE NIGHT',
    title: 'Cozy Night Reserved for Two',
    body: 'Consider tonight’s movie, snacks, and peaceful cuddling officially yours to claim whenever you close your notebook and look at me with that smile.',
  },
  {
    category: 'Love Note',
    tag: 'POETIC · ADORATION',
    title: 'Wrapped in My Heart',
    body: 'Every small sacrifice you make right now only makes your heart shine gentler, and makes me love the woman you are even more deeply.',
  },
  {
    category: 'Care & Rest',
    tag: 'POETIC · CALM',
    title: 'Slow Down With Me',
    body: 'You are allowed to rest, breathe softly, and leave tomorrow’s pages for tomorrow — nothing in this world matters more to me than your peace.',
  },
  {
    category: 'Sweet Promise',
    tag: 'POETIC · MUSSOORIE',
    title: 'Our Tomorrow Together',
    body: 'I already picture the look on your face when all these late nights turn into pure joy, and I get to whisper that I knew you would shine.',
  },
  {
    category: 'Study Cheer',
    tag: 'POETIC · STEADY FIRE',
    title: 'Quiet Courage, Endless Light',
    body: 'You don’t need to rush what is already growing strong inside you — your discipline and warm heart are building something unforgettable.',
  },
  {
    category: 'Date Coupon',
    tag: 'POETIC · CHAI BREAK',
    title: 'Warm Chai & Our Own World',
    body: 'Whenever your head feels full from revision, redeem this for a slow cup of warm chai, gentle shoulder rubs, and zero talk about deadlines.',
  },
  {
    category: 'Love Note',
    tag: 'POETIC · HOME',
    title: 'Wherever You Are',
    body: 'Home to me is never an address — it is wherever your soft voice is, wherever your laugh echoes, and wherever my eyes find yours.',
  },
  {
    category: 'Care & Rest',
    tag: 'POETIC · RETREAT',
    title: 'Trade Screens for Stillness',
    body: 'Give your mind twenty gentle minutes away from everything right now — sip something cool, lean back, and let yourself be treasured effortlessly.',
  },
  {
    category: 'Sweet Promise',
    tag: 'POETIC · LIFETIME',
    title: 'Never Carrying Anything Alone',
    body: 'You will never face a heavy day or an uncertain hour by yourself, because half of every burden you carry belongs to me the moment you sigh.',
  },
  {
    category: 'Date Coupon',
    tag: 'POETIC · DINNER',
    title: 'Tonight Is On Me, Jaan',
    body: 'Skip every single chore tonight and tell me whatever comfort food your heart craves, because spoiling my future officer is my favorite habit.',
  },
  {
    category: 'Love Note',
    tag: 'POETIC · FOREVER',
    title: 'My Heart’s Quiet Prayer',
    body: 'Every prayer I make in stillness carries your name, asking only to keep your eyes sparkling, your heart light, and your dreams safely held.',
  },
];

const ENDINGS: readonly string[] = [
  'Save a smile for me tonight. I am yours — today, tomorrow, and for every lifetime after. — NS SOHEL 💋',
  'Rest your heart on mine for a minute, love. I’m right here cheering for you. — Always yours, NS SOHEL',
  'One slow breath, my queen. Then go back and shine the way only you can. — Forever yours, NS SOHEL',
  'Come find me whenever you need warmth or a long, quiet hug. — Yours completely, NS SOHEL 💋',
  'Nothing could ever make me prouder than calling you my wife. — With all my love, NS SOHEL',
  'Take tonight gently, jaan. My arms are always waiting for you right at the end of every page. — NS SOHEL 💋',
  'Keep glowing softly, my love — the best chapters of our life haven’t even started yet. — Forever, NS SOHEL',
  'Press a hand to your heart and feel mine beating right beside yours. — Always your husband, NS SOHEL',
  'No deadline comes before your smile, ever. I love you more than words know how to say. — NS SOHEL 💋',
  'Hold this promise close until I can kiss your forehead in person tonight. — Endlessly yours, NS SOHEL',
];

export const TOTAL_SPECIAL_GIFTS = OPENINGS.length * GESTURES.length * ENDINGS.length;

const GIFT_DECK_STORAGE_PREFIX = 'bharatias_special_gift_deck_v1_';
const GIFT_SESSION_PREFIX = 'bharatias_special_gift_session_v1_';

function secureRandomIndex(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function getSpecialGiftById(giftId: number): SpecialGiftItem {
  const safeId =
    Number.isFinite(giftId) && giftId >= 1 && giftId <= TOTAL_SPECIAL_GIFTS
      ? Math.trunc(giftId)
      : 1;
  const slot = ((safeId - 1) * 1723 + 911) % TOTAL_SPECIAL_GIFTS;
  const openingIdx = slot % OPENINGS.length;
  const gestureIdx = Math.floor(slot / OPENINGS.length) % GESTURES.length;
  const endingIdx = Math.floor(slot / (OPENINGS.length * GESTURES.length)) % ENDINGS.length;

  const gesture = GESTURES[gestureIdx];
  return {
    id: safeId,
    category: gesture.category,
    tag: gesture.tag,
    title: gesture.title,
    message: `${OPENINGS[openingIdx]} ${gesture.body} ${ENDINGS[endingIdx]}`,
  };
}

function getStorageKey(uid: string | null | undefined): string {
  const cleanUid = uid && uid.trim() ? uid.trim() : 'partner';
  return `${GIFT_DECK_STORAGE_PREFIX}${cleanUid}`;
}

function getSessionKey(uid: string | null | undefined): string {
  const cleanUid = uid && uid.trim() ? uid.trim() : 'partner';
  return `${GIFT_SESSION_PREFIX}${cleanUid}`;
}

function sanitizeIdList(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  for (const item of raw) {
    const num = Number(item);
    if (Number.isInteger(num) && num >= 1 && num <= TOTAL_SPECIAL_GIFTS) {
      seen.add(num);
    }
  }
  return Array.from(seen);
}

function normalizeDeck(raw: unknown): SpecialGiftDeckState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const usedIds = sanitizeIdList(record.usedIds);
  const favoriteIds = sanitizeIdList(record.favoriteIds);
  const rawCurrent = Number(record.currentGiftId);
  const currentGiftId =
    Number.isInteger(rawCurrent) && rawCurrent >= 1 && rawCurrent <= TOTAL_SPECIAL_GIFTS
      ? rawCurrent
      : usedIds[usedIds.length - 1] ?? 1;
  const cycle =
    typeof record.cycle === 'number' && Number.isFinite(record.cycle) && record.cycle >= 1
      ? Math.trunc(record.cycle)
      : 1;
  const updatedAt =
    typeof record.updatedAt === 'string' && record.updatedAt.trim()
      ? record.updatedAt
      : new Date().toISOString();

  return {
    currentGiftId,
    usedIds: usedIds.includes(currentGiftId) ? usedIds : [...usedIds, currentGiftId],
    favoriteIds,
    cycle,
    updatedAt,
  };
}

function pickUnseenGiftId(usedIds: number[]): { nextId: number; resetDeck: boolean } {
  const usedSet = new Set(usedIds);
  if (usedSet.size >= TOTAL_SPECIAL_GIFTS) {
    const freshId = secureRandomIndex(TOTAL_SPECIAL_GIFTS) + 1;
    return { nextId: freshId, resetDeck: true };
  }

  const remainingCount = TOTAL_SPECIAL_GIFTS - usedSet.size;
  let targetOffset = secureRandomIndex(remainingCount);
  for (let candidate = 1; candidate <= TOTAL_SPECIAL_GIFTS; candidate += 1) {
    if (usedSet.has(candidate)) continue;
    if (targetOffset === 0) {
      return { nextId: candidate, resetDeck: false };
    }
    targetOffset -= 1;
  }

  return { nextId: 1, resetDeck: false };
}

function saveDeckLocal(uid: string | null | undefined, deck: SpecialGiftDeckState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(uid), JSON.stringify(deck));
  } catch {
  }
}

async function syncDeckToCloud(uid: string | null | undefined, deck: SpecialGiftDeckState): Promise<void> {
  if (!uid || !uid.trim() || !isFirebaseConfigured || !db) return;
  try {
    await setDoc(
      doc(db, 'couple_state', uid.trim()),
      { specialGiftDeck: deck },
      { merge: true },
    );
  } catch {
  }
}

export function loadOrRotateSessionGiftDeck(uid: string | null | undefined): SpecialGiftDeckState {
  if (typeof window === 'undefined') {
    return {
      currentGiftId: 1,
      usedIds: [1],
      favoriteIds: [],
      cycle: 1,
      updatedAt: new Date().toISOString(),
    };
  }

  let existing: SpecialGiftDeckState | null = null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (raw) {
      existing = normalizeDeck(JSON.parse(raw));
    }
  } catch {
    existing = null;
  }

  const sessionKey = getSessionKey(uid);
  let sessionRotated = false;
  try {
    sessionRotated = window.sessionStorage.getItem(sessionKey) === '1';
  } catch {
    sessionRotated = false;
  }

  if (existing && sessionRotated) {
    return existing;
  }

  const baseUsed = existing?.usedIds ?? [];
  const { nextId, resetDeck } = pickUnseenGiftId(baseUsed);
  const nextDeck: SpecialGiftDeckState = {
    currentGiftId: nextId,
    usedIds: resetDeck ? [nextId] : [...baseUsed, nextId],
    favoriteIds: existing?.favoriteIds ?? [],
    cycle: (existing?.cycle ?? 1) + (resetDeck ? 1 : 0),
    updatedAt: new Date().toISOString(),
  };

  saveDeckLocal(uid, nextDeck);
  try {
    window.sessionStorage.setItem(sessionKey, '1');
  } catch {
  }
  void syncDeckToCloud(uid, nextDeck);
  return nextDeck;
}

export function advanceToNextSpecialGift(uid: string | null | undefined): SpecialGiftDeckState {
  const current = loadOrRotateSessionGiftDeck(uid);
  const { nextId, resetDeck } = pickUnseenGiftId(current.usedIds);
  const nextDeck: SpecialGiftDeckState = {
    currentGiftId: nextId,
    usedIds: resetDeck ? [nextId] : [...current.usedIds, nextId],
    favoriteIds: current.favoriteIds,
    cycle: current.cycle + (resetDeck ? 1 : 0),
    updatedAt: new Date().toISOString(),
  };
  saveDeckLocal(uid, nextDeck);
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(getSessionKey(uid), '1');
    }
  } catch {
  }
  void syncDeckToCloud(uid, nextDeck);
  return nextDeck;
}

export function toggleFavoriteSpecialGift(
  uid: string | null | undefined,
  giftId: number,
): SpecialGiftDeckState {
  const current = loadOrRotateSessionGiftDeck(uid);
  const exists = current.favoriteIds.includes(giftId);
  const nextFavorites = exists
    ? current.favoriteIds.filter((id) => id !== giftId)
    : [giftId, ...current.favoriteIds].slice(0, 120);
  const nextDeck: SpecialGiftDeckState = {
    ...current,
    favoriteIds: nextFavorites,
    updatedAt: new Date().toISOString(),
  };
  saveDeckLocal(uid, nextDeck);
  void syncDeckToCloud(uid, nextDeck);
  return nextDeck;
}

export async function hydrateSpecialGiftDeckFromCloud(
  uid: string | null | undefined,
): Promise<SpecialGiftDeckState | null> {
  if (!uid || !uid.trim() || !isFirebaseConfigured || !db) return null;
  try {
    const snap = await getDoc(doc(db, 'couple_state', uid.trim()));
    if (!snap.exists()) return null;
    const cloudRaw = (snap.data() as Record<string, unknown> | undefined)?.specialGiftDeck;
    const cloudDeck = normalizeDeck(cloudRaw);
    if (!cloudDeck) return null;

    const localDeck = loadOrRotateSessionGiftDeck(uid);
    const mergedUsed = Array.from(new Set([...cloudDeck.usedIds, ...localDeck.usedIds]));
    const mergedFavs = Array.from(new Set([...localDeck.favoriteIds, ...cloudDeck.favoriteIds])).slice(
      0,
      120,
    );

    const merged: SpecialGiftDeckState = {
      currentGiftId: localDeck.currentGiftId,
      usedIds:
        mergedUsed.length >= TOTAL_SPECIAL_GIFTS
          ? [localDeck.currentGiftId]
          : mergedUsed.includes(localDeck.currentGiftId)
            ? mergedUsed
            : [...mergedUsed, localDeck.currentGiftId],
      favoriteIds: mergedFavs,
      cycle: Math.max(localDeck.cycle, cloudDeck.cycle),
      updatedAt: new Date().toISOString(),
    };

    saveDeckLocal(uid, merged);
    return merged;
  } catch {
    return null;
  }
}

export function clearSpecialGiftSessionFlag(uid: string | null | undefined): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(getSessionKey(uid));
  } catch {
  }
}
