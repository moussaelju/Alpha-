'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { RandomBox } from '@/types/database';

export function useRandomBox() {
  const supabase = createClient();
  const [box, setBox] = useState<RandomBox | null>(null);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    supabase.from('random_boxes').select('*').eq('is_active', true).limit(1).maybeSingle().then(({ data }) => setBox(data as RandomBox));
  }, [supabase]);

  const open = useCallback(async () => {
    if (!box) return null;
    setOpening(true);
    try {
      const { data, error } = await supabase.rpc('open_random_box', { p_box_id: box.id });
      if (error) throw error;
      return data as { reward_type: string; amount: number };
    } finally {
      setOpening(false);
    }
  }, [box, supabase]);

  return { box, opening, open };
}
