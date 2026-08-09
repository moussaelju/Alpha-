import { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'glass rounded-2xl p-6 transition-all duration-300 hover:border-gold/20',
        className
      )}
      {...props}
    />
  );
}
