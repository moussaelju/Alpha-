'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ChatMessage } from '@/types/database';

const PAGE_SIZE = 40;

export function useRealtimeMessages(channelId: string | null) {
  const supabase = createClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Phase 5 Polish: message ids currently in-flight (RPC not yet
  // resolved) — the composer/bubble render a "sending" clock for these.
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const loadInitial = useCallback(async () => {
    if (!channelId) return;
    setLoading(true);

    const { data } = await supabase
      .from('chat_messages')
      .select('*, sender:profiles!chat_messages_sender_id_fkey(id,username,avatar_url,avatar_character,level,prestige,current_title,name_color,alpha_score,current_frame,alpha_coins,bio), reply_to:chat_messages!chat_messages_reply_to_id_fkey(id,body,image_url,sender_id), forwarded_from:chat_messages!chat_messages_forwarded_from_id_fkey(id,body,sender_id,sender:profiles!chat_messages_sender_id_fkey(username)), reactions:message_reactions(id,message_id,user_id,emoji)')
      .eq('channel_id', channelId)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);

    const rows = ((data as any[]) || []).reverse();
    setMessages(rows as ChatMessage[]);
    setHasMore(rows.length === PAGE_SIZE);
    setLoading(false);
  }, [supabase, channelId]);

  const loadOlder = useCallback(async () => {
    if (!channelId || messages.length === 0 || loadingOlder || !hasMore) return;
    setLoadingOlder(true);

    const oldest = messages[0];
    const { data } = await supabase
      .from('chat_messages')
      .select('*, sender:profiles!chat_messages_sender_id_fkey(id,username,avatar_url,avatar_character,level,prestige,current_title,name_color,alpha_score,current_frame,alpha_coins,bio), reply_to:chat_messages!chat_messages_reply_to_id_fkey(id,body,image_url,sender_id), forwarded_from:chat_messages!chat_messages_forwarded_from_id_fkey(id,body,sender_id,sender:profiles!chat_messages_sender_id_fkey(username)), reactions:message_reactions(id,message_id,user_id,emoji)')
      .eq('channel_id', channelId)
      .lt('created_at', oldest.created_at)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);

    const rows = ((data as any[]) || []).reverse();
    setMessages((prev) => [...rows, ...prev]);
    setHasMore(rows.length === PAGE_SIZE);
    setLoadingOlder(false);
  }, [supabase, channelId, messages, loadingOlder, hasMore]);

  // Initial load + realtime subscription for this channel
  useEffect(() => {
    if (!channelId) return;
    loadInitial();

    const channel = supabase
      .channel(`chat:${channelId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `channel_id=eq.${channelId}` },
        async (payload) => {
          const { data: full } = await supabase
            .from('chat_messages')
            .select('*, sender:profiles!chat_messages_sender_id_fkey(id,username,avatar_url,avatar_character,level,prestige,current_title,name_color,alpha_score,current_frame,alpha_coins,bio), reply_to:chat_messages!chat_messages_reply_to_id_fkey(id,body,image_url,sender_id), forwarded_from:chat_messages!chat_messages_forwarded_from_id_fkey(id,body,sender_id,sender:profiles!chat_messages_sender_id_fkey(username)), reactions:message_reactions(id,message_id,user_id,emoji)')
            .eq('id', payload.new.id)
            .single();
          setMessages((prev) => [...prev, (full as ChatMessage) || (payload.new as ChatMessage)]);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'chat_messages', filter: `channel_id=eq.${channelId}` },
        (payload) => {
          setMessages((prev) => prev.map((m) => (m.id === payload.new.id ? { ...m, ...(payload.new as ChatMessage) } : m)));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'message_reactions' },
        () => {
          // Reactions are refetched wholesale on change — simplest
          // correct approach; a per-message diff isn't worth the
          // complexity at this scale.
          loadInitial();
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId, supabase]);

  const sendMessage = useCallback(
    async (body: string | null, replyToId?: string | null, imageUrl?: string | null) => {
      // Optimistic local echo: shows a "sending" clock immediately,
      // replaced by the real row once the realtime INSERT event (or
      // this call's own resolution) confirms it. Kept intentionally
      // simple — the temp row is removed rather than reconciled by id,
      // since the realtime subscription will deliver the authoritative
      // row within milliseconds in the normal case.
      const {
        data: { user }
      } = await supabase.auth.getUser();
      const tempId = `temp-${Date.now()}`;
      if (user && channelId) {
        setPendingIds((s) => new Set(s).add(tempId));
        setMessages((prev) => [
          ...prev,
          {
            id: tempId,
            channel_id: channelId,
            sender_id: user.id,
            body,
            image_url: imageUrl || null,
            reply_to_id: replyToId || null,
            forwarded_from_id: null,
            is_edited: false,
            is_deleted: false,
            deleted_by: null,
            is_pinned: false,
            pinned_by: null,
            pinned_at: null,
            created_at: new Date().toISOString(),
            edited_at: null
          } as ChatMessage
        ]);
      }

      const { error } = await supabase.rpc('send_message', {
        p_channel_id: channelId,
        p_body: body,
        p_reply_to_id: replyToId || null,
        p_image_url: imageUrl || null
      });

      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setPendingIds((s) => {
        const next = new Set(s);
        next.delete(tempId);
        return next;
      });

      if (error) setError(error.message);
    },
    [supabase, channelId]
  );

  const forwardMessage = useCallback(
    async (originalMessageId: string, targetChannelId: string) => {
      // The forwarded row carries a copy of the original content (the
      // chat_messages check constraint requires body or image_url to
      // be present) plus forwarded_from_id, which the UI uses to
      // render "Forwarded from @user" instead of treating it as new.
      const { data: original } = await supabase
        .from('chat_messages')
        .select('body, image_url')
        .eq('id', originalMessageId)
        .single();

      if (!original) return;

      const { error } = await supabase.rpc('send_message', {
        p_channel_id: targetChannelId,
        p_body: original.body,
        p_reply_to_id: null,
        p_image_url: original.image_url,
        p_forwarded_from_id: originalMessageId
      });
      if (error) setError(error.message);
    },
    [supabase]
  );

  const editMessage = useCallback(
    async (messageId: string, newBody: string) => {
      await supabase.rpc('edit_message', { p_message_id: messageId, p_new_body: newBody });
    },
    [supabase]
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      await supabase.rpc('delete_message', { p_message_id: messageId });
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, is_deleted: true } : m)));
    },
    [supabase]
  );

  const togglePin = useCallback(
    async (messageId: string, pin: boolean) => {
      await supabase.rpc('toggle_pin', { p_message_id: messageId, p_pin: pin });
    },
    [supabase]
  );

  const toggleReaction = useCallback(
    async (messageId: string, emoji: string, currentlyReacted: boolean) => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;

      if (currentlyReacted) {
        await supabase.from('message_reactions').delete().eq('message_id', messageId).eq('user_id', user.id).eq('emoji', emoji);
      } else {
        await supabase.from('message_reactions').insert({ message_id: messageId, user_id: user.id, emoji });
      }
    },
    [supabase]
  );

  return {
    messages,
    loading,
    loadingOlder,
    hasMore,
    error,
    pendingIds,
    loadOlder,
    sendMessage,
    forwardMessage,
    editMessage,
    deleteMessage,
    togglePin,
    toggleReaction
  };
}
