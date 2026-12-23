export type BookmarkKind = 'headline' | 'reading' | 'mcq';

export interface BookmarkItem {
  id: string;
  kind: BookmarkKind;
  title: string;
  subtitle?: string;
  detail?: string;
  levelNumber?: number;
  tag?: string;
  link?: string;
  createdAt: string;
}

const BOOKMARKS_UPDATED_EVENT = 'bharatias:bookmarks-updated';

function getStorageKey(scope: string | null | undefined): string {
  const safeScope = scope?.trim() || 'local';
  return `bharatias_bookmarks_v1_${safeScope}`;
}

export function loadBookmarks(scope: string | null | undefined): BookmarkItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(scope));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BookmarkItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as BookmarkItem).id === 'string' &&
        typeof (item as BookmarkItem).kind === 'string' &&
        typeof (item as BookmarkItem).title === 'string',
    );
  } catch {
    return [];
  }
}

function saveBookmarks(scope: string | null | undefined, items: BookmarkItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(scope), JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(BOOKMARKS_UPDATED_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function isBookmarked(scope: string | null | undefined, id: string): boolean {
  return loadBookmarks(scope).some((b) => b.id === id);
}

export function toggleBookmark(
  scope: string | null | undefined,
  item: Omit<BookmarkItem, 'createdAt'>,
): { saved: boolean; items: BookmarkItem[] } {
  const current = loadBookmarks(scope);
  const exists = current.some((b) => b.id === item.id);
  const next: BookmarkItem[] = exists
    ? current.filter((b) => b.id !== item.id)
    : [{ ...item, createdAt: new Date().toISOString() }, ...current].slice(0, 200);
  saveBookmarks(scope, next);
  return { saved: !exists, items: next };
}

export function removeBookmark(
  scope: string | null | undefined,
  id: string,
): BookmarkItem[] {
  const current = loadBookmarks(scope);
  const next = current.filter((b) => b.id !== id);
  saveBookmarks(scope, next);
  return next;
}

export function countBookmarks(scope: string | null | undefined): number {
  return loadBookmarks(scope).length;
}

export function subscribeBookmarks(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(BOOKMARKS_UPDATED_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(BOOKMARKS_UPDATED_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
