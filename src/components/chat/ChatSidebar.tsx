'use client';

import { Users, Hash, Circle } from 'lucide-react';
import type { ChannelListItem } from '@/hooks/useChatChannels';
import { cn } from '@/lib/utils';

interface Props {
  channels: ChannelListItem[];
  activeChannelId: string | null;
  onlineUserIds: Set<string>;
  onSelect: (channelId: string) => void;
  incomingRequestsCount: number;
  onOpenRequests: () => void;
}

export function ChatSidebar({ channels, activeChannelId, onlineUserIds, onSelect, incomingRequestsCount, onOpenRequests }: Props) {
  return (
    <aside className="w-64 shrink-0 border-l border-white/[0.06] flex flex-col">
      <div className="p-3 border-b border-white/[0.06] flex items-center justify-between">
        <span className="text-sm font-semibold text-white">الدردشة</span>
        <button onClick={onOpenRequests} className="relative text-white/50 hover:text-gold">
          <Users className="size-4" />
          {incomingRequestsCount > 0 && (
            <span className="absolute -top-1.5 -left-1.5 size-3.5 rounded-full bg-gold text-black text-[9px] flex items-center justify-center font-bold">
              {incomingRequestsCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1">
        {channels.map((c) => {
          const isOnline = c.type === 'private' && c.otherMember && onlineUserIds.has(c.otherMember.id);
          const label = c.type === 'global' ? c.name : c.type === 'private' ? c.otherMember?.username || 'محادثة خاصة' : c.name;

          return (
            <button
              key={c.id}
              onClick={() => onSelect(c.id)}
              className={cn(
                'flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-right transition-colors',
                activeChannelId === c.id ? 'bg-gold/10 text-gold' : 'text-white/60 hover:bg-white/[0.04]'
              )}
            >
              <div className="relative shrink-0">
                <div className="size-8 rounded-lg glass-gold flex items-center justify-center text-xs">
                  {c.type === 'global' ? <Hash className="size-3.5" /> : c.type === 'group' ? <Users className="size-3.5" /> : '🎓'}
                </div>
                {isOnline && <Circle className="size-2.5 fill-emerald-400 text-emerald-400 absolute -bottom-0.5 -left-0.5" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium truncate">{label}</div>
                {c.lastMessage && <div className="text-[10px] text-white/30 truncate">{c.lastMessage}</div>}
              </div>
              {c.unreadCount > 0 && (
                <span className="text-[10px] bg-gold text-black rounded-full px-1.5 py-0.5 font-bold shrink-0">{c.unreadCount}</span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
