import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff } from 'lucide-react';
import type { AppController } from '../hooks/useAppState';

interface OptionalCameraMirrorProps {
  app: AppController;
}

/**
 * Live-only optional camera preview.
 * - Asks explicit consent before invoking getUserMedia().
 * - Includes a clear Stop camera button.
 * - Stops all tracks on Stop camera, visibilitychange, pagehide, and unmount.
 * - NEVER captures, records, saves, analyzes, scores, or uploads camera images.
 */
export function OptionalCameraMirror({ app }: OptionalCameraMirrorProps) {
  const [mirrorConsentShown, setMirrorConsentShown] = useState(false);
  const [mirrorActive, setMirrorActive] = useState(false);
  const [mirrorError, setMirrorError] = useState('');
  const [mirrorLoading, setMirrorLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setMirrorActive(false);
    setMirrorLoading(false);
  }, []);

  useEffect(() => {
    const handleHide = () => {
      if (document.hidden) stopCamera();
    };
    document.addEventListener('visibilitychange', handleHide);
    window.addEventListener('pagehide', stopCamera);
    return () => {
      document.removeEventListener('visibilitychange', handleHide);
      window.removeEventListener('pagehide', stopCamera);
      stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    if (mirrorActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      const playPromise = videoRef.current.play?.();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
  }, [mirrorActive]);

  const startMirror = async () => {
    setMirrorError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMirrorError(
        'Camera preview is not available in this browser or context. You can continue your private check-ins normally without a camera.',
      );
      return;
    }
    setMirrorLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      setMirrorActive(true);
      setMirrorConsentShown(false);
      setMirrorLoading(false);
      app.announce('Optional live mirror started. No photo or video is captured or saved.');
    } catch (err) {
      stopCamera();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMirrorError(
          'Camera permission was denied. That is completely okay — your private check-in works identically without a camera.',
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setMirrorError(
          'No camera device was detected. You can continue using the text check-in below anytime.',
        );
      } else {
        setMirrorError(
          'Could not open the camera right now. Please continue with the check-in form below.',
        );
      }
    }
  };

  return (
    <section className="card stack-md" aria-labelledby="mirror-heading">
      <div className="stack-xs">
        <h2 id="mirror-heading">Optional live mirror</h2>
        <p className="muted">
          Completely optional for a brief glance if you want one. No capture, no storage, no
          upload, no face detection, no appearance score, and no automated advice.
        </p>
      </div>

      {mirrorError ? (
        <div className="card-warm" role="status">
          <p>{mirrorError}</p>
        </div>
      ) : null}

      {!mirrorActive && !mirrorConsentShown ? (
        <div>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setMirrorError('');
              setMirrorConsentShown(true);
            }}
          >
            <Camera size={16} aria-hidden="true" />
            <span>Open optional live mirror</span>
          </button>
        </div>
      ) : null}

      {!mirrorActive && mirrorConsentShown ? (
        <div className="card-subtle stack-sm">
          <h3>Before opening your camera</h3>
          <ul>
            <li className="muted">
              Your browser will ask permission to show a live, mirrored preview right here.
            </li>
            <li className="muted">
              No photo or video is taken, saved, analyzed, or uploaded anywhere — and camera images
              never enter AI requests or saved history.
            </li>
            <li className="muted">
              The camera turns off immediately when you click <strong>Stop camera</strong>, switch
              tabs, or leave this page.
            </li>
          </ul>
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={mirrorLoading}
              onClick={startMirror}
            >
              <Camera size={15} aria-hidden="true" />
              <span>{mirrorLoading ? 'Requesting permission...' : 'Start live mirror'}</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setMirrorConsentShown(false)}
            >
              Continue without camera
            </button>
          </div>
        </div>
      ) : null}

      {mirrorActive ? (
        <div className="stack-sm">
          <div className="mirror-frame">
            <video ref={videoRef} autoPlay playsInline muted aria-label="Live camera mirror" />
          </div>
          <div className="row-wrap">
            <button type="button" className="btn btn-caution" onClick={stopCamera}>
              <CameraOff size={17} aria-hidden="true" />
              <span>Stop camera</span>
            </button>
            <span className="field-hint">
              Live preview only — nothing is captured, saved, or sent off this device.
            </span>
          </div>
        </div>
      ) : null}
    </section>
  );
}
