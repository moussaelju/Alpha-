'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChannelRole } from '@/types/database';

export interface ChannelMemberRow {
  user_id: string;
  username: string;
  avatar_url: string | null;
  level: number;
  role: ChannelRole;
  muted_until: string | null;
  joined_at: string;
}

export function useGroupMembers(channelId: string | null) {
  const supabase = createClient();
  const [members, setMembers] = useState<ChannelMemberRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!channelId) return;
    setLoading(true);
    const { data } = await supabase.rpc('get_channel_members', { p_channel_id: channelId });
    setMembers((data as ChannelMemberRow[]) || []);
    setLoading(false);
  }, [supabase, channelId]);

  useEffect(() => {
    load();
  }, [load]);

  const setRole = useCallback(
    async (userId: string, role: ChannelRole) => {
      if (!channelId) return;
      await supabase.rpc('assign_channel_role', { p_channel_id: channelId, p_user_id: userId, p_role: role });
      await load();
    },
    [supabase, channelId, load]
  );

  const removeMember = useCallback(
    async (userId: string) => {
      if (!channelId) return;
      await supabase.rpc('remove_channel_member', { p_channel_id: channelId, p_user_id: userId });
      setMembers((m) => m.filter((x) => x.user_id !== userId));
    },
    [supabase, channelId]
  );

  const inviteMember = useCallback(
    async (userId: string) => {
      if (!channelId) return;
      await supabase.rpc('invite_to_group', { p_channel_id: channelId, p_user_id: userId });
      await load();
    },
    [supabase, channelId, load]
  );

  return { members, loading, setRole, removeMember, inviteMember, reload: load };
}
