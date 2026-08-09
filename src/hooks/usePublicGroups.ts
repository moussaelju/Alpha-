'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface PublicGroup {
  id: string;
  name: string;
  image_url: string | null;
  member_count: number;
  created_at: string;
}

export function usePublicGroups() {
  const supabase = createClient();
  const [groups, setGroups] = useState<PublicGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [myChannelIds, setMyChannelIds] = useState<Set<string>>(new Set());

  const load = useCallback(async (query = '') => {
    setLoading(true);
    const { data } = await supabase.rpc('browse_public_groups', { p_query: query });
    setGroups((data as PublicGroup[]) || []);

    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (user) {
      const { data: memberships } = await supabase.from('chat_channel_members').select('channel_id').eq('user_id', user.id);
      setMyChannelIds(new Set((memberships || []).map((m) => m.channel_id)));
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const join = useCallback(
    async (channelId: string) => {
      await supabase.rpc('join_public_group', { p_channel_id: channelId });
      setMyChannelIds((s) => new Set(s).add(channelId));
    },
    [supabase]
  );

  const leave = useCallback(
    async (channelId: string) => {
      await supabase.rpc('leave_group', { p_channel_id: channelId });
      setMyChannelIds((s) => {
        const next = new Set(s);
        next.delete(channelId);
        return next;
      });
    },
    [supabase]
  );

  return { groups, loading, myChannelIds, search: load, join, leave };
}
