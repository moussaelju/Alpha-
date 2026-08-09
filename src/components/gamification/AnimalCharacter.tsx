'use client';

// Renders the user's selected animal as a large stylized emoji with a
// gentle idle bob and periodic blink — a real, working placeholder for
// the "standing game character" system, not a stub. True rigged
// character animation (idle/blink/tail/ear/level-up/box-opening as
// separate animated states) requires actual character art
// (spritesheets or Lottie/Rive rig files) that a code-only build can't
// produce — see docs/08-CHANGELOG.md Phase 6 entry. The data model
// (catalog, rarity, variants, unlocks, ownership) is fully real and
// ready to swap this placeholder for real art with no schema changes.
interface Props {
  glyph: string;
  variant?: 'default' | 'golden' | 'crystal';
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
}

const SIZE_CLASS = { sm: 'text-3xl size-14', md: 'text-5xl size-24', lg: 'text-7xl size-36' };

const VARIANT_FILTER: Record<string, string> = {
  default: 'none',
  golden: 'sepia(0.6) saturate(3) hue-rotate(-10deg) brightness(1.15)',
  crystal: 'saturate(0.3) brightness(1.3) drop-shadow(0 0 8px rgba(150,220,255,0.6))'
};

export function AnimalCharacter({ glyph, variant = 'default', size = 'md', animate = true }: Props) {
  return (
    <div
      className={`${SIZE_CLASS[size]} rounded-3xl glass-gold flex items-center justify-center relative overflow-hidden`}
      style={{ filter: VARIANT_FILTER[variant] }}
    >
      <span className={animate ? 'animal-idle' : ''}>{glyph}</span>
      {variant !== 'default' && (
        <span className="absolute top-1 left-1 text-[10px]">{variant === 'golden' ? '✨' : '💎'}</span>
      )}
      <style jsx>{`
        .animal-idle {
          display: inline-block;
          animation: idle-bob 3s ease-in-out infinite, blink 6s ease-in-out infinite;
        }
        @keyframes idle-bob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        @keyframes blink {
          0%, 92%, 100% { opacity: 1; }
          95% { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
}
