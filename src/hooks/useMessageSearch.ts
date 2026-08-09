'use client';

import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChatMessage } from '@/types/database';

export type MessageSearchFilter = 'all' | 'images' | 'links' | 'mentions';

export function useMessageSearch(channelId: string | null) {
  const supabase = createClient();
  const [results, setResults] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useCallback(
    async (query: string, filter: MessageSearchFilter = 'all') => {
      if (!channelId) return;
      setLoading(true);
      const { data } = await supabase.rpc('search_messages', {
        p_channel_id: channelId,
        p_query: query,
        p_filter: filter
      });
      setResults((data as ChatMessage[]) || []);
      setLoading(false);
    },
    [supabase, channelId]
  );

  return { results, loading, search };
}
