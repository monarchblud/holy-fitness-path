import { afterEach, describe, expect, it, vi } from 'vitest';
import { MURIM_MANUALS } from '../domain/manuals';
import { addMemoryItem } from '../domain/memory';
import { createInitialAppState } from '../domain/sampleData';
import { respondToVoiceOrTextPrompt } from '../domain/voiceCommands';
import { fetchCurrentWeatherByCity, getDeviceDateTimeSummary } from '../domain/weather';
import { buildMinimalAiContext } from '../services/aiPromptBuilder';

describe('AI context privacy, weather, device date/time, and murim manuals', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('excludes private journals and skin/health notes unless explicitly consented', () => {
    const state = createInitialAppState('2026-12-21');
    state.reflections = [
      {
        id: 'j1',
        dateKey: '2026-12-21',
        practice: 'journal',
        text: 'SUPER PRIVATE JOURNAL SECRET',
        createdAt: '2026-12-21T08:00:00Z',
        updatedAt: '2026-12-21T08:00:00Z',
      },
    ];
    state.skin = [
      {
        id: 's1',
        dateKey: '2026-12-21',
        tags: ['dryness'],
        note: 'PRIVATE SKIN NOTE',
        updatedAt: '2026-12-21T08:00:00Z',
      },
    ];
    state.memories = addMemoryItem(state.memories, {
      category: 'goal',
      content: 'Pass math quiz calmly',
    }).state;

    const defaultCtx = buildMinimalAiContext(state, 'What are my goals?', '2026-12-21');
    expect(defaultCtx.recentJournals).toBeUndefined();
    expect(defaultCtx.recentSkinNotes).toBeUndefined();
    expect(defaultCtx.relevantMemories?.[0].content).toBe('Pass math quiz calmly');
    expect(JSON.stringify(defaultCtx)).not.toContain('SUPER PRIVATE JOURNAL SECRET');
    expect(JSON.stringify(defaultCtx)).not.toContain('PRIVATE SKIN NOTE');

    // When explicitly opted in, minimal slices appear
    state.aiSettings.shareJournalsConsent = true;
    const optedIn = buildMinimalAiContext(state, 'goals', '2026-12-21');
    expect(optedIn.recentJournals).toHaveLength(1);
  });

  it('handles memory prompts, rescheduling, lighter day, date/time, and weather requests', () => {
    const state = createInitialAppState('2026-12-21');
    state.memories = addMemoryItem(state.memories, {
      category: 'goal',
      content: 'Study steadily without late nights',
    }).state;

    const recall = respondToVoiceOrTextPrompt('What did I say my goals were?', state, '2026-12-21');
    expect(recall.text).toContain('Study steadily without late nights');

    const saveSensitive = respondToVoiceOrTextPrompt(
      'Remember that I struggle with exam anxiety',
      state,
      '2026-12-21',
    );
    expect(saveSensitive.action?.type).toBe('save-memory');
    expect(saveSensitive.action?.memorySensitive).toBe(true);
    expect(state.memories.items).toHaveLength(1); // Not saved until user confirms!

    const move = respondToVoiceOrTextPrompt('Move my reading quest to tomorrow', state, '2026-12-21');
    expect(move.action?.type).toBe('reschedule-quest');
    expect(move.action?.targetDateKey).toBe('2026-12-22');

    const dateReply = respondToVoiceOrTextPrompt('What day is it?', state, '2026-12-21');
    const dt = getDeviceDateTimeSummary();
    expect(dateReply.text).toContain(dt.timeZone);

    const weatherCity = respondToVoiceOrTextPrompt('Weather in Pune', state, '2026-12-21');
    expect(weatherCity.weatherCityQuery).toBe('Pune');

    const notChatGpt = respondToVoiceOrTextPrompt('Are you ChatGPT?', state, '2026-12-21');
    expect(notChatGpt.text).toMatch(/not .*ChatGPT/i);
  });

  it('fetches Open-Meteo weather with attribution and handles network errors cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const s = String(url);
      if (s.includes('geocoding-api.open-meteo.com')) {
        return new Response(
          JSON.stringify({
            results: [{ name: 'Pune', admin1: 'Maharashtra', country: 'India', latitude: 18.52, longitude: 73.85 }],
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          timezone: 'Asia/Kolkata',
          current: {
            time: '2026-12-21T13:30',
            temperature_2m: 27.4,
            apparent_temperature: 26.8,
            relative_humidity_2m: 44,
            wind_speed_10m: 9.2,
            weather_code: 1,
          },
        }),
        { status: 200 },
      );
    });

    const report = await fetchCurrentWeatherByCity('Pune');
    expect(report.sourceName).toBe('Open-Meteo.com');
    expect(report.temperatureC).toBe(27);
    expect(report.observationTime).toBe('2026-12-21T13:30');

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    await expect(fetchCurrentWeatherByCity('Pune')).rejects.toThrow(/Offline/);
  });

  it('keeps murim-inspired manuals free of combat instruction or supernatural promises', () => {
    expect(MURIM_MANUALS.length).toBe(6);
    const text = JSON.stringify(MURIM_MANUALS).toLowerCase();
    expect(text).not.toMatch(/\bsword\b|\bcombat training\b|\bkick\b|\bpunch\b|\bchi blast\b|\bimmortality\b/);
  });
});
