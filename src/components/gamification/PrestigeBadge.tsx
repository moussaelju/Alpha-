'use client';

import { usePrestigeStyle } from '@/hooks/usePrestigeStyle';

interface Props {
  prestige: number;
}

export function PrestigeBadge({ prestige }: Props) {
  const style = usePrestigeStyle(prestige);
  if (!style) return null;

  return (
    <span className="inline-flex items-center gap-1 text-xs glass-gold px-2 py-0.5 rounded-full text-gold">
      {style.badge_icon}
      Prestige {prestige}
      {style.cycle > 1 && <span className="text-white/40">×{style.cycle}</span>}
    </span>
  );
}
