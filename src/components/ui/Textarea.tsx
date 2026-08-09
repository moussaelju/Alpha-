import { TextareaHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm text-white/70">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={id}
        className={cn(
          'min-h-24 rounded-xl bg-white/[0.03] border border-white/10 px-4 py-3 text-white placeholder:text-white/30',
          'focus:outline-none focus:border-gold/50 focus:ring-1 focus:ring-gold/30 transition-colors resize-y',
          error && 'border-red-500/50 focus:border-red-500 focus:ring-red-500/30',
          className
        )}
        {...props}
      />
      {error && <span className="text-xs text-red-400">{error}</span>}
    </div>
  )
);
Textarea.displayName = 'Textarea';
