'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChatAdminSettings, ChatChannel } from '@/types/database';

export function useAdminChatSettings() {
  const supabase = createClient();
  const [settings, setSettings] = useState<ChatAdminSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('chat_admin_settings').select('*').single();
    setSettings(data as ChatAdminSettings);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback(
    async (input: Partial<Omit<ChatAdminSettings, 'id' | 'updated_at'>>) => {
      const { data, error } = await supabase
        .from('chat_admin_settings')
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', true)
        .select()
        .single();
      if (error) throw error;
      setSettings(data as ChatAdminSettings);
    },
    [supabase]
  );

  return { settings, loading, update };
}

export function useAdminGroups() {
  const supabase = createClient();
  const [groups, setGroups] = useState<ChatChannel[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('chat_channels').select('*').eq('type', 'group').order('created_at', { ascending: false });
    setGroups((data as ChatChannel[]) || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const createGroup = useCallback(
    async (name: string, isPublic: boolean, ownerId: string, imageUrl?: string) => {
      const { error } = await supabase.rpc('admin_create_group', {
        p_name: name, p_is_public: isPublic, p_owner_id: ownerId, p_image_url: imageUrl || null
      });
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const updateGroup = useCallback(
    async (channelId: string, input: { name?: string; imageUrl?: string; isPublic?: boolean }) => {
      const { error } = await supabase.rpc('admin_update_group', {
        p_channel_id: channelId, p_name: input.name || null, p_image_url: input.imageUrl || null, p_is_public: input.isPublic ?? null
      });
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const deleteGroup = useCallback(
    async (channelId: string) => {
      const { error } = await supabase.rpc('admin_delete_group', { p_channel_id: channelId });
      if (error) throw error;
      setGroups((g) => g.filter((x) => x.id !== channelId));
    },
    [supabase]
  );

  return { groups, loading, createGroup, updateGroup, deleteGroup, reload: load };
}
