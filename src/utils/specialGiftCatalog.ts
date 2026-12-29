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
  'My dearest Mrs Naziya, tonight belongs completely to your peace:',
  'Hey gorgeous, take a breath between notes and claim this:',
  'My sweet future IAS officer, here is your quiet reward:',
  'Mrs Naziya love, you have been working so gently and steadily:',
  'For my favorite person in the whole world:',
  'Whenever the syllabus feels tall, pause right here for this gift:',
  'A little pocket promise from NS SOHEL just for you:',
  'Close your highlighter for two minutes and unwrap this:',
  'Because your calm dedication inspires me every single day:',
  'Sweetheart, long before the rank list comes out, this is yours:',
  'For the brightest mind and warmest heart I know:',
  'Just a soft reminder that you never walk a single level alone:',
  'Mrs Naziya 💋, redeem this guilt-free moment whenever you smile:',
  'Right between Constitutional Articles and Current Affairs, claim this:',
  'My darling, your patience deserves something extra cozy:',
  'Here is a tiny love coupon tucked safely inside your desk:',
  'Pause your timer for a second — today holds a special treat:',
  'Because watching you chase your IAS dream makes me fall for you daily:',
  'No mock test or revision sheet comes before your happiness:',
  'For my forever partner, wrapped in soft blush and endless pride:',
  'Whisper-soft break time for Mrs Naziya:',
  'Whenever your shoulders feel heavy from long reading:',
  'A heartfelt token saved exclusively for your next smile:',
  'You showed up today with quiet grace — so here is yours:',
  'My dearest love, keep this surprise tucked close to your heart:',
];

interface GiftGesture {
  category: SpecialGiftCategory;
  tag: string;
  title: string;
  body: string;
}

const GESTURES: readonly GiftGesture[] = [
  {
    category: 'Date Coupon',
    tag: 'DATE COUPON · COZY WALK',
    title: 'Evening Walk & Ice Cream Date',
    body: 'Enjoy a spontaneous late-evening walk hand in hand with your favorite ice cream, zero clocks and zero rush.',
  },
  {
    category: 'Date Coupon',
    tag: 'DATE COUPON · MOVIE NIGHT',
    title: 'Private Movie & Snacks Pass',
    body: 'Claim an uninterrupted cozy movie-and-snacks night picked 100% by you whenever your chapter finishes.',
  },
  {
    category: 'Date Coupon',
    tag: 'DATE COUPON · DINNER TREAT',
    title: 'Zero-Chores Craving Dinner',
    body: 'Order whatever comforting dinner you are craving tonight on me — zero kitchen duty, pure relaxation.',
  },
  {
    category: 'Date Coupon',
    tag: 'DATE COUPON · CHAI TALK',
    title: 'Slow Chai & Heart-to-Heart',
    body: 'Save this ticket for a slow weekend chai or coffee date where we talk about everything except deadlines.',
  },
  {
    category: 'Date Coupon',
    tag: 'DATE COUPON · SUNSET DRIVE',
    title: 'Music & Terrace Sunset Pause',
    body: "Let's take a quiet sunset drive or terrace chai break with your favorite playlist playing softly.",
  },
  {
    category: 'Care & Rest',
    tag: 'CARE & REST · BREATHE',
    title: 'Twenty Minutes of Pure Calm',
    body: 'Drop your shoulders, take five deep slow breaths, and trade twenty minutes of screen time for a gentle rest and warm drink.',
  },
  {
    category: 'Care & Rest',
    tag: 'CARE & REST · EARLY WRAP',
    title: 'Guilt-Free Early Rest Pass',
    body: 'You get an automatic pass to close your books early tonight, stretch gently, and let me take care of the rest.',
  },
  {
    category: 'Care & Rest',
    tag: 'CARE & REST · HYDRATE',
    title: 'Reset Eyes & Cool Water Break',
    body: "Sip a glass of cool water, rest your eyes on something calm, and let all today's revision pressure melt off you.",
  },
  {
    category: 'Care & Rest',
    tag: 'CARE & REST · PAMPER PASS',
    title: 'Shoulder Massage & Sleep Ticket',
    body: 'Claim a soothing shoulder massage and peaceful early-sleep pass whenever your eyes feel tired from reading.',
  },
  {
    category: 'Sweet Promise',
    tag: 'SWEET PROMISE · 730 LEVELS',
    title: 'Beside You Through Every Level',
    body: 'I promise to stand proudly beside you through all 730 levels, cheering loudest on your quietest days.',
  },
  {
    category: 'Sweet Promise',
    tag: 'SWEET PROMISE · UNSHAKABLE',
    title: 'Proud Beyond Any Score',
    body: 'Whatever mock score or hard chapter shows up this week, my pride in your courage never drops by even one percent.',
  },
  {
    category: 'Sweet Promise',
    tag: 'SWEET PROMISE · LBSNAA DREAM',
    title: 'Our Framed Victory Memory',
    body: 'One day soon we will frame our favorite memories beside your Mussoorie dreams and laugh at how hard you worked.',
  },
  {
    category: 'Sweet Promise',
    tag: 'SWEET PROMISE · ALWAYS YOURS',
    title: 'Steady Hand & Soft Patience',
    body: 'No matter how busy life gets, I promise you will always have my softest patience, warmest hugs, and steady hand.',
  },
  {
    category: 'Study Cheer',
    tag: 'STUDY CHEER · STEADY WIN',
    title: 'Deep Focus Over Rushed Noise',
    body: 'Celebrate every single unit you read today — slow, honest mastery beats rushed cramming every single time.',
  },
  {
    category: 'Study Cheer',
    tag: 'STUDY CHEER · OFFICER MIND',
    title: 'Future Administrator Energy',
    body: 'Your consistency across Polity, History, Economy, and Ethics is shaping an officer the nation will truly respect.',
  },
  {
    category: 'Study Cheer',
    tag: 'STUDY CHEER · CALM MASTERY',
    title: 'Small Pages Build Empires',
    body: 'Even ten calm pages understood deeply today count as a real victory toward your LBSNAA journey.',
  },
  {
    category: 'Study Cheer',
    tag: 'STUDY CHEER · QUIET RISE',
    title: 'Sharper Every Single Week',
    body: 'Trust how much sharper your thinking is becoming every week — future Officer Mrs Naziya is already arriving.',
  },
  {
    category: 'Love Note',
    tag: 'LOVE NOTE · MY SUNSHINE',
    title: 'Brightest Smile in My World',
    body: 'Out of everyone on earth, there is nobody whose smile brightens my day faster than yours, my love.',
  },
  {
    category: 'Love Note',
    tag: 'LOVE NOTE · DIGITAL HUG',
    title: 'Forehead Kiss Across the Screen',
    body: 'Consider this a warm forehead kiss and a long silent hug sent straight across the screen to you right now.',
  },
  {
    category: 'Love Note',
    tag: 'LOVE NOTE · GRATEFUL',
    title: 'My Proudest Daily Blessing',
    body: 'Your kindness, discipline, and soft heart make you my proudest blessing every single morning and night.',
  },
  {
    category: 'Love Note',
    tag: 'LOVE NOTE · TIMELESS',
    title: 'Effortlessly Beautiful Moments',
    body: 'Even on ordinary study afternoons, just knowing you are mine makes everything feel effortlessly beautiful.',
  },
];

const ENDINGS: readonly string[] = [
  'Always yours — NS SOHEL.',
  'Redeemable anytime with zero expiry.',
  'Sending you ten thousand warm hugs.',
  'Proud of you more than words can hold.',
  'Your biggest fan today and forever.',
  'Wrapped in love for Mrs Naziya 💋.',
  'Keep shining gently, my darling.',
  'Never forget how deeply loved you are.',
  'One calm step closer to your dream, together.',
  'With all my heart, now and always.',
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
