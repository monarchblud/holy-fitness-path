import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import {
  createLocalProfile,
  DEFAULT_PROFILE_ID,
  deleteLocalProfile,
  setActiveProfile,
} from '../domain/profiles';
import { createInitialAppState } from '../domain/sampleData';
import {
  createExportEnvelope,
  loadAppState,
  saveFullAppState,
  validateAndPreviewImport,
} from '../domain/storage';
import { respondToVoiceOrTextPrompt } from '../domain/voiceCommands';
import { buildMinimalAiContext } from '../services/aiPromptBuilder';
import { STORAGE_KEYS } from '../types/models';

describe('Individual profiles, release hygiene, upgrade persistence, and Rose commands', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts a fresh user cleanly without personal data, private journals, or conversations', () => {
    const fresh = loadAppState();
    expect(fresh.preferences.displayName).toBe('');
    expect(fresh.meta.onboardingCompleted).toBe(false);
    expect(fresh.completions).toEqual([]);
    expect(fresh.skin).toEqual([]);
    expect(fresh.reflections).toEqual([]);
    expect(fresh.conversation).toEqual([]);
    expect(fresh.memories.items).toEqual([]);
    expect(fresh.movement.logs).toEqual([]);
  });

  it('keeps two independent test users completely isolated and survives reload/removal', () => {
    // Existing legacy user saved directly on legacy keys
    const legacyState = createInitialAppState('2026-12-28');
    legacyState.preferences.displayName = 'Legacy User';
    legacyState.meta.onboardingCompleted = true;
    legacyState.reflections = [
      {
        id: 'j-legacy',
        dateKey: '2026-12-28',
        practice: 'journal',
        text: 'Legacy private note',
        createdAt: '2026-12-28T00:00:00.000Z',
        updatedAt: '2026-12-28T00:00:00.000Z',
      },
    ];
    saveFullAppState(legacyState, DEFAULT_PROFILE_ID);

    // Create User A
    const { profile: alice } = createLocalProfile('Alice');
    const aliceState = createInitialAppState('2026-12-28');
    aliceState.preferences.displayName = 'Alice';
    aliceState.preferences.theme = 'murim-sanctuary';
    aliceState.completions = [
      {
        id: 'c-alice',
        questId: 'q1',
        questTitle: 'Alice Quest',
        category: 'learning',
        dateKey: '2026-12-28',
        completedAt: '2026-12-28T08:00:00.000Z',
        xpAwarded: 10,
      },
    ];
    saveFullAppState(aliceState, alice.id);

    // Create User B
    const { profile: bob } = createLocalProfile('Bob');
    const bobState = createInitialAppState('2026-12-28');
    bobState.preferences.displayName = 'Bob';
    bobState.preferences.theme = 'celestial-library';
    bobState.skin = [
      {
        id: 's-bob',
        dateKey: '2026-12-28',
        tags: ['dryness'],
        note: 'Bob skin note',
        updatedAt: '2026-12-28T08:00:00.000Z',
      },
    ];
    saveFullAppState(bobState, bob.id);

    // Reload each independently
    expect(loadAppState(DEFAULT_PROFILE_ID).preferences.displayName).toBe('Legacy User');
    expect(loadAppState(DEFAULT_PROFILE_ID).reflections[0].text).toBe('Legacy private note');
    expect(loadAppState(DEFAULT_PROFILE_ID).skin).toEqual([]);

    expect(loadAppState(alice.id).preferences.displayName).toBe('Alice');
    expect(loadAppState(alice.id).preferences.theme).toBe('murim-sanctuary');
    expect(loadAppState(alice.id).completions[0].xpAwarded).toBe(10);
    expect(loadAppState(alice.id).skin).toEqual([]);

    expect(loadAppState(bob.id).preferences.displayName).toBe('Bob');
    expect(loadAppState(bob.id).preferences.theme).toBe('celestial-library');
    expect(loadAppState(bob.id).completions).toEqual([]);
    expect(loadAppState(bob.id).skin[0].note).toBe('Bob skin note');

    // Deleting Bob leaves Alice and legacy intact
    deleteLocalProfile(bob.id);
    setActiveProfile(alice.id);
    expect(loadAppState(alice.id).preferences.displayName).toBe('Alice');
    expect(loadAppState(DEFAULT_PROFILE_ID).preferences.displayName).toBe('Legacy User');

    // Legacy key stayed untouched
    const rawLegacyPrefs = window.localStorage.getItem(STORAGE_KEYS.preferences);
    expect(rawLegacyPrefs).toContain('Legacy User');
  });

  it('round-trips backup export & restore without enabling private AI consent', () => {
    const state = createInitialAppState('2026-12-28');
    state.preferences.displayName = 'Sam';
    state.aiSettings.shareJournalsConsent = true;
    state.aiSettings.shareHealthNotesConsent = true;
    state.aiSettings.remoteConsentGiven = true;
    const envelope = createExportEnvelope(state);
    const preview = validateAndPreviewImport(JSON.stringify(envelope));
    expect(preview.valid).toBe(true);
    if (preview.valid) {
      expect(preview.state.preferences.displayName).toBe('Sam');
      expect(preview.state.aiSettings.remoteConsentGiven).toBe(false);
      expect(preview.state.aiSettings.shareJournalsConsent).toBe(false);
      expect(preview.state.aiSettings.shareHealthNotesConsent).toBe(false);
    }
  });

  it('answers all requested Rose commands from real progress & keeps private wellness isolated', () => {
    const state = createInitialAppState('2026-12-28');
    state.meta.lastExerciseTutorialId = 'cat-cow-seated';
    state.completions = [
      {
        id: 'c1',
        questId: 'q1',
        questTitle: 'Morning stretch',
        category: 'movement',
        dateKey: '2026-12-28',
        completedAt: '2026-12-28T07:00:00.000Z',
        xpAwarded: 5,
      },
    ];
    state.study.tasks = [
      {
        id: 'st1',
        subject: 'Physics',
        title: 'Review motion equations',
        dueDate: '2026-12-29',
        completed: false,
        createdAt: '2026-12-28T07:00:00.000Z',
      },
    ];
    state.skin = [
      {
        id: 'sk1',
        dateKey: '2026-12-28',
        tags: ['dryness'],
        note: 'Top secret skin note',
        updatedAt: '2026-12-28T07:00:00.000Z',
      },
    ];

    expect(respondToVoiceOrTextPrompt('What did I complete today?', state, '2026-12-28').text).toMatch(
      /Morning stretch/i,
    );
    expect(
      respondToVoiceOrTextPrompt('Open my last exercise tutorial.', state, '2026-12-28').action
        ?.tutorialActivityId,
    ).toBe('cat-cow-seated');
    expect(respondToVoiceOrTextPrompt('What should I study next?', state, '2026-12-28').text).toMatch(
      /Review motion equations/i,
    );
    expect(respondToVoiceOrTextPrompt('Can I make today a rest day?', state, '2026-12-28').text).toMatch(
      /rest day/i,
    );
    expect(
      respondToVoiceOrTextPrompt('How do I restore my backup?', state, '2026-12-28').text,
    ).toMatch(/Import backup/i);

    const ctx = buildMinimalAiContext(state, 'What did I finish?', '2026-12-28');
    expect(JSON.stringify(ctx)).not.toContain('Top secret skin note');
  });

  it('renders Quick Actions, customizable Today cards, and collapsible navigation groups', async () => {
    const user = userEvent.setup();
    render(<App />);
    const skipBtn = screen.queryByRole('button', { name: /skip for now/i });
    if (skipBtn) await user.click(skipBtn);

    expect(screen.getByLabelText(/quick actions/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^customize$/i }));
    const quickToggle = screen.getByRole('checkbox', { name: /^quick actions$/i });
    await user.click(quickToggle);
    expect(screen.queryByRole('region', { name: /quick actions/i })).not.toBeInTheDocument();
    await user.click(quickToggle);
    expect(screen.getByRole('region', { name: /quick actions/i })).toBeInTheDocument();

    // Collapsible nav group
    const sanctuaryBtn = screen.getByRole('button', { name: /^sanctuary$/i });
    expect(sanctuaryBtn).toHaveAttribute('aria-expanded', 'true');
    await user.click(sanctuaryBtn);
    expect(sanctuaryBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(sanctuaryBtn);
    expect(sanctuaryBtn).toHaveAttribute('aria-expanded', 'true');
  });
});
