import { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { ExerciseAnimationId } from '../domain/movement';

interface ExerciseAnimationProps {
  animationId: ExerciseAnimationId;
  title: string;
  captions: [string, string, string, string];
  reducedMotion?: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Original illustrated stick-figure SVG tutorial demonstrating starting -> middle -> finishing positions.
 * Pure vector illustration (zero copied video footage), with Play/Pause, Replay, Slow-Motion (0.5x),
 * manual step selector, and live synced step-by-step captions.
 */
export function ExerciseAnimation({
  animationId,
  title,
  captions,
  reducedMotion = false,
}: ExerciseAnimationProps) {
  const [playing, setPlaying] = useState(!reducedMotion);
  const [slowMo, setSlowMo] = useState(false);
  const [phase, setPhase] = useState(0); // 0..1 continuous cycle

  useEffect(() => {
    if (reducedMotion) {
      setPlaying(false);
      return undefined;
    }
    if (!playing) return undefined;

    let rafId: number | null = null;
    let lastTs = performance.now();
    const cycleMs = slowMo ? 9200 : 4800;

    const tick = (now: number) => {
      const dt = Math.min(100, now - lastTs);
      lastTs = now;
      setPhase((prev) => (prev + dt / cycleMs) % 1);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [playing, slowMo, reducedMotion]);

  const stepIndex = Math.min(3, Math.floor(phase * 4));
  // Smooth ping-pong 0 -> 1 -> 0 across the 4 steps
  const wave = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);

  const scene = useMemo(() => {
    const strokeMain = 'var(--text)';
    const strokeAccent = 'var(--accent)';
    const strokeGold = 'var(--gold)';
    const strokeMuted = 'var(--border-strong)';

    switch (animationId) {
      case 'neck-turns': {
        const noseX = lerp(110, 124, Math.sin(phase * Math.PI * 2));
        return (
          <>
            <line x1="65" y1="126" x2="155" y2="126" stroke={strokeMuted} strokeWidth="2" />
            <path d="M84 126 L84 82 Q110 74 136 82 L136 126" fill="none" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <line x1="110" y1="78" x2="110" y2="62" stroke={strokeMain} strokeWidth="4" />
            <circle cx="110" cy="46" r="16" fill="var(--surface-muted)" stroke={strokeAccent} strokeWidth="3" />
            <circle cx={noseX} cy="46" r="3" fill={strokeGold} />
            <path d={`M ${noseX - 6} 53 Q ${noseX} 56 ${noseX + 4} 53`} fill="none" stroke={strokeMain} strokeWidth="1.8" />
            <path d="M78 30 Q110 18 142 30" fill="none" stroke={strokeGold} strokeWidth="1.6" strokeDasharray="4 4" />
          </>
        );
      }
      case 'neck-tilt': {
        const tiltDeg = Math.sin(phase * Math.PI * 2) * 18;
        return (
          <>
            <line x1="65" y1="126" x2="155" y2="126" stroke={strokeMuted} strokeWidth="2" />
            <path d="M84 126 L84 82 Q110 74 136 82 L136 126" fill="none" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <g transform={`rotate(${tiltDeg} 110 76)`}>
              <line x1="110" y1="76" x2="110" y2="62" stroke={strokeMain} strokeWidth="4" />
              <circle cx="110" cy="46" r="16" fill="var(--surface-muted)" stroke={strokeAccent} strokeWidth="3" />
              <circle cx="105" cy="43" r="1.8" fill={strokeMain} />
              <circle cx="115" cy="43" r="1.8" fill={strokeMain} />
              <path d="M105 52 Q110 55 115 52" fill="none" stroke={strokeMain} strokeWidth="1.8" />
            </g>
          </>
        );
      }
      case 'shoulder-blade-squeeze': {
        const bladeOffset = lerp(16, 6, wave);
        return (
          <>
            <line x1="65" y1="126" x2="155" y2="126" stroke={strokeMuted} strokeWidth="2" />
            <circle cx="110" cy="40" r="13" fill="var(--surface-muted)" stroke={strokeMain} strokeWidth="3" />
            <rect x="82" y="60" width="56" height="58" rx="14" fill="none" stroke={strokeMain} strokeWidth="3.5" />
            {/* Shoulder blades gliding together & apart */}
            <ellipse cx={110 - bladeOffset} cy="80" rx="8" ry="14" fill="var(--accent-soft)" stroke={strokeAccent} strokeWidth="2.6" />
            <ellipse cx={110 + bladeOffset} cy="80" rx="8" ry="14" fill="var(--accent-soft)" stroke={strokeAccent} strokeWidth="2.6" />
            <line x1="82" y1="68" x2="66" y2="108" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="138" y1="68" x2="154" y2="108" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            <line x1={110 - bladeOffset + 9} y1="80" x2={110 + bladeOffset - 9} y2="80" stroke={strokeGold} strokeWidth="1.8" strokeDasharray="3 3" />
          </>
        );
      }
      case 'scapular-wall-glide':
      case 'wall-pressup': {
        const isGlide = animationId === 'scapular-wall-glide';
        const shoulderX = lerp(96, isGlide ? 110 : 128, wave);
        const elbowX = isGlide ? (shoulderX + 162) / 2 : lerp(128, 122, wave);
        const elbowY = isGlide ? 68 : lerp(68, 82, wave);
        return (
          <>
            <line x1="166" y1="18" x2="166" y2="128" stroke={strokeGold} strokeWidth="5" strokeLinecap="round" />
            <line x1="55" y1="128" x2="178" y2="128" stroke={strokeMuted} strokeWidth="2" />
            <circle cx={shoulderX + 6} cy="40" r="12" fill="var(--surface-muted)" stroke={strokeMain} strokeWidth="3" />
            {/* Body line */}
            <line x1={shoulderX} y1="54" x2="82" y2="128" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            {/* Straight or bending arm to wall */}
            <polyline points={`${shoulderX},64 ${elbowX},${elbowY} 163,66`} fill="none" stroke={strokeAccent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={shoulderX} cy="64" r="4.5" fill={strokeGold} />
          </>
        );
      }
      case 'scapular-knee-pushup': {
        const chestY = lerp(70, 82, wave);
        return (
          <>
            <line x1="36" y1="122" x2="184" y2="122" stroke={strokeMuted} strokeWidth="2" />
            <line x1="72" y1="122" x2="76" y2="86" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <line x1="76" y1="86" x2="138" y2={chestY} stroke={strokeAccent} strokeWidth="4.5" strokeLinecap="round" />
            <line x1="138" y1={chestY} x2="144" y2="122" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <circle cx="154" cy={chestY - 8} r="10.5" fill="var(--surface-muted)" stroke={strokeMain} strokeWidth="3" />
            <path d={`M130 ${chestY - 12} Q138 ${chestY - 18} 146 ${chestY - 12}`} fill="none" stroke={strokeGold} strokeWidth="2" />
          </>
        );
      }
      case 'cat-cow-quadruped': {
        const arch = Math.sin(phase * Math.PI * 2); // +1 cat round, -1 cow soft dip
        const midY = 76 - arch * 18;
        const headY = 66 + arch * 14;
        return (
          <>
            <line x1="36" y1="122" x2="184" y2="122" stroke={strokeMuted} strokeWidth="2" />
            <line x1="72" y1="122" x2="74" y2="82" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <line x1="140" y1="122" x2="138" y2="80" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            {/* Smooth arched spine */}
            <path
              d={`M 74 82 Q 106 ${midY} 138 80`}
              fill="none"
              stroke={strokeAccent}
              strokeWidth="5"
              strokeLinecap="round"
            />
            <circle cx="156" cy={headY} r="11" fill="var(--surface-muted)" stroke={strokeGold} strokeWidth="2.8" />
          </>
        );
      }
      case 'cat-cow-seated': {
        const arch = Math.sin(phase * Math.PI * 2);
        const spineCtrlX = 96 - arch * 16;
        return (
          <>
            <line x1="40" y1="126" x2="180" y2="126" stroke={strokeMuted} strokeWidth="2" />
            {/* Chair */}
            <path d="M74 62 L74 126 M74 96 L118 96 L118 126" fill="none" stroke={strokeMuted} strokeWidth="3.5" strokeLinecap="round" />
            {/* Legs */}
            <polyline points="100,92 128,92 132,126" fill="none" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            {/* Spine rounding/opening */}
            <path d={`M100 92 Q${spineCtrlX} 68 ${100 + arch * 6} 48`} fill="none" stroke={strokeAccent} strokeWidth="5" strokeLinecap="round" />
            <circle cx={104 + arch * 10} cy={36 + Math.max(0, arch) * 6} r="11" fill="var(--surface-muted)" stroke={strokeGold} strokeWidth="2.8" />
            <line x1={98 + arch * 4} y1="62" x2="126" y2="88" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      }
      case 'thoracic-open':
      case 'upper-back-reach': {
        const isOpen = animationId === 'thoracic-open';
        const handX = isOpen ? lerp(110, 74, wave) : lerp(110, 152, wave);
        const curveX = isOpen ? lerp(100, 112, wave) : lerp(100, 86, wave);
        return (
          <>
            <line x1="55" y1="128" x2="170" y2="128" stroke={strokeMuted} strokeWidth="2" />
            <line x1="104" y1="88" x2="104" y2="128" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <path d={`M104 88 Q${curveX} 68 106 48`} fill="none" stroke={strokeAccent} strokeWidth="5" strokeLinecap="round" />
            <circle cx="108" cy="34" r="11" fill="var(--surface-muted)" stroke={strokeMain} strokeWidth="3" />
            <line x1="106" y1="58" x2={handX} y2="66" stroke={strokeGold} strokeWidth="4" strokeLinecap="round" />
          </>
        );
      }
      case 'balance-shift': {
        const liftY = lerp(126, 102, wave);
        const leanX = lerp(110, 102, wave);
        return (
          <>
            <line x1="40" y1="126" x2="180" y2="126" stroke={strokeMuted} strokeWidth="2" />
            {/* Support chair */}
            <path d="M148 70 L148 126 M148 92 L170 92 L170 126" fill="none" stroke={strokeGold} strokeWidth="3" strokeLinecap="round" />
            {/* Standing leg + hovering leg */}
            <line x1={leanX} y1="84" x2="100" y2="126" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <polyline points={`${leanX},84 122,96 120,${liftY}`} fill="none" stroke={strokeAccent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <line x1={leanX} y1="84" x2={leanX} y2="48" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx={leanX} cy="34" r="11" fill="var(--surface-muted)" stroke={strokeAccent} strokeWidth="3" />
            <line x1={leanX} y1="58" x2="148" y2="74" stroke={strokeGold} strokeWidth="3" strokeLinecap="round" />
          </>
        );
      }
      case 'march-coordination':
      case 'easy-walk': {
        const swing = Math.sin(phase * Math.PI * 2);
        return (
          <>
            <line x1="40" y1="126" x2="180" y2="126" stroke={strokeMuted} strokeWidth="2" />
            <circle cx="110" cy="34" r="11" fill="var(--surface-muted)" stroke={strokeAccent} strokeWidth="3" />
            <line x1="110" y1="45" x2="110" y2="84" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <polyline points={`110,84 ${110 + swing * 18},102 ${110 + swing * 12},${126 - Math.max(0, swing) * 16}`} fill="none" stroke={strokeAccent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={`110,84 ${110 - swing * 18},102 ${110 - swing * 12},${126 - Math.max(0, -swing) * 16}`} fill="none" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="110" y1="56" x2={110 - swing * 18} y2="78" stroke={strokeGold} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="110" y1="56" x2={110 + swing * 18} y2="78" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      }
      case 'sit-to-stand':
      case 'bodyweight-squat': {
        const hipX = lerp(84, 112, wave);
        const hipY = lerp(94, 72, wave);
        const shoulderX = lerp(96, 112, wave);
        const shoulderY = lerp(56, 40, wave);
        return (
          <>
            <line x1="40" y1="126" x2="180" y2="126" stroke={strokeMuted} strokeWidth="2" />
            <path d="M62 66 L62 126 M62 96 L100 96 L100 126" fill="none" stroke={strokeGold} strokeWidth="3" strokeLinecap="round" opacity={animationId === 'sit-to-stand' ? 1 : 0.45} />
            <polyline points={`${hipX},${hipY} 122,98 122,126`} fill="none" stroke={strokeAccent} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1={hipX} y1={hipY} x2={shoulderX} y2={shoulderY} stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx={shoulderX + 2} cy={shoulderY - 12} r="10.5" fill="var(--surface-muted)" stroke={strokeAccent} strokeWidth="3" />
            <line x1={shoulderX} y1={shoulderY + 8} x2={shoulderX + 20} y2={shoulderY + 14} stroke={strokeGold} strokeWidth="3.2" strokeLinecap="round" />
          </>
        );
      }
      case 'calf-stretch': {
        const lean = lerp(0, 12, wave);
        return (
          <>
            <line x1="162" y1="20" x2="162" y2="126" stroke={strokeGold} strokeWidth="5" strokeLinecap="round" />
            <line x1="42" y1="126" x2="178" y2="126" stroke={strokeMuted} strokeWidth="2" />
            <line x1="68" y1="126" x2={112 + lean} y2="82" stroke={strokeAccent} strokeWidth="4.2" strokeLinecap="round" />
            <polyline points={`${112 + lean},82 ${128 + lean},102 126,126`} fill="none" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <line x1={112 + lean} y1="82" x2={122 + lean} y2="48" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx={126 + lean} cy="36" r="10.5" fill="var(--surface-muted)" stroke={strokeAccent} strokeWidth="3" />
            <line x1={120 + lean} y1="58" x2="160" y2="58" stroke={strokeGold} strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      }
      case 'seated-reset': {
        const ankleRot = lerp(124, 110, wave);
        return (
          <>
            <line x1="40" y1="126" x2="180" y2="126" stroke={strokeMuted} strokeWidth="2" />
            <path d="M72 58 L72 126 M72 92 L114 92 L114 126" fill="none" stroke={strokeMuted} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="96" y1="50" x2="96" y2="90" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="96" cy="36" r="11" fill="var(--surface-muted)" stroke={strokeAccent} strokeWidth="3" />
            <polyline points={`96,90 128,90 138,${ankleRot}`} fill="none" stroke={strokeAccent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="144" cy={ankleRot} r="5" fill="none" stroke={strokeGold} strokeWidth="2.5" />
          </>
        );
      }
      case 'bird-dog': {
        const armEndX = lerp(136, 178, wave);
        const armEndY = lerp(122, 74, wave);
        const legEndX = lerp(80, 38, wave);
        const legEndY = lerp(122, 78, wave);
        return (
          <>
            <line x1="28" y1="122" x2="192" y2="122" stroke={strokeMuted} strokeWidth="2" />
            {/* Stable knee & planted hand */}
            <line x1="84" y1="84" x2="84" y2="122" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <line x1="134" y1="82" x2="134" y2="122" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            {/* Reaching opposite leg & arm */}
            <line x1="84" y1="84" x2={legEndX} y2={legEndY} stroke={strokeAccent} strokeWidth="4.2" strokeLinecap="round" />
            <line x1="134" y1="82" x2={armEndX} y2={armEndY} stroke={strokeGold} strokeWidth="4.2" strokeLinecap="round" />
            {/* Neutral spine */}
            <line x1="84" y1="84" x2="134" y2="82" stroke={strokeMain} strokeWidth="4.8" strokeLinecap="round" />
            <circle cx="146" cy="70" r="10.5" fill="var(--surface-muted)" stroke={strokeAccent} strokeWidth="2.8" />
          </>
        );
      }
      case 'standing-t': {
        const armY = lerp(102, 58, wave);
        const armSpan = lerp(16, 48, wave);
        return (
          <>
            <line x1="48" y1="126" x2="172" y2="126" stroke={strokeMuted} strokeWidth="2" />
            <circle cx="110" cy="34" r="11" fill="var(--surface-muted)" stroke={strokeAccent} strokeWidth="3" />
            <line x1="110" y1="45" x2="110" y2="86" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <line x1="110" y1="86" x2="96" y2="126" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            <line x1="110" y1="86" x2="124" y2="126" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            {/* Opening T arms */}
            <line x1="110" y1="58" x2={110 - armSpan} y2={armY} stroke={strokeGold} strokeWidth="4" strokeLinecap="round" />
            <line x1="110" y1="58" x2={110 + armSpan} y2={armY} stroke={strokeGold} strokeWidth="4" strokeLinecap="round" />
          </>
        );
      }
      case 'childs-pose': {
        const hipX = lerp(96, 68, wave);
        const chestY = lerp(74, 104, wave);
        const headX = lerp(136, 152, wave);
        return (
          <>
            <line x1="30" y1="122" x2="190" y2="122" stroke={strokeMuted} strokeWidth="2" />
            <path d={`M66 122 Q${hipX - 10} 98 ${hipX} 92 Q112 ${chestY} 142 ${chestY + 14}`} fill="none" stroke={strokeAccent} strokeWidth="5" strokeLinecap="round" />
            <line x1="142" y1={chestY + 14} x2="178" y2="120" stroke={strokeGold} strokeWidth="3.8" strokeLinecap="round" />
            <circle cx={headX} cy={chestY + 8} r="10.5" fill="var(--surface-muted)" stroke={strokeGold} strokeWidth="2.8" />
          </>
        );
      }
      default: {
        // rest-breathe
        const r = lerp(24, 42, wave);
        return (
          <>
            <circle cx="110" cy="72" r={r} fill="var(--accent-soft)" stroke={strokeAccent} strokeWidth="2.5" />
            <circle cx="110" cy="72" r={r * 0.55} fill="var(--gold-soft)" stroke={strokeGold} strokeWidth="1.8" />
            <text x="110" y="76" textAnchor="middle" fill={strokeMain} fontSize="11" fontWeight="600">
              {wave > 0.5 ? 'Exhale softly' : 'Inhale easily'}
            </text>
          </>
        );
      }
    }
  }, [animationId, phase, wave]);

  return (
    <div className="card-subtle stack-xs" aria-label={`Animated demonstration for ${title}`}>
      <div
        style={{
          background: 'rgba(8, 12, 26, 0.52)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-sm)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0.35rem',
        }}
      >
        <svg
          viewBox="0 0 220 144"
          width="100%"
          style={{ maxWidth: 320, height: 'auto', display: 'block' }}
          role="img"
          aria-label={`Original stick-figure animation: ${title}, step ${stepIndex + 1} of 4`}
        >
          {scene}
        </svg>
      </div>

      {/* Live synced step caption */}
      <div className="card-info" style={{ padding: '0.5rem 0.7rem' }} aria-live="off">
        <span style={{ fontSize: '0.78rem', fontWeight: 650, display: 'block' }}>
          Step {stepIndex + 1} of 4 {slowMo ? '(0.5× slow motion)' : ''}
        </span>
        <span style={{ fontSize: '0.86rem' }}>{captions[stepIndex]}</span>
      </div>

      {/* Controls: Play/Pause, Replay, Slow-motion, Step selector */}
      <div className="row-wrap" style={{ justifyContent: 'space-between', gap: '0.35rem' }}>
        <div className="row-wrap" style={{ gap: '0.3rem' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ minHeight: 34, padding: '0.2rem 0.65rem' }}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ minHeight: 34, padding: '0.2rem 0.55rem' }}
            onClick={() => {
              setPhase(0);
              if (!reducedMotion) setPlaying(true);
            }}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Replay</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${slowMo ? 'btn-soft' : 'btn-ghost'}`}
            style={{ minHeight: 34, padding: '0.2rem 0.55rem' }}
            aria-pressed={slowMo}
            onClick={() => setSlowMo((s) => !s)}
          >
            {slowMo ? '0.5× Slow' : 'Slow motion'}
          </button>
        </div>

        <div className="row" role="group" aria-label="Jump to tutorial step" style={{ gap: '0.22rem' }}>
          {[0, 1, 2, 3].map((idx) => (
            <button
              key={idx}
              type="button"
              className={`btn btn-sm ${stepIndex === idx ? 'btn-soft' : 'btn-ghost'}`}
              aria-pressed={stepIndex === idx}
              aria-label={`Show step ${idx + 1}`}
              style={{ minHeight: 30, minWidth: 30, padding: '0 0.35rem', fontSize: '0.78rem' }}
              onClick={() => {
                setPlaying(false);
                setPhase(idx / 4 + 0.08);
              }}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
