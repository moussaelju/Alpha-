'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { BotMessage } from '@/types/database';

export function useAdminBotMessages() {
  const supabase = createClient();
  const [messages, setMessages] = useState<BotMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('bot_messages').select('*').order('kind');
    setMessages((data as BotMessage[]) || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const create = useCallback(
    async (input: Omit<BotMessage, 'id'>) => {
      const { error } = await supabase.from('bot_messages').insert(input);
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const update = useCallback(
    async (id: string, input: Partial<BotMessage>) => {
      const { error } = await supabase.from('bot_messages').update(input).eq('id', id);
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('bot_messages').delete().eq('id', id);
      if (error) throw error;
      setMessages((m) => m.filter((x) => x.id !== id));
    },
    [supabase]
  );

  return { messages, loading, create, update, remove };
}
