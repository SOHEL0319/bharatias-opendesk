export const MISTAKE_VAULT_STORAGE_KEY = 'bharatias_mistake_vault_v1';
const VAULT_UPDATED_EVENT = 'bharatias:mistake-vault-updated';

export interface MistakeVaultEntry {
  id: string;
  source: 'prelims' | 'mains';
  levelNumber: number;
  gsPaper: string;
  topic: string;
  questionStem: string;
  options: string[];
  correctIndex: number | null;
  selectedIndex: number | null;
  explanation: string;
  missedCount: number;
  mastered: boolean;
  lastMissedAt: string;
  reviewIntervalDays: number;
  nextReviewAt: string;
}

let activeMistakeVaultUid: string | null = null;
let cloudSyncHandler: ((entry: MistakeVaultEntry, uid: string) => void) | null = null;

export function getScopedMistakeVaultKey(uid?: string | null): string {
  const cleanUid = typeof uid === 'string' ? uid.trim() : '';
  return cleanUid ? `${MISTAKE_VAULT_STORAGE_KEY}_${cleanUid}` : `${MISTAKE_VAULT_STORAGE_KEY}_local`;
}

export function getActiveMistakeVaultUid(): string | null {
  return activeMistakeVaultUid;
}

function resolveVaultUid(explicitUid?: string | null): string | null {
  if (explicitUid !== undefined) {
    const clean = typeof explicitUid === 'string' ? explicitUid.trim() : '';
    return clean || null;
  }
  return activeMistakeVaultUid;
}

function normalizeEntryArray(rawValue: unknown): MistakeVaultEntry[] {
  if (!Array.isArray(rawValue)) return [];
  return rawValue.filter(
    (item): item is MistakeVaultEntry =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as MistakeVaultEntry).id === 'string' &&
      ((item as MistakeVaultEntry).source === 'prelims' ||
        (item as MistakeVaultEntry).source === 'mains') &&
      typeof (item as MistakeVaultEntry).levelNumber === 'number' &&
      typeof (item as MistakeVaultEntry).questionStem === 'string',
  );
}

function entryDedupeSignature(entry: MistakeVaultEntry): string {
  return `${entry.source}|${entry.levelNumber}|${entry.questionStem.trim().toLowerCase()}`;
}

export function dedupeAndMergeMistakeEntries(
  base: MistakeVaultEntry[],
  incoming: MistakeVaultEntry[],
): MistakeVaultEntry[] {
  const bySignature = new Map<string, MistakeVaultEntry>();

  const absorb = (entry: MistakeVaultEntry) => {
    const sig = entryDedupeSignature(entry);
    const prev = bySignature.get(sig);
    if (!prev) {
      bySignature.set(sig, { ...entry });
      return;
    }
    const prevTs = Date.parse(prev.lastMissedAt || '') || 0;
    const nextTs = Date.parse(entry.lastMissedAt || '') || 0;
    const newer = nextTs >= prevTs ? entry : prev;
    bySignature.set(sig, {
      ...newer,
      id: prev.id || entry.id,
      missedCount: Math.max(prev.missedCount, entry.missedCount),
      mastered: Boolean(prev.mastered || entry.mastered),
      nextReviewAt:
        prev.mastered || entry.mastered ? '' : newer.nextReviewAt || prev.nextReviewAt,
    });
  };

  for (const item of base) absorb(item);
  for (const item of incoming) absorb(item);

  return Array.from(bySignature.values()).slice(0, 2000);
}

function safeStorageRead(uid?: string | null): MistakeVaultEntry[] {
  const resolvedUid = resolveVaultUid(uid);
  const scopedKey = getScopedMistakeVaultKey(resolvedUid);
  try {
    const raw = localStorage.getItem(scopedKey);
    if (raw !== null) {
      return normalizeEntryArray(JSON.parse(raw));
    }
    // Pre-migration fallback when signed out
    if (!resolvedUid) {
      const legacyRaw = localStorage.getItem(MISTAKE_VAULT_STORAGE_KEY);
      return legacyRaw ? normalizeEntryArray(JSON.parse(legacyRaw)) : [];
    }
    return [];
  } catch {
    return [];
  }
}

function persist(entries: MistakeVaultEntry[], uid?: string | null): void {
  const resolvedUid = resolveVaultUid(uid);
  const scopedKey = getScopedMistakeVaultKey(resolvedUid);
  try {
    localStorage.setItem(scopedKey, JSON.stringify(entries.slice(0, 2000)));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(VAULT_UPDATED_EVENT));
    }
  } catch {
    // Keep the exam flow usable when browser storage is unavailable or full.
  }
}

function emitCloudSync(entry: MistakeVaultEntry, uid?: string | null): void {
  const resolvedUid = resolveVaultUid(uid);
  if (resolvedUid && cloudSyncHandler) {
    try {
      cloudSyncHandler(entry, resolvedUid);
    } catch {
      // Offline / transient cloud failures remain safely persisted locally
    }
  }
}

export function migrateLegacyMistakeVaultIfNeeded(uid?: string | null): MistakeVaultEntry[] {
  const resolvedUid = resolveVaultUid(uid);
  const scopedKey = getScopedMistakeVaultKey(resolvedUid);
  try {
    const scopedRaw = localStorage.getItem(scopedKey);
    const currentScoped = scopedRaw ? normalizeEntryArray(JSON.parse(scopedRaw)) : [];
    const legacyRaw = localStorage.getItem(MISTAKE_VAULT_STORAGE_KEY);
    if (!legacyRaw) return currentScoped;

    const legacyEntries = normalizeEntryArray(JSON.parse(legacyRaw));
    if (legacyEntries.length === 0) {
      if (resolvedUid) localStorage.removeItem(MISTAKE_VAULT_STORAGE_KEY);
      return currentScoped;
    }

    const merged = dedupeAndMergeMistakeEntries(currentScoped, legacyEntries);
    localStorage.setItem(scopedKey, JSON.stringify(merged));
    // Clear legacy unscoped key once migrated to an authenticated UID to avoid shared-device bleed
    if (resolvedUid) {
      localStorage.removeItem(MISTAKE_VAULT_STORAGE_KEY);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(VAULT_UPDATED_EVENT));
    }
    return merged;
  } catch {
    return safeStorageRead(resolvedUid);
  }
}

export function setActiveMistakeVaultUid(uid: string | null): void {
  const clean = typeof uid === 'string' && uid.trim() ? uid.trim() : null;
  activeMistakeVaultUid = clean;
  if (clean) {
    migrateLegacyMistakeVaultIfNeeded(clean);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(VAULT_UPDATED_EVENT));
  }
}

export function setMistakeVaultCloudSyncHandler(
  handler: ((entry: MistakeVaultEntry, uid: string) => void) | null,
): void {
  cloudSyncHandler = handler;
}

export function mergeMistakeVaultEntries(
  incomingEntries: MistakeVaultEntry[],
  uid?: string | null,
): MistakeVaultEntry[] {
  const resolvedUid = resolveVaultUid(uid);
  const current = safeStorageRead(resolvedUid);
  const merged = dedupeAndMergeMistakeEntries(current, normalizeEntryArray(incomingEntries));
  persist(merged, resolvedUid);
  return merged;
}

export function replaceMistakeVaultEntries(
  entries: MistakeVaultEntry[],
  uid?: string | null,
): MistakeVaultEntry[] {
  const resolvedUid = resolveVaultUid(uid);
  const sanitized = normalizeEntryArray(entries).slice(0, 2000);
  persist(sanitized, resolvedUid);
  return sanitized;
}

export function getMistakeVaultEntries(uid?: string | null): MistakeVaultEntry[] {
  return safeStorageRead(uid);
}

export function recordIncorrectMcq(
  input: {
    levelNumber: number;
    gsPaper: string;
    topic: string;
    questionStem: string;
    options: string[];
    correctIndex: number;
    selectedIndex: number;
    explanation: string;
  },
  uid?: string | null,
): MistakeVaultEntry {
  const resolvedUid = resolveVaultUid(uid);
  const entries = safeStorageRead(resolvedUid);
  const key = `${input.levelNumber}|${input.questionStem.trim().toLowerCase()}`;
  const existing = entries.find(
    (entry) =>
      entry.source === 'prelims' &&
      `${entry.levelNumber}|${entry.questionStem.trim().toLowerCase()}` === key,
  );
  const now = new Date().toISOString();
  if (existing) {
    existing.missedCount += 1;
    existing.mastered = false;
    existing.selectedIndex = input.selectedIndex;
    existing.explanation = input.explanation;
    existing.lastMissedAt = now;
    existing.reviewIntervalDays = 0;
    existing.nextReviewAt = now;
    persist(entries, resolvedUid);
    emitCloudSync(existing, resolvedUid);
    return existing;
  }

  const created: MistakeVaultEntry = {
    id: `prelims-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    source: 'prelims',
    ...input,
    missedCount: 1,
    mastered: false,
    lastMissedAt: now,
    reviewIntervalDays: 0,
    nextReviewAt: now,
  };
  persist([...entries, created], resolvedUid);
  emitCloudSync(created, resolvedUid);
  return created;
}

export function recordMainsFeedbackMistakes(
  input: {
    levelNumber: number;
    gsPaper: string;
    topic: string;
    missingPoints: string[];
  },
  uid?: string | null,
): void {
  const resolvedUid = resolveVaultUid(uid);
  const entries = safeStorageRead(resolvedUid);
  const now = new Date().toISOString();
  const touched: MistakeVaultEntry[] = [];

  for (const point of input.missingPoints.map((value) => value.trim()).filter(Boolean)) {
    const existing = entries.find(
      (entry) =>
        entry.source === 'mains' &&
        entry.levelNumber === input.levelNumber &&
        entry.questionStem.toLowerCase() === point.toLowerCase(),
    );
    if (existing) {
      existing.missedCount += 1;
      existing.mastered = false;
      existing.lastMissedAt = now;
      existing.reviewIntervalDays = 0;
      existing.nextReviewAt = now;
      touched.push(existing);
    } else {
      const created: MistakeVaultEntry = {
        id: `mains-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        source: 'mains',
        levelNumber: input.levelNumber,
        gsPaper: input.gsPaper,
        topic: input.topic,
        questionStem: point,
        options: [],
        correctIndex: null,
        selectedIndex: null,
        explanation: `Mains examiner flagged this missing keyword, constitutional Article, or factual anchor: ${point}`,
        missedCount: 1,
        mastered: false,
        lastMissedAt: now,
        reviewIntervalDays: 0,
        nextReviewAt: now,
      };
      entries.push(created);
      touched.push(created);
    }
  }
  if (input.missingPoints.length > 0) {
    persist(entries, resolvedUid);
    for (const item of touched) emitCloudSync(item, resolvedUid);
  }
}

export function markMistakeMastered(id: string, uid?: string | null): void {
  const resolvedUid = resolveVaultUid(uid);
  const entries = safeStorageRead(resolvedUid);
  const entry = entries.find((item) => item.id === id);
  if (!entry || entry.mastered) return;
  entry.mastered = true;
  entry.nextReviewAt = '';
  persist(entries, resolvedUid);
  emitCloudSync(entry, resolvedUid);
}

export function recordRedemptionFailure(id: string, uid?: string | null): void {
  const resolvedUid = resolveVaultUid(uid);
  const entries = safeStorageRead(resolvedUid);
  const entry = entries.find((item) => item.id === id);
  if (!entry || entry.mastered) return;
  entry.missedCount += 1;
  entry.reviewIntervalDays = Math.min(14, 2 ** Math.max(0, entry.missedCount - 2));
  entry.lastMissedAt = new Date().toISOString();
  entry.nextReviewAt = new Date(Date.now() + entry.reviewIntervalDays * 86_400_000).toISOString();
  persist(entries, resolvedUid);
  emitCloudSync(entry, resolvedUid);
}

export function subscribeToMistakeVault(onUpdate: () => void): () => void {
  window.addEventListener(VAULT_UPDATED_EVENT, onUpdate);
  window.addEventListener('storage', onUpdate);
  return () => {
    window.removeEventListener(VAULT_UPDATED_EVENT, onUpdate);
    window.removeEventListener('storage', onUpdate);
  };
}

export function createRedemptionDrill(limit = 15, uid?: string | null): MistakeVaultEntry[] {
  const unresolved = safeStorageRead(uid)
    .filter(
      (entry) =>
        entry.source === 'prelims' &&
        !entry.mastered &&
        entry.options.length > 1 &&
        (!entry.nextReviewAt || Date.parse(entry.nextReviewAt) <= Date.now()),
    )
    .sort(
      (first, second) =>
        second.missedCount - first.missedCount ||
        first.lastMissedAt.localeCompare(second.lastMissedAt),
    );
  if (unresolved.length === 0) return [];
  return Array.from({ length: limit }, (_, index) => unresolved[index % unresolved.length]);
}
