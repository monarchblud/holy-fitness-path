import { useEffect, useMemo, useRef } from 'react';
import type { PerformanceMode, ThemeId } from '../types/models';
import { getThemeMeta } from '../domain/themes';

export type RoseOrbState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'disconnected';

interface RoseOrbProps {
  state: RoseOrbState;
  audioLevel: number; // 0..1
  theme: ThemeId;
  reducedMotion: boolean;
  performanceMode: PerformanceMode;
  effectsEnabled: boolean;
  onClick?: () => void;
}

const STATE_LABEL: Record<RoseOrbState, string> = {
  idle: 'Idle',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
  disconnected: 'Disconnected',
};

/**
 * Glowing 3D Fibonacci-sphere voice orb inspired by /home/monarch/jarvis/monarch.py
 * (2800 points in standard mode, scaled to 720 points in light performance mode),
 * plus subtle orbital rings, state colors, audio-reactive pulses, and static reduced-motion rendering.
 */
export function RoseOrb({
  state,
  audioLevel,
  theme,
  reducedMotion,
  performanceMode,
  effectsEnabled,
  onClick,
}: RoseOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const levelRef = useRef(0);
  const targetLevelRef = useRef(audioLevel);
  targetLevelRef.current = audioLevel;

  const palette = useMemo(() => getThemeMeta(theme), [theme]);
  const pointCount = performanceMode === 'light' ? 720 : 2200;

  const points = useMemo(() => {
    const arr: Array<{ x: number; y: number; z: number; phase: number }> = [];
    for (let i = 0; i < pointCount; i++) {
      const y = 1 - (2 * (i + 0.5)) / pointCount;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = i * 2.39996;
      arr.push({
        x: Math.cos(a) * r,
        y,
        z: Math.sin(a) * r,
        phase: (i * 0.13) % (Math.PI * 2),
      });
    }
    return arr;
  }, [pointCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = performanceMode === 'light' ? 280 : 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const baseRadius = size * 0.27;

    let rafId: number | null = null;
    let time = 0;

    const drawFrame = (t: number) => {
      levelRef.current += (targetLevelRef.current - levelRef.current) * 0.22;
      const liveLevel = levelRef.current;
      // Gentle synthetic breath only when speaking/listening without live analyser samples (e.g. browser speechSynthesis)
      const pulse =
        state === 'speaking'
          ? Math.max(liveLevel, effectsEnabled && !reducedMotion ? 0.26 + 0.16 * Math.sin(t * 7.5) : 0.2)
          : state === 'listening'
            ? Math.max(liveLevel, effectsEnabled && !reducedMotion ? 0.14 + 0.08 * Math.sin(t * 4.2) : 0.12)
            : state === 'thinking'
              ? 0.16
              : 0.03;

      ctx.clearRect(0, 0, size, size);

      const activeRgb =
        state === 'disconnected'
          ? '148,160,184'
          : state === 'thinking'
            ? palette.orbHighlightRgb
            : state === 'speaking'
              ? palette.orbSecondaryRgb
              : palette.orbPrimaryRgb;

      // Ambient halo
      const haloRadius = baseRadius * (1.85 + pulse * 0.55);
      const grad = ctx.createRadialGradient(cx, cy, baseRadius * 0.25, cx, cy, haloRadius);
      grad.addColorStop(0, `rgba(${activeRgb}, ${state === 'disconnected' ? 0.18 : 0.34 + pulse * 0.22})`);
      grad.addColorStop(0.55, `rgba(${palette.orbSecondaryRgb}, ${state === 'disconnected' ? 0.06 : 0.14})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Orbital rings
      const ringCount = performanceMode === 'light' ? 2 : 3;
      for (let i = 0; i < ringCount; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        const speed = state === 'thinking' ? 0.9 + i * 0.45 : state === 'disconnected' ? 0 : 0.18 + i * 0.08;
        ctx.rotate(t * speed * (i % 2 === 0 ? 1 : -1) + i * 0.8);
        ctx.scale(1, 0.32 + i * 0.14);
        ctx.strokeStyle = `rgba(${i === 0 ? activeRgb : palette.orbHighlightRgb}, ${
          state === 'disconnected' ? 0.16 : 0.26 + pulse * 0.32
        })`;
        ctx.lineWidth = state === 'thinking' ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.arc(0, 0, baseRadius * (1.32 + i * 0.24 + pulse * 0.16), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Listening audio-reactive wave ring
      if (state === 'listening' || state === 'speaking') {
        const waveCount = 48;
        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < waveCount; i++) {
          const ang = (i / waveCount) * Math.PI * 2 + t * 0.4;
          const amp = (Math.sin(t * 5 + i * 0.7) * 0.5 + 0.5) * pulse * 26 + 4;
          const r1 = baseRadius * 1.16;
          const r2 = r1 + amp;
          ctx.strokeStyle = `rgba(${activeRgb}, ${0.28 + pulse * 0.45})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
          ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Fibonacci sphere particle core
      const rotSpeed =
        state === 'thinking' ? 1.15 : state === 'speaking' ? 0.55 : state === 'disconnected' ? 0 : 0.24;
      const cosY = Math.cos(t * rotSpeed);
      const sinY = Math.sin(t * rotSpeed);
      const cosX = Math.cos(0.32 + Math.sin(t * 0.2) * 0.08);
      const sinX = Math.sin(0.32 + Math.sin(t * 0.2) * 0.08);

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const wobble =
          reducedMotion || !effectsEnabled || state === 'disconnected'
            ? 1
            : 1 +
              pulse * 0.24 * Math.sin(p.y * 4.2 + t * 4.5 + p.phase) +
              0.03 * Math.sin(p.x * 5 + t * 1.8);
        const px = p.x * wobble;
        const py = p.y * wobble;
        const pz = p.z * wobble;

        const rx = px * cosY - pz * sinY;
        const rz = px * sinY + pz * cosY;
        const ry = py * cosX - rz * sinX;
        const rz2 = py * sinX + rz * cosX;

        const depth = (rz2 + 1.6) / 2.6;
        const sx = cx + rx * baseRadius;
        const sy = cy + ry * baseRadius;
        const alpha = Math.max(0.12, Math.min(0.95, depth * (state === 'disconnected' ? 0.4 : 0.85)));
        const dotR = (performanceMode === 'light' ? 1.65 : 1.15) * (0.65 + depth * 0.7);

        ctx.fillStyle = `rgba(${rz2 > 0.2 ? activeRgb : palette.orbSecondaryRgb}, ${alpha.toFixed(2)})`;
        ctx.fillRect(sx - dotR / 2, sy - dotR / 2, dotR, dotR);
      }
    };

    if (reducedMotion || !effectsEnabled) {
      drawFrame(0.6);
      return undefined;
    }

    const animate = () => {
      time += 0.016;
      drawFrame(time);
      rafId = window.requestAnimationFrame(animate);
    };
    drawFrame(0);
    rafId = window.requestAnimationFrame(animate);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [state, palette, points, reducedMotion, performanceMode, effectsEnabled]);

  return (
    <div className="rose-orb-wrap">
      <button
        type="button"
        className={`rose-orb-btn state-${state}`}
        onClick={onClick}
        aria-label={`Rose assistant orb — status ${STATE_LABEL[state]}`}
      >
        <canvas ref={canvasRef} className="rose-orb-canvas" aria-hidden="true" />
      </button>
      <div className={`rose-orb-status pill status-${state}`} role="status" aria-live="polite">
        <span className="rose-status-dot" aria-hidden="true" />
        <span>Rose • {STATE_LABEL[state]}</span>
      </div>
    </div>
  );
}
