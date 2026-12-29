import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';

export interface SpecialOpenWhenNote {
  id: 'tired' | 'doubt' | 'miss' | 'level_done';
  title: string;
  prompt: string;
  message: string;
}

export interface SpecialCornerContent {
  dailyGreeting: string;
  scratchNote: string;
  scratchCouponTag: string;
  openWhenNotes: [
    SpecialOpenWhenNote,
    SpecialOpenWhenNote,
    SpecialOpenWhenNote,
    SpecialOpenWhenNote,
  ];
  easterEggLetter: string;
  lastHeartbeatAt: string;
  updatedAt?: string;
  updatedBy?: string;
}

export const SPECIAL_CORNER_STORAGE_KEY = 'bharatias_special_corner_v1';
const SPECIAL_CORNER_EVENT = 'bharatias:special-corner-updated';

export const DEFAULT_SPECIAL_CORNER_CONTENT: SpecialCornerContent = {
  dailyGreeting:
    'Good morning, Mrs Naziya — one calm chapter at a time from Level 1. I am cheering for you with my whole heart today, love.',
  scratchNote:
    'Redeem anytime after study hours: a long evening walk, your favourite dinner, zero chores, and endless hugs.',
  scratchCouponTag: 'DATE COUPON · ALWAYS VALID',
  openWhenNotes: [
    {
      id: 'tired',
      title: 'Open when you feel tired',
      prompt: 'For heavy eyes & long revision hours',
      message:
        'Close your eyes for three deep breaths, drink a glass of water, and lean on my shoulder in spirit. You do not have to finish everything in one night — resting is part of winning this marathon, and I am so proud of how hard you try.',
    },
    {
      id: 'doubt',
      title: 'Open when you doubt yourself',
      prompt: 'For moments when the syllabus feels huge',
      message:
        'Remember every topic that once felt impossible to you and now feels easy. I see your discipline every single day — you already have the mind, grace, and heart of an officer. Never measure your worth by one tough mock score.',
    },
    {
      id: 'miss',
      title: 'Open when you miss me',
      prompt: 'Right between Polity & Current Affairs',
      message:
        'Even when our schedules keep us busy, my thoughts keep finding their way back to you. Tap the pulsing heart in the corner whenever you want a silent hug — I am always right beside you.',
    },
    {
      id: 'level_done',
      title: "Open after finishing today's level",
      prompt: 'Your victory ritual after clearing the desk',
      message:
        'Another level conquered! Look at you showing up with consistency and quiet brilliance. Go treat yourself gently tonight — you earned every bit of rest and celebration.',
    },
  ],
  easterEggLetter:
    'My dearest love,\n\nYou found the secret 5-tap letter.\n\nNo matter how demanding UPSC preparation gets, never forget this: long before the world sees your rank or your name on the final list, you are already my greatest pride and my favorite person on earth.\n\nEvery note you highlight, every level you clear, and every quiet early morning makes me fall in love with your strength all over again. I built this quiet little corner inside your desk just so you never feel alone while chasing something huge.\n\nAlways yours, today and through all 730 levels.',
  lastHeartbeatAt: '',
};

function sanitizeString(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLength) : fallback;
}

export function normalizeSpecialCornerContent(
  raw: unknown,
): SpecialCornerContent {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_SPECIAL_CORNER_CONTENT;
  }

  const record = raw as Record<string, unknown>;
  const rawNotes = Array.isArray(record.openWhenNotes) ? record.openWhenNotes : [];
  const openWhenNotes = DEFAULT_SPECIAL_CORNER_CONTENT.openWhenNotes.map((def, idx) => {
    const item = rawNotes[idx];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return def;
    }
    const obj = item as Record<string, unknown>;
    return {
      id: def.id,
      title: sanitizeString(obj.title, def.title, 120),
      prompt: sanitizeString(obj.prompt, def.prompt, 120),
      message: sanitizeString(obj.message, def.message, 1200),
    };
  }) as SpecialCornerContent['openWhenNotes'];

  return {
    dailyGreeting: sanitizeString(
      record.dailyGreeting,
      DEFAULT_SPECIAL_CORNER_CONTENT.dailyGreeting,
      360,
    ),
    scratchNote: sanitizeString(
      record.scratchNote,
      DEFAULT_SPECIAL_CORNER_CONTENT.scratchNote,
      400,
    ),
    scratchCouponTag: sanitizeString(
      record.scratchCouponTag,
      DEFAULT_SPECIAL_CORNER_CONTENT.scratchCouponTag,
      64,
    ),
    openWhenNotes,
    easterEggLetter: sanitizeString(
      record.easterEggLetter,
      DEFAULT_SPECIAL_CORNER_CONTENT.easterEggLetter,
      2400,
    ),
    lastHeartbeatAt:
      typeof record.lastHeartbeatAt === 'string' ? record.lastHeartbeatAt.slice(0, 64) : '',
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : undefined,
    updatedBy: typeof record.updatedBy === 'string' ? record.updatedBy : undefined,
  };
}

export function loadLocalSpecialCornerContent(): SpecialCornerContent {
  if (typeof window === 'undefined') return DEFAULT_SPECIAL_CORNER_CONTENT;
  try {
    const raw = window.localStorage.getItem(SPECIAL_CORNER_STORAGE_KEY);
    if (!raw) return DEFAULT_SPECIAL_CORNER_CONTENT;
    return normalizeSpecialCornerContent(JSON.parse(raw));
  } catch {
    return DEFAULT_SPECIAL_CORNER_CONTENT;
  }
}

export function persistLocalSpecialCornerContent(content: SpecialCornerContent): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPECIAL_CORNER_STORAGE_KEY, JSON.stringify(content));
    window.dispatchEvent(new CustomEvent(SPECIAL_CORNER_EVENT));
  } catch {
  }
}

export function subscribeSpecialCornerContent(
  onUpdate: (content: SpecialCornerContent) => void,
): () => void {
  onUpdate(loadLocalSpecialCornerContent());

  const onLocalEvent = () => {
    onUpdate(loadLocalSpecialCornerContent());
  };

  if (typeof window !== 'undefined') {
    window.addEventListener(SPECIAL_CORNER_EVENT, onLocalEvent);
  }

  let unsubFirestore = () => {};
  if (isFirebaseConfigured && db) {
    unsubFirestore = onSnapshot(
      doc(db, 'special_corner', 'main'),
      (snap) => {
        if (!snap.exists()) return;
        const normalized = normalizeSpecialCornerContent(snap.data());
        persistLocalSpecialCornerContent(normalized);
        onUpdate(normalized);
      },
      () => {
      },
    );
  }

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(SPECIAL_CORNER_EVENT, onLocalEvent);
    }
    unsubFirestore();
  };
}

export async function saveSpecialCornerContent(
  content: SpecialCornerContent,
  updatedBy: string,
): Promise<{ syncedToCloud: boolean }> {
  const next: SpecialCornerContent = {
    ...normalizeSpecialCornerContent(content),
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy.trim().toLowerCase(),
  };
  persistLocalSpecialCornerContent(next);

  if (!isFirebaseConfigured || !db) {
    return { syncedToCloud: false };
  }

  try {
    await setDoc(doc(db, 'special_corner', 'main'), next, { merge: true });
    return { syncedToCloud: true };
  } catch {
    return { syncedToCloud: false };
  }
}

export async function sendFreshSpecialHeartbeat(
  current: SpecialCornerContent,
  updatedBy: string,
): Promise<{ syncedToCloud: boolean; content: SpecialCornerContent }> {
  const next: SpecialCornerContent = {
    ...normalizeSpecialCornerContent(current),
    lastHeartbeatAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy.trim().toLowerCase(),
  };
  const result = await saveSpecialCornerContent(next, updatedBy);
  return { syncedToCloud: result.syncedToCloud, content: next };
}
