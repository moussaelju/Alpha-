'use client';

import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function useModeration() {
  const supabase = createClient();
  const [history, setHistory] = useState<{ warnings: any[]; actions: any[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const warnUser = useCallback(
    async (userId: string, reason: string, channelId?: string) => {
      const { error } = await supabase.rpc('warn_user', { p_user_id: userId, p_reason: reason, p_channel_id: channelId || null });
      if (error) throw error;
    },
    [supabase]
  );

  const removeWarning = useCallback(
    async (warningId: string) => {
      const { error } = await supabase.rpc('remove_warning', { p_warning_id: warningId });
      if (error) throw error;
    },
    [supabase]
  );

  const muteMember = useCallback(
    async (channelId: string, userId: string, minutes: number, reason?: string) => {
      const { error } = await supabase.rpc('mute_channel_member', {
        p_channel_id: channelId, p_user_id: userId, p_minutes: minutes, p_reason: reason || null
      });
      if (error) throw error;
    },
    [supabase]
  );

  const unmuteMember = useCallback(
    async (channelId: string, userId: string) => {
      const { error } = await supabase.rpc('unmute_channel_member', { p_channel_id: channelId, p_user_id: userId });
      if (error) throw error;
    },
    [supabase]
  );

  const loadHistory = useCallback(
    async (userId: string) => {
      setLoading(true);
      const { data } = await supabase.rpc('get_moderation_history', { p_user_id: userId });
      setHistory(data as any);
      setLoading(false);
    },
    [supabase]
  );

  return { history, loading, warnUser, removeWarning, muteMember, unmuteMember, loadHistory };
}
