import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialAppState } from '../domain/sampleData';
import { completeQuestForDate } from '../domain/quests';
import { computeQuizXpAwardForDate, getDailyXp, computeLevelSummary } from '../domain/leveling';
import { selectQuizQuestions } from '../domain/quizzes';
import { DEFAULT_FAVORITE_MANHWA, matchThemeFromText, THEME_OPTIONS } from '../domain/themes';
import {
  createDefaultWallpaperState,
  resolveWallpaperForSurface,
} from '../domain/wallpapers';
import { respondToVoiceOrTextPrompt } from '../domain/voiceCommands';
import { createExportEnvelope, validateAndPreviewImport } from '../domain/storage';
import { pitchCentsToBrowserPitch } from '../services/roseTts';
import { HolographicSearchPanel } from '../components/HolographicSearchPanel';
import { RoseOrb } from '../components/RoseOrb';
import { QuizzesView } from '../views/QuizzesView';
import { useAppState } from '../hooks/useAppState';

function QuizzesHarness() {
  const app = useAppState();
  return <QuizzesView app={app} onOpenRose={() => {}} />;
}

describe('Rose and Manhwa Upgrade', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('defaults display name to blank for fresh installs and configures Rose voice matching monarch.py units', () => {
    const state = createInitialAppState('2026-12-21');
    expect(state.preferences.displayName).toBe('');
    expect(state.preferences.voice.speechRate).toBe(0.95);
    expect(state.preferences.voice.pitchCents).toBe(60);
    expect(state.preferences.voice.effect).toBe('soft');
    expect(state.preferences.voice.piperVoice).toBe('en_GB-jenny_dioco-medium');
    expect(pitchCentsToBrowserPitch(60)).toBeCloseTo(1.035, 2);
  });

  it('includes all 6 original manhwa themes and 12 favorite series titles', () => {
    const manhwaThemes = THEME_OPTIONS.filter((t) => t.group === 'manhwa');
    expect(manhwaThemes.map((t) => t.id)).toEqual([
      'shadow-system',
      'murim-sanctuary',
      'regression-archive',
      'hunter-interface',
      'celestial-library',
      'neon-arena',
    ]);
    expect(DEFAULT_FAVORITE_MANHWA.length).toBe(12);
    expect(matchThemeFromText('Change to Murim Sanctuary')?.id).toBe('murim-sanctuary');
    expect(matchThemeFromText('Switch theme to Shadow System')?.id).toBe('shadow-system');
  });

  it('supports natural app actions and factual progress awareness without mutating records', () => {
    const day = '2026-12-21';
    const state = createInitialAppState(day);
    const study = state.quests.find((q) => q.category === 'learning')!;
    const completed = completeQuestForDate(state.quests, state.completions, study.id, day);
    state.quests = completed.quests;
    state.completions = completed.completions;

    const status = respondToVoiceOrTextPrompt('How am I doing today?', state, day);
    expect(status.text).toMatch(/here is your actual snapshot/i);
    expect(status.text).toContain(study.title);
    expect(status.text).toMatch(/Open quests:/i);

    const themeCmd = respondToVoiceOrTextPrompt('Change to Murim Sanctuary', state, day);
    expect(themeCmd.action?.type).toBe('change-theme');
    expect(themeCmd.action?.themeId).toBe('murim-sanctuary');

    const galleryCmd = respondToVoiceOrTextPrompt('Open my wallpaper gallery', state, day);
    expect(galleryCmd.action?.route).toBe('gallery');

    const quizCmd = respondToVoiceOrTextPrompt('Give me a short quiz on logic', state, day);
    expect(quizCmd.action?.type).toBe('open-quiz');
    expect(quizCmd.action?.quizTopic).toBe('logic');

    const searchCmd = respondToVoiceOrTextPrompt('Search Google for photosynthesis', state, day);
    expect(searchCmd.searchQuery).toBe('photosynthesis');

    const manualsCmd = respondToVoiceOrTextPrompt('Open the manuals', state, day);
    expect(manualsCmd.action?.route).toBe('manuals');
  });

  it('resolves separate dashboard and Rose wallpapers and rotates favorites cleanly', () => {
    const wp = createDefaultWallpaperState();
    wp.dashboardWallpaperId = 'misty-temple';
    wp.roseWallpaperId = 'star-sky';
    wp.favoriteIds = ['misty-temple', 'ancient-library'];

    expect(resolveWallpaperForSurface(wp, 'dashboard').id).toBe('misty-temple');
    expect(resolveWallpaperForSurface(wp, 'rose').id).toBe('star-sky');

    wp.rotateFavorites = true;
    expect(resolveWallpaperForSurface(wp, 'dashboard', 0).id).toBe('misty-temple');
    expect(resolveWallpaperForSurface(wp, 'dashboard', 1).id).toBe('ancient-library');
  });

  it('renders holographic search panel with sources, expand, open-original, and close controls', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <HolographicSearchPanel
        onClose={onClose}
        panel={{
          id: 'p1',
          kind: 'search',
          title: 'Web Search Results',
          query: 'photosynthesis',
          summary: 'Plants convert light energy into chemical energy.',
          results: [
            {
              title: 'NASA Earth Observatory',
              url: 'https://earthobservatory.nasa.gov/',
              summary: 'Overview of photosynthesis.',
              date: '2026-03-12',
            },
          ],
          modelUsed: 'gemini-3-flash-preview',
          fetchedAt: '2026-12-21T10:00:00.000Z',
        }}
      />,
    );

    expect(screen.getByText(/NASA Earth Observatory/i)).toBeInTheDocument();
    expect(screen.getByText(/Published: 2026-03-12/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open original source in browser/i })).toHaveAttribute(
      'href',
      'https://earthobservatory.nasa.gov/',
    );
    await user.click(screen.getByRole('button', { name: /expand results panel/i }));
    expect(screen.getByRole('button', { name: /collapse results panel/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close holographic panel/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders RoseOrb state labels cleanly under reduced motion and light performance mode', () => {
    render(
      <RoseOrb
        state="thinking"
        audioLevel={0.4}
        theme="murim-sanctuary"
        reducedMotion
        performanceMode="light"
        effectsEnabled
      />,
    );
    expect(screen.getByText(/Rose • Thinking/i)).toBeInTheDocument();
  });

  it('shares the 30 XP daily cap between quests and interactive quizzes and reviews missed answers', async () => {
    const day = '2026-12-21';
    const state = createInitialAppState(day);
    let res = completeQuestForDate(state.quests, state.completions, state.quests[0].id, day);
    res = completeQuestForDate(res.quests, res.completions, state.quests[1].id, day);
    res = completeQuestForDate(res.quests, res.completions, state.quests[2].id, day);
    expect(getDailyXp(res.completions, day)).toBe(30);
    // Daily cap already hit — quiz awards 0 extra XP
    expect(computeQuizXpAwardForDate(res.completions, [], day, 10)).toBe(0);
    // With 20 quest XP, quiz can award 10 XP up to 30
    expect(computeQuizXpAwardForDate(res.completions.slice(0, 2), [], day, 10)).toBe(10);

    const quizRecord = {
      id: 'q1',
      topic: 'logic' as const,
      difficulty: 'gentle' as const,
      dateKey: day,
      completedAt: new Date().toISOString(),
      score: 4,
      total: 4,
      xpAwarded: 10,
      answers: [],
      source: 'curated' as const,
    };
    expect(computeLevelSummary(res.completions.slice(0, 2), [], [quizRecord]).totalXp).toBe(30);
    expect(selectQuizQuestions('school', 'gentle', 4)).toHaveLength(4);

    // Run a short quiz in QuizzesView and verify missed-answer review
    window.localStorage.clear();
    const user = userEvent.setup();
    render(<QuizzesHarness />);
    await user.click(screen.getByRole('button', { name: /start 4-question/i }));
    // Answer wrong on first question (choice A = '3', correct is '5')
    await user.click(screen.getByRole('button', { name: /^A\./ }));
    expect(screen.getByText(/good try/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /next question/i }));
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getByRole('button', { name: /^B\./ }));
      await user.click(
        screen.getByRole('button', { name: i < 2 ? /next question/i : /finish & review/i }),
      );
    }
    expect(screen.getByText(/review missed answers/i)).toBeInTheDocument();
  });

  it('migrates v2 exports cleanly into v3 while preserving existing displayName and progress', () => {
    const state = createInitialAppState('2026-12-21');
    state.preferences.displayName = 'Asha';
    const env = createExportEnvelope(state);
    env.schemaVersion = 2;
    const preview = validateAndPreviewImport(JSON.stringify(env));
    expect(preview.valid).toBe(true);
    if (preview.valid) {
      expect(preview.state.preferences.displayName).toBe('Asha');
      expect(preview.state.meta.schemaVersion).toBe(4);
      expect(preview.warnings.some((w) => w.includes('v2 backup migrated cleanly to v4'))).toBe(true);
    }
  });
});
