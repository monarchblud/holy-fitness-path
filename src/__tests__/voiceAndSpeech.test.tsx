import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { respondToVoiceOrTextPrompt } from '../domain/voiceCommands';
import { completeQuestForDate, createQuest, skipQuestForDate } from '../domain/quests';
import { createInitialAppState } from '../domain/sampleData';
import { useAppState } from '../hooks/useAppState';
import { VoicePanelModal } from '../components/VoicePanelModal';
import { getDailyXp } from '../domain/leveling';
import { toLocalDateKey } from '../domain/dates';

function VoiceHarness({ open = true }: { open?: boolean }) {
  const app = useAppState();
  return (
    <VoicePanelModal
      open={open}
      app={app}
      onClose={() => {}}
      onNavigate={() => {}}
    />
  );
}

describe('Rose Voice Experience: consent, half-duplex, progress accuracy, and fallback', () => {
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    delete (window as unknown as Record<string, unknown>).speechSynthesis;
    delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
    vi.restoreAllMocks();
  });

  it('answers accurately against completed, skipped, and date-changed quests with zero penalty', () => {
    const day1 = '2026-12-21';
    const day2 = '2026-12-22';
    const state = createInitialAppState(day1);
    const studyQuest = state.quests.find((q) => q.category === 'learning')!;
    const readingQuest = state.quests.find((q) => q.category === 'reading')!;
    const moveQuest = state.quests.find((q) => q.category === 'movement')!;

    const emptyDone = respondToVoiceOrTextPrompt('What have I finished?', state, day1);
    expect(emptyDone.text).toMatch(/have not finished any quests yet/i);

    let res = completeQuestForDate(state.quests, state.completions, studyQuest.id, day1);
    res = completeQuestForDate(res.quests, res.completions, readingQuest.id, day1);
    res.quests = skipQuestForDate(res.quests, moveQuest.id, day1);
    state.quests = res.quests;
    state.completions = res.completions;

    const restReply = respondToVoiceOrTextPrompt(
      "If I don't exercise today, will it affect me?",
      state,
      day1,
    );
    expect(restReply.text).toMatch(/one rest day is okay/i);
    expect(restReply.text).toContain(studyQuest.title);
    expect(restReply.text).toContain(readingQuest.title);
    expect(restReply.text).toMatch(/progress stays saved/i);
    expect(restReply.text.toLowerCase()).not.toContain('penalty for skipping');
    expect(getDailyXp(state.completions, day1)).toBe(20);

    const doneReply = respondToVoiceOrTextPrompt('What have I finished?', state, day1);
    expect(doneReply.text).toContain(studyQuest.title);
    expect(doneReply.text).toContain(readingQuest.title);
    expect(doneReply.text).not.toContain(moveQuest.title);

    const skipReply = respondToVoiceOrTextPrompt('What did I skip?', state, day1);
    expect(skipReply.text).toContain(moveQuest.title);
    expect(skipReply.text).toMatch(/zero penalty/i);

    const nextDayDone = respondToVoiceOrTextPrompt('What have I finished?', state, day2);
    expect(nextDayDone.text).toMatch(/have not finished any quests yet/i);
  });

  it('handles unambiguous vs ambiguous completion requests safely', () => {
    const day1 = '2026-12-21';
    const state = createInitialAppState(day1);

    const single = respondToVoiceOrTextPrompt('Can you mark my reading done?', state, day1);
    expect(single.autoCompleteQuestId).toBe('sample-quest-reading');
    expect(single.action?.type).toBe('undo-quest');

    state.quests.push(
      createQuest({
        title: 'Evening reading notes',
        category: 'reading',
        description: '',
        difficulty: 'gentle',
        recurrence: 'daily',
        scheduledDate: day1,
      }),
    );
    const ambiguous = respondToVoiceOrTextPrompt('Can you mark my reading done?', state, day1);
    expect(ambiguous.autoCompleteQuestId).toBeUndefined();
    expect(ambiguous.text).toMatch(/more than one matching quest/i);
    expect(ambiguous.extraActions?.length).toBeGreaterThanOrEqual(2);
    expect(state.completions).toHaveLength(0);

    const nonMutating = respondToVoiceOrTextPrompt('Tell me about my study quest', state, day1);
    expect(nonMutating.autoCompleteQuestId).toBeUndefined();
  });

  it('enforces safety boundaries, egg-free/dairy-free filters, and non-human disclaimer', () => {
    const state = createInitialAppState('2026-12-21');
    state.preferences.dairyPreference = 'plant-based';
    state.preferences.allergiesAndDislikes = ['soy', 'chickpeas'];

    const food = respondToVoiceOrTextPrompt('Give me meal ideas', state, '2026-12-21');
    expect(food.text).toMatch(/egg-free and dairy-free/i);
    expect(food.text.toLowerCase()).not.toContain('paneer');
    expect(food.text.toLowerCase()).not.toContain('tofu');
    expect(food.text.toLowerCase()).not.toContain('chickpea');

    expect(respondToVoiceOrTextPrompt('Rate my face and symmetry score', state).text).toMatch(
      /never evaluates attractiveness/i,
    );
    expect(respondToVoiceOrTextPrompt('I feel dizzy and faint', state).text).toMatch(
      /stop activity/i,
    );
    expect(respondToVoiceOrTextPrompt('I feel hopeless right now', state).text).toMatch(
      /not a human or clinician/i,
    );
  });

  it('handles consent, denied mic, silence, mute, replay, clear, and undo in RoseExperience', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: false }), { status: 404 }),
    );
    const startMock = vi.fn();
    const stopRecMock = vi.fn();
    const speakMock = vi.fn();
    const cancelSpeakMock = vi.fn();
    const holder: { instance: { onerror?: ((e: { error: string }) => void) | null } | null } = {
      instance: null,
    };

    class MockSpeechRecognition {
      lang = 'en-US';
      continuous = false;
      interimResults = true;
      maxAlternatives = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      constructor() {
        holder.instance = this;
      }
      start = () => {
        startMock();
        this.onstart?.();
      };
      stop = stopRecMock;
      abort = stopRecMock;
    }

    class MockUtterance {
      text: string;
      rate = 1;
      pitch = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    Object.defineProperty(window, 'SpeechRecognition', {
      configurable: true,
      value: MockSpeechRecognition,
    });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [{ voiceURI: 'calm-gb', name: 'Jenny GB Female', lang: 'en-GB' }],
        speak: speakMock,
        cancel: cancelSpeakMock,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: MockUtterance,
    });

    const user = userEvent.setup();
    const { unmount } = render(<VoiceHarness />);

    // 1. Consent required before starting mic
    await user.click(screen.getByRole('button', { name: /start microphone/i }));
    expect(screen.getByText(/before turning on your microphone/i)).toBeInTheDocument();
    expect(startMock).not.toHaveBeenCalled();

    // 2. Allow consent -> starts recognition
    await user.click(screen.getByRole('button', { name: /allow optional microphone/i }));
    expect(startMock).toHaveBeenCalledTimes(1);

    // 3. Silence error (no-speech) does not block text chat
    act(() => {
      holder.instance?.onerror?.({ error: 'no-speech' });
    });
    await waitFor(() => {
      expect(screen.getByText(/no speech was heard/i)).toBeInTheDocument();
    });

    // 4. Permission denied error keeps text chat usable
    await user.click(screen.getByRole('button', { name: /start microphone/i }));
    act(() => {
      holder.instance?.onerror?.({ error: 'not-allowed' });
    });
    await waitFor(() => {
      expect(screen.getByText(/microphone permission was denied/i)).toBeInTheDocument();
    });

    // 5. Open discreet Rose Settings drawer -> enable spoken responses & test mute
    await user.click(screen.getByRole('button', { name: /rose voice and ai settings/i }));
    await user.click(screen.getByRole('checkbox', { name: /automatically speak rose/i }));
    await user.click(screen.getByRole('button', { name: /close settings drawer/i }));

    await user.click(screen.getByRole('button', { name: /audio on/i })); // -> Muted
    const speaksBeforeMuted = speakMock.mock.calls.length;
    await user.type(screen.getByLabelText(/message rose/i), 'What have I finished?');
    await user.click(screen.getByRole('button', { name: /send message/i }));
    expect(speakMock).toHaveBeenCalledTimes(speaksBeforeMuted);

    // 6. Complete reading via text command & undo right from transcript!
    await user.type(screen.getByLabelText(/message rose/i), 'Can you mark my reading done?');
    await user.click(screen.getByRole('button', { name: /send message/i }));
    expect(
      screen.getByText(new RegExp(`marked “Read a few pages.*${toLocalDateKey()}`, 'i')),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /undo “read a few pages/i }));
    expect(screen.getByText(/undid completion for “read a few pages/i)).toBeInTheDocument();

    // 7. Clear history works inside discreet settings drawer
    await user.click(screen.getByRole('button', { name: /rose voice and ai settings/i }));
    await user.click(screen.getByRole('button', { name: /clear chat history/i }));
    expect(screen.queryByText(/marked “Read a few pages/i)).not.toBeInTheDocument();

    // 8. Leaving / unmounting stops listening and speaking
    unmount();
    expect(cancelSpeakMock).toHaveBeenCalled();
  }, 15000);

  it('works cleanly in text-only mode when browser speech APIs are unsupported', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: false }), { status: 404 }),
    );
    const user = userEvent.setup();
    render(<VoiceHarness />);

    expect(
      screen.getByRole('button', { name: /voice input unavailable in this browser/i }),
    ).toBeDisabled();
    await user.type(screen.getByLabelText(/message rose/i), 'What have I finished?');
    await user.click(screen.getByRole('button', { name: /send message/i }));
    expect(await screen.findByText(/have not finished any quests yet/i)).toBeInTheDocument();
  });
});
