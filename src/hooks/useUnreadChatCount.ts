'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

// Lightweight, single-RPC unread badge for the navbar — distinct from
// useChatChannels' per-channel breakdown (used inside the chat sidebar
// itself), which is too heavy to run on every page.
export function useUnreadChatCount(userId: string | null) {
  const supabase = createClient();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!userId) return;

    function refresh() {
      supabase.rpc('get_unread_chat_count').then(({ data }) => setCount((data as number) || 0));
    }
    refresh();

    const channel = supabase
      .channel(`unread:${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reads', filter: `user_id=eq.${userId}` }, refresh)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, supabase]);

  return count;
}
