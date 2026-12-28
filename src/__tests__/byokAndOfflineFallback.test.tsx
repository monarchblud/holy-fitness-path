import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { createInitialAppState } from '../domain/sampleData';
import { buildMinimalAiContext } from '../services/aiPromptBuilder';
import { sendPersonalGeminiMessage } from '../services/geminiLiveClient';
import {
  clearPersonalAiSessionKey,
  getPersonalAiKeyHint,
  getPersonalAiSessionKey,
  setPersonalAiSessionKey,
} from '../services/personalAiSessionKey';

describe('Optional individual AI (BYOK session-only) and offline fallback', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearPersonalAiSessionKey();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  it('stores optional personal API key strictly in sessionStorage/memory and never localStorage', () => {
    expect(getPersonalAiSessionKey()).toBe('');
    expect(getPersonalAiKeyHint()).toBeNull();

    setPersonalAiSessionKey('FAKE_VISITOR_SESSION_KEY_1234567890_ABCD');
    expect(getPersonalAiKeyHint()).toBe('••••ABCD');
    // Must NEVER be persisted into localStorage
    const allLocal = JSON.stringify(window.localStorage);
    expect(allLocal).not.toContain('FAKE_VISITOR_SESSION_KEY');
    expect(allLocal).not.toContain('ABCD');

    clearPersonalAiSessionKey();
    expect(getPersonalAiSessionKey()).toBe('');
    expect(getPersonalAiKeyHint()).toBeNull();
  });

  it('calls Google directly with the visitor session key and handles 429 quota without paid billing', async () => {
    const state = createInitialAppState('2026-12-28');
    const ctx = buildMinimalAiContext(state, 'Hello', '2026-12-28');

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'Hi from visitor key!' }] } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const ok = await sendPersonalGeminiMessage(
      'FAKE_VISITOR_KEY_99999999999999999',
      'Hello',
      ctx,
    );
    expect(ok.text).toBe('Hi from visitor key!');
    expect(String(fetchMock.mock.calls[0][0])).toContain('generativelanguage.googleapis.com');

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ error: { message: 'Quota exceeded' } }),
        { status: 429, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    await expect(
      sendPersonalGeminiMessage('FAKE_VISITOR_KEY_99999999999999999', 'Hello', ctx),
    ).rejects.toMatchObject({ errorType: 'quota_exceeded' });
  });

  it('runs Rose offline fallback cleanly with zero remote AI calls when offline', async () => {
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: false,
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const user = userEvent.setup();
    render(<App />);
    const skipBtn = screen.queryByRole('button', { name: /skip for now/i });
    if (skipBtn) await user.click(skipBtn);

    await user.click(screen.getAllByRole('button', { name: /open rose ai assistant/i })[0]);
    expect(screen.getByText(/offline • local rule mode/i)).toBeInTheDocument();

    const input = screen.getByRole('textbox', { name: /message rose/i });
    await user.type(input, 'Can I make today a rest day?');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    expect(
      await screen.findByText(/you can always make today a rest day/i),
    ).toBeInTheDocument();
    // Zero remote network calls attempted while offline
    expect(fetchSpy).not.toHaveBeenCalled();
  }, 15000);
});
