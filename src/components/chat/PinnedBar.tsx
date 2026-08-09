'use client';

import { useState } from 'react';
import { Pin, ChevronDown, ChevronUp } from 'lucide-react';
import type { ChatMessage } from '@/types/database';

interface Props {
  messages: ChatMessage[];
  pinnedAnnouncement?: string | null;
}

export function PinnedBar({ messages, pinnedAnnouncement }: Props) {
  const [open, setOpen] = useState(false);
  const pinned = messages.filter((m) => m.is_pinned && !m.is_deleted);

  if (pinned.length === 0 && !pinnedAnnouncement) return null;

  return (
    <div className="border-b border-white/[0.06] glass-gold">
      {pinnedAnnouncement && (
        <div className="px-4 py-2 text-xs text-gold flex items-center gap-2">
          <Pin className="size-3.5 shrink-0" />
          <span>{pinnedAnnouncement}</span>
        </div>
      )}
      {pinned.length > 0 && (
        <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between px-4 py-2 text-xs text-white/60">
          <span className="flex items-center gap-2">
            <Pin className="size-3.5 text-gold" />
            {pinned.length} رسالة مثبتة
          </span>
          {open ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
        </button>
      )}
      {open && (
        <div className="px-4 pb-2 flex flex-col gap-1.5 max-h-32 overflow-y-auto">
          {pinned.map((m) => (
            <div key={m.id} className="text-[11px] text-white/50 line-clamp-1">
              <span className="text-gold/70">{m.sender?.username}:</span> {m.body || 'صورة'}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
