import { describe, expect, it, vi, afterEach } from 'vitest';
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { WALLPAPER_OPTIONS } from '../domain/wallpapers';
import {
  BUILTIN_MOVEMENT_ROUTINES,
  computeMovementInsights,
  getActivityById,
} from '../domain/movementRoutines';
import { AiServerPanel } from '../components/AiServerPanel';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Manhwa MC wallpapers, Guided Routines, Insights, and AI Server Panel', () => {
  it('includes 4 original manhwa-inspired MC character wallpapers with zero scraped art', () => {
    const ids = WALLPAPER_OPTIONS.map((w) => w.id);
    expect(ids).toContain('shadow-sovereign');
    expect(ids).toContain('murim-wanderer');
    expect(ids).toContain('constellation-tactician');
    expect(ids).toContain('gate-hunter');
    for (const id of ['shadow-sovereign', 'murim-wanderer', 'constellation-tactician', 'gate-hunter']) {
      const wp = WALLPAPER_OPTIONS.find((w) => w.id === id);
      expect(wp?.license).toMatch(/project original/i);
      expect(wp?.src).toMatch(/^\.\/wallpapers\/.+\.jpg$/);
    }
  });

  it('defines 5 valid built-in guided routines with zero 100-rep prescriptions', () => {
    expect(BUILTIN_MOVEMENT_ROUTINES.length).toBe(5);
    for (const routine of BUILTIN_MOVEMENT_ROUTINES) {
      expect(routine.steps.length).toBeGreaterThanOrEqual(4);
      for (const step of routine.steps) {
        expect(getActivityById(step.activityId)).toBeDefined();
        expect(step.repsHint ?? '').not.toMatch(/100\s*rep/i);
      }
    }
  });

  it('computes weekly movement insights including rest days and per-exercise history', () => {
    const insights = computeMovementInsights(
      [
        {
          id: 'l1',
          activityId: 'cat-cow-quadruped',
          activityTitle: 'Cat-cow mobility (hands & knees)',
          dateKey: '2026-12-28',
          feltComfortable: true,
          loggedAt: '2026-12-28T08:00:00.000Z',
          durationSeconds: 180,
          effort: 'comfortable',
          category: 'cat-cow',
        },
        {
          id: 'l2',
          activityId: 'rest-recovery',
          activityTitle: 'Rest & recovery day',
          dateKey: '2026-12-27',
          feltComfortable: true,
          loggedAt: '2026-12-27T08:00:00.000Z',
          isRest: true,
        },
      ],
      '2026-12-28',
    );
    expect(insights.sessionsThisWeek).toBe(1);
    expect(insights.restDaysThisWeek).toBe(1);
    expect(insights.minutesThisWeek).toBe(3);
    expect(insights.comfortableRatePct).toBe(100);
    expect(insights.byExercise['cat-cow-quadruped']?.lastDateKey).toBe('2026-12-28');
  });

  it('supports building a custom routine, running the guided timer player, and viewing history', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Skip onboarding
    const skipBtn = screen.queryByRole('button', { name: /skip setup|skip for now|enter daily path/i });
    if (skipBtn) await user.click(skipBtn);

    // Go to Movement
    await user.click(screen.getAllByRole('button', { name: /^movement$/i })[0]);

    // Switch to Guided Routines tab
    await user.click(screen.getByRole('tab', { name: /guided routines/i }));
    expect(screen.getByText('5-Min Desk Neck & Shoulder Reset')).toBeInTheDocument();

    // Create a custom routine
    await user.click(screen.getByRole('button', { name: /create custom routine/i }));
    const builder = screen.getByRole('dialog', { name: /build a custom routine/i });
    await user.type(within(builder).getByLabelText(/routine title/i), 'Morning Quick Reset');
    await user.click(within(builder).getByRole('button', { name: /save custom routine/i }));
    expect(screen.getByText('Morning Quick Reset')).toBeInTheDocument();

    // Start guided player on the custom routine
    const customCard = screen.getByText('Morning Quick Reset').closest('article')!;
    await user.click(within(customCard).getByRole('button', { name: /start guided routine/i }));
    const player = screen.getByRole('dialog', { name: /morning quick reset/i });
    await user.click(within(player).getByRole('button', { name: /start guided session/i }));

    // Skip/complete steps to summary
    await user.click(within(player).getByRole('button', { name: /done — next/i }));
    await user.click(within(player).getByRole('button', { name: /skip rest — start next step/i }));
    const finishBtn = within(player).queryByRole('button', { name: /finish routine/i });
    if (finishBtn) await user.click(finishBtn);

    expect(within(player).getByText(/session finished/i)).toBeInTheDocument();
    await user.click(within(player).getByRole('button', { name: /save session to history/i }));

    // Verify inside Progress & History tab
    await user.click(screen.getByRole('tab', { name: /progress & history/i }));
    expect(screen.getByRole('heading', { name: /session & rest logbook/i })).toBeInTheDocument();
    expect(screen.getByText('Morning Quick Reset')).toBeInTheDocument();
  }, 15000);

  it('displays server key status, tests AI connection, and saves a replacement key to localhost', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/api/config/status')) {
        return new Response(
          JSON.stringify({
            ok: true,
            keyConfigured: true,
            keyHint: '••••ABCD',
            keySource: 'file',
            liveModel: 'gemini-4-live',
            chatModel: 'gemini-3-flash-preview',
            chatFallbackChain: ['gemini-3-flash-preview', 'gemini-3.5-flash-lite'],
            piperAvailable: true,
            soxAvailable: true,
            piperVoice: 'en_GB-jenny_dioco-medium',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/test-ai')) {
        return new Response(
          JSON.stringify({
            checkedAt: new Date().toISOString(),
            keyConfigured: true,
            keyHint: '••••ABCD',
            chat: { ok: true, model: 'gemini-3-flash-preview', latencyMs: 420, detail: 'Connection OK' },
            liveToken: { ok: true, model: 'gemini-4-live', latencyMs: 210, detail: 'Ephemeral token minted.' },
            search: { ok: true, source: 'Wikipedia Search API fallback', latencyMs: 310, detail: 'Fallback active.' },
            piper: { ok: true, soxAvailable: true, voice: 'en_GB-jenny_dioco-medium', detail: 'Local Piper ready.' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.includes('/api/config/key') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            ok: true,
            keyConfigured: true,
            keyHint: '••••WXYZ',
            keySource: 'file',
            message: 'Gemini API key saved to gitignored .env.server (chmod 600) and activated immediately.',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response('{}', { status: 404 });
    });

    render(<AiServerPanel />);
    await waitFor(() => expect(screen.getByText(/key active \(••••ABCD\)/i)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /test ai connection/i }));
    await waitFor(() => expect(screen.getByText(/live ai test passed/i)).toBeInTheDocument());
    expect(screen.getByText('Gemini Live Token')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /replace \/ manage api key/i }));
    const keyInput = screen.getByPlaceholderText(/paste new gemini_api_key/i);
    expect(keyInput).toHaveAttribute('type', 'password');
    fireEvent.change(keyInput, { target: { value: 'TEST_PLACEHOLDER_KEY_1234567890_WXYZ' } });
    fireEvent.click(screen.getByRole('button', { name: /save & activate/i }));

    await waitFor(() => expect(screen.getByText(/active key: ••••WXYZ/i)).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalled();
  });
});
