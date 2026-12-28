import { useState } from 'react';
import {
  Bell,
  Download,
  Image as ImageIcon,
  Mic,
  MicOff,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CompanionProviderMode,
  DairyPreference,
  LanguageMode,
  NavRoute,
  PerformanceMode,
  ReducedMotionPref,
  RoseEffectId,
  RoseTtsEngine,
  TextSizeId,
  ThemeId,
  WallpaperFit,
} from '../types/models';
import type { AppController } from '../hooks/useAppState';
import {
  downloadExportFile,
  validateAndPreviewImport,
  type ImportPreview,
} from '../domain/storage';
import { DEFAULT_FAVORITE_MANHWA, THEME_OPTIONS } from '../domain/themes';
import { APP_INFO, APP_PERMISSIONS, LOCAL_VS_SYNC_EXPLANATION } from '../domain/appInfo';
import { DEFAULT_PROFILE_ID } from '../domain/profiles';
import { MAX_CUSTOM_WALLPAPER_BYTES, WALLPAPER_OPTIONS } from '../domain/wallpapers';
import { useVoiceIO } from '../hooks/useVoiceIO';
import { pitchCentsToBrowserPitch, ROSE_EFFECT_LABELS, RosePiperPlayer } from '../services/roseTts';
import { AiServerPanel } from '../components/AiServerPanel';
import { Modal } from '../components/Modal';

interface SettingsViewProps {
  app: AppController;
  onNavigate?: (route: NavRoute) => void;
  onOpenRose?: () => void;
}

export function SettingsView({ app, onNavigate, onOpenRose }: SettingsViewProps) {
  const { state } = app;
  const prefs = state.preferences;
  const { wallpaper, aiSettings } = state;
  const pitchCents = prefs.voice.pitchCents ?? 60;
  const voice = useVoiceIO({
    speechRate: prefs.voice.speechRate,
    pitch: pitchCentsToBrowserPitch(pitchCents),
    preferredVoiceURI: prefs.voice.preferredVoiceURI,
  });

  const [subjectsDraft, setSubjectsDraft] = useState(prefs.studySubjects.join(', '));
  const [hobbiesDraft, setHobbiesDraft] = useState(prefs.favoriteHobbies.join(', '));
  const [manhwaInput, setManhwaInput] = useState('');
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [wallpaperError, setWallpaperError] = useState('');
  const [previewNote, setPreviewNote] = useState('');
  const [newProfileLabel, setNewProfileLabel] = useState('');

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setImportErrors([]);
    setImportPreview(null);
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = validateAndPreviewImport(text);
      if (!result.valid) setImportErrors(result.errors);
      else setImportPreview(result);
    } catch {
      setImportErrors(['Could not read that file. Please try another Daily Path JSON export.']);
    }
  };

  const handleCustomWallpaper = (event: React.ChangeEvent<HTMLInputElement>) => {
    setWallpaperError('');
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setWallpaperError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > MAX_CUSTOM_WALLPAPER_BYTES) {
      setWallpaperError('Image is larger than 2.5 MB. Please choose a smaller file for local storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        app.updateWallpaper({
          selectedId: 'custom',
          customDataUrl: reader.result,
          customFileName: file.name,
          enabled: true,
        });
        app.pushToast('Custom background saved locally on this device.');
      }
    };
    reader.readAsDataURL(file);
  };

  const applyListDrafts = () => {
    const parse = (raw: string) =>
      raw
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 20);
    app.updatePreferences({
      studySubjects: parse(subjectsDraft),
      favoriteHobbies: parse(hobbiesDraft),
    });
    app.pushToast('Updated subjects and hobbies.');
  };

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Settings, Themes & AI Setup</h1>
          <p className="page-subtitle">
            Change every preference anytime. No account, tracking, or paid service is required.
          </p>
        </div>
        <button type="button" className="btn btn-sm" onClick={app.reopenOnboarding}>
          <RefreshCw size={15} aria-hidden="true" />
          <span>Run welcome setup again</span>
        </button>
      </header>

      {/* Theme, Visual Effects & Sound */}
      <section className="card stack-md" aria-labelledby="pref-a11y-heading">
        <div className="row">
          <Sparkles size={19} aria-hidden="true" style={{ color: 'var(--gold)' }} />
          <h2 id="pref-a11y-heading">Theme, effects & accessibility</h2>
        </div>

        <div className="grid-3">
          <div className="field">
            <label htmlFor="set-theme">Color theme</label>
            <select
              id="set-theme"
              className="select"
              value={prefs.theme}
              onChange={(e) => app.updatePreferences({ theme: e.target.value as ThemeId })}
            >
              <optgroup label="Original Manhwa-Inspired Themes">
                {THEME_OPTIONS.filter((t) => t.group === 'manhwa').map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Classic & Light Accessible Themes">
                {THEME_OPTIONS.filter((t) => t.group === 'classic').map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
          <div className="field">
            <label htmlFor="set-text-size">Text size</label>
            <select
              id="set-text-size"
              className="select"
              value={prefs.textSize}
              onChange={(e) => app.updatePreferences({ textSize: e.target.value as TextSizeId })}
            >
              <option value="normal">Normal</option>
              <option value="large">Large</option>
              <option value="xlarge">Extra large</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="set-motion">Motion preference</label>
            <select
              id="set-motion"
              className="select"
              value={prefs.reducedMotion}
              onChange={(e) =>
                app.updatePreferences({ reducedMotion: e.target.value as ReducedMotionPref })
              }
            >
              <option value="system">Match device setting</option>
              <option value="reduce">Reduce motion</option>
              <option value="no-preference">Allow gentle motion</option>
            </select>
          </div>
        </div>

        <div className="grid-auto" role="group" aria-label="Original manhwa-inspired themes">
          {THEME_OPTIONS.filter((t) => t.group === 'manhwa').map((t) => {
            const active = prefs.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                className="card-subtle stack-xs"
                aria-pressed={active}
                onClick={() => app.updatePreferences({ theme: t.id })}
                style={{
                  textAlign: 'left',
                  borderColor: active ? 'var(--accent)' : undefined,
                  borderWidth: active ? 2 : 1,
                }}
              >
                <div
                  style={{
                    height: 36,
                    width: '100%',
                    borderRadius: 'var(--radius-sm)',
                    background: t.swatch,
                    border: '1px solid var(--border)',
                  }}
                />
                <div className="row-between">
                  <strong style={{ fontSize: '0.9rem' }}>{t.name}</strong>
                  {active ? <span className="pill pill-accent">Active</span> : null}
                </div>
                <span className="field-hint">{t.description}</span>
              </button>
            );
          })}
        </div>

        <div className="field" style={{ maxWidth: 360 }}>
          <label htmlFor="set-perf">Performance setting (for slower devices)</label>
          <select
            id="set-perf"
            className="select"
            value={prefs.performanceMode ?? 'standard'}
            onChange={(e) =>
              app.updatePreferences({ performanceMode: e.target.value as PerformanceMode })
            }
          >
            <option value="standard">Standard (full glow, blur & 2,200-point orb)</option>
            <option value="light">Light (reduced blur & 720-point orb for older devices)</option>
          </select>
        </div>

        <div className="stack-xs">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={prefs.visualEffectsEnabled}
              onChange={(e) => app.updatePreferences({ visualEffectsEnabled: e.target.checked })}
            />
            <span>Enable subtle visual effects (completion shimmer, soft rank-up glow)</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={prefs.soundEffectsEnabled}
              onChange={(e) => app.updatePreferences({ soundEffectsEnabled: e.target.checked })}
            />
            <span>Enable gentle chime sound on quest completion (off by default)</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={prefs.showXpAndLevels}
              onChange={(e) => app.updatePreferences({ showXpAndLevels: e.target.checked })}
            />
            <span>Show fictional ranks, XP, daily cap, and levels (turn off gamification anytime)</span>
          </label>
        </div>
      </section>

      {/* Original Fantasy Wallpaper Gallery */}
      <section className="card stack-md" aria-labelledby="wallpaper-heading">
        <div className="row-between">
          <div className="row">
            <ImageIcon size={19} aria-hidden="true" style={{ color: 'var(--violet)' }} />
            <h2 id="wallpaper-heading">Wallpaper gallery</h2>
          </div>
          <label className="checkbox-row" style={{ minHeight: 36, padding: 0 }}>
            <input
              type="checkbox"
              checked={wallpaper.enabled}
              onChange={(e) => app.updateWallpaper({ enabled: e.target.checked })}
            />
            <span>Show background</span>
          </label>
        </div>
        {onNavigate ? (
          <div className="row-wrap">
            <button type="button" className="btn btn-soft btn-sm" onClick={() => onNavigate('gallery')}>
              Open full Character Wallpaper Gallery (favorites, separate Rose background & uploads)
            </button>
          </div>
        ) : null}

        <div className="grid-auto">
          {WALLPAPER_OPTIONS.map((wp) => {
            const active = wallpaper.selectedId === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                className="card-subtle stack-xs"
                onClick={() => app.updateWallpaper({ selectedId: wp.id, enabled: true })}
                aria-pressed={active}
                style={{
                  textAlign: 'left',
                  borderColor: active ? 'var(--gold)' : undefined,
                  borderWidth: active ? 2 : 1,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: 92,
                    borderRadius: 'var(--radius-sm)',
                    backgroundImage: wp.src ? `url("${wp.src}")` : wp.gradient,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    border: '1px solid var(--border)',
                  }}
                />
                <div className="row-between">
                  <strong style={{ fontSize: '0.9rem' }}>{wp.title}</strong>
                  {active ? <span className="pill pill-warm">Active</span> : null}
                </div>
                <span className="field-hint">{wp.subtitle}</span>
                <span className="field-hint" style={{ fontSize: '0.72rem' }}>
                  {wp.attribution} • {wp.license}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="wp-fit">Image fit</label>
            <select
              id="wp-fit"
              className="select"
              value={wallpaper.fit}
              onChange={(e) => app.updateWallpaper({ fit: e.target.value as WallpaperFit })}
            >
              <option value="cover">Fill screen (cover)</option>
              <option value="contain">Fit full scene (contain)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="wp-scrim">
              Text legibility overlay ({Math.round(wallpaper.overlayOpacity * 100)}%)
            </label>
            <input
              id="wp-scrim"
              type="range"
              min={0.25}
              max={0.85}
              step={0.05}
              value={wallpaper.overlayOpacity}
              onChange={(e) => app.updateWallpaper({ overlayOpacity: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="row-wrap">
          <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={15} aria-hidden="true" />
            <span>Upload your own image (max 2.5 MB)</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleCustomWallpaper}
            />
          </label>
          {wallpaper.customDataUrl ? (
            <>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => app.updateWallpaper({ selectedId: 'custom', enabled: true })}
              >
                Use {wallpaper.customFileName || 'custom image'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  app.updateWallpaper({
                    selectedId: 'default',
                    customDataUrl: undefined,
                    customFileName: undefined,
                  })
                }
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Remove custom image</span>
              </button>
            </>
          ) : null}
        </div>
        {wallpaperError ? <p className="field-hint" role="alert">{wallpaperError}</p> : null}
      </section>

      {/* Optional AI & Live Voice Provider Setup */}
      <section className="card stack-md" aria-labelledby="ai-setup-heading">
        <div className="row">
          <Shield size={19} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
          <h2 id="ai-setup-heading">Optional AI & Live Voice setup</h2>
        </div>

        <div className="card-info stack-xs">
          <p>
            <strong>No API key is ever bundled, logged, or stored in persistent browser <code>localStorage</code> or JSON backups.</strong>{' '}
            Daily Path defaults to free, offline-ready <strong>Local Rule Mode</strong> (zero server or payment needed).
            On the public website, each visitor can optionally enter their <strong>own</strong> Gemini API key for the current browser tab only (billed solely to their own Google AI Studio account).
            On your local computer, <code>server/token-server.mjs</code> reads your key from gitignored <code>.env.server</code>.
          </p>
          <p className="field-hint" style={{ color: 'var(--info-ink)' }}>
            Cost note: Gemini offers Free & Paid tiers. Paid Live audio streams incur per-minute
            charges — check current pricing at ai.google.dev before enabling paid billing.
          </p>
        </div>

        <AiServerPanel />

        <div className="grid-2">
          <div className="field">
            <label htmlFor="ai-mode">Conversation provider mode</label>
            <select
              id="ai-mode"
              className="select"
              value={aiSettings.providerMode}
              onChange={(e) =>
                app.updateAiSettings({ providerMode: e.target.value as CompanionProviderMode })
              }
            >
              <option value="local">Local Rule Mode (free, offline default)</option>
              <option value="gemini-live">Gemini Live API (live voice, ephemeral token)</option>
              <option value="custom-ai-proxy">Gemini AI Chat / Custom Proxy (off-browser key)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="ai-weather-city">Default weather city (optional)</label>
            <input
              id="ai-weather-city"
              type="text"
              className="input"
              value={aiSettings.weatherCity ?? ''}
              onChange={(e) => app.updateAiSettings({ weatherCity: e.target.value })}
              placeholder="e.g., Pune, Mumbai, London"
            />
          </div>
        </div>

        {aiSettings.providerMode === 'gemini-live' ? (
          <div className="grid-3">
            <div className="field">
              <label htmlFor="ai-token-url">Token endpoint URL</label>
              <input
                id="ai-token-url"
                type="text"
                className="input"
                value={aiSettings.geminiLiveTokenEndpoint}
                onChange={(e) =>
                  app.updateAiSettings({ geminiLiveTokenEndpoint: e.target.value })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="ai-model">Live model ID</label>
              <select
                id="ai-model"
                className="select"
                value={aiSettings.geminiLiveModel}
                onChange={(e) => app.updateAiSettings({ geminiLiveModel: e.target.value })}
              >
                <option value="gemini-4-live">gemini-4-live (flagship Live)</option>
                <option value="gemini-live-1">gemini-live-1 (Stable GA)</option>
                <option value="gemini-3.8-live">gemini-3.8-live</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="ai-live-voice">Gemini Live voice</label>
              <select
                id="ai-live-voice"
                className="select"
                value={aiSettings.geminiLiveVoice}
                onChange={(e) => app.updateAiSettings({ geminiLiveVoice: e.target.value })}
              >
                <option value="Aoede">Aoede</option>
                <option value="Puck">Puck</option>
                <option value="Charon">Charon</option>
                <option value="Kore">Kore</option>
              </select>
            </div>
          </div>
        ) : null}

        {aiSettings.providerMode === 'custom-ai-proxy' ? (
          <div className="field">
            <label htmlFor="ai-proxy-url">Custom AI proxy endpoint URL</label>
            <input
              id="ai-proxy-url"
              type="text"
              className="input"
              value={aiSettings.customChatProxyEndpoint}
              onChange={(e) => app.updateAiSettings({ customChatProxyEndpoint: e.target.value })}
            />
          </div>
        ) : null}

        <div className="stack-xs">
          <span className="field-label">Remote context sharing permissions (only if remote AI enabled)</span>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={aiSettings.shareQuestsContext}
              onChange={(e) => app.updateAiSettings({ shareQuestsContext: e.target.checked })}
            />
            <span>Share today’s planned, completed, and skipped quest titles</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={aiSettings.shareMemoriesContext}
              onChange={(e) => app.updateAiSettings({ shareMemoriesContext: e.target.checked })}
            />
            <span>Share only relevant explicitly saved memories</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={aiSettings.shareJournalsConsent}
              onChange={(e) => app.updateAiSettings({ shareJournalsConsent: e.target.checked })}
            />
            <span>Opt in to sharing recent private journal entries (off by default)</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={aiSettings.shareHealthNotesConsent}
              onChange={(e) => app.updateAiSettings({ shareHealthNotesConsent: e.target.checked })}
            />
            <span>Opt in to sharing recent skin/comfort notes (off by default)</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={aiSettings.enableLiveWebSearchTool}
              onChange={(e) => app.updateAiSettings({ enableLiveWebSearchTool: e.target.checked })}
            />
            <span>Enable Google Search grounding tool in Gemini Live sessions</span>
          </label>
          <p className="field-hint">
            Camera data is never sent to any remote AI provider under any setting.
          </p>
        </div>
      </section>

      {/* Personal preferences */}
      <section className="card stack-md" aria-labelledby="pref-personal-heading">
        <h2 id="pref-personal-heading">Your preferences</h2>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="set-name">Display name or nickname</label>
            <input
              id="set-name"
              type="text"
              className="input"
              value={prefs.displayName}
              onChange={(e) => app.updatePreferences({ displayName: e.target.value })}
              placeholder="Optional"
              maxLength={60}
            />
          </div>
          <div className="field">
            <label htmlFor="set-minutes">Comfortable daily time (minutes)</label>
            <input
              id="set-minutes"
              type="number"
              className="input"
              min={10}
              max={240}
              value={prefs.availableMinutesPerDay}
              onChange={(e) =>
                app.updatePreferences({
                  availableMinutesPerDay: Math.max(10, Math.min(240, Number(e.target.value) || 45)),
                })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="set-subjects">Study subjects (comma-separated)</label>
            <input
              id="set-subjects"
              type="text"
              className="input"
              value={subjectsDraft}
              onChange={(e) => setSubjectsDraft(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="set-hobbies">Favorite hobbies (comma-separated)</label>
            <input
              id="set-hobbies"
              type="text"
              className="input"
              value={hobbiesDraft}
              onChange={(e) => setHobbiesDraft(e.target.value)}
            />
          </div>
        </div>
        <div>
          <button type="button" className="btn btn-sm" onClick={applyListDrafts}>
            Save subjects & hobbies
          </button>
        </div>

        <hr className="divider" />

        <div className="stack-sm">
          <div className="row-between">
            <h3>Favorite manhwa / series inspiration list</h3>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                app.updatePreferences({ favoriteManhwa: [...DEFAULT_FAVORITE_MANHWA] });
                app.pushToast('Restored default favorite series list.');
              }}
            >
              Restore defaults
            </button>
          </div>
          <p className="field-hint">
            Includes alternate English names. Edit or add series anytime — no copyrighted panels or
            external scraping are bundled.
          </p>
          <div className="row-wrap" style={{ gap: '0.4rem' }}>
            {(prefs.favoriteManhwa ?? []).map((title) => (
              <span key={title} className="pill" style={{ gap: '0.35rem' }}>
                <span>{title}</span>
                <button
                  type="button"
                  aria-label={`Remove ${title}`}
                  onClick={() =>
                    app.updatePreferences({
                      favoriteManhwa: (prefs.favoriteManhwa ?? []).filter((t) => t !== title),
                    })
                  }
                  style={{
                    border: 0,
                    background: 'transparent',
                    padding: 0,
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="row" style={{ gap: '0.5rem', maxWidth: 460 }}>
            <input
              type="text"
              className="input"
              aria-label="Add favorite manhwa title"
              value={manhwaInput}
              onChange={(e) => setManhwaInput(e.target.value)}
              placeholder="Add another series title…"
              maxLength={80}
            />
            <button
              type="button"
              className="btn btn-sm"
              disabled={!manhwaInput.trim()}
              onClick={() => {
                const next = manhwaInput.trim();
                if (!next) return;
                const current = prefs.favoriteManhwa ?? [];
                if (!current.some((t) => t.toLowerCase() === next.toLowerCase())) {
                  app.updatePreferences({ favoriteManhwa: [...current, next] });
                }
                setManhwaInput('');
              }}
            >
              Add
            </button>
          </div>
        </div>

        <hr className="divider" />

        <div className="grid-2">
          <div className="field">
            <label htmlFor="set-dairy">Vegetarian food preference (always egg-free)</label>
            <select
              id="set-dairy"
              className="select"
              value={prefs.dairyPreference}
              onChange={(e) =>
                app.updatePreferences({ dairyPreference: e.target.value as DairyPreference })
              }
            >
              <option value="dairy-welcome">Dairy welcome (egg-free vegetarian)</option>
              <option value="plant-based">Fully plant-based (egg-free and dairy-free)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="set-lang">Reflection language style</label>
            <select
              id="set-lang"
              className="select"
              value={prefs.languageMode}
              onChange={(e) =>
                app.updatePreferences({ languageMode: e.target.value as LanguageMode })
              }
            >
              <option value="secular">Secular language</option>
              <option value="personal">Personally meaningful language</option>
            </select>
          </div>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={prefs.includeSpiritual}
            onChange={(e) => app.updatePreferences({ includeSpiritual: e.target.checked })}
          />
          <span>Show optional prayer / spiritual pause choice in Reflection</span>
        </label>

        {prefs.includeSpiritual || prefs.languageMode === 'personal' ? (
          <div className="field" style={{ maxWidth: 360 }}>
            <label htmlFor="set-tradition">Chosen tradition (optional — never assumed)</label>
            <input
              id="set-tradition"
              type="text"
              className="input"
              value={prefs.chosenTradition ?? ''}
              onChange={(e) => app.updatePreferences({ chosenTradition: e.target.value })}
              placeholder="Leave blank or name a tradition you choose"
            />
          </div>
        ) : null}
      </section>

      {/* Rose voice & spoken responses */}
      <section className="card stack-md" aria-labelledby="pref-voice-heading">
        <div className="row-between">
          <div className="row">
            <Mic size={19} aria-hidden="true" />
            <h2 id="pref-voice-heading">Rose voice & spoken responses</h2>
          </div>
          {onOpenRose ? (
            <button type="button" className="btn btn-soft btn-sm" onClick={onOpenRose}>
              Open Rose orb
            </button>
          ) : null}
        </div>

        <p className="field-hint">
          Default Rose local voice matches <code>monarch.py</code>: Piper{' '}
          <code>en_GB-jenny_dioco-medium</code>, speed <code>0.95</code>, pitch{' '}
          <code>+60 cents</code> (SoX), and effect <code>soft</code> (SoX <code>reverb 12</code>).
          Gemini Live uses built-in cloud voices (such as <code>{aiSettings.geminiLiveVoice}</code>)
          which differ in timbre from local Piper.
        </p>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="set-tts-engine">Spoken voice engine</label>
            <select
              id="set-tts-engine"
              className="select"
              value={prefs.voice.ttsEngine ?? 'auto'}
              onChange={(e) =>
                app.updatePreferences({
                  voice: { ...prefs.voice, ttsEngine: e.target.value as RoseTtsEngine },
                })
              }
            >
              <option value="auto">Auto (Local Piper+SoX when available, then browser)</option>
              <option value="piper-local">Local Piper (en_GB-jenny_dioco-medium)</option>
              <option value="browser">Browser speechSynthesis fallback</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="set-rose-fx">Voice effect (SoX on local Piper)</label>
            <select
              id="set-rose-fx"
              className="select"
              value={prefs.voice.effect ?? 'soft'}
              onChange={(e) =>
                app.updatePreferences({
                  voice: { ...prefs.voice, effect: e.target.value as RoseEffectId },
                })
              }
            >
              {(Object.keys(ROSE_EFFECT_LABELS) as RoseEffectId[]).map((eff) => (
                <option key={eff} value={eff}>
                  {ROSE_EFFECT_LABELS[eff].label} — {ROSE_EFFECT_LABELS[eff].detail}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="set-rose-speed">Speed ({prefs.voice.speechRate.toFixed(2)}×)</label>
            <input
              id="set-rose-speed"
              type="range"
              min={0.75}
              max={1.25}
              step={0.05}
              value={prefs.voice.speechRate}
              onChange={(e) =>
                app.updatePreferences({
                  voice: { ...prefs.voice, speechRate: Number(e.target.value) },
                })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="set-rose-pitch">
              Pitch ({pitchCents >= 0 ? `+${pitchCents}` : pitchCents} cents)
            </label>
            <input
              id="set-rose-pitch"
              type="range"
              min={-300}
              max={250}
              step={15}
              value={pitchCents}
              onChange={(e) =>
                app.updatePreferences({
                  voice: { ...prefs.voice, pitchCents: Number(e.target.value) },
                })
              }
            />
          </div>
        </div>

        <div className="row-wrap">
          <span className="pill">
            {prefs.voice.microphoneConsentGiven
              ? 'Microphone consent saved'
              : 'Microphone consent not granted (text-only)'}
          </span>
          {prefs.voice.microphoneConsentGiven ? (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                app.updatePreferences({
                  voice: { ...prefs.voice, microphoneConsentGiven: false },
                });
                app.pushToast('Microphone consent revoked.');
              }}
            >
              <MicOff size={15} aria-hidden="true" />
              <span>Revoke mic consent</span>
            </button>
          ) : null}
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={prefs.voice.spokenResponsesEnabled}
            onChange={(e) => {
              if (!e.target.checked) voice.stopSpeaking();
              app.updatePreferences({
                voice: { ...prefs.voice, spokenResponsesEnabled: e.target.checked },
              });
            }}
          />
          <span>Speak Rose’s replies aloud automatically</span>
        </label>

        <div className="row-wrap">
          <button
            type="button"
            className="btn btn-sm"
            onClick={async () => {
              setPreviewNote('');
              const sample = `Hello ${prefs.displayName || 'there'}. I am Rose. Choose what fits today — rest is a valid choice.`;
              const engine = prefs.voice.ttsEngine ?? 'auto';
              if (engine !== 'browser') {
                const player = new RosePiperPlayer();
                const res = await player.play({
                  text: sample,
                  voice: prefs.voice.piperVoice ?? 'en_GB-jenny_dioco-medium',
                  speed: prefs.voice.speechRate,
                  pitchCents,
                  effect: prefs.voice.effect ?? 'soft',
                });
                if (res.ok) {
                  setPreviewNote(
                    `Played via local Piper (${res.appliedEffects?.join(' + ') || 'clean'}).`,
                  );
                  return;
                }
              }
              voice.speak(sample);
              setPreviewNote(
                'Played via browser speechSynthesis (differs from Piper timbre).',
              );
            }}
          >
            <Volume2 size={15} aria-hidden="true" />
            <span>Preview Rose voice</span>
          </button>
          {voice.isSpeaking ? (
            <button type="button" className="btn btn-caution btn-sm" onClick={voice.stopSpeaking}>
              <VolumeX size={15} aria-hidden="true" />
              <span>Stop speaking</span>
            </button>
          ) : null}
          {previewNote ? <span className="field-hint">{previewNote}</span> : null}
        </div>
      </section>

      {/* Reminders */}
      <section className="card stack-md" aria-labelledby="pref-rem-heading">
        <div className="row">
          <Bell size={19} aria-hidden="true" />
          <h2 id="pref-rem-heading">Opt-in reminders</h2>
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={prefs.reminders.enabled}
            onChange={(e) =>
              app.updatePreferences({
                reminders: { ...prefs.reminders, enabled: e.target.checked },
              })
            }
          />
          <span>Enable one gentle in-app reminder per day (easy to turn off anytime)</span>
        </label>

        {prefs.reminders.enabled ? (
          <div className="grid-2">
            <div className="field">
              <label htmlFor="rem-time">Preferred time</label>
              <input
                id="rem-time"
                type="time"
                className="input"
                value={prefs.reminders.time}
                onChange={(e) =>
                  app.updatePreferences({
                    reminders: { ...prefs.reminders, time: e.target.value },
                  })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="rem-label">Gentle reminder text</label>
              <input
                id="rem-label"
                type="text"
                className="input"
                value={prefs.reminders.label}
                onChange={(e) =>
                  app.updatePreferences({
                    reminders: { ...prefs.reminders, label: e.target.value },
                  })
                }
                maxLength={120}
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* Data & Privacy */}
      <section className="card stack-md" aria-labelledby="pref-data-heading">
        <div className="row">
          <Shield size={19} aria-hidden="true" />
          <h2 id="pref-data-heading">Data, backups & privacy</h2>
        </div>

        <div className="card-info">
          <p>
            <strong>Local progress vs optional cross-device sync:</strong>{' '}
            {LOCAL_VS_SYNC_EXPLANATION.localSummary}
          </p>
          <p className="field-hint" style={{ color: 'var(--info-ink)', marginTop: '0.35rem' }}>
            {LOCAL_VS_SYNC_EXPLANATION.syncFutureSummary}
          </p>
        </div>

        {/* Independent local user profiles */}
        <div className="card-subtle stack-sm" aria-labelledby="profiles-heading">
          <div className="row-between" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
            <h3 id="profiles-heading">Independent user profiles ({app.profileRegistry.profiles.length})</h3>
            <span className="pill">
              App v{APP_INFO.version}
            </span>
          </div>
          <p className="field-hint">
            Each profile keeps completely independent quests, XP, levels, quizzes, study logs,
            movement preferences, skin check-ins, journals, Rose chats, themes, and wallpapers.
            A new installation always starts fresh with onboarding.
          </p>

          <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
            {app.profileRegistry.profiles.map((prof) => {
              const isActive = prof.id === app.activeProfileId;
              return (
                <li key={prof.id} className="row-between" style={{ gap: '0.45rem', flexWrap: 'wrap' }}>
                  <div className="row" style={{ gap: '0.4rem' }}>
                    <strong>{prof.label}</strong>
                    {isActive ? <span className="pill pill-accent">Active</span> : null}
                  </div>
                  <div className="row-wrap" style={{ gap: '0.35rem' }}>
                    {!isActive ? (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => app.switchProfile(prof.id)}
                      >
                        Switch
                      </button>
                    ) : null}
                    {prof.id !== DEFAULT_PROFILE_ID && app.profileRegistry.profiles.length > 1 ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => app.deleteProfile(prof.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="row-wrap" style={{ gap: '0.45rem' }}>
            <input
              type="text"
              className="input"
              aria-label="New independent profile name"
              value={newProfileLabel}
              onChange={(e) => setNewProfileLabel(e.target.value)}
              placeholder="New profile label (e.g., Alex, Guest)…"
              maxLength={48}
              style={{ flex: 1, minWidth: 200 }}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                app.createProfile(newProfileLabel || `User ${app.profileRegistry.profiles.length + 1}`);
                setNewProfileLabel('');
              }}
            >
              Create fresh profile
            </button>
          </div>
        </div>

        {/* Permissions disclosure for Android / Google Play */}
        <div className="card-subtle stack-xs">
          <h3>App permissions & privacy ({APP_INFO.name} v{APP_INFO.version})</h3>
          <ul className="stack-xs" style={{ listStyle: 'none', padding: 0 }}>
            {APP_PERMISSIONS.map((perm) => (
              <li key={perm.permission} className="field-hint">
                <strong>{perm.permission}</strong> ({perm.required ? 'Required' : 'Optional'}):{' '}
                {perm.reason}
              </li>
            ))}
          </ul>
          <p className="field-hint">
            Android packaging config: <code>capacitor.config.ts</code> • Release guides:{' '}
            <code>WEB-RELEASE-GUIDE.md</code> &amp; <code>ANDROID_RELEASE_GUIDE.md</code> •{' '}
            <a href="./privacy.html" target="_blank" rel="noopener noreferrer">
              Open full Privacy Information page
            </a>
          </p>
        </div>

        <div className="row-wrap">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              downloadExportFile(state);
              app.pushToast('Downloaded your Daily Path JSON backup.');
            }}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export backup (.json)</span>
          </button>

          <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={15} aria-hidden="true" />
            <span>Import backup (.json)</span>
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={handleFileImport}
            />
          </label>

          {state.meta.sampleDataPresent ? (
            <button type="button" className="btn btn-sm" onClick={app.removeSampleItems}>
              Remove sample starter items
            </button>
          ) : null}

          <button
            type="button"
            className="btn btn-caution btn-sm"
            onClick={() => {
              setDeleteConfirmText('');
              setDeleteDialogOpen(true);
            }}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Delete all local data</span>
          </button>
        </div>

        {importErrors.length > 0 ? (
          <div className="card-caution stack-xs" role="alert">
            <strong>Backup could not be imported:</strong>
            <ul>
              {importErrors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <Modal
        open={Boolean(importPreview)}
        wide
        title="Preview backup before replacing data"
        description="Nothing has been overwritten yet. Review the contents below before importing."
        onClose={() => setImportPreview(null)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setImportPreview(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (importPreview) {
                  app.replaceAllWithImport(importPreview.state);
                  setImportPreview(null);
                }
              }}
            >
              Replace current data with backup
            </button>
          </>
        }
      >
        {importPreview ? (
          <div className="stack-md">
            <div className="grid-2">
              <div className="card-subtle"><strong>Display name:</strong> {importPreview.displayName}</div>
              <div className="card-subtle"><strong>Food mode:</strong> {importPreview.dairyPreference}</div>
              <div className="card-subtle"><strong>Exported:</strong> {importPreview.exportedAt}</div>
              <div className="card-subtle"><strong>Schema version:</strong> v{importPreview.schemaVersion}</div>
            </div>
            <ul className="muted">
              <li>{importPreview.counts.quests} quests & {importPreview.counts.completions} active completions</li>
              <li>{importPreview.counts.focusSessions} confirmed focus sessions</li>
              <li>{importPreview.counts.studyTasks} study tasks & {importPreview.counts.books} books</li>
              <li>{importPreview.counts.hobbies} hobbies & {importPreview.counts.movementLogs} movement notes</li>
              <li>{importPreview.counts.skinCheckIns} skin check-ins & {importPreview.counts.journalEntries} journal entries</li>
              <li>{importPreview.counts.memories} durable memories & {importPreview.counts.conversationMessages} chat messages</li>
            </ul>
            {importPreview.warnings.length > 0 ? (
              <div className="card-warm stack-xs">
                <strong>Validation notes:</strong>
                <ul>
                  {importPreview.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={deleteDialogOpen}
        title="Delete all local data?"
        description="This permanently removes your Daily Path data from this browser. Export a backup first if you might want it later."
        onClose={() => setDeleteDialogOpen(false)}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setDeleteDialogOpen(false)}>
              Keep my data
            </button>
            <button
              type="button"
              className="btn btn-caution"
              disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
              onClick={() => {
                app.wipeAllData();
                setDeleteDialogOpen(false);
                setDeleteConfirmText('');
              }}
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>Delete everything</span>
            </button>
          </>
        }
      >
        <div className="field">
          <label htmlFor="delete-confirm-input">Type DELETE to confirm</label>
          <input
            id="delete-confirm-input"
            type="text"
            className="input"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="DELETE"
            autoComplete="off"
          />
        </div>
      </Modal>
    </div>
  );
}
