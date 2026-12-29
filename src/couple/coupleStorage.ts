import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';

export interface CoupleScratchedEntry {
  levelNumber: number;
  tag: string;
  note: string;
  revealedAt: string;
}

export interface CoupleEnvelopeEntry {
  levelNumber: number;
  title: string;
  message: string;
  openedAt: string;
}

export interface CoupleMemoryTrophy {
  id: string;
  levelNumber: number;
  scorePercent: number;
  loveNote: string;
  couponTitle: string;
  couponDescription: string;
  unlockedAt: string;
}

export interface CouplePortalState {
  darkMode: boolean;
  scratchedLevels: Record<number, CoupleScratchedEntry>;
  openedEnvelopes: Record<number, CoupleEnvelopeEntry>;
  memoryTrophies: CoupleMemoryTrophy[];
  updatedAt?: string;
}

const DEFAULT_COUPLE_STATE: CouplePortalState = {
  darkMode: true,
  scratchedLevels: {},
  openedEnvelopes: {},
  memoryTrophies: [],
};

function getStorageKey(uid: string | null | undefined): string {
  return `bharatias_couple_portal_v1_${uid || 'anon'}`;
}

function normalizeCoupleState(raw: unknown): CouplePortalState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_COUPLE_STATE;
  }
  const obj = raw as Record<string, unknown>;

  const scratchedLevels: Record<number, CoupleScratchedEntry> = {};
  if (obj.scratchedLevels && typeof obj.scratchedLevels === 'object' && !Array.isArray(obj.scratchedLevels)) {
    for (const [k, val] of Object.entries(obj.scratchedLevels as Record<string, unknown>)) {
      const lvl = Number(k);
      if (!Number.isFinite(lvl) || !val || typeof val !== 'object') continue;
      const entry = val as Record<string, unknown>;
      if (typeof entry.note === 'string') {
        scratchedLevels[lvl] = {
          levelNumber: lvl,
          tag: typeof entry.tag === 'string' ? entry.tag : 'MINI LOVE NOTE',
          note: entry.note,
          revealedAt: typeof entry.revealedAt === 'string' ? entry.revealedAt : new Date().toISOString(),
        };
      }
    }
  }

  const openedEnvelopes: Record<number, CoupleEnvelopeEntry> = {};
  if (obj.openedEnvelopes && typeof obj.openedEnvelopes === 'object' && !Array.isArray(obj.openedEnvelopes)) {
    for (const [k, val] of Object.entries(obj.openedEnvelopes as Record<string, unknown>)) {
      const lvl = Number(k);
      if (!Number.isFinite(lvl) || !val || typeof val !== 'object') continue;
      const entry = val as Record<string, unknown>;
      if (typeof entry.message === 'string') {
        openedEnvelopes[lvl] = {
          levelNumber: lvl,
          title: typeof entry.title === 'string' ? entry.title : 'Ready for your quiz? I believe in you',
          message: entry.message,
          openedAt: typeof entry.openedAt === 'string' ? entry.openedAt : new Date().toISOString(),
        };
      }
    }
  }

  const memoryTrophies: CoupleMemoryTrophy[] = [];
  if (Array.isArray(obj.memoryTrophies)) {
    for (const item of obj.memoryTrophies) {
      if (!item || typeof item !== 'object') continue;
      const t = item as Record<string, unknown>;
      if (typeof t.id === 'string' && typeof t.levelNumber === 'number') {
        memoryTrophies.push({
          id: t.id,
          levelNumber: t.levelNumber,
          scorePercent: typeof t.scorePercent === 'number' ? t.scorePercent : 65,
          loveNote: typeof t.loveNote === 'string' ? t.loveNote : '',
          couponTitle: typeof t.couponTitle === 'string' ? t.couponTitle : 'Late-night drive',
          couponDescription: typeof t.couponDescription === 'string' ? t.couponDescription : '',
          unlockedAt: typeof t.unlockedAt === 'string' ? t.unlockedAt : new Date().toISOString(),
        });
      }
    }
  }

  return {
    darkMode: typeof obj.darkMode === 'boolean' ? obj.darkMode : true,
    scratchedLevels,
    openedEnvelopes,
    memoryTrophies,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
  };
}

export function loadCouplePortalState(uid: string | null | undefined): CouplePortalState {
  if (typeof window === 'undefined') return DEFAULT_COUPLE_STATE;
  try {
    const raw = window.localStorage.getItem(getStorageKey(uid));
    if (!raw) return DEFAULT_COUPLE_STATE;
    return normalizeCoupleState(JSON.parse(raw));
  } catch {
    return DEFAULT_COUPLE_STATE;
  }
}

export function saveCouplePortalState(
  uid: string | null | undefined,
  state: CouplePortalState,
): void {
  const next: CouplePortalState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(getStorageKey(uid), JSON.stringify(next));
    } catch {
    }
  }

  if (uid && isFirebaseConfigured && db) {
    void setDoc(doc(db, 'couple_state', uid), next, { merge: true }).catch(() => {});
  }
}

export function subscribeCouplePortalCloudState(
  uid: string,
  onRemoteState: (state: CouplePortalState) => void,
): () => void {
  if (!uid || !isFirebaseConfigured || !db) return () => {};
  return onSnapshot(
    doc(db, 'couple_state', uid),
    (snap) => {
      if (!snap.exists()) return;
      const remote = normalizeCoupleState(snap.data());
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(getStorageKey(uid), JSON.stringify(remote));
        } catch {
        }
      }
      onRemoteState(remote);
    },
    () => {
    },
  );
}
