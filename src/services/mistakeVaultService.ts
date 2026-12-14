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

function safeStorageRead(): MistakeVaultEntry[] {
  try {
    const raw = localStorage.getItem(MISTAKE_VAULT_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as MistakeVaultEntry[]) : [];
  } catch {
    return [];
  }
}

function persist(entries: MistakeVaultEntry[]): void {
  try {
    localStorage.setItem(MISTAKE_VAULT_STORAGE_KEY, JSON.stringify(entries));
    window.dispatchEvent(new Event(VAULT_UPDATED_EVENT));
  } catch {
    // Keep the exam flow usable when browser storage is unavailable or full.
  }
}

export function getMistakeVaultEntries(): MistakeVaultEntry[] {
  return safeStorageRead();
}

export function recordIncorrectMcq(input: {
  levelNumber: number;
  gsPaper: string;
  topic: string;
  questionStem: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number;
  explanation: string;
}): MistakeVaultEntry {
  const entries = safeStorageRead();
  const key = `${input.levelNumber}|${input.questionStem.trim().toLowerCase()}`;
  const existing = entries.find(
    (entry) => entry.source === 'prelims' && `${entry.levelNumber}|${entry.questionStem.trim().toLowerCase()}` === key,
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
    persist(entries);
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
  persist([...entries, created]);
  return created;
}

export function recordMainsFeedbackMistakes(input: {
  levelNumber: number;
  gsPaper: string;
  topic: string;
  missingPoints: string[];
}): void {
  const entries = safeStorageRead();
  const now = new Date().toISOString();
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
    } else {
      entries.push({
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
      });
    }
  }
  if (input.missingPoints.length > 0) persist(entries);
}

export function markMistakeMastered(id: string): void {
  const entries = safeStorageRead();
  const entry = entries.find((item) => item.id === id);
  if (!entry || entry.mastered) return;
  entry.mastered = true;
  entry.nextReviewAt = '';
  persist(entries);
}

export function recordRedemptionFailure(id: string): void {
  const entries = safeStorageRead();
  const entry = entries.find((item) => item.id === id);
  if (!entry || entry.mastered) return;
  entry.missedCount += 1;
  entry.reviewIntervalDays = Math.min(14, 2 ** Math.max(0, entry.missedCount - 2));
  entry.lastMissedAt = new Date().toISOString();
  entry.nextReviewAt = new Date(Date.now() + entry.reviewIntervalDays * 86_400_000).toISOString();
  persist(entries);
}

export function subscribeToMistakeVault(onUpdate: () => void): () => void {
  window.addEventListener(VAULT_UPDATED_EVENT, onUpdate);
  window.addEventListener('storage', onUpdate);
  return () => {
    window.removeEventListener(VAULT_UPDATED_EVENT, onUpdate);
    window.removeEventListener('storage', onUpdate);
  };
}

export function createRedemptionDrill(limit = 15): MistakeVaultEntry[] {
  const unresolved = safeStorageRead()
    .filter(
      (entry) =>
        entry.source === 'prelims' &&
        !entry.mastered &&
        entry.options.length > 1 &&
        (!entry.nextReviewAt || Date.parse(entry.nextReviewAt) <= Date.now()),
    )
    .sort((first, second) => second.missedCount - first.missedCount || first.lastMissedAt.localeCompare(second.lastMissedAt));
  if (unresolved.length === 0) return [];
  return Array.from({ length: limit }, (_, index) => unresolved[index % unresolved.length]);
}