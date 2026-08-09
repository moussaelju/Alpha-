'use client';

import { useCallback, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useChatPreferences } from '@/hooks/useChatPreferences';

// Wires the Phase 5 "desktop_notifications" preference to the real
// browser Notification API: requests permission when the user turns
// the toggle on, and fires a native notification whenever a new row
// lands in `notifications` for chat-related types while the tab isn't
// focused. The in-app bell (Phase 4) remains the source of truth —
// this is an additional delivery channel, not a replacement.
const CHAT_TYPES = new Set(['new_private_message', 'mention', 'group_invite', 'message_reply', 'message_reaction']);

export function useBrowserNotifications(userId: string | null) {
  const { prefs } = useChatPreferences();
  const supabase = createClient();

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    const result = await Notification.requestPermission();
    return result === 'granted';
  }, []);

  useEffect(() => {
    if (!userId || !prefs?.desktop_notifications) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const channel = supabase
      .channel(`browser-notify:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          if (document.hasFocus()) return; // don't nag while the tab is active
          const n = payload.new as { type: string; title: string; body: string | null };
          if (!CHAT_TYPES.has(n.type)) return;
          new Notification(n.title, { body: n.body || undefined, icon: '/icons/icon-192.png' });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, prefs?.desktop_notifications, supabase]);

  return { requestPermission, permission: typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default' };
}
