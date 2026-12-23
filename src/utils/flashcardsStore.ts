import { getMistakeVaultEntries } from '../services/mistakeVaultService';
import { RotationSubjectUnit } from '../types/curriculum';
import { getCachedAcademyEnrichment } from './academyEnrichmentLoader';
import { buildDeepUpscNotes } from './deepUpscNotes';

export type FlashcardSource = 'mistake_vault' | 'short_notes';
export type FlashcardRating = 'again' | 'good' | 'easy';

export interface ActiveRecallFlashcard {
  id: string;
  source: FlashcardSource;
  badge: string;
  front: string;
  backTitle: string;
  backDetail: string;
  memoryHook?: string;
}

export interface FlashcardProgressRecord {
  cardId: string;
  repetitions: number;
  intervalDays: number;
  nextDueAt: number; // epoch ms
  lastRating: FlashcardRating;
  updatedAt: number;
}

function getStorageKey(scope: string | null | undefined): string {
  const clean = scope?.trim() || 'local';
  return `bharatias_flashcards_v1_${clean}`;
}

export function loadFlashcardProgressMap(
  scope: string | null | undefined,
): Record<string, FlashcardProgressRecord> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(getStorageKey(scope));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, FlashcardProgressRecord>)
      : {};
  } catch {
    return {};
  }
}

export function rateFlashcard(
  scope: string | null | undefined,
  cardId: string,
  rating: FlashcardRating,
): Record<string, FlashcardProgressRecord> {
  const map = loadFlashcardProgressMap(scope);
  const existing = map[cardId];
  const now = Date.now();
  const prevReps = existing?.repetitions ?? 0;

  let nextDueAt = now;
  let intervalDays = 0;
  let repetitions = prevReps;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
    nextDueAt = now + 10 * 60_000; // 10 minutes
  } else if (rating === 'good') {
    repetitions = prevReps + 1;
    intervalDays = prevReps >= 1 ? 3 : 1; // 1-3 days SM-2-lite progression
    nextDueAt = now + intervalDays * 86_400_000;
  } else {
    repetitions = prevReps + 2;
    intervalDays = 7; // 7 days
    nextDueAt = now + 7 * 86_400_000;
  }

  const nextMap: Record<string, FlashcardProgressRecord> = {
    ...map,
    [cardId]: {
      cardId,
      repetitions,
      intervalDays,
      nextDueAt,
      lastRating: rating,
      updatedAt: now,
    },
  };

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(getStorageKey(scope), JSON.stringify(nextMap));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bharatias-flashcards-updated'));
      }
    } catch {
      // ignore quota errors
    }
  }
  return nextMap;
}

export function buildFlashcardDeck(
  levelNumber: number,
  units: RotationSubjectUnit[],
  uid: string | null | undefined,
): ActiveRecallFlashcard[] {
  const deck: ActiveRecallFlashcard[] = [];
  const seenIds = new Set<string>();

  // 1. Mistake Vault cards (unresolved items prioritized)
  const mistakes = getMistakeVaultEntries(uid)
    .filter((entry) => !entry.mastered)
    .slice(0, 15);

  for (const m of mistakes) {
    const id = `mv_${m.id}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const correctAnswer =
      typeof m.correctIndex === 'number' && m.correctIndex >= 0 && m.options[m.correctIndex]
        ? m.options[m.correctIndex]
        : m.topic;

    deck.push({
      id,
      source: 'mistake_vault',
      badge: `Mistake Vault · Lv ${m.levelNumber} · ${m.gsPaper}`,
      front: m.questionStem,
      backTitle: `Correct Answer: ${correctAnswer}`,
      backDetail: m.explanation,
      memoryHook: `Concept Lock: ${m.topic}`,
    });
  }

  // 2. Current Level Short Notes cards (Key Facts, Terms, Hooks & Takeaways)
  for (const unit of units) {
    const pack = buildDeepUpscNotes(unit, getCachedAcademyEnrichment(unit.unitId));
    const sn = pack.academyThreeTiers.shortNotes;

    const hookId = `sn_${levelNumber}_${unit.unitId}_hook`;
    if (!seenIds.has(hookId)) {
      seenIds.add(hookId);
      deck.push({
        id: hookId,
        source: 'short_notes',
        badge: `Short Notes · ${unit.subject} (${unit.gsPaper})`,
        front: `Recall the key distinctions & memory anchor for: "${unit.topicFocus}"`,
        backTitle: sn.keyTakeaways[0] ?? unit.shortNotes.plainEnglishSummary,
        backDetail: sn.keyTakeaways.slice(1, 4).join(' • '),
        memoryHook: sn.memoryHook,
      });
    }

    unit.shortNotes.keyTermsGlossary.slice(0, 2).forEach((g, idx) => {
      const termId = `sn_${levelNumber}_${unit.unitId}_term_${idx}`;
      if (seenIds.has(termId)) return;
      seenIds.add(termId);
      deck.push({
        id: termId,
        source: 'short_notes',
        badge: `Key Term · ${unit.subject}`,
        front: `Define & distinguish: "${g.term}" (UPSC Trap Check)`,
        backTitle: g.meaning,
        backDetail: `Trap Check: ${unit.shortNotes.prelimsTrapNote}`,
        memoryHook: sn.mustRememberFacts[idx] ?? sn.memoryHook,
      });
    });

    sn.mustRememberFacts.slice(0, 2).forEach((fact, idx) => {
      const factId = `sn_${levelNumber}_${unit.unitId}_fact_${idx}`;
      if (seenIds.has(factId)) return;
      seenIds.add(factId);
      deck.push({
        id: factId,
        source: 'short_notes',
        badge: `Must-Remember Fact · Lv ${levelNumber}`,
        front: `High-Yield Recall (${unit.subject} — ${unit.gsPaper}): ${fact.split(':')[0] || unit.topicFocus}`,
        backTitle: fact,
        backDetail: `Reference: ${unit.freeBookChapter} (${unit.pageRange})`,
        memoryHook: sn.memoryHook,
      });
    });
  }

  return deck;
}

export function isFlashcardDue(
  cardId: string,
  progressMap: Record<string, FlashcardProgressRecord>,
  now = Date.now(),
): boolean {
  const rec = progressMap[cardId];
  if (!rec) return true;
  return rec.nextDueAt <= now;
}

export function countDueFlashcards(
  levelNumber: number,
  units: RotationSubjectUnit[],
  uid: string | null | undefined,
  scope: string | null | undefined,
): number {
  const deck = buildFlashcardDeck(levelNumber, units, uid);
  const map = loadFlashcardProgressMap(scope);
  const now = Date.now();
  return deck.filter((c) => isFlashcardDue(c.id, map, now)).length;
}
