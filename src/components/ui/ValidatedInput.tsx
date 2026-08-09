'use client';

import { InputHTMLAttributes, forwardRef } from 'react';
import { Check, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AvailabilityStatus } from '@/hooks/useFieldAvailability';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  status: AvailabilityStatus;
  takenMessage: string;
  availableMessage: string;
  invalidMessage?: string;
}

export const ValidatedInput = forwardRef<HTMLInputElement, Props>(
  ({ label, status, takenMessage, availableMessage, invalidMessage, id, className, ...props }, ref) => {
    const borderClass =
      status === 'taken' || status === 'invalid'
        ? 'border-red-500/60 focus:border-red-500 focus:ring-red-500/30'
        : status === 'available'
          ? 'border-emerald-400/60 focus:border-emerald-400 focus:ring-emerald-400/30'
          : 'border-white/10 focus:border-gold/50 focus:ring-gold/30';

    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-sm text-white/70">
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={id}
            className={cn(
              'h-12 w-full rounded-xl bg-white/[0.03] border px-4 pl-11 text-white placeholder:text-white/30',
              'focus:outline-none focus:ring-1 transition-colors',
              borderClass,
              className
            )}
            {...props}
          />
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2">
            {status === 'checking' && <Loader2 className="size-4 animate-spin text-white/40" />}
            {status === 'available' && <Check className="size-4 text-emerald-400" />}
            {(status === 'taken' || status === 'invalid') && <X className="size-4 text-red-400" />}
          </span>
        </div>
        {status === 'taken' && <span className="text-xs text-red-400">{takenMessage}</span>}
        {status === 'available' && <span className="text-xs text-emerald-400">{availableMessage}</span>}
        {status === 'invalid' && invalidMessage && <span className="text-xs text-red-400">{invalidMessage}</span>}
      </div>
    );
  }
);
ValidatedInput.displayName = 'ValidatedInput';
