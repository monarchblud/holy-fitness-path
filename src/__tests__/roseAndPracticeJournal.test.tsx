import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { filterMovementActivities, MOVEMENT_ACTIVITIES } from '../domain/movement';
import {
  createDefaultPracticeJournalState,
  SAMPLE_30_DAY_PROMPTS,
  summarizePracticeProject,
} from '../domain/practiceJournal';
import { createInitialAppState } from '../domain/sampleData';
import {
  createExportEnvelope,
  loadAppState,
  validateAndPreviewImport,
} from '../domain/storage';
import { respondToVoiceOrTextPrompt } from '../domain/voiceCommands';
import { AiProxyError, sendCustomAiProxyMessage } from '../services/geminiLiveClient';
import { useAppState } from '../hooks/useAppState';
import { MovementView } from '../views/MovementView';
import { PracticeJournalView } from '../views/PracticeJournalView';
import { SkinView } from '../views/SkinView';
import { RoseExperience } from '../components/RoseExperience';
import { buildMinimalAiContext } from '../services/aiPromptBuilder';

function MovementHarness({ initialTutorialId }: { initialTutorialId?: string }) {
  const app = useAppState();
  return <MovementView app={app} initialTutorialId={initialTutorialId} />;
}

function JournalHarness() {
  const app = useAppState();
  return <PracticeJournalView app={app} />;
}

function SkinHarness() {
  const app = useAppState();
  return <SkinView app={app} />;
}

function RoseQuotaHarness() {
  const app = useAppState();
  return (
    <RoseExperience
      open
      app={app}
      onClose={() => {}}
      onNavigate={() => {}}
    />
  );
}

describe('Rose and 30-Day Practice Upgrade', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('classifies simulated quota exhaustion, Retry-After timing, and restored service cleanly without credits', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: 'AI quota is temporarily exhausted across available free models.',
          errorType: 'quota_exceeded',
          retryAfterSeconds: 45,
          sharedQuotaSuspected: true,
          triedModels: ['gemini-3.8-flash', 'gemini-3-flash-preview'],
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const state = createInitialAppState('2026-12-28');
    const ctx = buildMinimalAiContext(state, 'hello', '2026-12-28');

    let caught: unknown;
    try {
      await sendCustomAiProxyMessage('/api/ai-chat', 'hello', ctx);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(AiProxyError);
    const proxyErr = caught as AiProxyError;
    expect(proxyErr.errorType).toBe('quota_exceeded');
    expect(proxyErr.retryAfterSeconds).toBe(45);
    expect(proxyErr.sharedQuotaSuspected).toBe(true);
    expect(proxyErr.triedModels).toContain('gemini-3.8-flash');

    // Simulate restored service on next call
    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ text: 'Service restored cleanly.', model: 'gemini-3-flash-preview' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const ok = await sendCustomAiProxyMessage('/api/ai-chat', 'hello again', ctx);
    expect(ok.text).toBe('Service restored cleanly.');
  });

  it('preserves unsent input, shows cooldown & manual retry, and keeps local mode usable on quota error in RoseExperience', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/health')) {
        return new Response(
          JSON.stringify({
            ok: true,
            keyConfigured: true,
            liveModel: 'gemini-4-live',
            chatModel: 'gemini-3.8-flash',
            piperAvailable: true,
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/ai-chat')) {
        return new Response(
          JSON.stringify({
            error: 'AI quota is temporarily exhausted across available free models.',
            errorType: 'quota_exceeded',
            retryAfterSeconds: 30,
            sharedQuotaSuspected: true,
          }),
          { status: 429 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const user = userEvent.setup();
    render(<RoseQuotaHarness />);

    // Open discreet Settings drawer -> switch to Gemini AI Chat & allow minimal context
    await user.click(screen.getByRole('button', { name: /rose voice and ai settings/i }));
    await user.selectOptions(screen.getByLabelText(/conversation provider/i), 'custom-ai-proxy');
    await user.click(
      screen.getByRole('checkbox', { name: /allow sending minimal context/i }),
    );
    await user.click(screen.getByRole('button', { name: /close settings drawer/i }));

    // Send a conversational prompt -> hits simulated 429
    const msgBox = screen.getByLabelText(/message rose/i);
    await user.type(msgBox, 'Give me one study habit idea');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    // Shows clear quota banner, cooldown countdown, and preserves unsent prompt!
    await waitFor(() => {
      expect(screen.getByText(/ai quota reached:/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/shared project quota may affect multiple models/i)).toBeInTheDocument();
    expect(screen.getAllByText(/local answers are limited/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /retry in/i })).toBeDisabled();
    expect((screen.getByLabelText(/message rose/i) as HTMLInputElement).value).toBe(
      'Give me one study habit idea',
    );
    expect(fetchMock).toHaveBeenCalled();

    // Switch back to Local Mode instantly without waiting
    await user.click(screen.getByRole('button', { name: /switch to local mode/i }));
    expect(screen.queryByText(/ai quota reached:/i)).not.toBeInTheDocument();
  }, 15000);

  it('supports searchable 8-category exercise library with animated SVG tutorials, slow-mo, captions, bookmarks, and zero 100-rep prescriptions', async () => {
    // Verify no neck-curl/height/jaw promises or 100-rep prescriptions
    const serialized = JSON.stringify(MOVEMENT_ACTIVITIES).toLowerCase();
    expect(serialized).not.toMatch(/neck curl|cobra pose.*height|reshape.*face|jawline|calorie|prescribe 100/);

    // Verify all 8 categories have at least 1 card
    const categories = new Set(MOVEMENT_ACTIVITIES.map((a) => a.category));
    expect(categories).toEqual(
      new Set([
        'neck-mobility',
        'shoulder-control',
        'scapular-pushups',
        'cat-cow',
        'upper-back',
        'balance',
        'calisthenics',
        'warmup-recovery',
      ]),
    );

    const embedded = MOVEMENT_ACTIVITIES.filter((a) => a.tutorial?.embedUrl);
    expect(embedded.length).toBeGreaterThanOrEqual(8);
    expect(embedded.every((a) => /brightcove\.net|youtube-nocookie\.com/.test(a.tutorial!.embedUrl!))).toBe(true);
    expect(embedded.every((a) => !/autoplay=1/.test(a.tutorial!.embedUrl!))).toBe(true);

    // Filter helpers
    expect(filterMovementActivities(MOVEMENT_ACTIVITIES, { category: 'cat-cow' }).length).toBe(2);
    expect(filterMovementActivities(MOVEMENT_ACTIVITIES, { category: 'scapular-pushups' }).length).toBe(2);
    expect(filterMovementActivities(MOVEMENT_ACTIVITIES, { search: 'balance' }).some((a) => a.id === 'nhs-balance-class')).toBe(true);

    const user = userEvent.setup();
    render(<MovementHarness />);

    // Verified @uncurled.app review + safety adaptation banner + user note saved locally
    expect(screen.getByText(/reference reel reviewed: @uncurled\.app/i)).toBeInTheDocument();
    await user.type(
      screen.getByLabelText(/optional personal notes on the reference reel/i),
      'User summary: gentle morning mobility flow.',
    );
    await user.click(screen.getByRole('button', { name: /save note/i }));
    expect(loadAppState().movement.referenceReelNote).toBe(
      'User summary: gentle morning mobility flow.',
    );

    // Animated SVG tutorial controls: Pause, Slow motion, Step jump captions, Replay
    expect(screen.getAllByRole('img', { name: /original stick-figure animation/i }).length).toBeGreaterThanOrEqual(8);
    await user.click(screen.getAllByRole('button', { name: /slow motion/i })[0]);
    expect(screen.getAllByText(/0\.5× slow motion/i).length).toBeGreaterThanOrEqual(1);
    await user.click(screen.getAllByRole('button', { name: /show step 2/i })[0]);
    expect(screen.getAllByText(/step 2 of 4/i).length).toBeGreaterThanOrEqual(1);
    await user.click(screen.getAllByRole('button', { name: /^replay$/i })[0]);

    // Bookmark sit-to-stand & open optional video (never autoplays before clicking Load video)
    expect(document.querySelector('iframe')).toBeNull();
    await user.click(screen.getByRole('button', { name: /bookmark supported sit-to-stands/i }));
    const sitCard = document.getElementById('move-card-supported-sit-to-stand')!;
    const loadBtn = Array.from(sitCard.querySelectorAll('button')).find((b) =>
      /load video tutorial/i.test(b.textContent || ''),
    )!;
    await user.click(loadBtn);
    const iframe = document.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute('src')).toContain('1763916272001');

    // Switch to 30-Day Learning Calendar tab and verify honest non-guarantee copy
    await user.click(screen.getByRole('tab', { name: /30-day learning calendar/i }));
    expect(screen.getByText(/flexible 30-day learning plan/i)).toBeInTheDocument();
    expect(screen.getAllByText(/mobility and coordination may improve with practice/i).length).toBeGreaterThanOrEqual(2);
  }, 15000);

  it('persists the 30-Day Practice Journal, preserves entries on pause/reschedule, and round-trips through backup import', async () => {
    expect(SAMPLE_30_DAY_PROMPTS).toHaveLength(30);
    const defaultPj = createDefaultPracticeJournalState('2026-12-28');
    expect(defaultPj.projects[0].days).toHaveLength(30);
    expect(defaultPj.projects[0].isSample).toBe(true);

    const user = userEvent.setup();
    const { unmount } = render(<JournalHarness />);

    await user.click(screen.getByRole('button', { name: /mark completed/i }));
    await user.type(
      screen.getByLabelText(/optional note or reflection/i),
      'Explored calm reading options today.',
    );
    await user.type(screen.getByLabelText(/week 1/i), 'Week 1 felt gentle and clear.');

    // Pause project -> earlier entries stay visible & saved!
    await user.click(screen.getByRole('button', { name: /^pause$/i }));
    expect(screen.getByText(/status: paused/i)).toBeInTheDocument();
    expect(
      (screen.getByLabelText(/optional note or reflection/i) as HTMLTextAreaElement).value,
    ).toBe('Explored calm reading options today.');
    unmount();

    // Reload from localStorage (simulating browser reload / PC restart)
    const reloaded = loadAppState();
    const proj = reloaded.practiceJournal.projects[0];
    expect(proj.status).toBe('paused');
    expect(proj.days[0].status).toBe('completed');
    expect(proj.days[0].note).toBe('Explored calm reading options today.');
    expect(proj.weeklyReflections.week1).toBe('Week 1 felt gentle and clear.');
    expect(summarizePracticeProject(proj).completedDays).toBe(1);
    expect(summarizePracticeProject(proj).totalReflectionsSaved).toBe(2);

    // Backup export -> validated import preserves quizzes, XP, and 30-day journal losslessly
    reloaded.quizzes.sessions.push({
      id: 'q-keep',
      topic: 'school',
      difficulty: 'gentle',
      dateKey: '2026-12-28',
      completedAt: new Date().toISOString(),
      score: 3,
      total: 4,
      xpAwarded: 10,
      answers: [],
      source: 'curated',
    });
    const env = createExportEnvelope(reloaded);
    const preview = validateAndPreviewImport(JSON.stringify(env));
    expect(preview.valid).toBe(true);
    if (preview.valid) {
      expect(preview.state.practiceJournal.projects[0].days[0].note).toBe(
        'Explored calm reading options today.',
      );
      expect(preview.state.quizzes.sessions).toHaveLength(1);
      expect(preview.state.meta.schemaVersion).toBe(4);
    }
  }, 15000);

  it('supports all Exercise Library Rose questions using real progress and built-in fallback tutorials', () => {
    const state = createInitialAppState('2026-12-28');
    state.movement.bookmarkedIds = ['supported-sit-to-stand'];
    state.movement.logs.push({
      id: 'm1',
      activityId: 'cat-cow-seated',
      activityTitle: 'Seated cat-cow (chair variation)',
      dateKey: '2026-12-28',
      feltComfortable: true,
      loggedAt: new Date().toISOString(),
    });

    const todayTut = respondToVoiceOrTextPrompt("Show me today's tutorial.", state, '2026-12-28');
    expect(todayTut.action?.type).toBe('open-tutorial');

    const catCow = respondToVoiceOrTextPrompt('How do I do cat-cow comfortably?', state, '2026-12-28');
    expect(catCow.text).toMatch(/4–6 slow breaths/i);
    expect(catCow.action?.tutorialActivityId).toBe('cat-cow-quadruped');
    expect(catCow.extraActions?.[0].tutorialActivityId).toBe('cat-cow-seated');

    const soreNeck = respondToVoiceOrTextPrompt(
      'What can I do instead if my neck feels sore?',
      state,
      '2026-12-28',
    );
    expect(soreNeck.text).toMatch(/skip neck exercises/i);
    expect(soreNeck.action?.type).toBe('choose-rest');

    const weekly = respondToVoiceOrTextPrompt('What did I complete this week?', state, '2026-12-28');
    expect(weekly.text).toMatch(/1 comfortable movement\/rest log/i);

    const restDay = respondToVoiceOrTextPrompt('Can I make today a rest day?', state, '2026-12-28');
    expect(restDay.action?.type).toBe('choose-rest');
    expect(restDay.text).toMatch(/zero debt/i);

    const openMove = respondToVoiceOrTextPrompt('Open the movement library', state, '2026-12-28');
    expect(openMove.action?.route).toBe('movement');

    const saved = respondToVoiceOrTextPrompt('Show my saved activities', state, '2026-12-28');
    expect(saved.text).toContain('Supported sit-to-stands');

    const journal = respondToVoiceOrTextPrompt('Open my 30-day journal', state, '2026-12-28');
    expect(journal.action?.route).toBe('journal30');

    const mode = respondToVoiceOrTextPrompt('Which AI mode is active?', state, '2026-12-28');
    expect(mode.text).toMatch(/Local Rule Mode/i);
  });

  it('includes Dark marks tag in camera-free skin check-in without appearance scoring or facial exercises', async () => {
    const user = userEvent.setup();
    render(<SkinHarness />);

    expect(screen.getByText(/a camera is never required here/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /dark marks/i }));
    await user.type(screen.getByLabelText(/private note/i), 'Noticed a mild mark fading gently.');
    await user.click(screen.getByRole('button', { name: /save check-in/i }));
    expect(screen.getByText(/noticed a mild mark fading gently/i)).toBeInTheDocument();
  });

  it('surfaces storageSaveError cleanly when browser localStorage fails to save', async () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const SaveWarnHarness = () => {
      const app = useAppState();
      return (
        <div>
          <button
            type="button"
            onClick={() => app.toggleMovementBookmark('supported-sit-to-stand')}
          >
            Trigger save
          </button>
          {app.storageSaveError ? <div role="alert">{app.storageSaveError}</div> : null}
        </div>
      );
    };
    const user = userEvent.setup();
    render(<SaveWarnHarness />);
    await user.click(screen.getByRole('button', { name: /trigger save/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not save/i);
    setItemSpy.mockRestore();
  });
});
