import { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'danger' | 'gold';
}

const variants = {
  default: 'bg-white/[0.06] text-white/60',
  success: 'text-emerald-400 bg-emerald-400/10',
  danger: 'text-red-400 bg-red-400/10',
  gold: 'text-gold bg-gold/10'
};

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return <span className={cn('px-2.5 py-0.5 rounded-full text-xs inline-block', variants[variant], className)} {...props} />;
}
