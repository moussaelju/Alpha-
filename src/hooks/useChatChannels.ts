'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChatChannel, PublicProfile } from '@/types/database';

export interface ChannelListItem extends ChatChannel {
  otherMember?: PublicProfile; // for private channels — the other participant
  lastMessage?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
}

const GLOBAL_CHANNEL_ID = '00000000-0000-0000-0000-000000000001';

export function useChatChannels() {
  const supabase = createClient();
  const [channels, setChannels] = useState<ChannelListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return setLoading(false);

    const { data: memberships } = await supabase
      .from('chat_channel_members')
      .select('channel_id, channel:chat_channels(*)')
      .eq('user_id', user.id);

    const channelIds = [GLOBAL_CHANNEL_ID, ...((memberships as any[]) || []).map((m) => m.channel_id)];
    const uniqueIds = Array.from(new Set(channelIds));

    const { data: allChannels } = await supabase.from('chat_channels').select('*').in('id', uniqueIds);

    const results: ChannelListItem[] = [];
    for (const channel of (allChannels as ChatChannel[]) || []) {
      let otherMember: PublicProfile | undefined;
      if (channel.type === 'private') {
        const { data: members } = await supabase
          .from('chat_channel_members')
          .select('user_id')
          .eq('channel_id', channel.id)
          .neq('user_id', user.id)
          .limit(1);
        if (members?.[0]) {
          const { data: profile } = await supabase.rpc('get_public_profile', { p_user_id: members[0].user_id });
          otherMember = profile as PublicProfile;
        }
      }

      const { data: lastMsg } = await supabase
        .from('chat_messages')
        .select('body, created_at')
        .eq('channel_id', channel.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const { data: readRow } = await supabase
        .from('message_reads')
        .select('last_read_at')
        .eq('channel_id', channel.id)
        .eq('user_id', user.id)
        .maybeSingle();

      const { count: unreadCount } = await supabase
        .from('chat_messages')
        .select('*', { count: 'exact', head: true })
        .eq('channel_id', channel.id)
        .neq('sender_id', user.id)
        .gt('created_at', readRow?.last_read_at || '1970-01-01');

      results.push({
        ...channel,
        otherMember,
        lastMessage: lastMsg?.body,
        lastMessageAt: lastMsg?.created_at,
        unreadCount: unreadCount || 0
      });
    }

    results.sort((a, b) => {
      if (a.type === 'global') return -1;
      if (b.type === 'global') return 1;
      return new Date(b.lastMessageAt || b.created_at).getTime() - new Date(a.lastMessageAt || a.created_at).getTime();
    });

    setChannels(results);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  return { channels, loading, reload: load, GLOBAL_CHANNEL_ID };
}
