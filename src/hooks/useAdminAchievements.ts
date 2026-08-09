'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { AchievementCategory } from '@/types/database';

export interface AdminAchievement {
  id: string;
  code: string;
  title: string;
  description: string | null;
  icon: string | null;
  category: AchievementCategory;
  is_hidden: boolean;
  requirement: { type: string; value: number };
  xp_reward: number;
  coin_reward: number;
}

export function useAdminAchievements() {
  const supabase = createClient();
  const [achievements, setAchievements] = useState<AdminAchievement[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('achievements').select('*').order('category');
    setAchievements((data as AdminAchievement[]) || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const create = useCallback(
    async (input: Omit<AdminAchievement, 'id'>) => {
      const { error } = await supabase.from('achievements').insert(input);
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const update = useCallback(
    async (id: string, input: Partial<Omit<AdminAchievement, 'id'>>) => {
      const { error } = await supabase.from('achievements').update(input).eq('id', id);
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('achievements').delete().eq('id', id);
      if (error) throw error;
      setAchievements((a) => a.filter((x) => x.id !== id));
    },
    [supabase]
  );

  return { achievements, loading, create, update, remove, reload: load };
}
