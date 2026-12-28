import { describe, expect, it } from 'vitest';
import { createInitialAppState } from '../domain/sampleData';
import {
  clearAllAppData,
  createExportEnvelope,
  loadAppState,
  saveFullAppState,
  stripSampleData,
  validateAndPreviewImport,
} from '../domain/storage';
import { STORAGE_KEYS } from '../types/models';

describe('versioned local storage and import validation', () => {
  it('stores preferences, quests, completions, timer, and journals under separate keys', () => {
    const state = createInitialAppState('2026-12-21');
    state.preferences.displayName = 'Asha';
    state.reflections = [
      {
        id: 'j1',
        dateKey: '2026-12-21',
        practice: 'gratitude',
        text: 'Enjoyed warm tea.',
        createdAt: '2026-12-21T08:00:00Z',
        updatedAt: '2026-12-21T08:00:00Z',
      },
    ];
    saveFullAppState(state);

    expect(window.localStorage.getItem(STORAGE_KEYS.preferences)).toContain('Asha');
    expect(window.localStorage.getItem(STORAGE_KEYS.quests)).not.toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.completions)).not.toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.timer)).not.toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEYS.reflections)).toContain('Enjoyed warm tea.');
    expect(window.localStorage.getItem(STORAGE_KEYS.preferences)).not.toContain('Enjoyed warm tea.');

    const reloaded = loadAppState();
    expect(reloaded.preferences.displayName).toBe('Asha');
    expect(reloaded.reflections).toHaveLength(1);

    clearAllAppData();
    expect(window.localStorage.getItem(STORAGE_KEYS.preferences)).toBeNull();
  });

  it('validates valid export files and previews counts before importing', () => {
    const state = createInitialAppState('2026-12-21');
    state.preferences.displayName = 'Sam';
    const envelope = createExportEnvelope(state);
    const result = validateAndPreviewImport(JSON.stringify(envelope));
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.displayName).toBe('Sam');
      expect(result.counts.quests).toBe(state.quests.length);
      expect(result.counts.journalEntries).toBe(0);
    }
  });

  it('rejects corrupt JSON, wrong app headers, unsupported versions, and disallowed scoring fields', () => {
    expect(validateAndPreviewImport('{not json').valid).toBe(false);
    expect(validateAndPreviewImport(JSON.stringify({ app: 'other' })).valid).toBe(false);
    expect(
      validateAndPreviewImport(JSON.stringify({ app: 'daily-path', schemaVersion: 99, data: {} }))
        .valid,
    ).toBe(false);

    const poisoned = createExportEnvelope(createInitialAppState('2026-12-21')) as unknown as Record<
      string,
      unknown
    >;
    (poisoned.data as Record<string, unknown>).bodyScore = 82;
    const res = validateAndPreviewImport(JSON.stringify(poisoned));
    expect(res.valid).toBe(false);
  });

  it('clamps tampered daily XP totals above 30 with a warning', () => {
    const state = createInitialAppState('2026-12-21');
    state.completions = [
      { id: 'c1', questId: 'q1', questTitle: 'Q1', category: 'learning', dateKey: '2026-12-21', completedAt: '2026-12-21T08:00:00Z', xpAwarded: 10 },
      { id: 'c2', questId: 'q2', questTitle: 'Q2', category: 'reading', dateKey: '2026-12-21', completedAt: '2026-12-21T09:00:00Z', xpAwarded: 10 },
      { id: 'c3', questId: 'q3', questTitle: 'Q3', category: 'movement', dateKey: '2026-12-21', completedAt: '2026-12-21T10:00:00Z', xpAwarded: 10 },
      { id: 'c4', questId: 'q4', questTitle: 'Q4', category: 'self-care', dateKey: '2026-12-21', completedAt: '2026-12-21T11:00:00Z', xpAwarded: 10 },
    ];
    const result = validateAndPreviewImport(JSON.stringify(createExportEnvelope(state)));
    expect(result.valid).toBe(true);
    if (result.valid) {
      const total = result.state.completions.reduce((sum, e) => sum + e.xpAwarded, 0);
      expect(total).toBe(30);
      expect(result.warnings.length).toBeGreaterThan(0);
    }
  });

  it('removes sample starter items without deleting personal quests or journals', () => {
    const state = createInitialAppState('2026-12-21');
    state.quests.push({
      ...state.quests[0],
      id: 'personal-1',
      title: 'Personal sketch',
      isSample: false,
    });
    const stripped = stripSampleData(state);
    expect(stripped.meta.sampleDataPresent).toBe(false);
    expect(stripped.quests).toHaveLength(1);
    expect(stripped.quests[0].id).toBe('personal-1');
    expect(stripped.hobbies).toHaveLength(0);
  });
});
