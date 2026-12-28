import type { RoseEffectId } from '../types/models';

export interface RoseTtsParams {
  text: string;
  voice?: string;
  speed?: number;
  pitchCents?: number;
  effect?: RoseEffectId;
}

export interface RoseTtsPlaybackHandle {
  stop: () => void;
}

/**
 * Converts SoX pitch cents (e.g. +60 cents) into a frequency multiplier for browser
 * speechSynthesis fallback (2^(cents/1200)). Note: browser voices do NOT reproduce
 * Piper en_GB-jenny_dioco-medium timbre or SoX reverb 12.
 */
export function pitchCentsToBrowserPitch(pitchCents = 60): number {
  const mult = Math.pow(2, pitchCents / 1200);
  return Math.max(0.5, Math.min(1.5, Number(mult.toFixed(3))));
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Requests local Piper + SoX synthesis from `/api/rose-tts` (matches monarch.py Rose settings)
 * and plays it through Web Audio AnalyserNode so Rose's orb pulses with real audio amplitude.
 */
export class RosePiperPlayer {
  private audioCtx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private abortController: AbortController | null = null;

  stop(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.source) {
      try {
        this.source.stop();
      } catch {
        // ignore stopped source
      }
      this.source.disconnect();
      this.source = null;
    }
  }

  async play(
    params: RoseTtsParams,
    callbacks: {
      onStart?: () => void;
      onLevel?: (level: number) => void;
      onEnd?: () => void;
    } = {},
  ): Promise<{ ok: boolean; engine?: string; appliedEffects?: string[]; error?: string }> {
    this.stop();
    const controller = new AbortController();
    this.abortController = controller;

    try {
      const res = await fetch('/api/rose-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          text: params.text,
          voice: params.voice ?? 'en_GB-jenny_dioco-medium',
          speed: params.speed ?? 0.95,
          pitchCents: params.pitchCents ?? 60,
          effect: params.effect ?? 'soft',
        }),
      });
      if (!res.ok) {
        return { ok: false, error: `Piper TTS unavailable (HTTP ${res.status})` };
      }
      const data = (await res.json()) as {
        audioBase64?: string;
        engine?: string;
        appliedEffects?: string[];
      };
      if (!data.audioBase64) {
        return { ok: false, error: 'Piper returned empty audio.' };
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = this.audioCtx ?? new AudioCtx();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume().catch(() => {});
      }

      const buf = await this.audioCtx.decodeAudioData(base64ToArrayBuffer(data.audioBase64));
      const src = this.audioCtx.createBufferSource();
      src.buffer = buf;
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      analyser.connect(this.audioCtx.destination);
      this.source = src;
      this.analyser = analyser;

      const waveData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      const tick = () => {
        if (!this.analyser || !this.source) {
          callbacks.onLevel?.(0);
          return;
        }
        this.analyser.getByteTimeDomainData(waveData);
        let sum = 0;
        for (let i = 0; i < waveData.length; i++) {
          const d = (waveData[i] - 128) / 128;
          sum += d * d;
        }
        callbacks.onLevel?.(Math.min(1, Math.sqrt(sum / waveData.length) * 3.6));
        this.rafId = window.requestAnimationFrame(tick);
      };

      callbacks.onStart?.();
      this.rafId = window.requestAnimationFrame(tick);

      src.onended = () => {
        this.stop();
        callbacks.onLevel?.(0);
        callbacks.onEnd?.();
      };
      src.start(0);
      return { ok: true, engine: data.engine, appliedEffects: data.appliedEffects };
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return { ok: false, error: 'cancelled' };
      }
      return { ok: false, error: err instanceof Error ? err.message : 'TTS error' };
    }
  }
}

export const ROSE_EFFECT_LABELS: Record<RoseEffectId, { label: string; detail: string }> = {
  soft: { label: 'Soft (Rose default)', detail: 'SoX reverb 12 (matches monarch.py)' },
  clean: { label: 'Clean', detail: 'No added reverb or chorus' },
  dreamy: { label: 'Dreamy', detail: 'SoX chorus + reverb 25' },
  hologram: { label: 'Hologram', detail: 'SoX subtle chorus + reverb 20' },
};
