'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { MoreHorizontal, Reply, Copy, Pencil, Trash2, Pin, PinOff, Forward, Shield } from 'lucide-react';
import type { ChatMessage } from '@/types/database';
import { cn } from '@/lib/utils';
import { DeliveryStatus, type DeliveryState } from '@/components/chat/DeliveryStatus';

const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

interface Props {
  message: ChatMessage;
  isOwn: boolean;
  isModerator: boolean;
  currentUserId: string;
  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onDelete: (id: string) => void;
  onPin: (id: string, pin: boolean) => void;
  onReact: (id: string, emoji: string, reacted: boolean) => void;
  onForward: (message: ChatMessage) => void;
  onOpenProfile: (userId: string) => void;
  onWarn?: (userId: string) => void;
  // Phase 5 Polish additions — all optional, backward compatible
  deliveryState?: DeliveryState;
  readCount?: number;
  onOpenImage?: (imageUrl: string) => void;
}

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
}

export function MessageBubble({
  message, isOwn, isModerator, currentUserId, onReply, onEdit, onDelete, onPin, onReact, onForward, onOpenProfile, onWarn,
  deliveryState, readCount, onOpenImage
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const sender = message.sender;

  const reactionGroups = (message.reactions || []).reduce<Record<string, string[]>>((acc, r) => {
    (acc[r.emoji] ||= []).push(r.user_id);
    return acc;
  }, {});

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('group flex gap-2.5 px-4 py-1.5 hover:bg-white/[0.02] relative', isOwn && 'flex-row-reverse')}
    >
      <button onClick={() => sender && onOpenProfile(sender.id)} className="shrink-0 mt-0.5">
        <div className="size-8 rounded-lg glass-gold flex items-center justify-center text-sm">
          {sender?.avatar_character ? '🎓' : '?'}
        </div>
      </button>

      <div className={cn('flex flex-col max-w-[70%]', isOwn && 'items-end')}>
        <div className={cn('flex items-center gap-2 mb-0.5 text-xs', isOwn && 'flex-row-reverse')}>
          <button onClick={() => sender && onOpenProfile(sender.id)} className="font-semibold hover:underline" style={{ color: sender?.name_color || '#D4AF37' }}>
            {sender?.username || 'مستخدم'}
          </button>
          <span className="text-white/25 text-[10px]">مستوى {sender?.level}</span>
          {sender?.current_title && <span className="text-gold/60 text-[10px]">{sender.current_title}</span>}
          <span className="text-white/20 text-[10px]">{timeLabel(message.created_at)}</span>
          {message.is_edited && <span className="text-white/20 text-[10px]">(معدّلة)</span>}
        </div>

        {message.forwarded_from && (
          <div className="text-[10px] text-white/30 flex items-center gap-1 mb-1">
            <Forward className="size-3" /> إعادة توجيه من @{message.forwarded_from.sender?.username || '—'}
          </div>
        )}

        {message.reply_to && (
          <div className="text-[11px] text-white/30 border-r-2 border-gold/30 pr-2 mb-1 line-clamp-1">
            {message.reply_to.body || 'صورة'}
          </div>
        )}

        {message.is_pinned && (
          <div className="text-[10px] text-gold/70 flex items-center gap-1 mb-1">
            <Pin className="size-3" /> مثبتة
          </div>
        )}

        <div className={cn('rounded-2xl px-3.5 py-2 text-sm', isOwn ? 'bg-gold/10 border border-gold/20 text-white' : 'glass text-white/90')}>
          {message.is_deleted ? (
            <span className="italic text-white/30">تم حذف هذه الرسالة</span>
          ) : (
            <>
              {message.image_url && (
                <button
                  type="button"
                  onClick={() => onOpenImage?.(message.image_url!)}
                  className="relative w-48 h-32 rounded-lg overflow-hidden mb-1.5 block"
                >
                  <Image src={message.image_url} alt="مرفق" fill className="object-cover" />
                </button>
              )}
              {message.body}
            </>
          )}
        </div>

        {isOwn && deliveryState && (
          <div className="mt-0.5">
            <DeliveryStatus state={deliveryState} readCount={readCount} />
          </div>
        )}

        {Object.keys(reactionGroups).length > 0 && (
          <div className="flex gap-1 mt-1 flex-wrap">
            {Object.entries(reactionGroups).map(([emoji, userIds]) => (
              <button
                key={emoji}
                onClick={() => onReact(message.id, emoji, userIds.includes(currentUserId))}
                className={cn(
                  'text-[11px] px-1.5 py-0.5 rounded-full border flex items-center gap-1',
                  userIds.includes(currentUserId) ? 'border-gold/50 bg-gold/10' : 'border-white/10 bg-white/[0.03]'
                )}
              >
                {emoji} {userIds.length}
              </button>
            ))}
          </div>
        )}
      </div>

      {!message.is_deleted && (
        <div className={cn('opacity-0 group-hover:opacity-100 transition-opacity flex items-start gap-1 relative', isOwn && 'order-first')}>
          <button onClick={() => setPickerOpen((p) => !p)} className="text-white/30 hover:text-gold text-xs p-1">
            😊
          </button>
          <button onClick={() => onReply(message)} className="text-white/30 hover:text-gold p-1">
            <Reply className="size-3.5" />
          </button>
          <button onClick={() => setMenuOpen((m) => !m)} className="text-white/30 hover:text-gold p-1">
            <MoreHorizontal className="size-3.5" />
          </button>

          {pickerOpen && (
            <div className="absolute top-6 z-10 glass rounded-xl p-1.5 flex gap-1">
              {REACTION_EMOJIS.map((e) => (
                <button
                  key={e}
                  onClick={() => {
                    onReact(message.id, e, (reactionGroups[e] || []).includes(currentUserId));
                    setPickerOpen(false);
                  }}
                  className="text-base hover:scale-125 transition-transform"
                >
                  {e}
                </button>
              ))}
            </div>
          )}

          {menuOpen && (
            <div className="absolute top-6 z-10 glass rounded-xl p-1.5 flex flex-col text-xs w-36">
              <button onClick={() => { navigator.clipboard.writeText(message.body || ''); setMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 text-white/70">
                <Copy className="size-3.5" /> نسخ
              </button>
              <button onClick={() => { onForward(message); setMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 text-white/70">
                <Forward className="size-3.5" /> إعادة توجيه
              </button>
              {isOwn && (
                <button onClick={() => { onEdit(message); setMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 text-white/70">
                  <Pencil className="size-3.5" /> تعديل
                </button>
              )}
              {(isOwn || isModerator) && (
                <button onClick={() => { onDelete(message.id); setMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-red-500/10 text-red-400">
                  <Trash2 className="size-3.5" /> حذف
                </button>
              )}
              {isModerator && (
                <button onClick={() => { onPin(message.id, !message.is_pinned); setMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 text-white/70">
                  {message.is_pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                  {message.is_pinned ? 'إلغاء التثبيت' : 'تثبيت'}
                </button>
              )}
              {isModerator && !isOwn && onWarn && (
                <button onClick={() => { onWarn(message.sender_id); setMenuOpen(false); }} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 text-white/70">
                  <Shield className="size-3.5" /> إنذار
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
