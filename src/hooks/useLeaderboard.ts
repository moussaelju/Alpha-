'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { LeaderboardRow, PublicProfile } from '@/types/database';

export type LeaderboardMetric = 'xp' | 'alpha_score' | 'alpha_coins' | 'questions_solved' | 'streak' | 'accuracy' | 'prestige';
export type LeaderboardPeriod = 'all_time' | 'weekly' | 'monthly';

export function useLeaderboard(metric: LeaderboardMetric, period: LeaderboardPeriod) {
  const supabase = createClient();
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    supabase
      .rpc('get_leaderboard', { p_metric: metric, p_period: period, p_limit: 50 })
      .then(({ data }) => {
        setRows((data as LeaderboardRow[]) || []);
        setLoading(false);
      });
  }, [supabase, metric, period]);

  return { rows, loading };
}

export function useUserSearch() {
  const supabase = createClient();
  const [results, setResults] = useState<PublicProfile[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useCallback(
    async (query: string, minLevel?: number, minPrestige?: number) => {
      setLoading(true);
      const { data } = await supabase.rpc('search_public_profiles', {
        p_query: query,
        p_min_level: minLevel ?? null,
        p_min_prestige: minPrestige ?? null,
        p_limit: 20
      });
      setResults((data as PublicProfile[]) || []);
      setLoading(false);
    },
    [supabase]
  );

  return { results, loading, search };
}
