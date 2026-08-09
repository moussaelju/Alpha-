'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChatMessage } from '@/types/database';

export function usePinnedMessages() {
  const supabase = createClient();
  const [pinned, setPinned] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.rpc('get_my_pinned_messages').then(({ data }) => {
      setPinned((data as ChatMessage[]) || []);
      setLoading(false);
    });
  }, [supabase]);

  return { pinned, loading };
}
