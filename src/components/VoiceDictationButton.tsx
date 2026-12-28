import { useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import type { AppController } from '../hooks/useAppState';
import { useVoiceIO } from '../hooks/useVoiceIO';
import { VoiceConsentBox } from './VoiceConsentBox';

interface VoiceDictationButtonProps {
  app: AppController;
  onTranscript: (text: string) => void;
  label?: string;
}

/**
 * Optional dictation control for text fields (e.g., Reflection journal).
 * Always asks microphone consent before listening and leaves typing untouched when declined/unsupported.
 */
export function VoiceDictationButton({
  app,
  onTranscript,
  label = 'Dictate note (optional)',
}: VoiceDictationButtonProps) {
  const voicePrefs = app.state.preferences.voice;
  const [consentOpen, setConsentOpen] = useState(false);

  const voice = useVoiceIO({
    speechRate: voicePrefs.speechRate,
    preferredVoiceURI: voicePrefs.preferredVoiceURI,
    onFinalTranscript: (text) => {
      onTranscript(text);
      app.announce('Added dictated text to your entry.');
    },
  });

  if (!voice.recognitionSupported) {
    return (
      <span className="field-hint">
        Voice dictation is unavailable in this browser — typing works normally.
      </span>
    );
  }

  return (
    <div className="stack-xs">
      <div className="row-wrap">
        <button
          type="button"
          className={`btn btn-sm ${voice.isListening ? 'btn-caution' : 'btn-ghost'}`}
          onClick={() => {
            if (voice.isListening) {
              voice.stopListening();
              return;
            }
            if (!voicePrefs.microphoneConsentGiven) {
              setConsentOpen((v) => !v);
              return;
            }
            voice.startListening();
          }}
        >
          {voice.isListening ? (
            <>
              <MicOff size={15} aria-hidden="true" />
              <span>Stop dictation</span>
            </>
          ) : (
            <>
              <Mic size={15} aria-hidden="true" />
              <span>{label}</span>
            </>
          )}
        </button>
        {voice.interimTranscript ? (
          <span className="field-hint">Listening: {voice.interimTranscript}</span>
        ) : null}
      </div>

      {consentOpen ? (
        <VoiceConsentBox
          contextLabel="optional voice dictation"
          onAllow={() => {
            app.updatePreferences({
              voice: { ...voicePrefs, microphoneConsentGiven: true },
            });
            setConsentOpen(false);
            voice.startListening();
          }}
          onDecline={() => setConsentOpen(false)}
        />
      ) : null}

      {voice.voiceError ? (
        <p className="field-hint" role="status">
          {voice.voiceError}
        </p>
      ) : null}
    </div>
  );
}
