'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface ReadCursor {
  user_id: string;
  last_read_at: string;
}

// One row per channel member (not per message) — cheap to fetch
// wholesale and compare client-side against each message's
// created_at, rather than a per-message RPC call.
export function useReadReceipts(channelId: string | null, currentUserId: string | null) {
  const supabase = createClient();
  const [cursors, setCursors] = useState<ReadCursor[]>([]);

  useEffect(() => {
    if (!channelId) return;
    supabase
      .from('message_reads')
      .select('user_id, last_read_at')
      .eq('channel_id', channelId)
      .then(({ data }) => setCursors((data as ReadCursor[]) || []));

    const channel = supabase
      .channel(`reads:${channelId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reads', filter: `channel_id=eq.${channelId}` }, () => {
        supabase
          .from('message_reads')
          .select('user_id, last_read_at')
          .eq('channel_id', channelId)
          .then(({ data }) => setCursors((data as ReadCursor[]) || []));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelId, supabase]);

  function readCountFor(messageCreatedAt: string) {
    return cursors.filter((c) => c.user_id !== currentUserId && c.last_read_at >= messageCreatedAt).length;
  }

  return { readCountFor };
}
