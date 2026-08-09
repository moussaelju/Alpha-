'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { PlatformTheme, AmbientEffectOption } from '@/types/database';

export function useThemes() {
  const supabase = createClient();
  const [themes, setThemes] = useState<PlatformTheme[]>([]);
  const [ambientEffects, setAmbientEffects] = useState<AmbientEffectOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from('platform_themes').select('*').eq('is_active', true).order('order_index'),
      supabase.from('ambient_effects').select('*').eq('is_active', true).order('order_index')
    ]).then(([t, a]) => {
      setThemes((t.data as PlatformTheme[]) || []);
      setAmbientEffects((a.data as AmbientEffectOption[]) || []);
      setLoading(false);
    });
  }, [supabase]);

  const setTheme = useCallback(
    async (themeKey: string) => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from('profiles').update({ theme_key: themeKey }).eq('id', user.id);
    },
    [supabase]
  );

  const setAmbient = useCallback(
    async (effectKey: string, intensity?: 'low' | 'medium' | 'high') => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;
      const patch: Record<string, string> = { ambient_effect_key: effectKey };
      if (intensity) patch.ambient_intensity = intensity;
      await supabase.from('profiles').update(patch).eq('id', user.id);
    },
    [supabase]
  );

  return { themes, ambientEffects, loading, setTheme, setAmbient };
}
