'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChatPreferences } from '@/types/database';

export function useChatPreferences() {
  const supabase = createClient();
  const [prefs, setPrefs] = useState<ChatPreferences | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return setLoading(false);

      let { data } = await supabase.from('chat_preferences').select('*').eq('user_id', user.id).maybeSingle();
      if (!data) {
        const { data: created } = await supabase
          .from('chat_preferences')
          .insert({ user_id: user.id })
          .select()
          .single();
        data = created;
      }
      setPrefs(data as ChatPreferences);
      setLoading(false);
    }
    load();
  }, [supabase]);

  const update = useCallback(
    async (input: Partial<Omit<ChatPreferences, 'user_id'>>) => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('chat_preferences').update(input).eq('user_id', user.id).select().single();
      setPrefs(data as ChatPreferences);
    },
    [supabase]
  );

  return { prefs, loading, update };
}
