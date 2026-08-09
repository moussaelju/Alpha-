'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { PublicProfile } from '@/types/database';

export function useBlockedUsers() {
  const supabase = createClient();
  const [blocked, setBlocked] = useState<PublicProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return setLoading(false);

    const { data } = await supabase.from('user_blocks').select('blocked_id').eq('blocker_id', user.id);
    const ids = (data || []).map((b) => b.blocked_id);

    const profiles = await Promise.all(
      ids.map(async (id) => {
        const { data: p } = await supabase.rpc('get_public_profile', { p_user_id: id });
        return p as PublicProfile;
      })
    );
    setBlocked(profiles.filter(Boolean));
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const unblock = useCallback(
    async (userId: string) => {
      await supabase.rpc('unblock_user', { p_user_id: userId });
      setBlocked((b) => b.filter((u) => u.id !== userId));
    },
    [supabase]
  );

  return { blocked, loading, unblock };
}
