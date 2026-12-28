import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { createInitialAppState } from '../domain/sampleData';
import { respondToVoiceOrTextPrompt } from '../domain/voiceCommands';
import { buildMinimalAiContext, buildDailyPathSystemInstruction } from '../services/aiPromptBuilder';
import {
  buildSkinAssistantEducation,
  recommendMovementActivities,
} from '../domain/wellnessRecommendations';

describe('Private Wellness section, persistence, safety, and assistant history', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(window.navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });
  });

  it('handles denied camera permission and stops all tracks on Stop camera and unmount inside Private Wellness', async () => {
    const denied = Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' });
    Object.defineProperty(window.navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(denied) },
    });

    const user = userEvent.setup();
    const firstRender = render(<App />);
    const skipBtn = screen.queryByRole('button', { name: /skip for now/i });
    if (skipBtn) await user.click(skipBtn);

    await user.click(screen.getAllByRole('button', { name: /^private wellness$/i })[0]);
    expect(screen.getByText(/cannot guarantee any web application is impossible to hack/i)).toBeInTheDocument();

    // Open Optional Live Mirror tab and trigger permission denial
    await user.click(screen.getByRole('tab', { name: /optional live mirror/i }));
    await user.click(screen.getByRole('button', { name: /open optional live mirror/i }));
    await user.click(screen.getByRole('button', { name: /start live mirror/i }));
    await waitFor(() => {
      expect(screen.getByText(/camera permission was denied/i)).toBeInTheDocument();
    });

    // Now simulate granted camera -> Stop camera -> reopen -> unmount
    const stopMock = vi.fn();
    Object.defineProperty(window.navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: stopMock }],
        } as unknown as MediaStream),
      },
    });

    // Retry immediately from the still-open consent panel
    await user.click(screen.getByRole('button', { name: /start live mirror/i }));
    const stopBtn = await screen.findByRole('button', { name: /stop camera/i });
    await user.click(stopBtn);
    expect(stopMock).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /open optional live mirror/i }));
    await user.click(screen.getByRole('button', { name: /start live mirror/i }));
    await screen.findByRole('button', { name: /stop camera/i });
    firstRender.unmount();
    expect(stopMock.mock.calls.length).toBeGreaterThanOrEqual(2);
  }, 15000);

  it('supports skin tags (dryness, breakouts, irritation, sensitivity, discomfort) with general education and persists across restart', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    const skipBtn = screen.queryByRole('button', { name: /skip for now/i });
    if (skipBtn) await user.click(skipBtn);

    await user.click(screen.getAllByRole('button', { name: /^private wellness$/i })[0]);
    await user.click(screen.getByRole('tab', { name: /skin check-in/i }));

    for (const label of ['Dryness', 'Breakouts', 'Irritation', 'Sensitivity', 'Discomfort']) {
      await user.click(screen.getByRole('button', { name: new RegExp(`^${label}$`, 'i') }));
    }
    expect(screen.getByText(/general ingredient education & gentle care options/i)).toBeInTheDocument();
    expect(screen.getAllByText(/when to ask a professional/i).length).toBeGreaterThanOrEqual(5);

    await user.type(screen.getByLabelText(/private note/i), 'Sensitive cheeks after cold wind.');
    await user.click(screen.getByRole('button', { name: /save check-in/i }));
    expect(screen.getByText('Sensitive cheeks after cold wind.')).toBeInTheDocument();

    // Movement Check-In persistence test in the same session
    await user.click(screen.getByRole('tab', { name: /movement check-in/i }));
    await user.click(screen.getByRole('button', { name: /brand new to movement/i }));
    await user.click(screen.getByRole('button', { name: /no equipment/i }));
    await user.click(screen.getByRole('button', { name: /low energy/i }));
    await user.click(screen.getByRole('button', { name: /save movement check-in/i }));
    expect(screen.getByText(/saved movement check-ins \(1\)/i)).toBeInTheDocument();

    // Simulate app restart (unmount + remount reading localStorage)
    first.unmount();
    render(<App />);
    await user.click(screen.getAllByRole('button', { name: /^private wellness$/i })[0]);
    await user.click(screen.getByRole('tab', { name: /skin check-in/i }));
    expect(screen.getByText('Sensitive cheeks after cold wind.')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /movement check-in/i }));
    expect(screen.getByText(/saved movement check-ins \(1\)/i)).toBeInTheDocument();
  }, 15000);

  it('recommends rest safely when sore or dizzy and tailors beginner recommendations with verified links', () => {
    const sore = recommendMovementActivities({
      experienceLevel: 'gentle-beginner',
      availableEquipment: ['none', 'chair'],
      comfort: 'sore-or-uncomfortable',
      interests: ['light-strength'],
    });
    expect(sore.isRestRecommended).toBe(true);
    expect(sore.recommendations[0].activity.isRest).toBe(true);

    const ready = recommendMovementActivities({
      experienceLevel: 'gentle-beginner',
      availableEquipment: ['chair', 'wall'],
      comfort: 'prefer-seated',
      interests: ['spine-mobility', 'neck-shoulders'],
    });
    expect(ready.isRestRecommended).toBe(false);
    expect(ready.recommendations.some((r) => r.activity.tutorial?.sourceUrl)).toBe(true);
    expect(
      ready.recommendations.every((r) => r.activity.isRest || r.activity.posture !== 'standing'),
    ).toBe(true);
  });

  it('answers completed activities, rest days, tutorial instructions, and camera privacy from real saved history', () => {
    const state = createInitialAppState();
    state.movement.logs = [
      {
        id: 'm1',
        activityId: 'bird-dog-gentle',
        activityTitle: 'Gentle bird-dog (opposite arm & leg reach)',
        dateKey: '2026-12-27',
        feltComfortable: true,
        loggedAt: '2026-12-27T08:00:00.000Z',
        effort: 'comfortable',
      },
      {
        id: 'm2',
        activityId: 'rest-recovery',
        activityTitle: 'Rest & recovery day',
        dateKey: '2026-12-26',
        feltComfortable: true,
        loggedAt: '2026-12-26T08:00:00.000Z',
        isRest: true,
      },
    ];

    const completedReply = respondToVoiceOrTextPrompt('What activities have I completed?', state, '2026-12-28');
    expect(completedReply.text).toMatch(/Gentle bird-dog/i);
    expect(completedReply.text).toMatch(/2026-12-27/);

    const restReply = respondToVoiceOrTextPrompt('How many rest days did I take?', state, '2026-12-28');
    expect(restReply.text).toMatch(/1 rest day/i);
    expect(restReply.text).toMatch(/2026-12-26/);

    const tutorialReply = respondToVoiceOrTextPrompt('How do I do bird-dog?', state, '2026-12-28');
    expect(tutorialReply.text).toMatch(/hands and knees/i);
    expect(tutorialReply.action?.tutorialActivityId).toBe('bird-dog-gentle');

    const privacyReply = respondToVoiceOrTextPrompt('Do you see my camera?', state, '2026-12-28');
    expect(privacyReply.text).toMatch(/no camera images are ever captured/i);
    expect(privacyReply.text).toMatch(/impossible to hack/i);
  });

  it('keeps camera data out of AI context and includes non-camera movement history only when consented', () => {
    const state = createInitialAppState();
    state.aiSettings.shareQuestsContext = true;
    state.aiSettings.shareHealthNotesConsent = false;
    state.skin = [
      {
        id: 's1',
        dateKey: '2026-12-28',
        tags: ['sensitivity'],
        note: 'Private skin note',
        updatedAt: '2026-12-28T08:00:00.000Z',
      },
    ];
    state.movement.logs = [
      {
        id: 'm1',
        activityId: 'cat-cow-seated',
        activityTitle: 'Seated cat-cow (chair variation)',
        dateKey: '2026-12-28',
        feltComfortable: true,
        loggedAt: '2026-12-28T08:00:00.000Z',
      },
    ];

    const ctx = buildMinimalAiContext(state, 'What did I finish?', '2026-12-28');
    const serialized = JSON.stringify(ctx);
    expect(ctx.recentSkinNotes).toBeUndefined();
    expect(ctx.movementSummary?.totalComfortableLogs).toBe(1);
    expect(serialized).not.toMatch(/camera|data:image|base64|Private skin note/i);

    const sys = buildDailyPathSystemInstruction(ctx);
    expect(sys).toMatch(/camera images are never sent/i);
  });

  it('asks about current products and reactions, provides non-anti-aging ingredient education, and guides pharmacist/dermatologist help', async () => {
    const plan = buildSkinAssistantEducation({
      tags: ['breakout-concern', 'dryness'],
      currentProducts: 'Scented harsh scrub',
      reactions: ['stinging-burning'],
    });
    expect(plan.hasProductReaction).toBe(true);
    expect(plan.ingredients.some((i) => /ceramides/i.test(i.name))).toBe(true);
    expect(plan.ingredients.some((i) => /oatmeal|panthenol/i.test(i.name))).toBe(true);
    expect(plan.professionalGuidance).toMatch(/pharmacist/i);
    expect(plan.professionalGuidance).toMatch(/dermatologist/i);
    // Deliberately excludes anti-aging treatments
    const serialized = JSON.stringify(plan);
    expect(serialized).not.toMatch(/retinol|retinoid|anti[- ]aging|wrinkle/i);

    const user = userEvent.setup();
    render(<App />);
    const skipBtn = screen.queryByRole('button', { name: /skip for now/i });
    if (skipBtn) await user.click(skipBtn);
    await user.click(screen.getAllByRole('button', { name: /^private wellness$/i })[0]);
    await user.click(screen.getByRole('tab', { name: /skin check-in/i }));
    await user.click(screen.getByRole('button', { name: /^dryness$/i }));
    await user.click(screen.getByRole('button', { name: /stinging or burning/i }));
    await user.type(screen.getByLabelText(/current products you use/i), 'Gentle gel wash');
    expect(screen.getByText(/general ingredient education & gentle care options/i)).toBeInTheDocument();
    expect(screen.getByText(/ceramides & glycerin/i)).toBeInTheDocument();
    expect(screen.getByText(/dermatologist or pharmacist guidance:/i)).toBeInTheDocument();
  }, 15000);

  it('explains why suggestions were made, allows skipping/swapping, and surfaces core lessons', async () => {
    const state = createInitialAppState();
    state.movement.lastCheckIn = {
      id: 'c1',
      dateKey: '2026-12-28',
      experienceLevel: 'gentle-beginner',
      availableEquipment: ['none', 'wall', 'chair'],
      comfort: 'stiff-tight',
      interests: ['neck-shoulders', 'spine-mobility'],
      loggedAt: '2026-12-28T08:00:00.000Z',
    };

    const whyReply = respondToVoiceOrTextPrompt('Why did you suggest that?', state, '2026-12-28');
    expect(whyReply.text).toMatch(/based on your saved movement preferences/i);
    expect(whyReply.text).toMatch(/reason:/i);

    const swapReply = respondToVoiceOrTextPrompt('Give me a different suggestion', state, '2026-12-28');
    expect(swapReply.text).toMatch(/skipped/i);
    expect(swapReply.text).toMatch(/alternative idea:/i);

    const prefReply = respondToVoiceOrTextPrompt('What are my saved movement preferences?', state, '2026-12-28');
    expect(prefReply.text).toMatch(/gentle beginner/i);

    const ingReply = respondToVoiceOrTextPrompt('What gentle skin ingredients help dryness?', state, '2026-12-28');
    expect(ingReply.text).toMatch(/ceramides/i);
    expect(ingReply.text).toMatch(/no anti-aging claims/i);

    const user = userEvent.setup();
    render(<App />);
    const skipBtn = screen.queryByRole('button', { name: /skip for now/i });
    if (skipBtn) await user.click(skipBtn);
    await user.click(screen.getAllByRole('button', { name: /^private wellness$/i })[0]);
    await user.click(screen.getByRole('tab', { name: /movement check-in/i }));
    expect(screen.getAllByText(/why this was suggested:/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('heading', { name: /core movement lessons/i })).toBeInTheDocument();

    const skipButtons = screen.getAllByRole('button', { name: /skip \/ swap/i });
    await user.click(skipButtons[0]);
    expect(screen.getByRole('button', { name: /restore 1 skipped suggestion/i })).toBeInTheDocument();
  }, 15000);
});
