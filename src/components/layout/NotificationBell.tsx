'use client';

import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { cn } from '@/lib/utils';

const typeIcon: Record<string, string> = {
  achievement_unlocked: '🏆',
  level_up: '⬆️',
  review_reminder: '📚',
  streak_reminder: '🔥',
  admin_announcement: '📢',
  reward_collected: '🎁'
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} س`;
  return `منذ ${Math.floor(hours / 24)} يوم`;
}

export function NotificationBell() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="الإشعارات"
        className="relative text-white/50 hover:text-gold"
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -left-1.5 size-4 rounded-full bg-gold text-black text-[10px] flex items-center justify-center font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 mt-3 w-80 max-h-96 overflow-y-auto glass rounded-2xl p-2 shadow-gold-sm z-50">
          <div className="flex items-center justify-between px-2 py-2">
            <span className="text-sm font-semibold">الإشعارات</span>
            {unreadCount > 0 && (
              <button onClick={() => markAllRead()} className="text-xs text-gold/70 hover:text-gold flex items-center gap-1">
                <CheckCheck className="size-3.5" />
                تعليم الكل كمقروء
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="text-white/30 text-sm text-center py-8">لا توجد إشعارات</p>
          ) : (
            <div className="flex flex-col">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  onClick={() => !n.is_read && markRead(n.id)}
                  className={cn(
                    'flex items-start gap-3 text-right px-3 py-2.5 rounded-xl hover:bg-white/[0.04] transition-colors',
                    !n.is_read && 'bg-gold/[0.04]'
                  )}
                >
                  <span className="text-lg shrink-0">{typeIcon[n.type] || '🔔'}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{n.title}</p>
                    {n.body && <p className="text-white/40 text-xs mt-0.5 line-clamp-2">{n.body}</p>}
                    <p className="text-white/25 text-[10px] mt-1">{timeAgo(n.created_at)}</p>
                  </div>
                  {!n.is_read && <span className="size-2 rounded-full bg-gold shrink-0 mt-1.5" />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
