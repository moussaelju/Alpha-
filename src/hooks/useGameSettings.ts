'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { GameSettings } from '@/types/database';

export function useGameSettings() {
  const supabase = createClient();
  const [settings, setSettings] = useState<GameSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('game_settings').select('*').single();
    setSettings(data as GameSettings | null);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback(
    async (input: Partial<Omit<GameSettings, 'id' | 'updated_at'>>) => {
      const { data, error } = await supabase
        .from('game_settings')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', true)
        .select()
        .single();
      if (error) throw error;
      setSettings(data as GameSettings);
    },
    [supabase]
  );

  return { settings, loading, update };
}
