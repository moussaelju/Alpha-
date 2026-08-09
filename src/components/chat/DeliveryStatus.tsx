'use client';

import { Check, CheckCheck, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

export type DeliveryState = 'sending' | 'sent' | 'read';

interface Props {
  state: DeliveryState;
  readCount?: number; // for group/global: "seen by N"
}

export function DeliveryStatus({ state, readCount }: Props) {
  if (state === 'sending') {
    return <Clock className="size-3 text-white/30" aria-label="جارِ الإرسال" />;
  }
  if (state === 'read') {
    return (
      <span className="flex items-center gap-0.5" title={readCount ? `شوهدت من ${readCount}` : 'تمت القراءة'}>
        <CheckCheck className={cn('size-3.5', 'text-gold')} aria-label="تمت القراءة" />
        {typeof readCount === 'number' && readCount > 1 && (
          <span className="text-[9px] text-gold">{readCount}</span>
        )}
      </span>
    );
  }
  return <Check className="size-3.5 text-white/40" aria-label="تم الإرسال" />;
}
