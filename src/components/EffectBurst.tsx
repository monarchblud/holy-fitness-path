import { useEffect, useState } from 'react';

interface EffectBurstProps {
  triggerKey: number;
  enabled: boolean;
}

const PARTICLES = [
  { dx: '-90px', cls: 'gold', delay: '0ms' },
  { dx: '-56px', cls: '', delay: '40ms' },
  { dx: '-28px', cls: 'violet', delay: '80ms' },
  { dx: '0px', cls: 'gold', delay: '20ms' },
  { dx: '32px', cls: '', delay: '60ms' },
  { dx: '64px', cls: 'violet', delay: '90ms' },
  { dx: '96px', cls: 'gold', delay: '30ms' },
];

/**
 * Restrained, non-blocking particle shimmer triggered briefly on quest completion.
 * Strictly disabled when effects are off or reduced motion is requested.
 */
export function EffectBurst({ triggerKey, enabled }: EffectBurstProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled || triggerKey === 0) return;
    setVisible(true);
    const id = window.setTimeout(() => setVisible(false), 1100);
    return () => window.clearTimeout(id);
  }, [triggerKey, enabled]);

  if (!enabled || !visible) return null;

  return (
    <div className="dp-effect-layer" aria-hidden="true">
      {PARTICLES.map((p, idx) => (
        <span
          key={`${triggerKey}-${idx}`}
          className={`dp-particle ${p.cls}`}
          style={
            {
              '--dx': p.dx,
              animationDelay: p.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
