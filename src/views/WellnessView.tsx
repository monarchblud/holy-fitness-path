import { useState } from 'react';
import {
  Activity,
  Camera,
  Droplets,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { NavRoute } from '../types/models';
import type { AppController } from '../hooks/useAppState';
import { WELLNESS_STORAGE_DISCLOSURES } from '../domain/wellnessRecommendations';
import { MovementCheckInPanel } from '../components/MovementCheckInPanel';
import { OptionalCameraMirror } from '../components/OptionalCameraMirror';
import { SkinView } from './SkinView';

export type WellnessTab = 'overview' | 'skin' | 'movement' | 'mirror';

interface WellnessViewProps {
  app: AppController;
  initialTab?: WellnessTab;
  onNavigate?: (route: NavRoute, options?: { tutorialActivityId?: string }) => void;
  onOpenRose?: () => void;
}

export function WellnessView({
  app,
  initialTab = 'overview',
  onNavigate,
  onOpenRose,
}: WellnessViewProps) {
  const { state } = app;
  const [tab, setTab] = useState<WellnessTab>(initialTab);

  const restLogCount =
    state.movement.logs.filter((l) => l.isRest || l.activityId === 'rest-recovery').length +
    state.completions.filter((c) => !c.undoneAt && c.isRestOption).length;
  const practiceLogCount = state.movement.logs.filter(
    (l) => !l.isRest && l.activityId !== 'rest-recovery' && l.feltComfortable,
  ).length;

  return (
    <div className="stack-lg">
      <header className="page-header-row">
        <div className="stack-xs">
          <h1>Private Wellness</h1>
          <p className="page-subtitle">
            An optional, appearance-neutral space for skin comfort, beginner-friendly movement
            check-ins, and a live-only mirror. Zero face/body scoring, zero camera images saved or
            sent to AI.
          </p>
        </div>

        <div className="row-wrap" role="tablist" aria-label="Private Wellness sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'overview'}
            className={`btn btn-sm ${tab === 'overview' ? 'btn-primary' : ''}`}
            onClick={() => setTab('overview')}
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>Overview & Privacy</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'skin'}
            className={`btn btn-sm ${tab === 'skin' ? 'btn-primary' : ''}`}
            onClick={() => setTab('skin')}
          >
            <Droplets size={15} aria-hidden="true" />
            <span>Skin Check-In</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'movement'}
            className={`btn btn-sm ${tab === 'movement' ? 'btn-primary' : ''}`}
            onClick={() => setTab('movement')}
          >
            <Activity size={15} aria-hidden="true" />
            <span>Movement Check-In</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'mirror'}
            className={`btn btn-sm ${tab === 'mirror' ? 'btn-primary' : ''}`}
            onClick={() => setTab('mirror')}
          >
            <Camera size={15} aria-hidden="true" />
            <span>Optional Live Mirror</span>
          </button>
        </div>
      </header>

      {tab === 'overview' ? (
        <div className="stack-lg">
          {/* Quick access cards */}
          <div className="grid-3">
            <article className="card stack-sm">
              <div className="row" style={{ gap: '0.45rem' }}>
                <Droplets size={19} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
                <h2>Skin check-in</h2>
              </div>
              <p className="muted" style={{ fontSize: '0.9rem' }}>
                Log dryness, breakouts, irritation, sensitivity, or discomfort — with general
                skin-care education and clinician guidance. Works completely without a camera.
              </p>
              <span className="pill">{state.skin.length} saved check-ins</span>
              <div style={{ marginTop: 'auto' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setTab('skin')}
                >
                  Open skin check-in
                </button>
              </div>
            </article>

            <article className="card stack-sm">
              <div className="row" style={{ gap: '0.45rem' }}>
                <Activity size={19} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
                <h2>Movement check-in</h2>
              </div>
              <p className="muted" style={{ fontSize: '0.9rem' }}>
                Choose your experience level, equipment, comfort, and interests to get
                beginner-friendly activities with original animated tutorials and verified links.
              </p>
              <span className="pill">
                {practiceLogCount} practice • {restLogCount} rest
              </span>
              <div style={{ marginTop: 'auto' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setTab('movement')}
                >
                  Open movement check-in
                </button>
              </div>
            </article>

            <article className="card stack-sm">
              <div className="row" style={{ gap: '0.45rem' }}>
                <Camera size={19} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
                <h2>Optional live mirror</h2>
              </div>
              <p className="muted" style={{ fontSize: '0.9rem' }}>
                Optional live preview only. Always asks permission first, shows a clear Stop
                Camera button, and never captures, saves, uploads, or scores your image.
              </p>
              <span className="pill">Optional • Zero capture</span>
              <div style={{ marginTop: 'auto' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setTab('mirror')}
                >
                  Open mirror options
                </button>
              </div>
            </article>
          </div>

          {/* Ask Rose using actual saved history */}
          <section className="card stack-sm" aria-labelledby="wellness-rose-heading">
            <div className="row" style={{ gap: '0.45rem' }}>
              <Sparkles size={18} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
              <h2 id="wellness-rose-heading">Ask Rose about your history & tutorials</h2>
            </div>
            <p className="muted" style={{ fontSize: '0.9rem' }}>
              Rose reads your actual saved activity history, rest days, and tutorial instructions
              locally — even offline. Camera images are never included in AI requests.
            </p>
            <div className="row-wrap" style={{ gap: '0.45rem' }}>
              <span className="pill">“What activities have I completed?”</span>
              <span className="pill">“How many rest days did I take?”</span>
              <span className="pill">“Why did you suggest that?”</span>
              <span className="pill">“Give me a different suggestion”</span>
              <span className="pill">“What gentle skin ingredients help dryness?”</span>
              <span className="pill">“Do you see my camera?”</span>
            </div>
            {onOpenRose ? (
              <div>
                <button type="button" className="btn btn-soft btn-sm" onClick={onOpenRose}>
                  <Sparkles size={15} aria-hidden="true" />
                  <span>Ask Rose now</span>
                </button>
              </div>
            ) : null}
          </section>

          {/* Transparent storage & honest security disclosure */}
          <section className="card stack-md" aria-labelledby="wellness-storage-heading">
            <div className="row" style={{ gap: '0.45rem' }}>
              <Lock size={18} aria-hidden="true" style={{ color: 'var(--accent-text)' }} />
              <h2 id="wellness-storage-heading">What Daily Path stores (and never sends)</h2>
            </div>

            <div className="stack-xs">
              {WELLNESS_STORAGE_DISCLOSURES.map((row) => (
                <div key={row.area} className="card-subtle stack-xs">
                  <strong>{row.area}</strong>
                  <p className="field-hint">
                    <strong>Stored locally:</strong> {row.storedLocally}
                  </p>
                  <p className="field-hint">
                    <strong>Sent to AI:</strong> {row.sentToAi}
                  </p>
                </div>
              ))}
            </div>

            <div className="card-info stack-xs">
              <p style={{ fontSize: '0.88rem' }}>
                <strong>Honest privacy & security limits:</strong> Browser{' '}
                <code>localStorage</code> is <strong>not encrypted</strong>, so anyone with access
                to this device/browser profile could read saved notes. Daily Path never scores your
                face, symmetry, attractiveness, or body shape, never diagnoses skin conditions, and{' '}
                <strong>cannot guarantee any web application is impossible to hack</strong>. Export
                or delete your local data anytime inside Settings.
              </p>
            </div>
          </section>
        </div>
      ) : null}

      {tab === 'skin' ? (
        <SkinView
          app={app}
          embedded
          onOpenMirrorTab={() => setTab('mirror')}
        />
      ) : null}

      {tab === 'movement' ? (
        <MovementCheckInPanel app={app} onNavigate={onNavigate} />
      ) : null}

      {tab === 'mirror' ? (
        <div className="stack-md">
          <div className="card-info">
            <p style={{ fontSize: '0.88rem' }}>
              <strong>Camera is always optional:</strong> Nothing happens until you click the
              permission button below and accept in your browser. Live video stays strictly in
              memory and is never captured, saved, uploaded, scored, or included in AI requests.
            </p>
          </div>
          <OptionalCameraMirror app={app} />
        </div>
      ) : null}
    </div>
  );
}
