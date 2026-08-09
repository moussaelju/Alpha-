'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { AchievementWithProgress } from '@/types/database';

export function useAchievements() {
  const supabase = createClient();
  const [achievements, setAchievements] = useState<AchievementWithProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.rpc('get_achievements_with_progress').then(({ data }) => {
      setAchievements((data as AchievementWithProgress[]) || []);
      setLoading(false);
    });
  }, [supabase]);

  return { achievements, loading };
}
