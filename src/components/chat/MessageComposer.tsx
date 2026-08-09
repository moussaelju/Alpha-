'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, Smile, ImagePlus, X, UploadCloud } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { compressImage } from '@/lib/imageCompression';
import type { ChatMessage, PublicProfile } from '@/types/database';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

const QUICK_EMOJIS = ['😀', '😂', '😍', '🔥', '👍', '🙏', '🎉', '😢', '😮', '💯', '✅', '❌'];

interface Props {
  replyTo: ChatMessage | null;
  onCancelReply: () => void;
  onSend: (body: string, imageUrl?: string | null) => void;
  onTyping: (isTyping: boolean) => void;
  maxLength: number;
}

export function MessageComposer({ replyTo, onCancelReply, onSend, onTyping, maxLength }: Props) {
  const supabase = createClient();
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionResults, setMentionResults] = useState<PublicProfile[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // @mention autocomplete: watch for an "@word" being typed at the
  // cursor and look up matching usernames as the user types.
  useEffect(() => {
    if (mentionQuery === null) {
      setMentionResults([]);
      return;
    }
    const handle = setTimeout(async () => {
      if (mentionQuery.length === 0) return setMentionResults([]);
      const { data } = await supabase.rpc('search_public_profiles', { p_query: mentionQuery, p_limit: 5 });
      setMentionResults((data as PublicProfile[]) || []);
    }, 200);
    return () => clearTimeout(handle);
  }, [mentionQuery, supabase]);

  function handleTextChange(value: string) {
    const trimmed = value.slice(0, maxLength);
    setText(trimmed);
    onTyping(trimmed.length > 0);

    const cursor = inputRef.current?.selectionStart ?? trimmed.length;
    const beforeCursor = trimmed.slice(0, cursor);
    const match = beforeCursor.match(/@([a-zA-Z0-9_]{0,20})$/);
    setMentionQuery(match ? match[1] : null);
  }

  function insertMention(username: string) {
    const cursor = inputRef.current?.selectionStart ?? text.length;
    const before = text.slice(0, cursor).replace(/@([a-zA-Z0-9_]{0,20})$/, `@${username} `);
    const after = text.slice(cursor);
    setText(before + after);
    setMentionQuery(null);
    inputRef.current?.focus();
  }

  async function uploadFile(file: File) {
    if (!file.type.startsWith('image/')) return;
    setUploading(true);
    try {
      const compressed = await compressImage(file);
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;
      const path = `${user.id}/${Date.now()}-${compressed.name}`;
      const { error } = await supabase.storage.from('chat-images').upload(path, compressed);
      if (error) return;
      const { data } = supabase.storage.from('chat-images').getPublicUrl(path);
      onSend('', data.publicUrl);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  function handleSend() {
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
    setMentionQuery(null);
    onTyping(false);
  }

  return (
    <div
      className={cn('border-t border-white/[0.06] p-3 relative', dragActive && 'bg-gold/[0.04]')}
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
    >
      {dragActive && (
        <div className="absolute inset-0 flex items-center justify-center gap-2 text-gold text-sm bg-black/70 rounded-lg z-20 pointer-events-none">
          <UploadCloud className="size-5" />
          أفلت الصورة هنا للإرسال
        </div>
      )}

      {replyTo && (
        <div className="flex items-center justify-between text-xs text-white/50 glass rounded-lg px-3 py-1.5 mb-2">
          <span className="line-clamp-1">الرد على: {replyTo.body || 'صورة'}</span>
          <button onClick={onCancelReply}>
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 relative">
        <button onClick={() => setEmojiOpen((o) => !o)} className="text-white/40 hover:text-gold shrink-0">
          <Smile className="size-5" />
        </button>
        <button onClick={() => fileRef.current?.click()} disabled={uploading} className="text-white/40 hover:text-gold shrink-0">
          <ImagePlus className="size-5" />
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />

        <input
          ref={inputRef}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && mentionQuery === null) handleSend();
            if (e.key === 'Escape') setMentionQuery(null);
          }}
          placeholder={uploading ? 'جارِ رفع الصورة...' : 'اكتب رسالة... (استخدم @ للإشارة لأحد)'}
          disabled={uploading}
          className="flex-1 h-10 rounded-xl bg-white/[0.03] border border-white/10 px-4 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-gold/40"
        />
        <Button size="sm" onClick={handleSend} disabled={!text.trim()}>
          <Send className="size-4" />
        </Button>

        {emojiOpen && (
          <div className="absolute bottom-12 right-0 glass rounded-xl p-2 grid grid-cols-6 gap-1 z-10">
            {QUICK_EMOJIS.map((e) => (
              <button
                key={e}
                onClick={() => {
                  setText((t) => t + e);
                  setEmojiOpen(false);
                }}
                className="text-lg hover:scale-125 transition-transform"
              >
                {e}
              </button>
            ))}
          </div>
        )}

        {mentionQuery !== null && mentionResults.length > 0 && (
          <div className="absolute bottom-12 right-16 glass rounded-xl p-1.5 flex flex-col w-48 z-10">
            {mentionResults.map((u) => (
              <button
                key={u.id}
                onClick={() => insertMention(u.username)}
                className="text-right text-xs px-2.5 py-1.5 rounded-lg hover:bg-gold/10 text-white/80 flex items-center justify-between"
              >
                <span>{u.username}</span>
                <span className="text-white/30">مستوى {u.level}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="text-[10px] text-white/20 mt-1">{text.length}/{maxLength}</div>
    </div>
  );
}
