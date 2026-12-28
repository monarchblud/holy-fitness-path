import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Brain,
  Check,
  CloudSun,
  ExternalLink,
  MapPin,
  Mic,
  MicOff,
  Palette,
  Radio,
  RotateCcw,
  Search,
  Send,
  Settings,
  Square,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  CompanionProviderMode,
  ConversationActionPayload,
  ConversationMessage,
  ConversationSourceLink,
  HolographicPanelData,
  MemoryCategory,
  NavRoute,
  QuizTopic,
  RoseEffectId,
  RoseTtsEngine,
} from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useVoiceIO } from '../hooks/useVoiceIO';
import { addDays, toLocalDateKey } from '../domain/dates';
import { createId } from '../domain/quests';
import { getThemeMeta, THEME_OPTIONS } from '../domain/themes';
import { startTimer, pauseTimer, stopForToday } from '../domain/timer';
import { analyzePatterns } from '../domain/patterns';
import {
  fetchCurrentWeatherByCity,
  fetchCurrentWeatherByCoords,
  formatWeatherReply,
  getDeviceDateTimeSummary,
} from '../domain/weather';
import {
  buildVoiceContextSnapshot,
  findMatchingQuestsForQuery,
  respondToVoiceOrTextPrompt,
  VOICE_QUICK_PROMPTS,
} from '../domain/voiceCommands';
import { buildMinimalAiContext } from '../services/aiPromptBuilder';
import {
  AiProxyError,
  GeminiLiveClient,
  runRoseWebSearch,
  sendCustomAiProxyMessage,
  sendPersonalGeminiMessage,
  type AiErrorType,
  type LiveConnectionState,
  type LiveToolCall,
} from '../services/geminiLiveClient';
import { getPersonalAiSessionKey } from '../services/personalAiSessionKey';
import {
  pitchCentsToBrowserPitch,
  ROSE_EFFECT_LABELS,
  RosePiperPlayer,
} from '../services/roseTts';
import { AiServerPanel } from './AiServerPanel';
import { HolographicSearchPanel } from './HolographicSearchPanel';
import { Modal } from './Modal';
import { RoseOrb, type RoseOrbState } from './RoseOrb';
import { VoiceConsentBox } from './VoiceConsentBox';
import { WallpaperLayer } from './WallpaperLayer';

interface RoseExperienceProps {
  open: boolean;
  app: AppController;
  onClose: () => void;
  onNavigate: (
    route: NavRoute,
    options?: { quizTopic?: QuizTopic; tutorialActivityId?: string },
  ) => void;
}

const VALID_NAV_ROUTES = new Set<NavRoute>([
  'today',
  'quests',
  'calendar',
  'journal30',
  'manuals',
  'quizzes',
  'gallery',
  'study',
  'hobbies',
  'movement',
  'skin',
  'food',
  'reflect',
  'progress',
  'memory',
  'resources',
  'settings',
]);

function makeWelcomeMessage(displayName: string): ConversationMessage {
  return {
    id: 'rose-welcome',
    sender: 'assistant',
    text: `${displayName ? `Good to see you, ${displayName}.` : 'Good to see you.'} I am Rose, Daily Path’s automated AI assistant. Ask how you are doing today, open your last exercise tutorial, check what to study next, switch themes, launch a quick quiz, or look something up with source links — by voice or text.`,
    via: 'text',
    origin: 'system',
    createdAt: new Date(0).toISOString(),
    tone: 'calm',
  };
}

function originLabel(msg: ConversationMessage): string {
  if (msg.sender === 'user') return msg.via === 'voice' ? 'You (voice)' : 'You';
  switch (msg.origin) {
    case 'gemini-live':
      return `Rose • Gemini Live (${msg.modelUsed || 'live'})`;
    case 'ai-proxy':
      return `Rose • Gemini AI (${msg.modelUsed || 'auto'})`;
    case 'search':
      return `Rose • Web Search (${msg.modelUsed || 'grounded'})`;
    case 'weather':
      return 'Rose • Weather (Open-Meteo)';
    case 'local':
      return 'Rose • Local Rule Mode';
    default:
      return 'Rose • System';
  }
}

export function RoseExperience({ open, app, onClose, onNavigate }: RoseExperienceProps) {
  const { state } = app;
  const isOnline = useOnlineStatus();
  const prefs = state.preferences;
  const voicePrefs = prefs.voice;
  const aiSettings = state.aiSettings;
  const isMuted = Boolean(voicePrefs.muted);
  const displayName = prefs.displayName.trim();
  const pitchCents = voicePrefs.pitchCents ?? 60;
  const speechRate = voicePrefs.speechRate ?? 0.95;
  const voiceEffect: RoseEffectId = voicePrefs.effect ?? 'soft';
  const ttsEngine: RoseTtsEngine = voicePrefs.ttsEngine ?? 'auto';
  const piperVoice = voicePrefs.piperVoice ?? 'en_GB-jenny_dioco-medium';

  const [todayKey, setTodayKey] = useState(() => toLocalDateKey());
  const [textInput, setTextInput] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [consentPromptOpen, setConsentPromptOpen] = useState(false);
  const [remoteConsentPromptOpen, setRemoteConsentPromptOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [piperSpeaking, setPiperSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [holoPanel, setHoloPanel] = useState<HolographicPanelData | null>(null);
  const [liveState, setLiveState] = useState<LiveConnectionState>('disconnected');
  const [liveError, setLiveError] = useState('');
  const [remoteError, setRemoteError] = useState<{
    errorType: AiErrorType;
    message: string;
    retryAtMs?: number;
    failedPrompt?: string;
    sharedQuotaSuspected?: boolean;
    triedModels?: string[];
  } | null>(null);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [streamingDraft, setStreamingDraft] = useState('');
  const [ttsNotice, setTtsNotice] = useState('');
  const [serverHealth, setServerHealth] = useState<{
    checked: boolean;
    ok: boolean;
    keyConfigured: boolean;
    chatModel?: string;
    liveModel?: string;
    piperAvailable?: boolean;
    soxAvailable?: boolean;
    searchAvailable?: boolean;
  }>({ checked: false, ok: false, keyConfigured: false });

  const stateRef = useRef(state);
  stateRef.current = state;
  const logRef = useRef<HTMLDivElement | null>(null);
  const liveClientRef = useRef<GeminiLiveClient | null>(null);
  const piperRef = useRef<RosePiperPlayer | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const streamingMsgRef = useRef('');
  const streamingSourcesRef = useRef<ConversationSourceLink[]>([]);

  // Probe local optional AI/token/Piper server health only on localhost (avoids 404/HTML noise on public static hosting).
  useEffect(() => {
    if (!open || !isOnline) return;
    const isLocalHost =
      typeof window !== 'undefined' &&
      /^(localhost|127\.0\.0\.1|\[\:\:1\])$/i.test(window.location.hostname);
    if (!isLocalHost) {
      setServerHealth({ checked: true, ok: false, keyConfigured: false });
      return;
    }
    let cancelled = false;
    fetch('/api/health')
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        return res.ok && ct.includes('application/json') ? res.json() : null;
      })
      .then(
        (
          data: {
            ok?: boolean;
            keyConfigured?: boolean;
            chatModel?: string;
            liveModel?: string;
            piperAvailable?: boolean;
            soxAvailable?: boolean;
            searchAvailable?: boolean;
          } | null,
        ) => {
          if (cancelled) return;
          setServerHealth({
            checked: true,
            ok: Boolean(data?.ok),
            keyConfigured: Boolean(data?.keyConfigured),
            chatModel: data?.chatModel,
            liveModel: data?.liveModel,
            piperAvailable: Boolean(data?.piperAvailable),
            soxAvailable: Boolean(data?.soxAvailable),
            searchAvailable: Boolean(data?.searchAvailable),
          });
        },
      )
      .catch(() => {
        if (!cancelled) {
          setServerHealth({ checked: true, ok: false, keyConfigured: false });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, isOnline]);

  // Respect provider Retry-After timing with a visible calm countdown (no auto-retry spam)
  useEffect(() => {
    if (!remoteError?.retryAtMs) {
      setCooldownRemaining(0);
      return undefined;
    }
    const update = () => {
      const secs = Math.max(0, Math.ceil((remoteError.retryAtMs! - Date.now()) / 1000));
      setCooldownRemaining(secs);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [remoteError]);

  // Keep date synced across midnight or focus
  useEffect(() => {
    const refreshDate = () => setTodayKey(toLocalDateKey());
    if (open) refreshDate();
    document.addEventListener('visibilitychange', refreshDate);
    window.addEventListener('focus', refreshDate);
    const id = window.setInterval(refreshDate, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', refreshDate);
      window.removeEventListener('focus', refreshDate);
      window.clearInterval(id);
    };
  }, [open]);

  const transcript = useMemo(
    () => (state.conversation.length > 0 ? state.conversation : [makeWelcomeMessage(displayName)]),
    [state.conversation, displayName],
  );

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [transcript, streamingDraft, open]);

  // Instantiate Piper player lazily
  if (!piperRef.current && typeof window !== 'undefined') {
    piperRef.current = new RosePiperPlayer();
  }

  const handleUserTurnRef = useRef<(raw: string, via: 'voice' | 'text') => void>(() => {});

  const voice = useVoiceIO({
    speechRate,
    pitch: pitchCentsToBrowserPitch(pitchCents),
    preferredVoiceURI: voicePrefs.preferredVoiceURI,
    muted: isMuted,
    onFinalTranscript: (spoken) => {
      handleUserTurnRef.current(spoken, 'voice');
    },
  });

  const stopAllAudio = useCallback(() => {
    piperRef.current?.stop();
    setPiperSpeaking(false);
    voice.stopSpeaking();
    liveClientRef.current?.interruptPlayback();
    setAudioLevel(0);
  }, [voice]);

  const speakWithRose = useCallback(
    async (text: string, optionsOverride?: { ignoreMute?: boolean }) => {
      setTtsNotice('');
      if (isMuted && !optionsOverride?.ignoreMute) return;
      if (!voicePrefs.spokenResponsesEnabled && !optionsOverride?.ignoreMute) return;

      // Stop mic & prior playback before speaking
      voice.stopListening();
      piperRef.current?.stop();
      voice.stopSpeaking();

      const shouldTryPiper =
        ttsEngine === 'piper-local' ||
        (ttsEngine === 'auto' && Boolean(serverHealth.piperAvailable));

      if (shouldTryPiper) {
        const res = await piperRef.current!.play(
          { text, voice: piperVoice, speed: speechRate, pitchCents, effect: voiceEffect },
          {
            onStart: () => setPiperSpeaking(true),
            onLevel: (lvl) => setAudioLevel(lvl),
            onEnd: () => {
              setPiperSpeaking(false);
              setAudioLevel(0);
            },
          },
        );
        if (res.ok) {
          setTtsNotice(
            `Speaking via local Piper (${piperVoice}${res.appliedEffects?.length ? `, ${res.appliedEffects.join(' + ')}` : ''}).`,
          );
          return;
        }
        if (res.error === 'cancelled') return;
        if (ttsEngine === 'piper-local') {
          setTtsNotice('Local Piper TTS was unavailable — fell back to browser speech.');
        }
      }

      const spoke = voice.speak(text, optionsOverride);
      if (spoke && ttsEngine === 'browser') {
        setTtsNotice('Using browser speechSynthesis (approximate pitch; differs from Piper timbre).');
      }
    },
    [
      isMuted,
      voicePrefs.spokenResponsesEnabled,
      voice,
      ttsEngine,
      serverHealth.piperAvailable,
      piperVoice,
      speechRate,
      pitchCents,
      voiceEffect,
    ],
  );

  // Sync mute state into live client and active Piper/browser playback
  useEffect(() => {
    liveClientRef.current?.setMuted(isMuted);
    if (isMuted) {
      piperRef.current?.stop();
      setPiperSpeaking(false);
      voice.stopSpeaking();
      setAudioLevel(0);
    }
  }, [isMuted, voice]);

  // Teardown when closing overlay or hiding tab
  useEffect(() => {
    if (!open) {
      voice.stopListening();
      stopAllAudio();
      abortRef.current?.abort();
      liveClientRef.current?.disconnect();
      setDrawerOpen(false);
    }
  }, [open, voice, stopAllAudio]);

  useEffect(() => {
    const onHidden = () => {
      if (document.hidden) {
        voice.stopListening();
        stopAllAudio();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        if (drawerOpen) setDrawerOpen(false);
        else if (consentPromptOpen) setConsentPromptOpen(false);
        else if (remoteConsentPromptOpen) setRemoteConsentPromptOpen(false);
        else onClose();
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, drawerOpen, consentPromptOpen, remoteConsentPromptOpen, onClose, voice, stopAllAudio]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      piperRef.current?.stop();
      liveClientRef.current?.disconnect();
    };
  }, []);

  const appendAssistantMessage = useCallback(
    (
      msg: Omit<ConversationMessage, 'id' | 'sender' | 'createdAt' | 'via'>,
      shouldSpeak = true,
    ) => {
      const full: ConversationMessage = {
        ...msg,
        id: createId('msg'),
        sender: 'assistant',
        via: 'text',
        createdAt: new Date().toISOString(),
      };
      app.appendConversation([full]);
      if (shouldSpeak && liveState !== 'speaking' && liveState !== 'listening') {
        void speakWithRose(full.text);
      }
    },
    [app, liveState, speakWithRose],
  );

  const executeLiveToolCall = useCallback(
    async (call: LiveToolCall): Promise<Record<string, unknown>> => {
      const latest = stateRef.current;
      const dateKey = toLocalDateKey();
      const snap = buildVoiceContextSnapshot(latest, dateKey);

      switch (call.name) {
        case 'get_today_quests': {
          const doneIds = new Set(snap.completedToday.map((c) => c.questId));
          return {
            dateKey,
            planned: snap.plannedQuests.map((q) => ({ id: q.id, title: q.title })),
            completed: snap.completedToday,
            open: snap.plannedQuests.filter((q) => !doneIds.has(q.id)).map((q) => q.title),
            skipped: snap.skippedToday.map((q) => q.title),
          };
        }
        case 'get_current_datetime':
          return getDeviceDateTimeSummary();
        case 'get_weather': {
          const city = String(call.args.city ?? latest.aiSettings.weatherCity ?? '').trim();
          if (!city) return { error: 'No city provided.' };
          try {
            const report = await fetchCurrentWeatherByCity(city);
            setHoloPanel({
              id: createId('holo'),
              kind: 'weather',
              title: `Weather • ${report.locationLabel}`,
              summary: formatWeatherReply(report),
              results: [
                {
                  title: 'Open-Meteo Weather API (CC BY 4.0)',
                  url: report.sourceUrl,
                  summary: `${report.temperatureC}°C, ${report.condition}, humidity ${report.humidityPercent}%, wind ${report.windKmh} km/h`,
                },
              ],
              sourceName: report.sourceName,
              sourceUrl: report.sourceUrl,
              observationTime: report.observationTime,
              timezone: report.timezone,
              fetchedAt: new Date().toISOString(),
            });
            return { ...report };
          } catch (err) {
            return { error: err instanceof Error ? err.message : 'Weather unavailable.' };
          }
        }
        case 'reschedule_quest': {
          const query = String(call.args.query ?? '');
          const targetDateKey = String(call.args.targetDateKey ?? addDays(dateKey, 1));
          const matches = findMatchingQuestsForQuery(
            latest.quests.filter((q) => q.status === 'active'),
            query,
          );
          if (matches.length !== 1) {
            return { changed: false, matches: matches.map((m) => m.title) };
          }
          app.moveQuestToDate(matches[0].id, dateKey, targetDateKey);
          return { changed: true, title: matches[0].title, targetDateKey };
        }
        case 'change_theme': {
          const themeId = String(call.args.themeId ?? '');
          const found = THEME_OPTIONS.find((t) => t.id === themeId);
          if (!found) return { changed: false, error: 'Unknown theme.' };
          app.updatePreferences({ theme: found.id });
          return { changed: true, theme: found.name };
        }
        case 'open_route': {
          const route = String(call.args.route ?? '') as NavRoute;
          if (!VALID_NAV_ROUTES.has(route)) return { opened: false, error: 'Unknown route.' };
          onNavigate(route);
          return { opened: true, route };
        }
        case 'analyze_patterns':
          return { patterns: analyzePatterns(latest.quests, latest.completions, dateKey) };
        default:
          return { note: 'Confirm memory edits directly in the Memory tab or via action buttons.' };
      }
    },
    [app, onNavigate],
  );

  const connectGeminiLive = useCallback(async () => {
    setLiveError('');
    if (!isOnline) {
      setLiveError('You are offline — Gemini Live requires an internet connection.');
      return;
    }
    if (!aiSettings.remoteConsentGiven) {
      setRemoteConsentPromptOpen(true);
      return;
    }
    if (!voicePrefs.microphoneConsentGiven) {
      setConsentPromptOpen(true);
      return;
    }
    if (!liveClientRef.current) {
      liveClientRef.current = new GeminiLiveClient({
        onStateChange: (s) => setLiveState(s),
        onUserTranscript: (t) => {
          if (t.trim()) {
            app.appendConversation([
              {
                id: createId('msg'),
                sender: 'user',
                text: t.trim(),
                via: 'voice',
                origin: 'gemini-live',
                createdAt: new Date().toISOString(),
              },
            ]);
          }
        },
        onAssistantTextChunk: (chunk, sources) => {
          streamingMsgRef.current += chunk;
          if (sources?.length) {
            streamingSourcesRef.current = sources;
            setHoloPanel({
              id: createId('holo'),
              kind: 'search',
              title: 'Grounded Web Results',
              summary: streamingMsgRef.current.slice(0, 320),
              results: sources,
              modelUsed: stateRef.current.aiSettings.geminiLiveModel,
              sourceName: 'Google Search grounding',
              fetchedAt: new Date().toISOString(),
            });
          }
          setStreamingDraft(streamingMsgRef.current);
        },
        onTurnComplete: () => {
          const finalText = streamingMsgRef.current.trim();
          const finalSources = [...streamingSourcesRef.current];
          streamingMsgRef.current = '';
          streamingSourcesRef.current = [];
          setStreamingDraft('');
          if (finalText) {
            app.appendConversation([
              {
                id: createId('msg'),
                sender: 'assistant',
                text: finalText,
                via: 'voice',
                origin: 'gemini-live',
                modelUsed: stateRef.current.aiSettings.geminiLiveModel,
                createdAt: new Date().toISOString(),
                sources: finalSources.length > 0 ? finalSources : undefined,
                tone: 'calm',
              },
            ]);
          }
        },
        onToolCall: executeLiveToolCall,
        onError: (msg, meta) => {
          setLiveError(msg);
          setRemoteError({
            errorType: meta?.errorType ?? 'network_error',
            message: msg,
            retryAtMs: meta?.retryAfterSeconds ? Date.now() + meta.retryAfterSeconds * 1000 : undefined,
          });
        },
        onAudioLevel: (lvl) => setAudioLevel(lvl),
      });
    }
    const ctx = buildMinimalAiContext(stateRef.current, 'start live session', toLocalDateKey());
    await liveClientRef.current.connect(aiSettings, ctx);
    try {
      await liveClientRef.current.startMicrophone();
    } catch (err) {
      setLiveError(
        err instanceof Error
          ? `Microphone permission denied or unavailable (${err.message}). Text chat remains fully available.`
          : 'Microphone unavailable — continue with text chat below.',
      );
    }
  }, [isOnline, aiSettings, voicePrefs.microphoneConsentGiven, app, executeLiveToolCall]);

  const disconnectGeminiLive = useCallback(() => {
    liveClientRef.current?.disconnect();
    setLiveState('disconnected');
    setStreamingDraft('');
    setAudioLevel(0);
  }, []);

  const handleWeatherLookup = useCallback(
    async (cityOrCoords: { city?: string; lat?: number; lon?: number }) => {
      if (!isOnline) {
        appendAssistantMessage({
          text: 'Weather needs an internet connection. Offline, your local quests, date/time, quizzes, and manuals remain available.',
          origin: 'weather',
          tone: 'info',
        });
        return;
      }
      setWeatherLoading(true);
      try {
        const report =
          cityOrCoords.city !== undefined
            ? await fetchCurrentWeatherByCity(cityOrCoords.city)
            : await fetchCurrentWeatherByCoords(
                cityOrCoords.lat!,
                cityOrCoords.lon!,
                'Your location',
              );
        const replyText = formatWeatherReply(report);
        setHoloPanel({
          id: createId('holo'),
          kind: 'weather',
          title: `Weather • ${report.locationLabel}`,
          query: cityOrCoords.city,
          summary: replyText,
          results: [
            {
              title: 'Open-Meteo Weather Service (CC BY 4.0)',
              url: report.sourceUrl,
              summary: `${report.condition}, ${report.temperatureC}°C (feels like ${report.apparentTemperatureC}°C), humidity ${report.humidityPercent}%, wind ${report.windKmh} km/h.`,
            },
          ],
          sourceName: report.sourceName,
          sourceUrl: report.sourceUrl,
          observationTime: report.observationTime,
          timezone: report.timezone,
          fetchedAt: new Date().toISOString(),
        });
        appendAssistantMessage({
          text: replyText,
          origin: 'weather',
          sources: [{ title: report.sourceName, url: report.sourceUrl }],
          tone: 'info',
        });
      } catch (err) {
        appendAssistantMessage({
          text: err instanceof Error ? err.message : 'Could not fetch current weather right now.',
          origin: 'weather',
          tone: 'caution',
        });
      } finally {
        setWeatherLoading(false);
      }
    },
    [isOnline, appendAssistantMessage],
  );

  const handleWebSearch = useCallback(
    async (rawQuery: string) => {
      const clean = rawQuery
        .trim()
        .replace(/^(?:please\s+)?(?:search\s+(?:google|the\s+web)\s+for|google\s+search|look\s+up|find\s+news\s+(?:about|on))\s+/i, '')
        .replace(/[?.!]+$/, '')
        .trim();
      if (!clean) return;
      if (!isOnline) {
        appendAssistantMessage({
          text: `You are offline right now, so I cannot search the web for “${clean}”. No results were fabricated.`,
          origin: 'search',
          tone: 'info',
        });
        return;
      }
      setSearchLoading(true);
      setIsProcessing(true);
      try {
        const res = await runRoseWebSearch(clean);
        setHoloPanel({
          id: createId('holo'),
          kind: 'search',
          title: 'Web Search Results',
          query: res.query,
          summary: res.summary,
          results: res.results,
          modelUsed: res.model,
          sourceName: res.sourceName || 'Google Search grounding (via Gemini)',
          fetchedAt: res.fetchedAt,
          note: 'Verify dates and details on the original linked pages. Rose never invents search URLs.',
        });
        appendAssistantMessage({
          text: res.summary,
          origin: 'search',
          modelUsed: res.model || (res.sourceName?.includes('Wikipedia') ? 'Wikipedia' : 'grounded'),
          sources: res.results,
          tone: 'info',
        });
      } catch (err) {
        const errMsg =
          err instanceof Error
            ? err.message
            : 'Live search is unavailable right now.';
        setHoloPanel({
          id: createId('holo'),
          kind: 'search',
          title: 'Search Unavailable',
          query: clean,
          summary: `Live web search could not be completed (${errMsg}). No results were invented.`,
          results: [],
          fetchedAt: new Date().toISOString(),
          note: 'Check that server/token-server.mjs is running with GEMINI_API_KEY configured, or open a browser search manually.',
        });
        appendAssistantMessage({
          text: `Live search could not complete (${errMsg}). I opened the status panel and did not invent any links.`,
          origin: 'search',
          tone: 'caution',
        });
      } finally {
        setSearchLoading(false);
        setIsProcessing(false);
      }
    },
    [isOnline, appendAssistantMessage],
  );

  const handleRequestDeviceLocation = useCallback(() => {
    if (!navigator.geolocation) {
      appendAssistantMessage({
        text: 'Location permission is unavailable in this browser. Type a city like "Weather in Pune" instead.',
        origin: 'weather',
        tone: 'info',
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void handleWeatherLookup({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      () => {
        appendAssistantMessage({
          text: 'Location permission was declined. Type any city name (for example, "Weather in Pune").',
          origin: 'weather',
          tone: 'info',
        });
      },
    );
  }, [appendAssistantMessage, handleWeatherLookup]);

  const handleUserTurn = useCallback(
    async (raw: string, via: 'voice' | 'text') => {
      const clean = raw.trim();
      if (!clean) return;
      const userMsg: ConversationMessage = {
        id: createId('msg'),
        sender: 'user',
        text: clean,
        via,
        origin: aiSettings.providerMode === 'local' ? 'local' : 'ai-proxy',
        createdAt: new Date().toISOString(),
      };
      app.appendConversation([userMsg]);
      setTextInput('');

      // Active Gemini Live WebSocket handles conversational turns directly
      if (
        aiSettings.providerMode === 'gemini-live' &&
        liveClientRef.current &&
        (liveState === 'listening' || liveState === 'speaking' || liveState === 'processing')
      ) {
        liveClientRef.current.sendTextTurn(clean);
        return;
      }

      const localReply = respondToVoiceOrTextPrompt(clean, stateRef.current, todayKey);

      if (localReply.searchQuery) {
        void handleWebSearch(localReply.searchQuery);
        return;
      }

      if (localReply.weatherCityQuery) {
        void handleWeatherLookup({ city: localReply.weatherCityQuery });
        return;
      }

      if (localReply.askWeatherLocation) {
        appendAssistantMessage({
          text: localReply.text,
          origin: 'weather',
          tone: 'info',
          actions: [{ type: 'navigate', route: 'settings', label: 'Set default weather city' }],
        });
        return;
      }

      // In Gemini AI Chat mode, keep ONLY explicit app actions/commands local;
      // route ordinary conversational questions (even containing words like "calm" or "study") to Gemini.
      const LOCAL_ACTION_TYPES = new Set([
        'timer-start',
        'timer-pause',
        'timer-stop-today',
        'choose-rest',
        'complete-quest',
        'undo-quest',
        'reschedule-quest',
        'plan-lighter-day',
        'save-memory',
        'forget-memory',
        'change-theme',
        'open-quiz',
        'open-tutorial',
        'web-search',
      ]);
      const isAiModeQuestion =
        /\b(what|which)\s+(ai|mode|model|voice)\b|\b(active|current)\s+(ai|mode)\b/i.test(clean);
      const isWeeklyProgressQuestion =
        /\b(complete|completed|finish|finished|do|done)\b.*\bthis week\b/i.test(clean);
      const isWellnessHistoryOrPrivacyQuestion =
        /\b(completed|done|logged)\s+(activities|exercises|movements|workouts|routines)\b|\b(activities|exercises|movements)\s+(have i|did i)\s+(complete|completed|do|done|log|logged)\b|\bwhat did i (complete|finish|do) today\b|\blast (exercise|movement|activity) tutorial\b|\bwhat should i study next\b|\brestore (my )?backup\b|\bhow do i (import|restore)\b|\b(how many|show|list|when was my last|my)\s+rest\s+day(s)?\b|\brest\s+history\b|\bmovement history\b|\b(how do i do|instructions? for|steps? for)\b|\b(why (did|do) you suggest|explain (that|this|the) suggestion|why this (suggestion|exercise))\b|\b(skip (that|this|today'?s) suggestion|different suggestion|another (movement|exercise|option|suggestion)|swap (that|this) suggestion)\b|\b(my|saved)\s+(movement|exercise|wellness)\s+preferences\b|\b(camera|mirror|photo|image)\b.*\b(ai|save|saved|store|stored|upload|send|see|watch|hack)\b|\b(see|watch|view|send|upload|save|store)\b.*\b(camera|mirror|photo|image)\b|\bwhat (does daily path|do you) store\b|\bimpossible to hack\b|\bprivate wellness\b/i.test(
          clean,
        );
      const isDirectLocalAction = Boolean(
        isAiModeQuestion ||
          isWeeklyProgressQuestion ||
          isWellnessHistoryOrPrivacyQuestion ||
          localReply.autoCompleteQuestId ||
          localReply.extraActions?.length ||
          (localReply.action && LOCAL_ACTION_TYPES.has(localReply.action.type)),
      );
      const personalSessionKey = getPersonalAiSessionKey();
      const isLocalBackendHost =
        typeof window !== 'undefined' &&
        /^(localhost|127\.0\.0\.1|\[\:\:1\])$/i.test(window.location.hostname);
      const hasRemoteChatPath = Boolean(personalSessionKey || isLocalBackendHost);
      if (
        aiSettings.providerMode === 'custom-ai-proxy' &&
        !isDirectLocalAction &&
        isOnline &&
        hasRemoteChatPath
      ) {
        if (!aiSettings.remoteConsentGiven) {
          setRemoteConsentPromptOpen(true);
          return;
        }
        setIsProcessing(true);
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        try {
          const ctx = buildMinimalAiContext(stateRef.current, clean, todayKey);
          const aiRes = personalSessionKey
            ? await sendPersonalGeminiMessage(
                personalSessionKey,
                clean,
                ctx,
                controller.signal,
              )
            : await sendCustomAiProxyMessage(
                aiSettings.customChatProxyEndpoint || '/api/ai-chat',
                clean,
                ctx,
                controller.signal,
                { enableWebSearch: aiSettings.enableLiveWebSearchTool },
              );
          if ('sources' in aiRes && aiRes.sources?.length) {
            setHoloPanel({
              id: createId('holo'),
              kind: 'search',
              title: 'Grounded Sources',
              query: clean,
              summary: aiRes.text.slice(0, 320),
              results: aiRes.sources,
              modelUsed: aiRes.model,
              sourceName: 'Google Search grounding',
              fetchedAt: new Date().toISOString(),
            });
          }
          setRemoteError(null);
          appendAssistantMessage({
            text: aiRes.text,
            origin: 'ai-proxy',
            modelUsed: aiRes.model,
            sources: 'sources' in aiRes ? aiRes.sources : undefined,
            tone: 'calm',
          });
          setIsProcessing(false);
          return;
        } catch (err) {
          setIsProcessing(false);
          const isTyped = err instanceof AiProxyError;
          const errType: AiErrorType = isTyped ? err.errorType : 'network_error';
          const retrySecs = isTyped ? err.retryAfterSeconds : 15;
          const errMsg = isTyped
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Network connection error';
          // Preserve unsent input so the user can retry without retyping.
          setTextInput((curr) => (curr.trim() ? curr : clean));
          setRemoteError({
            errorType: errType,
            message: errMsg,
            retryAtMs: retrySecs ? Date.now() + retrySecs * 1000 : undefined,
            failedPrompt: clean,
            sharedQuotaSuspected: isTyped ? err.sharedQuotaSuspected : undefined,
            triedModels: isTyped ? err.triedModels : undefined,
          });
          const reasonLabel =
            errType === 'quota_exceeded'
              ? 'AI quota reached (no paid usage was enabled).'
              : errType === 'network_error'
                ? 'Could not reach the remote AI server.'
                : errType === 'auth_error'
                  ? 'Remote AI key or authentication needs attention.'
                  : 'Remote AI models are temporarily busy.';
          appendAssistantMessage({
            text: `${reasonLabel} Local Rule Mode remains usable below, though local answers are limited to built-in commands and saved records. Local fallback: ${localReply.text}`,
            origin: 'local',
            tone: 'info',
            actions: localReply.action ? [localReply.action] : undefined,
          });
          return;
        }
      }

      if (localReply.autoCompleteQuestId) {
        app.completeQuest(localReply.autoCompleteQuestId, todayKey, 'Completed via Rose');
      }

      const actions: ConversationActionPayload[] = [];
      if (localReply.action) actions.push(localReply.action);
      if (localReply.extraActions?.length) actions.push(...localReply.extraActions);

      appendAssistantMessage({
        text: localReply.text,
        origin: 'local',
        tone: localReply.tone ?? 'calm',
        actions: actions.length > 0 ? actions : undefined,
        evidenceDates: localReply.evidenceDates,
      });
    },
    [
      aiSettings,
      app,
      todayKey,
      liveState,
      isOnline,
      handleWebSearch,
      handleWeatherLookup,
      appendAssistantMessage,
    ],
  );
  handleUserTurnRef.current = handleUserTurn;

  const executeAction = useCallback(
    (action: ConversationActionPayload) => {
      switch (action.type) {
        case 'navigate':
          if (action.route) {
            onNavigate(action.route);
            onClose();
          }
          break;
        case 'open-quiz':
          onNavigate('quizzes', { quizTopic: action.quizTopic });
          onClose();
          break;
        case 'open-tutorial':
          onNavigate('movement', { tutorialActivityId: action.tutorialActivityId });
          onClose();
          break;
        case 'change-theme':
          if (action.themeId) {
            const meta = getThemeMeta(action.themeId);
            app.updatePreferences({ theme: meta.id });
            app.pushToast(`Switched atmosphere to ${meta.name}.`);
          }
          break;
        case 'web-search':
          if (action.searchQuery) void handleWebSearch(action.searchQuery);
          break;
        case 'timer-start':
          app.setTimerState((prev) => startTimer(prev, Date.now()));
          app.pushToast('Focus timer started.');
          break;
        case 'timer-pause':
          app.setTimerState((prev) => pauseTimer(prev, Date.now()));
          app.pushToast('Focus timer paused.');
          break;
        case 'timer-stop-today':
          app.setTimerState((prev) => stopForToday(prev, todayKey));
          app.pushToast('Focus timer stopped for today.');
          break;
        case 'choose-rest': {
          const restQ = stateRef.current.quests.find((q) => q.isRestOption && q.status === 'active');
          if (restQ) {
            app.completeQuest(restQ.id, todayKey, 'Honored a rest choice with Rose.');
          } else {
            const created = app.addQuest({
              title: 'Rest and recharge',
              category: 'self-care',
              description: 'Take an unhurried pause.',
              difficulty: 'gentle',
              recurrence: 'once',
              scheduledDate: todayKey,
              timeSlot: 'anytime',
              isRestOption: true,
            });
            app.completeQuest(created.id, todayKey, 'Honored a rest choice with Rose.');
          }
          break;
        }
        case 'complete-quest':
          if (action.questId) {
            app.completeQuest(action.questId, action.dateKey ?? todayKey, 'Confirmed via Rose');
          }
          break;
        case 'undo-quest':
          if (action.questId) {
            app.undoCompletion(action.questId, action.dateKey ?? todayKey);
            appendAssistantMessage(
              {
                text: `Undid completion for “${action.questTitle ?? 'quest'}” on ${action.dateKey ?? todayKey}.`,
                origin: 'local',
                tone: 'calm',
              },
              false,
            );
          }
          break;
        case 'reschedule-quest':
          if (action.questId && action.targetDateKey) {
            app.moveQuestToDate(action.questId, action.dateKey ?? todayKey, action.targetDateKey);
          }
          break;
        case 'plan-lighter-day': {
          const snap = buildVoiceContextSnapshot(stateRef.current, todayKey);
          const uncompleted = snap.plannedQuests.filter(
            (q) => !snap.completedToday.some((c) => c.questId === q.id),
          );
          if (uncompleted.length > 1) {
            const tomorrow = addDays(todayKey, 1);
            uncompleted.slice(1).forEach((q) => app.moveQuestToDate(q.id, todayKey, tomorrow));
            app.pushToast(`Moved ${uncompleted.length - 1} quest(s) to tomorrow.`);
          }
          break;
        }
        case 'save-memory':
          if (action.memoryContent) {
            app.saveMemory({
              category: (action.memoryCategory ?? 'other') as MemoryCategory,
              content: action.memoryContent,
              source: 'conversation-confirmed',
              sensitiveOverride: action.memorySensitive,
            });
          }
          break;
        case 'forget-memory':
          if (action.memoryId) app.removeMemory(action.memoryId);
          break;
        default:
          break;
      }
    },
    [app, onNavigate, onClose, todayKey, handleWebSearch],
  );

  const handleMicToggle = () => {
    if (aiSettings.providerMode === 'gemini-live') {
      if (liveState === 'listening' || liveState === 'speaking' || liveState === 'processing') {
        disconnectGeminiLive();
      } else {
        void connectGeminiLive();
      }
      return;
    }

    if (voice.isListening) {
      voice.stopListening();
      return;
    }

    if (!voicePrefs.microphoneConsentGiven) {
      setConsentPromptOpen(true);
      return;
    }
    voice.startListening();
  };

  // Compute exact Orb state across all engines
  const orbState: RoseOrbState = useMemo(() => {
    if (liveState === 'error') return 'disconnected';
    if (aiSettings.providerMode === 'gemini-live' && liveState === 'disconnected' && !voice.isListening && !voice.isSpeaking && !piperSpeaking) {
      return isProcessing || searchLoading || weatherLoading ? 'thinking' : 'disconnected';
    }
    if (isProcessing || searchLoading || weatherLoading || liveState === 'processing' || liveState === 'connecting') {
      return 'thinking';
    }
    if (piperSpeaking || voice.isSpeaking || liveState === 'speaking') return 'speaking';
    if (voice.isListening || liveState === 'listening') return 'listening';
    return 'idle';
  }, [
    aiSettings.providerMode,
    liveState,
    voice.isListening,
    voice.isSpeaking,
    piperSpeaking,
    isProcessing,
    searchLoading,
    weatherLoading,
  ]);

  if (!open) return null;

  const isReducedMotion =
    prefs.reducedMotion === 'reduce' ||
    (prefs.reducedMotion === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const speechBadgeLabel =
    aiSettings.providerMode === 'gemini-live' && liveState !== 'disconnected' && liveState !== 'error'
      ? `Speech: Gemini Live (${aiSettings.geminiLiveVoice})`
      : ttsEngine === 'piper-local' || (ttsEngine === 'auto' && serverHealth.piperAvailable)
        ? 'Speech: Local Piper'
        : 'Speech: Browser';

  const modeBadgeLabel =
    !isOnline
      ? 'Offline • Local Rule Mode (limited)'
      : remoteError?.errorType === 'quota_exceeded'
        ? 'Quota reached • Local fallback usable'
        : aiSettings.providerMode === 'gemini-live'
          ? `Gemini Live (${aiSettings.geminiLiveModel})`
          : aiSettings.providerMode === 'custom-ai-proxy'
            ? serverHealth.keyConfigured
              ? `Gemini AI ready (${serverHealth.chatModel || 'auto'})`
              : 'Gemini backend unavailable'
            : serverHealth.keyConfigured
              ? 'Local Mode (limited • Gemini ready)'
              : 'Local Rule Mode (limited)';

  return (
    <div
      className="rose-screen"
      role="dialog"
      aria-modal="true"
      aria-label="Rose AI Assistant"
    >
      <WallpaperLayer
        wallpaper={state.wallpaper}
        theme={prefs.theme}
        surface="rose"
        position="absolute"
      />

      <div className="rose-shell">
        {/* Top bar */}
        <header className="rose-topbar">
          <div className="row-wrap" style={{ gap: '0.4rem', minWidth: 0 }}>
            <strong className="rose-title">Rose</strong>
            <span className={`pill ${serverHealth.keyConfigured && isOnline && !remoteError ? 'pill-accent' : ''}`}>
              {!isOnline ? <WifiOff size={13} aria-hidden="true" /> : <Radio size={13} aria-hidden="true" />}
              <span>{modeBadgeLabel}</span>
            </span>
            <span className="pill" style={{ fontSize: '0.72rem' }}>
              {speechBadgeLabel}
            </span>
          </div>
          <div className="row" style={{ gap: '0.4rem' }}>
            {aiSettings.providerMode === 'gemini-live' &&
            (liveState === 'disconnected' || liveState === 'error') ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void connectGeminiLive()}
              >
                <Radio size={14} aria-hidden="true" />
                <span>Reconnect</span>
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setDrawerOpen((d) => !d)}
              aria-expanded={drawerOpen}
              aria-label="Rose voice and AI settings"
            >
              <Settings size={17} aria-hidden="true" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={onClose}
              aria-label="Exit Rose screen"
            >
              <X size={16} aria-hidden="true" />
              <span>Exit</span>
            </button>
          </div>
        </header>

        {/* Stage: Orb + optional Holographic Panel beside it */}
        <div className={`rose-stage ${holoPanel ? 'with-holo' : ''}`}>
          <div className="rose-center-col">
            <RoseOrb
              state={orbState}
              audioLevel={audioLevel}
              theme={prefs.theme}
              reducedMotion={isReducedMotion}
              performanceMode={prefs.performanceMode ?? 'standard'}
              effectsEnabled={prefs.visualEffectsEnabled}
              onClick={handleMicToggle}
            />

            {voice.interimTranscript ? (
              <p className="rose-interim" aria-live="polite">
                “{voice.interimTranscript}”
              </p>
            ) : null}
            {remoteError ? (
              <div className="rose-status-error stack-xs" role="alert" style={{ width: '100%', maxWidth: 680 }}>
                <div className="row-between" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span>
                    <strong>
                      {remoteError.errorType === 'quota_exceeded'
                        ? 'AI quota reached'
                        : remoteError.errorType === 'network_error'
                          ? 'Remote AI unreachable'
                          : 'Remote AI unavailable'}
                      :
                    </strong>{' '}
                    {remoteError.message}
                    {remoteError.sharedQuotaSuspected
                      ? ' (Shared project quota may affect multiple models.)'
                      : ''}{' '}
                    Local commands remain usable, though local answers are limited.
                  </span>
                </div>
                <div className="row-wrap" style={{ gap: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={cooldownRemaining > 0}
                    onClick={() => {
                      const promptToRetry = remoteError.failedPrompt;
                      setRemoteError(null);
                      setLiveError('');
                      if (aiSettings.providerMode === 'gemini-live') {
                        void connectGeminiLive();
                      } else if (promptToRetry) {
                        void handleUserTurn(promptToRetry, 'text');
                      }
                    }}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>
                      {cooldownRemaining > 0 ? `Retry in ${cooldownRemaining}s` : 'Retry'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      disconnectGeminiLive();
                      app.updateAiSettings({ providerMode: 'local' });
                      setRemoteError(null);
                      setLiveError('');
                    }}
                  >
                    Switch to Local Mode
                  </button>
                  {remoteError.errorType === 'auth_error' ? (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setDrawerOpen(true)}
                    >
                      Manage API key
                    </button>
                  ) : null}
                </div>
              </div>
            ) : liveError ? (
              <p className="rose-status-error" role="alert">
                {liveError}
              </p>
            ) : null}
            {voice.voiceError ? (
              <p className="rose-status-error" role="alert">
                {voice.voiceError}
              </p>
            ) : null}
            {ttsNotice ? <p className="field-hint" style={{ textAlign: 'center' }}>{ttsNotice}</p> : null}

            {/* Scrollable conversation transcript */}
            <div ref={logRef} className="rose-transcript" role="log" aria-live="polite">
              {transcript.map((msg) => (
                <div
                  key={msg.id}
                  className={`rose-msg ${msg.sender === 'user' ? 'user' : 'assistant'}`}
                >
                  <span className="rose-msg-origin">{originLabel(msg)}</span>
                  <p>{msg.text}</p>
                  {msg.sources && msg.sources.length > 0 ? (
                    <div className="row-wrap" style={{ gap: '0.35rem', marginTop: '0.35rem' }}>
                      {msg.sources.slice(0, 3).map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="pill"
                          style={{ textDecoration: 'none' }}
                        >
                          <ExternalLink size={12} aria-hidden="true" />
                          <span>{src.title.slice(0, 28)}</span>
                        </a>
                      ))}
                    </div>
                  ) : null}
                  {msg.actions && msg.actions.length > 0 ? (
                    <div className="row-wrap" style={{ gap: '0.35rem', marginTop: '0.45rem' }}>
                      {msg.actions.map((act, idx) => (
                        <button
                          key={`${msg.id}-act-${idx}`}
                          type="button"
                          className="btn btn-soft btn-sm btn-wrap"
                          onClick={() => executeAction(act)}
                        >
                          {act.type === 'undo-quest' ? (
                            <Undo2 size={14} aria-hidden="true" />
                          ) : act.type === 'change-theme' ? (
                            <Palette size={14} aria-hidden="true" />
                          ) : act.type === 'web-search' ? (
                            <Search size={14} aria-hidden="true" />
                          ) : act.type === 'save-memory' ? (
                            <Brain size={14} aria-hidden="true" />
                          ) : act.type === 'choose-rest' ? (
                            <Check size={14} aria-hidden="true" />
                          ) : (
                            <ArrowRight size={14} aria-hidden="true" />
                          )}
                          <span>
                            {act.label ??
                              (act.type === 'undo-quest'
                                ? `Undo “${act.questTitle ?? 'quest'}”`
                                : act.type === 'choose-rest'
                                  ? 'Log rest choice'
                                  : 'Apply')}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              {streamingDraft ? (
                <div className="rose-msg assistant">
                  <span className="rose-msg-origin">Rose • Streaming…</span>
                  <p>{streamingDraft}</p>
                </div>
              ) : null}
            </div>

            {/* Quick suggestions */}
            <div className="rose-quick-chips" aria-label="Suggested prompts">
              {VOICE_QUICK_PROMPTS.slice(0, 6).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="chip-btn"
                  style={{ minHeight: 34, padding: '0.22rem 0.65rem', fontSize: '0.8rem' }}
                  onClick={() => void handleUserTurn(prompt, 'text')}
                >
                  {prompt}
                </button>
              ))}
              <button
                type="button"
                className="chip-btn"
                style={{ minHeight: 34, padding: '0.22rem 0.65rem', fontSize: '0.8rem' }}
                onClick={handleRequestDeviceLocation}
              >
                <MapPin size={13} aria-hidden="true" />
                <span>Weather near me</span>
              </button>
            </div>
          </div>

          {holoPanel ? (
            <HolographicSearchPanel panel={holoPanel} onClose={() => setHoloPanel(null)} />
          ) : null}
        </div>

        {/* Bottom Dock */}
        <footer className="rose-dock">
          <form
            className="rose-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (textInput.trim()) void handleUserTurn(textInput, 'text');
            }}
          >
            <button
              type="button"
              className={`btn ${voice.isListening || liveState === 'listening' ? 'btn-primary' : ''}`}
              onClick={handleMicToggle}
              disabled={!voice.recognitionSupported && aiSettings.providerMode !== 'gemini-live'}
              aria-pressed={voice.isListening || liveState === 'listening'}
              aria-label={
                !voice.recognitionSupported && aiSettings.providerMode !== 'gemini-live'
                  ? 'Voice input unavailable in this browser'
                  : voice.isListening || liveState === 'listening'
                    ? 'Stop microphone'
                    : 'Start microphone'
              }
              title={
                !voice.recognitionSupported && aiSettings.providerMode !== 'gemini-live'
                  ? 'Voice input unavailable — text chat works normally'
                  : voice.isListening || liveState === 'listening'
                    ? 'Stop listening'
                    : 'Speak to Rose'
              }
            >
              {voice.isListening || liveState === 'listening' ? (
                <MicOff size={18} aria-hidden="true" />
              ) : (
                <Mic size={18} aria-hidden="true" />
              )}
            </button>

            <input
              type="text"
              className="input rose-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={
                displayName
                  ? `Message Rose, ${displayName}… (or "Search Google for…")`
                  : 'Message Rose… (or "Search Google for…")'
              }
              aria-label="Message Rose"
            />

            <button
              type="button"
              className="btn btn-sm"
              disabled={!textInput.trim() || searchLoading}
              onClick={() => void handleWebSearch(textInput)}
              title="Search the web and open holographic results panel"
              aria-label="Search the web"
            >
              <Search size={16} aria-hidden="true" />
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!textInput.trim() || isProcessing}
              aria-label="Send message"
            >
              <Send size={16} aria-hidden="true" />
            </button>
          </form>

          <div className="row-between" style={{ gap: '0.5rem' }}>
            <div className="row-wrap" style={{ gap: '0.4rem' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={stopAllAudio}
                disabled={!piperSpeaking && !voice.isSpeaking && liveState !== 'speaking'}
              >
                <Square size={14} aria-hidden="true" />
                <span>Stop speaking</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-pressed={isMuted}
                onClick={() =>
                  app.updatePreferences({ voice: { ...voicePrefs, muted: !isMuted } })
                }
              >
                {isMuted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
                <span>{isMuted ? 'Muted' : 'Audio on'}</span>
              </button>
              {voice.lastSpokenText ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => void speakWithRose(voice.lastSpokenText, { ignoreMute: true })}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Replay</span>
                </button>
              ) : null}
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                app.updatePreferences({ theme: prefs.theme });
                onNavigate('gallery');
                onClose();
              }}
            >
              <CloudSun size={14} aria-hidden="true" />
              <span>Rose background</span>
            </button>
          </div>
        </footer>

        {/* Discreet Rose Settings Drawer */}
        {drawerOpen ? (
          <div className="rose-settings-drawer" role="region" aria-label="Rose settings">
            <div className="row-between">
              <h2 style={{ fontSize: '1.05rem' }}>Rose Voice & AI Settings</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close settings drawer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="field">
              <label htmlFor="rose-provider-mode">Conversation provider</label>
              <select
                id="rose-provider-mode"
                className="select"
                value={aiSettings.providerMode}
                onChange={(e) => {
                  const next = e.target.value as CompanionProviderMode;
                  app.updateAiSettings({ providerMode: next });
                  if (next !== 'gemini-live') disconnectGeminiLive();
                }}
              >
                <option value="local">Local Rule Mode (free, offline)</option>
                <option value="custom-ai-proxy">Gemini AI Chat (live text + fallback chain)</option>
                <option value="gemini-live">Gemini Live Voice (real-time audio WS)</option>
              </select>
              <span className="field-hint">
                {serverHealth.keyConfigured
                  ? `Backend ready • Chat: ${serverHealth.chatModel || 'gemini-3-flash-preview'} • Live: ${serverHealth.liveModel || 'gemini-4-live'}`
                  : 'Use the server panel below to add or test your Gemini API key securely on localhost.'}
              </span>
            </div>

            <AiServerPanel
              compact
              onStatusChange={(st) => {
                setServerHealth((prev) => ({
                  ...prev,
                  checked: true,
                  ok: st.ok,
                  keyConfigured: st.keyConfigured,
                  chatModel: st.chatModel,
                  liveModel: st.liveModel,
                  piperAvailable: st.piperAvailable,
                  soxAvailable: st.soxAvailable,
                  searchAvailable: st.keyConfigured,
                }));
              }}
            />

            <label className="checkbox-row" style={{ minHeight: 34, padding: 0 }}>
              <input
                type="checkbox"
                checked={aiSettings.remoteConsentGiven}
                onChange={(e) => app.updateAiSettings({ remoteConsentGiven: e.target.checked })}
              />
              <span>Allow sending minimal context to configured Gemini backend</span>
            </label>

            <hr className="divider" />

            <div className="field">
              <label htmlFor="rose-tts-engine">Spoken voice engine</label>
              <select
                id="rose-tts-engine"
                className="select"
                value={ttsEngine}
                onChange={(e) =>
                  app.updatePreferences({
                    voice: { ...voicePrefs, ttsEngine: e.target.value as RoseTtsEngine },
                  })
                }
              >
                <option value="auto">
                  Auto ({serverHealth.piperAvailable ? 'Local Piper ready' : 'Browser fallback'})
                </option>
                <option value="piper-local">Local Piper (en_GB-jenny_dioco-medium)</option>
                <option value="browser">Browser speechSynthesis</option>
              </select>
              <span className="field-hint">
                Reference voice matches monarch.py (`en_GB-jenny_dioco-medium`, speed `0.95`, effect
                `soft` = SoX `reverb 12`, pitch `+60` cents). Gemini Live uses built-in cloud voices
                (e.g. `{aiSettings.geminiLiveVoice}`), which have a different timbre than local Piper.
              </span>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="rose-speed">Speed ({speechRate.toFixed(2)}×)</label>
                <input
                  id="rose-speed"
                  type="range"
                  min={0.75}
                  max={1.25}
                  step={0.05}
                  value={speechRate}
                  onChange={(e) =>
                    app.updatePreferences({
                      voice: { ...voicePrefs, speechRate: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="rose-pitch">Pitch ({pitchCents >= 0 ? `+${pitchCents}` : pitchCents} cents)</label>
                <input
                  id="rose-pitch"
                  type="range"
                  min={-300}
                  max={250}
                  step={15}
                  value={pitchCents}
                  onChange={(e) =>
                    app.updatePreferences({
                      voice: { ...voicePrefs, pitchCents: Number(e.target.value) },
                    })
                  }
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="rose-effect">Local voice effect (SoX)</label>
              <select
                id="rose-effect"
                className="select"
                value={voiceEffect}
                onChange={(e) =>
                  app.updatePreferences({
                    voice: { ...voicePrefs, effect: e.target.value as RoseEffectId },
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

            <label className="checkbox-row" style={{ minHeight: 34, padding: 0 }}>
              <input
                type="checkbox"
                checked={voicePrefs.spokenResponsesEnabled}
                onChange={(e) =>
                  app.updatePreferences({
                    voice: { ...voicePrefs, spokenResponsesEnabled: e.target.checked },
                  })
                }
              />
              <span>Automatically speak Rose’s replies aloud</span>
            </label>

            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  void speakWithRose(
                    `Hello ${displayName}. I am Rose — calm, clear, and ready whenever you want to review today’s path.`,
                    { ignoreMute: true },
                  )
                }
              >
                <Volume2 size={14} aria-hidden="true" />
                <span>Preview Rose voice</span>
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={app.clearConversationHistory}
                disabled={state.conversation.length === 0}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Clear chat history</span>
              </button>
            </div>
            <p className="field-hint">
              Clearing conversation history never deletes saved durable memories. Cost note: Gemini Live
              paid audio streams charge per minute (free tier quotas apply); check ai.google.dev before
              enabling paid billing.
            </p>
          </div>
        ) : null}
      </div>

      {/* Microphone consent modal */}
      <Modal
        open={consentPromptOpen}
        title="Enable microphone for Rose?"
        description="Rose only listens while you actively start the microphone and stops as soon as you leave or press stop."
        onClose={() => setConsentPromptOpen(false)}
      >
        <VoiceConsentBox
          onAllow={() => {
            app.updatePreferences({
              voice: { ...voicePrefs, microphoneConsentGiven: true },
            });
            setConsentPromptOpen(false);
            if (aiSettings.providerMode === 'gemini-live') {
              void connectGeminiLive();
            } else {
              voice.startListening();
            }
          }}
          onDecline={() => setConsentPromptOpen(false)}
        />
      </Modal>

      {/* Remote AI context consent modal */}
      <Modal
        open={remoteConsentPromptOpen}
        title="Allow sending minimal context to Gemini?"
        description="Rose keeps private journals, skin notes, and camera images completely excluded unless you opt in under Settings."
        onClose={() => setRemoteConsentPromptOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="btn"
              onClick={() => {
                app.updateAiSettings({ providerMode: 'local', remoteConsentGiven: false });
                setRemoteConsentPromptOpen(false);
              }}
            >
              Stay in Local Rule Mode
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                app.updateAiSettings({ remoteConsentGiven: true });
                setRemoteConsentPromptOpen(false);
              }}
            >
              Allow minimal context
            </button>
          </>
        }
      >
        <p>
          When enabled, Rose sends your question plus only the toggles you chose in Settings
          (currently quests: <strong>{aiSettings.shareQuestsContext ? 'on' : 'off'}</strong>,
          memories: <strong>{aiSettings.shareMemoriesContext ? 'on' : 'off'}</strong>, journals:{' '}
          <strong>{aiSettings.shareJournalsConsent ? 'on' : 'off'}</strong>, skin notes:{' '}
          <strong>{aiSettings.shareHealthNotesConsent ? 'on' : 'off'}</strong>).
        </p>
      </Modal>
    </div>
  );
}
