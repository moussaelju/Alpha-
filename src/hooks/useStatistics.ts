'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { UserStatistics } from '@/types/database';

export function useStatistics() {
  const supabase = createClient();
  const [stats, setStats] = useState<UserStatistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.rpc('get_user_statistics').then(({ data }) => {
      setStats(data as UserStatistics);
      setLoading(false);
    });
  }, [supabase]);

  return { stats, loading };
}
