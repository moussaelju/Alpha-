'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { SiteSettings } from '@/types/database';

export function useSiteSettings() {
  const supabase = createClient();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('site_settings').select('*').single();
    setSettings(data as SiteSettings | null);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback(
    async (input: Partial<Pick<SiteSettings, 'maintenance_mode' | 'maintenance_message'>>) => {
      const { data, error } = await supabase
        .from('site_settings')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', true)
        .select()
        .single();
      if (error) throw error;
      setSettings(data as SiteSettings);
    },
    [supabase]
  );

  return { settings, loading, update };
}
