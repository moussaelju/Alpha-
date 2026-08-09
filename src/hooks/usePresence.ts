'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface PresenceState {
  user_id: string;
  username: string;
  typing: boolean;
}

// Ephemeral, in-memory presence (no DB writes) — Supabase Realtime
// Presence tracks who's subscribed to the channel right now and lets
// clients broadcast small ad-hoc state (like "typing") that vanishes
// the moment they leave. This is the correct tool for online/typing
// indicators; persisting them to a table would be write amplification
// for data nobody needs after the fact.
export function usePresence(channelId: string | null, userId: string | null, username: string | null) {
  const supabase = createClient();
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [typingUsers, setTypingUsers] = useState<PresenceState[]>([]);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!channelId || !userId) return;

    const channel = supabase.channel(`presence:${channelId}`, {
      config: { presence: { key: userId } }
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresenceState>();
        const online = new Set(Object.keys(state));
        const typing = Object.values(state)
          .flat()
          .filter((p) => p.typing);
        setOnlineUserIds(online);
        setTypingUsers(typing);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ user_id: userId, username, typing: false });
        }
      });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelId, userId, username, supabase]);

  const setTyping = useCallback(
    (isTyping: boolean) => {
      if (!channelRef.current) return;
      channelRef.current.track({ user_id: userId, username, typing: isTyping });

      if (isTyping) {
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
          channelRef.current?.track({ user_id: userId, username, typing: false });
        }, 3000);
      }
    },
    [userId, username]
  );

  return { onlineUserIds, typingUsers: typingUsers.filter((t) => t.user_id !== userId), setTyping };
}
