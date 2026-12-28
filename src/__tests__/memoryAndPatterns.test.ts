import { describe, expect, it } from 'vitest';
import {
  addMemoryItem,
  createDefaultMemoryState,
  deleteMemoryItem,
  isPotentiallySensitiveMemory,
  retrieveRelevantMemories,
  updateMemoryItem,
} from '../domain/memory';
import { analyzePatterns } from '../domain/patterns';
import { createQuest } from '../domain/quests';
import { createInitialAppState } from '../domain/sampleData';
import { createExportEnvelope, loadAppState, validateAndPreviewImport } from '../domain/storage';
import { STORAGE_KEYS, type CompletionEvent } from '../types/models';

describe('durable user-controlled memory, patterns, and v1->v2 migration', () => {
  it('supports adding, editing, deleting, disabling, and retrieving only relevant memories', () => {
    let mem = createDefaultMemoryState();
    mem = addMemoryItem(mem, { category: 'goal', content: 'Review math gently before exams' }).state;
    mem = addMemoryItem(mem, { category: 'food', content: 'No eggs and no peanuts' }).state;
    mem = addMemoryItem(mem, { category: 'interest', content: 'Loves fantasy manhwa and sketching' }).state;
    expect(mem.items).toHaveLength(3);

    const goalHits = retrieveRelevantMemories(mem, 'What are my study goals?', 2);
    expect(goalHits.some((m) => m.category === 'goal')).toBe(true);
    expect(goalHits.some((m) => m.category === 'interest')).toBe(false);

    // Disabling memory returns nothing
    expect(retrieveRelevantMemories({ ...mem, enabled: false }, 'goals')).toEqual([]);

    const edited = updateMemoryItem(mem, mem.items[0].id, { content: 'Updated memory note' });
    expect(edited.items[0].content).toBe('Updated memory note');

    const deleted = deleteMemoryItem(edited, mem.items[0].id);
    expect(deleted.items).toHaveLength(2);
  });

  it('flags sensitive personal details so the UI asks before saving', () => {
    expect(isPotentiallySensitiveMemory('I struggle with anxiety before class', 'other')).toBe(true);
    expect(isPotentiallySensitiveMemory('Prefer secular quiet pauses', 'spiritual')).toBe(true);
    expect(isPotentiallySensitiveMemory('I like studying mathematics', 'study')).toBe(false);
  });

  it('avoids thin conclusions in patterns and cites real dates when data is sufficient', () => {
    const q = createQuest({
      title: 'Review one concept',
      category: 'learning',
      description: '',
      difficulty: 'gentle',
      recurrence: 'daily',
      scheduledDate: '2026-12-10',
    });

    // Only 1 record -> no pattern claimed!
    const singleEvent: CompletionEvent[] = [
      {
        id: 'c1',
        questId: q.id,
        questTitle: q.title,
        category: 'learning',
        dateKey: '2026-12-20',
        completedAt: '2026-12-20T14:30:00',
        xpAwarded: 10,
      },
    ];
    expect(analyzePatterns([q], singleEvent, '2026-12-21')).toHaveLength(0);

    // 3 afternoon completions -> time affinity pattern with real evidence dates
    const threeEvents: CompletionEvent[] = [
      { id: 'c1', questId: q.id, questTitle: q.title, category: 'learning', dateKey: '2026-12-18', completedAt: '2026-12-18T14:15:00', xpAwarded: 10 },
      { id: 'c2', questId: q.id, questTitle: q.title, category: 'learning', dateKey: '2026-12-19', completedAt: '2026-12-19T15:00:00', xpAwarded: 10 },
      { id: 'c3', questId: q.id, questTitle: q.title, category: 'learning', dateKey: '2026-12-20', completedAt: '2026-12-20T16:10:00', xpAwarded: 10 },
    ];
    const found = analyzePatterns([q], threeEvents, '2026-12-21');
    const affinity = found.find((p) => p.kind === 'time-affinity');
    expect(affinity).toBeDefined();
    expect(affinity?.evidenceDates).toEqual(['2026-12-18', '2026-12-19', '2026-12-20']);
  });

  it('migrates schema v1 localStorage data to v2 without losing saved quests or journals', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.meta,
      JSON.stringify({ schemaVersion: 1, onboardingCompleted: true, onboardingSkipped: false, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', sampleDataPresent: false }),
    );
    window.localStorage.setItem(
      STORAGE_KEYS.preferences,
      JSON.stringify({ displayName: 'Asha', theme: 'sage', dairyPreference: 'plant-based' }),
    );
    window.localStorage.setItem(
      STORAGE_KEYS.reflections,
      JSON.stringify([{ id: 'j1', dateKey: '2026-12-15', practice: 'gratitude', text: 'Warm dal.', createdAt: '2026-12-15T10:00:00Z', updatedAt: '2026-12-15T10:00:00Z' }]),
    );

    const loaded = loadAppState();
    expect(loaded.meta.schemaVersion).toBe(4);
    expect(loaded.preferences.displayName).toBe('Asha');
    expect(loaded.preferences.theme).toBe('sage');
    expect(loaded.preferences.dairyPreference).toBe('plant-based');
    expect(loaded.reflections).toHaveLength(1);
    expect(loaded.memories.items).toEqual([]);
    expect(loaded.aiSettings.providerMode).toBe('local');
    expect(loaded.aiSettings.shareJournalsConsent).toBe(false);
  });

  it('rejects API keys inside imported backups and resets remote consent flags', () => {
    const state = createInitialAppState('2026-12-21');
    state.aiSettings.remoteConsentGiven = true;
    state.aiSettings.shareJournalsConsent = true;
    const validImport = validateAndPreviewImport(JSON.stringify(createExportEnvelope(state)));
    expect(validImport.valid).toBe(true);
    if (validImport.valid) {
      expect(validImport.state.aiSettings.remoteConsentGiven).toBe(false);
      expect(validImport.state.aiSettings.shareJournalsConsent).toBe(false);
    }

    const withKey = createExportEnvelope(state) as unknown as Record<string, unknown>;
    (withKey.data as Record<string, unknown>).geminiApiKey = 'secret';
    expect(validateAndPreviewImport(JSON.stringify(withKey)).valid).toBe(false);
  });
});
