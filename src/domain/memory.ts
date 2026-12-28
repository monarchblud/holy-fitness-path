import type { MemoryCategory, MemoryItem, MemoryState } from '../types/models';
import { createId } from './quests';

export const MEMORY_CATEGORY_LABELS: Record<MemoryCategory, string> = {
  goal: 'Goals',
  interest: 'Interests',
  food: 'Food & vegetarian preferences',
  study: 'Study subjects',
  schedule: 'Schedule & timing',
  activity: 'Preferred activities',
  language: 'Language',
  communication: 'Communication style',
  spiritual: 'Spiritual preferences',
  decision: 'Prior decisions',
  challenge: 'Shared challenges',
  other: 'Other',
};

const SENSITIVE_PATTERNS = [
  /\b(depress|anxiety|panic|adhd|autis|ptsd|bipolar|mental health|therapist|diagnos|medication|pill|symptom|pain|illness|disease|eating disorder|self[- ]?harm|trauma|abuse|suicid)\b/i,
  /\b(my address|street address|phone number|ssn|password|passport|credit card|bank account)\b/i,
  /\b(years old|i am \d{1,2}|my age is|weigh \d+|my weight|height is)\b/i,
];

export function isPotentiallySensitiveMemory(content: string, category?: MemoryCategory): boolean {
  if (category === 'challenge' || category === 'spiritual') return true;
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(content));
}

export function createDefaultMemoryState(): MemoryState {
  return {
    enabled: true,
    items: [],
  };
}

export function addMemoryItem(
  state: MemoryState,
  input: {
    category: MemoryCategory;
    content: string;
    source?: MemoryItem['source'];
    sensitiveOverride?: boolean;
  },
  nowIso = new Date().toISOString(),
): { state: MemoryState; item: MemoryItem | null } {
  const clean = input.content.trim().slice(0, 400);
  if (!clean) return { state, item: null };

  const duplicate = state.items.find(
    (item) => item.content.toLowerCase() === clean.toLowerCase() && item.category === input.category,
  );
  if (duplicate) return { state, item: duplicate };

  const item: MemoryItem = {
    id: createId('mem'),
    category: input.category,
    content: clean,
    sensitive: input.sensitiveOverride ?? isPotentiallySensitiveMemory(clean, input.category),
    source: input.source ?? 'manual',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    item,
    state: {
      ...state,
      items: [item, ...state.items],
    },
  };
}

export function updateMemoryItem(
  state: MemoryState,
  id: string,
  patch: Partial<Pick<MemoryItem, 'category' | 'content' | 'sensitive'>>,
  nowIso = new Date().toISOString(),
): MemoryState {
  return {
    ...state,
    items: state.items.map((item) =>
      item.id === id
        ? {
            ...item,
            ...patch,
            content: patch.content !== undefined ? patch.content.trim().slice(0, 400) : item.content,
            updatedAt: nowIso,
          }
        : item,
    ),
  };
}

export function deleteMemoryItem(state: MemoryState, id: string): MemoryState {
  return {
    ...state,
    items: state.items.filter((item) => item.id !== id),
  };
}

/**
 * Retrieves only the smallest relevant subset of explicitly saved user memories
 * matching the current query (or category hints) — never claims unshared facts.
 */
export function retrieveRelevantMemories(
  memoryState: MemoryState,
  query: string,
  maxItems = 5,
): MemoryItem[] {
  if (!memoryState.enabled || memoryState.items.length === 0) return [];
  const lowered = query.toLowerCase();
  const tokens = lowered
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const categoryHints: Array<{ pattern: RegExp; category: MemoryCategory }> = [
    { pattern: /\b(goals?|aims?|plans?|targets?|want to)\b/i, category: 'goal' },
    { pattern: /\b(hobb(y|ies)|interests?|manhwa|music|like|enjoy)\b/i, category: 'interest' },
    { pattern: /\b(foods?|eat|meals?|eggs?|dairy|allerg|vegan|vegetarian)\b/i, category: 'food' },
    { pattern: /\b(study|studying|subjects?|exams?|class|math|science|read|reading)\b/i, category: 'study' },
    { pattern: /\b(schedules?|time|morning|afternoon|evening|busy)\b/i, category: 'schedule' },
    { pattern: /\b(spiritual|prayer|faith|meditat|values|meaning|purpose)\b/i, category: 'spiritual' },
    { pattern: /\b(struggles?|hard|difficult|challenges?|stuck)\b/i, category: 'challenge' },
    { pattern: /\b(decide|decisions?|earlier|said|remember|told you)\b/i, category: 'decision' },
    { pattern: /\b(language|tone|style|brief|calm)\b/i, category: 'communication' },
  ];

  const scored = memoryState.items
    .map((item) => {
      let score = 0;
      const itemLower = item.content.toLowerCase();
      for (const tok of tokens) {
        if (itemLower.includes(tok)) score += 3;
      }
      if (categoryHints.some((h) => h.pattern.test(lowered) && h.category === item.category)) {
        score += 4;
      }
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.item.updatedAt.localeCompare(a.item.updatedAt));

  return scored.slice(0, maxItems).map((entry) => entry.item);
}

export function findMatchingMemories(memoryState: MemoryState, query: string): MemoryItem[] {
  const clean = query
    .toLowerCase()
    .replace(/\b(forget|delete|remove|drop|erase|that|detail|memory|about|my|please|can you)\b/gi, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();
  const tokens = clean.split(/\s+/).filter((t) => t.length >= 3);
  if (tokens.length === 0) return [];
  return memoryState.items.filter((item) => {
    const hay = `${item.content} ${MEMORY_CATEGORY_LABELS[item.category]}`.toLowerCase();
    return tokens.some((tok) => hay.includes(tok));
  });
}
