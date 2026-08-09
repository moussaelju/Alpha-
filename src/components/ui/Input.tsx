import { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm text-white/70">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={cn(
          'h-12 rounded-xl bg-white/[0.03] border border-white/10 px-4 text-white placeholder:text-white/30',
          'focus:outline-none focus:border-gold/50 focus:ring-1 focus:ring-gold/30 transition-colors',
          error && 'border-red-500/50 focus:border-red-500 focus:ring-red-500/30',
          className
        )}
        {...props}
      />
      {error && <span className="text-xs text-red-400">{error}</span>}
    </div>
  )
);
Input.displayName = 'Input';
