'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { PrivateChatRequest, PublicProfile } from '@/types/database';

export function usePrivateChatRequests() {
  const supabase = createClient();
  const [incoming, setIncoming] = useState<(PrivateChatRequest & { requester?: PublicProfile })[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return setLoading(false);

    const { data } = await supabase
      .from('private_chat_requests')
      .select('*')
      .eq('recipient_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    const withProfiles = await Promise.all(
      ((data as PrivateChatRequest[]) || []).map(async (r) => {
        const { data: profile } = await supabase.rpc('get_public_profile', { p_user_id: r.requester_id });
        return { ...r, requester: profile as PublicProfile };
      })
    );

    setIncoming(withProfiles);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const sendRequest = useCallback(
    async (recipientId: string) => {
      const { data, error } = await supabase.rpc('request_private_chat', { p_recipient_id: recipientId });
      if (error) throw error;
      return data as string;
    },
    [supabase]
  );

  const respond = useCallback(
    async (requestId: string, accept: boolean) => {
      const { data, error } = await supabase.rpc('respond_private_chat_request', {
        p_request_id: requestId,
        p_accept: accept
      });
      if (error) throw error;
      setIncoming((r) => r.filter((x) => x.id !== requestId));
      return data as string | null;
    },
    [supabase]
  );

  return { incoming, loading, sendRequest, respond, reload: load };
}
