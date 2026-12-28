import { useCallback, useEffect, useRef, useState } from 'react';

interface MinimalSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly [index: number]: { readonly transcript: string };
}

interface MinimalSpeechRecognitionEvent {
  readonly results: ArrayLike<MinimalSpeechRecognitionResult>;
  readonly resultIndex: number;
}

interface MinimalSpeechRecognitionErrorEvent {
  readonly error: string;
}

interface MinimalSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: MinimalSpeechRecognitionEvent) => void) | null;
  onerror: ((event: MinimalSpeechRecognitionErrorEvent) => void) | null;
}

type SpeechRecognitionCtor = new () => MinimalSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export interface SpeechVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
}

export interface UseVoiceIOOptions {
  speechRate?: number;
  pitch?: number;
  preferredVoiceURI?: string;
  muted?: boolean;
  onFinalTranscript?: (text: string) => void;
}

export function useVoiceIO(options: UseVoiceIOOptions = {}) {
  const { speechRate = 0.95, pitch = 1.035, preferredVoiceURI, muted = false, onFinalTranscript } = options;

  const [recognitionSupported] = useState<boolean>(() => isSpeechRecognitionSupported());
  const [synthesisSupported] = useState<boolean>(() => isSpeechSynthesisSupported());
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [lastSpokenText, setLastSpokenText] = useState('');
  const [availableVoices, setAvailableVoices] = useState<SpeechVoiceOption[]>([]);

  const recognitionRef = useRef<MinimalSpeechRecognition | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  useEffect(() => {
    if (!synthesisSupported) return;
    const loadVoices = () => {
      try {
        const list = window.speechSynthesis.getVoices() ?? [];
        setAvailableVoices(
          list.map((v) => ({ voiceURI: v.voiceURI, name: v.name, lang: v.lang })),
        );
      } catch {
        setAvailableVoices([]);
      }
    };
    loadVoices();
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', loadVoices);
      return () => synth.removeEventListener('voiceschanged', loadVoices);
    }
    return undefined;
  }, [synthesisSupported]);

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // Ignore teardown errors
        }
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const stopSpeaking = useCallback(() => {
    if (synthesisSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore teardown errors
      }
    }
    setIsSpeaking(false);
  }, [synthesisSupported]);

  // Always stop mic listening and spoken playback when leaving view, hiding tab, or closing page.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        stopListening();
        stopSpeaking();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handleVisibility);
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  const startListening = useCallback(() => {
    setVoiceError('');
    setInterimTranscript('');
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError(
        'Voice input is not supported in this browser. Text chat below works fully.',
      );
      return false;
    }

    // Half-duplex: stop any spoken output before opening microphone so we avoid feedback loops.
    stopSpeaking();
    stopListening();

    try {
      const rec = new Ctor();
      rec.lang = typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'en-US';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = (event) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result?.[0]?.transcript ?? '';
          if (result.isFinal) {
            finalText += text;
          } else {
            interim += text;
          }
        }
        setInterimTranscript(interim.trim());
        if (finalText.trim()) {
          setInterimTranscript('');
          onFinalRef.current?.(finalText.trim());
        }
      };

      rec.onerror = (event) => {
        const code = event.error;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceError(
            'Microphone permission was denied. That is completely okay — text chat below continues working normally.',
          );
        } else if (code === 'audio-capture') {
          setVoiceError(
            'No working microphone was detected. You can continue using text chat below.',
          );
        } else if (code === 'network') {
          setVoiceError(
            'Speech recognition needs an internet connection in this browser. Daily Path continues working offline with text chat.',
          );
        } else if (code === 'no-speech') {
          setVoiceError(
            'No speech was heard (silence). Tap Speak to try again, or type your question below.',
          );
        } else if (code !== 'aborted') {
          setVoiceError('Voice input paused. You can continue comfortably using text chat.');
        }
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      rec.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        recognitionRef.current = null;
      };

      recognitionRef.current = rec;
      rec.start();
      return true;
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      setVoiceError(
        'Could not start microphone input right now. Please continue with text chat below.',
      );
      return false;
    }
  }, [stopListening, stopSpeaking]);

  const speak = useCallback(
    (text: string, optionsOverride?: { ignoreMute?: boolean }) => {
      if (!synthesisSupported) {
        setVoiceError(
          'Spoken responses are unavailable in this browser. Readable text responses continue normally.',
        );
        return false;
      }
      if (muted && !optionsOverride?.ignoreMute) {
        return false;
      }
      const clean = text.trim();
      if (!clean) return false;

      // Half-duplex: stop listening before speaking aloud so the mic never hears the app's voice.
      stopListening();
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(clean);
        utterance.rate = Math.max(0.7, Math.min(1.3, speechRate));
        utterance.pitch = Math.max(0.5, Math.min(1.5, pitch));
        if (preferredVoiceURI) {
          const match = window.speechSynthesis
            .getVoices()
            .find((v) => v.voiceURI === preferredVoiceURI);
          if (match) utterance.voice = match;
        } else {
          // Prefer a gentle en-GB female voice when available (closest browser match to Rose)
          const voices = window.speechSynthesis.getVoices();
          const gb = voices.find((v) => /^en[-_]GB/i.test(v.lang) && /female|jenny|serena|kate|libby|sonia/i.test(v.name));
          const anyGb = voices.find((v) => /^en[-_]GB/i.test(v.lang));
          if (gb ?? anyGb) utterance.voice = (gb ?? anyGb)!;
        }
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        setLastSpokenText(clean);
        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        setIsSpeaking(false);
        return false;
      }
    },
    [synthesisSupported, muted, speechRate, preferredVoiceURI, stopListening],
  );

  const replayLast = useCallback(() => {
    if (!lastSpokenText) return false;
    return speak(lastSpokenText, { ignoreMute: true });
  }, [lastSpokenText, speak]);

  return {
    recognitionSupported,
    synthesisSupported,
    isListening,
    isSpeaking,
    interimTranscript,
    voiceError,
    lastSpokenText,
    availableVoices,
    setVoiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    replayLast,
  };
}
