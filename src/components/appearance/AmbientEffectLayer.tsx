'use client';

import { useMemo } from 'react';

interface Props {
  effectKey: string;
  intensity: 'low' | 'medium' | 'high';
}

const INTENSITY_COUNT: Record<string, number> = { low: 12, medium: 24, high: 40 };

const EFFECT_GLYPH: Record<string, string> = {
  gold_particles: '·',
  rain: '│',
  snow: '❄',
  stars: '✦',
  falling_leaves: '🍂',
  fog: '' // rendered as a blurred gradient layer instead of glyphs
};

// A tasteful, lightweight CSS-only particle layer — not a full canvas/
// WebGL particle system (out of scope for this pass), but a real,
// functioning ambient effect that respects the user's chosen
// key/intensity rather than being a non-functional settings no-op.
export function AmbientEffectLayer({ effectKey, intensity }: Props) {
  const count = INTENSITY_COUNT[intensity] || 24;

  const particles = useMemo(() => {
    if (effectKey === 'none' || effectKey === 'fog') return [];
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 8,
      duration: 6 + Math.random() * 8,
      size: 0.5 + Math.random() * 1
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectKey, count]);

  if (effectKey === 'none') return null;

  if (effectKey === 'fog') {
    return (
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background: `radial-gradient(ellipse at 50% 100%, rgba(255,255,255,${intensity === 'high' ? 0.06 : intensity === 'medium' ? 0.04 : 0.02}), transparent 60%)`
        }}
      />
    );
  }

  const glyph = EFFECT_GLYPH[effectKey] || '·';

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {particles.map((p) => (
        <span
          key={p.id}
          className="absolute text-gold/30"
          style={{
            left: `${p.left}%`,
            top: '-5%',
            fontSize: `${p.size}rem`,
            animation: `ambient-fall ${p.duration}s linear ${p.delay}s infinite`
          }}
        >
          {glyph}
        </span>
      ))}
      <style jsx>{`
        @keyframes ambient-fall {
          0% {
            transform: translateY(0) translateX(0);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          100% {
            transform: translateY(105vh) translateX(20px);
            opacity: 0.2;
          }
        }
      `}</style>
    </div>
  );
}
