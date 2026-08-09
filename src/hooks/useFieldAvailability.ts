'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export type AvailabilityStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

const RPC_BY_FIELD = {
  username: 'check_username_available',
  email: 'check_email_available',
  phone: 'check_phone_available'
} as const;

// Debounced real-time uniqueness check against the check_*_available
// RPCs (Phase 4 migration) — each returns a bare boolean, so this hook
// never learns anything about *who* holds a taken value, only that it
// is taken.
export function useFieldAvailability(
  field: keyof typeof RPC_BY_FIELD,
  value: string,
  isValidFormat: boolean,
  debounceMs = 500
) {
  const supabase = createClient();
  const [status, setStatus] = useState<AvailabilityStatus>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (!value) {
      setStatus('idle');
      return;
    }
    if (!isValidFormat) {
      setStatus('invalid');
      return;
    }

    setStatus('checking');
    const requestId = ++requestIdRef.current;

    timerRef.current = setTimeout(async () => {
      const { data, error } = await supabase.rpc(RPC_BY_FIELD[field], { [`p_${field}`]: value });
      // Ignore stale responses if the value changed again while in flight.
      if (requestId !== requestIdRef.current) return;
      if (error) return setStatus('idle');
      setStatus(data ? 'available' : 'taken');
    }, debounceMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [field, value, isValidFormat, debounceMs, supabase]);

  return status;
}
