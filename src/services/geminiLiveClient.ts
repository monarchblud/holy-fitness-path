import type {
  AiSettingsState,
  ConversationSourceLink,
  RoseEffectId,
} from '../types/models';
import {
  buildDailyPathSystemInstruction,
  GEMINI_LIVE_FUNCTION_DECLARATIONS,
  type MinimalAiContextPayload,
} from './aiPromptBuilder';

export type LiveConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'error';

export interface LiveToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export type AiErrorType =
  | 'quota_exceeded'
  | 'service_unavailable'
  | 'model_unavailable'
  | 'network_error'
  | 'auth_error'
  | 'upstream_error';

export class AiProxyError extends Error {
  readonly errorType: AiErrorType;
  readonly retryAfterSeconds?: number;
  readonly sharedQuotaSuspected?: boolean;
  readonly triedModels?: string[];

  constructor(
    message: string,
    opts: {
      errorType?: AiErrorType;
      retryAfterSeconds?: number;
      sharedQuotaSuspected?: boolean;
      triedModels?: string[];
    } = {},
  ) {
    super(message);
    this.name = 'AiProxyError';
    this.errorType = opts.errorType ?? 'upstream_error';
    this.retryAfterSeconds = opts.retryAfterSeconds;
    this.sharedQuotaSuspected = opts.sharedQuotaSuspected;
    this.triedModels = opts.triedModels;
  }
}

export interface GeminiLiveCallbacks {
  onStateChange: (state: LiveConnectionState) => void;
  onUserTranscript: (text: string) => void;
  onAssistantTextChunk: (chunk: string, sources?: ConversationSourceLink[]) => void;
  onTurnComplete: () => void;
  onToolCall: (call: LiveToolCall) => Promise<Record<string, unknown>>;
  onError: (message: string, meta?: { errorType: AiErrorType; retryAfterSeconds?: number }) => void;
  onAudioLevel?: (level: number, source: 'mic' | 'output') => void;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToInt16(base64: string): Int16Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return new Int16Array(bytes.buffer);
}

function floatToPcm16Base64(input: Float32Array, inputRate: number, targetRate = 16000): string {
  const ratio = inputRate / targetRate;
  const outLength = Math.floor(input.length / ratio);
  const pcm = new Int16Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const sample = Math.max(-1, Math.min(1, input[Math.floor(i * ratio)] ?? 0));
    pcm[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
  }
  return bytesToBase64(new Uint8Array(pcm.buffer));
}

function computeRms(samples: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    sum += v * v;
  }
  return Math.min(1, Math.sqrt(sum / Math.max(1, samples.length)) * 3.8);
}

/**
 * Browser client for Gemini Live API (`BidiGenerateContentConstrained`) using short-lived
 * ephemeral tokens minted by the local backend helper (never exposes master API keys).
 * Includes real-time AnalyserNode output metering and mic RMS metering for Rose's orb.
 */
export class GeminiLiveClient {
  private ws: WebSocket | null = null;
  private audioCtx: AudioContext | null = null;
  private outAnalyser: AnalyserNode | null = null;
  private outData: Uint8Array<ArrayBuffer> | null = null;
  private outRafId: number | null = null;
  private mediaStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private playSources: AudioBufferSourceNode[] = [];
  private nextPlayTime = 0;
  private muted = false;
  private callbacks: GeminiLiveCallbacks;
  private inactivityTimer: number | null = null;

  constructor(callbacks: GeminiLiveCallbacks) {
    this.callbacks = callbacks;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.interruptPlayback();
  }

  interruptPlayback(): void {
    for (const src of this.playSources) {
      try {
        src.stop();
      } catch {
        // Ignore stopped nodes
      }
    }
    this.playSources = [];
    this.nextPlayTime = this.audioCtx?.currentTime ?? 0;
    this.stopOutputMeter();
    this.callbacks.onAudioLevel?.(0, 'output');
  }

  private startOutputMeter(): void {
    if (this.outRafId !== null || !this.outAnalyser || !this.outData) return;
    const tick = () => {
      if (!this.outAnalyser || !this.outData || this.playSources.length === 0) {
        this.callbacks.onAudioLevel?.(0, 'output');
        this.outRafId = null;
        return;
      }
      this.outAnalyser.getByteTimeDomainData(this.outData);
      let sum = 0;
      for (let i = 0; i < this.outData.length; i++) {
        const d = (this.outData[i] - 128) / 128;
        sum += d * d;
      }
      const level = Math.min(1, Math.sqrt(sum / this.outData.length) * 3.4);
      this.callbacks.onAudioLevel?.(level, 'output');
      this.outRafId = window.requestAnimationFrame(tick);
    };
    this.outRafId = window.requestAnimationFrame(tick);
  }

  private stopOutputMeter(): void {
    if (this.outRafId !== null) {
      window.cancelAnimationFrame(this.outRafId);
      this.outRafId = null;
    }
  }

  private resetInactivityTimer(): void {
    if (this.inactivityTimer !== null) window.clearTimeout(this.inactivityTimer);
    // Close cleanly before Gemini Live's 120-second client inactivity timeout.
    this.inactivityTimer = window.setTimeout(() => {
      this.callbacks.onError('Live session closed after quiet inactivity to save resources.');
      this.disconnect();
    }, 110_000);
  }

  async connect(settings: AiSettingsState, context: MinimalAiContextPayload): Promise<void> {
    this.disconnect();
    this.callbacks.onStateChange('connecting');

    if (!settings.geminiLiveTokenEndpoint.trim()) {
      this.callbacks.onError(
        'No Gemini Live ephemeral token endpoint is configured. Add one in Settings → AI Setup, or continue in Local Rule Mode.',
        { errorType: 'auth_error' },
      );
      this.callbacks.onStateChange('error');
      return;
    }

    let ephemeralToken = '';
    let resolvedModel = settings.geminiLiveModel || 'gemini-4-live';
    try {
      const tokenRes = await fetch(settings.geminiLiveTokenEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: resolvedModel }),
      });
      if (!tokenRes.ok) {
        let errType: AiErrorType = tokenRes.status === 429 ? 'quota_exceeded' : 'service_unavailable';
        let errMsg = `Token server returned HTTP ${tokenRes.status}`;
        let retryAfterSeconds: number | undefined;
        try {
          const errBody = (await tokenRes.json()) as {
            error?: string;
            errorType?: AiErrorType;
            retryAfterSeconds?: number;
          };
          if (errBody.error) errMsg = errBody.error;
          if (errBody.errorType) errType = errBody.errorType;
          if (typeof errBody.retryAfterSeconds === 'number') {
            retryAfterSeconds = errBody.retryAfterSeconds;
          }
        } catch {
          // keep HTTP status fallback
        }
        this.callbacks.onError(errMsg, { errorType: errType, retryAfterSeconds });
        this.callbacks.onStateChange('error');
        return;
      }
      const data = (await tokenRes.json()) as { token?: string; name?: string; model?: string };
      ephemeralToken = data.token ?? data.name ?? '';
      if (data.model) resolvedModel = data.model;
      if (!ephemeralToken) {
        throw new Error('Token server response did not contain a short-lived token.');
      }
    } catch (err) {
      this.callbacks.onError(
        `Could not reach the Gemini Live token server (${err instanceof Error ? err.message : 'network error'}). Rose stays available in Local Rule Mode.`,
        { errorType: 'network_error', retryAfterSeconds: 15 },
      );
      this.callbacks.onStateChange('error');
      return;
    }

    const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(ephemeralToken)}`;

    try {
      this.ws = new WebSocket(wsUrl);
    } catch {
      this.callbacks.onError('Could not open WebSocket connection to Gemini Live API.');
      this.callbacks.onStateChange('error');
      return;
    }

    this.ws.onopen = () => {
      const tools: Array<Record<string, unknown>> = [
        { function_declarations: GEMINI_LIVE_FUNCTION_DECLARATIONS },
      ];
      if (settings.enableLiveWebSearchTool) {
        tools.unshift({ google_search: {} });
      }
      const setupFrame = {
        setup: {
          model: `models/${resolvedModel}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: settings.geminiLiveVoice || 'Aoede',
                },
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: {
            parts: [{ text: buildDailyPathSystemInstruction(context) }],
          },
          tools,
        },
      };
      this.ws?.send(JSON.stringify(setupFrame));
      this.resetInactivityTimer();
    };

    this.ws.onmessage = async (event) => {
      this.resetInactivityTimer();
      let payload: Record<string, unknown>;
      try {
        const rawText = typeof event.data === 'string' ? event.data : await event.data.text();
        payload = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return;
      }

      if (payload.setupComplete) {
        this.callbacks.onStateChange('listening');
        return;
      }

      const serverContent = payload.serverContent as
        | {
            interrupted?: boolean;
            turnComplete?: boolean;
            inputTranscription?: { text?: string };
            outputTranscription?: { text?: string };
            groundingMetadata?: {
              groundingChunks?: Array<{ web?: { title?: string; uri?: string } }>;
            };
            modelTurn?: {
              parts?: Array<{
                text?: string;
                inlineData?: { mimeType?: string; data?: string };
              }>;
            };
          }
        | undefined;

      if (serverContent) {
        if (serverContent.interrupted) {
          this.interruptPlayback();
          this.callbacks.onStateChange('listening');
        }
        if (serverContent.inputTranscription?.text) {
          this.callbacks.onUserTranscript(serverContent.inputTranscription.text);
        }
        const sources: ConversationSourceLink[] | undefined =
          serverContent.groundingMetadata?.groundingChunks
            ?.map((c) => c.web)
            .filter((w): w is { title?: string; uri: string } => Boolean(w?.uri))
            .map((w) => ({ title: w.title || w.uri, url: w.uri }));
        if (serverContent.outputTranscription?.text) {
          this.callbacks.onAssistantTextChunk(serverContent.outputTranscription.text, sources);
        }
        for (const part of serverContent.modelTurn?.parts ?? []) {
          if (part.text) {
            this.callbacks.onAssistantTextChunk(part.text, sources);
          }
          if (part.inlineData?.data && !this.muted) {
            this.callbacks.onStateChange('speaking');
            this.enqueuePcm24k(part.inlineData.data);
          }
        }
        if (serverContent.turnComplete) {
          this.callbacks.onTurnComplete();
          if (this.playSources.length === 0) {
            this.callbacks.onStateChange('listening');
          }
        }
      }

      const toolCall = payload.toolCall as { functionCalls?: LiveToolCall[] } | undefined;
      if (toolCall?.functionCalls?.length) {
        this.callbacks.onStateChange('processing');
        const responses = [];
        for (const call of toolCall.functionCalls) {
          const result = await this.callbacks.onToolCall(call);
          responses.push({ id: call.id, name: call.name, response: result });
        }
        this.ws?.send(JSON.stringify({ toolResponse: { functionResponses: responses } }));
      }
    };

    this.ws.onerror = () => {
      this.callbacks.onError(
        'Gemini Live connection encountered an error. Rose remains usable in Local Rule Mode.',
        { errorType: 'network_error', retryAfterSeconds: 20 },
      );
      this.callbacks.onStateChange('error');
    };

    this.ws.onclose = (ev) => {
      this.stopMicrophone();
      this.stopOutputMeter();
      if (ev && ev.code && ev.code !== 1000 && ev.code !== 1005) {
        const reason = ev.reason || '';
        const lower = reason.toLowerCase();
        if (lower.includes('quota') || lower.includes('resource_exhausted') || ev.code === 1013) {
          this.callbacks.onError(
            'Gemini Live quota reached during session. No paid usage was enabled.',
            { errorType: 'quota_exceeded', retryAfterSeconds: 60 },
          );
          this.callbacks.onStateChange('error');
          return;
        }
        if (ev.code === 1008 || lower.includes('key') || lower.includes('permission')) {
          this.callbacks.onError(
            `Gemini Live rejected the session (${reason || 'policy/auth'}). Check your key or use Local Mode.`,
            { errorType: 'auth_error' },
          );
          this.callbacks.onStateChange('error');
          return;
        }
        if (ev.code !== 1001) {
          this.callbacks.onError(
            `Gemini Live disconnected (${reason || `code ${ev.code}`}). You can retry or continue locally.`,
            { errorType: 'network_error', retryAfterSeconds: 15 },
          );
          this.callbacks.onStateChange('error');
          return;
        }
      }
      this.callbacks.onStateChange('disconnected');
    };
  }

  async startMicrophone(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone capture is unavailable in this browser.');
    }
    this.stopMicrophone();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    this.mediaStream = stream;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioCtx = this.audioCtx ?? new AudioCtx();
    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume().catch(() => {});
    }
    const source = this.audioCtx.createMediaStreamSource(stream);
    const processor = this.audioCtx.createScriptProcessor(4096, 1, 1);
    processor.onaudioprocess = (event) => {
      const samples = event.inputBuffer.getChannelData(0);
      this.callbacks.onAudioLevel?.(computeRms(samples), 'mic');
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const base64 = floatToPcm16Base64(samples, this.audioCtx!.sampleRate, 16000);
      this.ws.send(
        JSON.stringify({
          realtimeInput: {
            audio: {
              mimeType: 'audio/pcm;rate=16000',
              data: base64,
            },
          },
        }),
      );
    };
    source.connect(processor);
    processor.connect(this.audioCtx.destination);
    this.processor = processor;
    this.callbacks.onStateChange('listening');
  }

  stopMicrophone(): void {
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    this.callbacks.onAudioLevel?.(0, 'mic');
  }

  sendTextTurn(text: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.resetInactivityTimer();
    this.callbacks.onStateChange('processing');
    this.ws.send(
      JSON.stringify({
        clientContent: {
          turns: [{ role: 'user', parts: [{ text }] }],
          turnComplete: true,
        },
      }),
    );
  }

  private ensureOutputAnalyser(): AnalyserNode {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioCtx = this.audioCtx ?? new AudioCtx();
    if (!this.outAnalyser) {
      this.outAnalyser = this.audioCtx.createAnalyser();
      this.outAnalyser.fftSize = 256;
      this.outData = new Uint8Array(new ArrayBuffer(this.outAnalyser.frequencyBinCount));
      this.outAnalyser.connect(this.audioCtx.destination);
    }
    return this.outAnalyser;
  }

  private enqueuePcm24k(base64: string): void {
    const analyser = this.ensureOutputAnalyser();
    if (!this.audioCtx) return;
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    const int16 = base64ToInt16(base64);
    const buffer = this.audioCtx.createBuffer(1, int16.length, 24000);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < int16.length; i++) {
      ch[i] = int16[i] / 0x8000;
    }
    const source = this.audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(analyser);
    const startAt = Math.max(this.audioCtx.currentTime, this.nextPlayTime);
    source.start(startAt);
    this.nextPlayTime = startAt + buffer.duration;
    this.playSources.push(source);
    this.startOutputMeter();
    source.onended = () => {
      this.playSources = this.playSources.filter((s) => s !== source);
      if (this.playSources.length === 0) {
        this.callbacks.onAudioLevel?.(0, 'output');
        if (this.ws?.readyState === WebSocket.OPEN) {
          this.callbacks.onStateChange('listening');
        }
      }
    };
  }

  disconnect(): void {
    if (this.inactivityTimer !== null) {
      window.clearTimeout(this.inactivityTimer);
      this.inactivityTimer = null;
    }
    this.stopMicrophone();
    this.interruptPlayback();
    if (this.ws) {
      try {
        this.ws.close(1000, 'Session closed by user');
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.callbacks.onStateChange('disconnected');
  }
}

export async function sendCustomAiProxyMessage(
  endpoint: string,
  userMessage: string,
  context: MinimalAiContextPayload,
  signal?: AbortSignal,
  options?: { enableWebSearch?: boolean },
): Promise<{ text: string; model?: string; sources?: ConversationSourceLink[] }> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      message: userMessage,
      systemInstruction: buildDailyPathSystemInstruction(context),
      context,
      enableWebSearch: Boolean(options?.enableWebSearch),
    }),
  });
  if (!res.ok) {
    let errText = `HTTP ${res.status}`;
    let errorType: AiErrorType = res.status === 429 ? 'quota_exceeded' : 'service_unavailable';
    let retryAfterSeconds: number | undefined;
    let sharedQuotaSuspected: boolean | undefined;
    let triedModels: string[] | undefined;
    try {
      const errBody = (await res.json()) as {
        error?: string;
        errorType?: AiErrorType;
        retryAfterSeconds?: number;
        sharedQuotaSuspected?: boolean;
        triedModels?: string[];
      };
      if (errBody.error) errText = errBody.error;
      if (errBody.errorType) errorType = errBody.errorType;
      if (typeof errBody.retryAfterSeconds === 'number') {
        retryAfterSeconds = errBody.retryAfterSeconds;
      }
      sharedQuotaSuspected = errBody.sharedQuotaSuspected;
      triedModels = errBody.triedModels;
    } catch {
      // keep HTTP status text
    }
    throw new AiProxyError(errText, {
      errorType,
      retryAfterSeconds,
      sharedQuotaSuspected,
      triedModels,
    });
  }
  const data = (await res.json()) as {
    text?: string;
    reply?: string;
    model?: string;
    sources?: ConversationSourceLink[];
  };
  return {
    text: data.text ?? data.reply ?? 'No reply text was returned by the configured provider.',
    model: data.model,
    sources: data.sources,
  };
}

/**
 * Sends a typed message straight from the visitor's browser to Google Gemini
 * using ONLY the visitor's own optional session-only API key (their own account/quota).
 * Never touches Daily Path's owner's credentials or servers.
 */
export async function sendPersonalGeminiMessage(
  personalApiKey: string,
  userMessage: string,
  context: MinimalAiContextPayload,
  signal?: AbortSignal,
): Promise<{ text: string; model: string }> {
  const cleanKey = personalApiKey.trim();
  if (!cleanKey) {
    throw new AiProxyError('No personal API key is set for this tab.', {
      errorType: 'auth_error',
    });
  }
  const models = ['gemini-3-flash-preview', 'gemini-3.5-flash-lite'];
  const payload = {
    contents: [{ role: 'user', parts: [{ text: userMessage }] }],
    systemInstruction: { parts: [{ text: buildDailyPathSystemInstruction(context) }] },
    generationConfig: { temperature: 0.6, maxOutputTokens: 700 },
  };

  let lastErr = 'Gemini could not be reached right now.';
  let lastType: AiErrorType = 'service_unavailable';

  for (const model of models) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify(payload),
      },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = (data.candidates?.[0]?.content?.parts || [])
        .map((p) => (typeof p.text === 'string' ? p.text : ''))
        .join('')
        .trim();
      return { text: text || 'No reply text was returned.', model };
    }
    const errBody = (await res.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    lastErr = errBody.error?.message || `HTTP ${res.status}`;
    if (res.status === 401 || res.status === 403 || /api key/i.test(lastErr)) {
      throw new AiProxyError(`Your personal API key was rejected (${lastErr}).`, {
        errorType: 'auth_error',
      });
    }
    if (res.status === 429 || /quota/i.test(lastErr)) {
      lastType = 'quota_exceeded';
      throw new AiProxyError(
        'Your personal Google AI Studio quota is temporarily reached. Daily Path did not enable paid billing.',
        { errorType: 'quota_exceeded', retryAfterSeconds: 60 },
      );
    }
    if (res.status === 404) {
      lastType = 'model_unavailable';
      continue;
    }
  }
  throw new AiProxyError(lastErr, { errorType: lastType });
}

export interface RoseSearchResponse {
  query: string;
  summary: string;
  results: ConversationSourceLink[];
  model?: string;
  sourceName?: string;
  fetchedAt: string;
}

export async function runRoseWebSearch(
  query: string,
  signal?: AbortSignal,
): Promise<RoseSearchResponse> {
  const res = await fetch('/api/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) msg = body.error;
    } catch {
      // keep status
    }
    throw new Error(msg);
  }
  return (await res.json()) as RoseSearchResponse;
}

export interface RosePiperSpeakOptions {
  voice?: string;
  speed?: number;
  pitchCents?: number;
  effect?: RoseEffectId;
}
