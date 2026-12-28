import { MessageSquare, Mic } from 'lucide-react';

interface VoiceConsentBoxProps {
  onAllow: () => void;
  onDecline: () => void;
  contextLabel?: string;
}

export function VoiceConsentBox({
  onAllow,
  onDecline,
  contextLabel = 'optional voice input',
}: VoiceConsentBoxProps) {
  return (
    <div className="card-info stack-sm" role="region" aria-label="Microphone consent">
      <h3>Before turning on your microphone</h3>
      <p>
        Using {contextLabel} is completely optional. Your browser will ask for microphone
        permission only when you choose to speak.
      </p>
      <ul>
        <li className="muted">
          The microphone starts only when you click <strong>Start listening</strong> and stops when
          you click <strong>Stop listening</strong>, switch tabs, or close this panel.
        </li>
        <li className="muted">
          Daily Path itself does not record, store, or upload audio to any Daily Path server.
        </li>
        <li className="muted">
          Depending on your browser and operating system, built-in speech recognition may send audio
          to your browser vendor’s speech service to transcribe it. Avoid speaking sensitive private
          details aloud if you prefer staying strictly on-device.
        </li>
      </ul>
      <div className="row-wrap">
        <button type="button" className="btn btn-primary btn-sm" onClick={onAllow}>
          <Mic size={15} aria-hidden="true" />
          <span>Allow optional microphone</span>
        </button>
        <button type="button" className="btn btn-sm" onClick={onDecline}>
          <MessageSquare size={15} aria-hidden="true" />
          <span>Keep text-only</span>
        </button>
      </div>
    </div>
  );
}
