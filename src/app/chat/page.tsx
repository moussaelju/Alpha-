'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, Search, Pin, Ban, Users, Compass, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useChatChannels } from '@/hooks/useChatChannels';
import { useRealtimeMessages } from '@/hooks/useRealtimeMessages';
import { usePresence } from '@/hooks/usePresence';
import { usePrivateChatRequests } from '@/hooks/usePrivateChatRequests';
import { useModeration } from '@/hooks/useModeration';
import { useAdminChatSettings } from '@/hooks/useAdminChat';
import { useReadReceipts } from '@/hooks/useReadReceipts';
import { useMessageSearch, type MessageSearchFilter } from '@/hooks/useMessageSearch';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/layout/Navbar';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { PinnedBar } from '@/components/chat/PinnedBar';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { MessageComposer } from '@/components/chat/MessageComposer';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { UserMiniProfile } from '@/components/chat/UserMiniProfile';
import { ImageLightbox } from '@/components/chat/ImageLightbox';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { ChatMessage } from '@/types/database';
import type { DeliveryState } from '@/components/chat/DeliveryStatus';

const SEARCH_FILTERS: { value: MessageSearchFilter; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'images', label: 'صور' },
  { value: 'links', label: 'روابط' },
  { value: 'mentions', label: 'إشارات' }
];

export default function ChatPage() {
  const supabase = createClient();
  const { user, profile } = useAuth();
  const { channels, reload: reloadChannels, GLOBAL_CHANNEL_ID } = useChatChannels();
  const { incoming, respond, sendRequest } = usePrivateChatRequests();
  const { warnUser } = useModeration();
  const { settings: chatSettings } = useAdminChatSettings();

  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [requestsOpen, setRequestsOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatQuery, setNewChatQuery] = useState('');
  const [newChatResults, setNewChatResults] = useState<any[]>([]);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [editText, setEditText] = useState('');
  const [moderatorChannels, setModeratorChannels] = useState<Set<string>>(new Set());
  const [lightboxImages, setLightboxImages] = useState<string[] | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [forwardingMessage, setForwardingMessage] = useState<ChatMessage | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<MessageSearchFilter>('all');

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeChannelId && GLOBAL_CHANNEL_ID) setActiveChannelId(GLOBAL_CHANNEL_ID);
  }, [GLOBAL_CHANNEL_ID, activeChannelId]);

  const {
    messages, loading, loadingOlder, hasMore, pendingIds, loadOlder,
    sendMessage, forwardMessage, editMessage, deleteMessage, togglePin, toggleReaction
  } = useRealtimeMessages(activeChannelId);

  const { onlineUserIds, typingUsers, setTyping } = usePresence(activeChannelId, user?.id || null, profile?.username || null);
  const { readCountFor } = useReadReceipts(activeChannelId, user?.id || null);
  const { results: searchResults, loading: searching, search: runSearch } = useMessageSearch(activeChannelId);

  useEffect(() => {
    if (!activeChannelId && user) return;
    if (profile?.role === 'super_admin') {
      if (activeChannelId) setModeratorChannels((s) => new Set(s).add(activeChannelId));
      return;
    }
    if (!activeChannelId || !user) return;
    supabase
      .from('chat_channel_members')
      .select('role')
      .eq('channel_id', activeChannelId)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data && (data.role === 'owner' || data.role === 'admin')) {
          setModeratorChannels((s) => new Set(s).add(activeChannelId));
        }
      });
  }, [activeChannelId, user, profile, supabase]);

  useEffect(() => {
    if (!loadingOlder) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages.length, loadingOlder]);

  useEffect(() => {
    if (!activeChannelId || messages.length === 0) return;
    const last = messages[messages.length - 1];
    if (pendingIds.has(last.id)) return; // don't mark-read against our own optimistic echo
    supabase.rpc('mark_channel_read', { p_channel_id: activeChannelId, p_message_id: last.id }).then(() => reloadChannels());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChannelId, messages[messages.length - 1]?.id]);

  async function handleUserSearch(query: string) {
    setNewChatQuery(query);
    if (!query) return setNewChatResults([]);
    const { data } = await supabase.rpc('search_public_profiles', { p_query: query, p_limit: 10 });
    setNewChatResults((data as any[]) || []);
  }

  async function handleStartChat(userId: string) {
    try {
      const channelId = await sendRequest(userId);
      setNewChatOpen(false);
      if (channelId) {
        setActiveChannelId(channelId as string);
        reloadChannels();
      }
    } catch {
      setNewChatOpen(false);
    }
  }

  async function handleBlock(userId: string) {
    await supabase.rpc('block_user', { p_user_id: userId });
    setProfileUserId(null);
  }

  async function handleWarn(userId: string) {
    await warnUser(userId, 'سلوك غير لائق في الدردشة', activeChannelId || undefined);
    setProfileUserId(null);
  }

  function openLightboxFor(imageUrl: string) {
    const channelImages = messages.filter((m) => m.image_url).map((m) => m.image_url!) as string[];
    const idx = channelImages.indexOf(imageUrl);
    setLightboxImages(channelImages);
    setLightboxIndex(idx >= 0 ? idx : 0);
  }

  function deliveryStateFor(m: ChatMessage): DeliveryState {
    if (pendingIds.has(m.id)) return 'sending';
    return readCountFor(m.created_at) > 0 ? 'read' : 'sent';
  }

  const isModerator = activeChannelId ? moderatorChannels.has(activeChannelId) : false;
  const activeChannel = channels.find((c) => c.id === activeChannelId);
  const typingUsernames = typingUsers.map((t) => t.username).filter(Boolean) as string[];

  return (
    <>
      <Navbar />
      <div className="flex h-[calc(100vh-4rem)]">
        <ChatSidebar
          channels={channels}
          activeChannelId={activeChannelId}
          onlineUserIds={onlineUserIds}
          onSelect={setActiveChannelId}
          incomingRequestsCount={incoming.length}
          onOpenRequests={() => setRequestsOpen(true)}
        />

        <main className="flex-1 flex flex-col">
          <div className="h-14 border-b border-white/[0.06] flex items-center justify-between px-4">
            <span className="text-sm font-semibold text-white">
              {activeChannel?.type === 'global' ? activeChannel.name : activeChannel?.type === 'private' ? activeChannel.otherMember?.username : activeChannel?.name}
            </span>
            <div className="flex items-center gap-3 text-white/40">
              <button onClick={() => setSearchOpen(true)} title="بحث" className="hover:text-gold">
                <Search className="size-4" />
              </button>
              <Link href="/chat/pinned" title="الرسائل المثبتة" className="hover:text-gold">
                <Pin className="size-4" />
              </Link>
              <Link href="/chat/blocked" title="المحظورون" className="hover:text-gold">
                <Ban className="size-4" />
              </Link>
              <Link href="/chat/groups" title="استكشف المجموعات" className="hover:text-gold">
                <Compass className="size-4" />
              </Link>
              {activeChannel?.type === 'group' && (
                <Link href={`/chat/groups/${activeChannel.id}/members`} title="إدارة الأعضاء" className="hover:text-gold">
                  <Users className="size-4" />
                </Link>
              )}
              <button onClick={() => setNewChatOpen(true)} className="text-xs text-gold/80 hover:text-gold">
                محادثة جديدة +
              </button>
            </div>
          </div>

          <PinnedBar messages={messages} pinnedAnnouncement={activeChannel?.type === 'global' ? chatSettings?.pinned_announcement : null} />

          <div ref={scrollRef} className="flex-1 overflow-y-auto py-2">
            {hasMore && (
              <div className="text-center py-2">
                <button onClick={loadOlder} disabled={loadingOlder} className="text-xs text-gold/60 hover:text-gold">
                  {loadingOlder ? 'جارِ التحميل...' : 'تحميل رسائل أقدم'}
                </button>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="size-5 animate-spin text-gold" />
              </div>
            ) : (
              messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  isOwn={m.sender_id === user?.id}
                  isModerator={isModerator}
                  currentUserId={user?.id || ''}
                  onReply={setReplyTo}
                  onEdit={(msg) => {
                    setEditingMessage(msg);
                    setEditText(msg.body || '');
                  }}
                  onDelete={deleteMessage}
                  onPin={togglePin}
                  onReact={toggleReaction}
                  onForward={setForwardingMessage}
                  onOpenProfile={setProfileUserId}
                  onWarn={handleWarn}
                  deliveryState={m.sender_id === user?.id ? deliveryStateFor(m) : undefined}
                  readCount={m.sender_id === user?.id ? readCountFor(m.created_at) : undefined}
                  onOpenImage={openLightboxFor}
                />
              ))
            )}
          </div>

          <TypingIndicator typingUsernames={typingUsernames} />

          <MessageComposer
            replyTo={replyTo}
            onCancelReply={() => setReplyTo(null)}
            onSend={(body, imageUrl) => {
              sendMessage(body || null, replyTo?.id, imageUrl);
              setReplyTo(null);
            }}
            onTyping={setTyping}
            maxLength={chatSettings?.max_message_length || 1000}
          />
        </main>
      </div>

      {/* New chat / user search */}
      <Modal open={newChatOpen} onClose={() => setNewChatOpen(false)} title="محادثة جديدة">
        <div className="relative mb-4">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/30" />
          <Input placeholder="ابحث باسم المستخدم..." value={newChatQuery} onChange={(e) => handleUserSearch(e.target.value)} className="pr-10" />
        </div>
        <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
          {newChatResults.map((u) => (
            <button key={u.id} onClick={() => handleStartChat(u.id)} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 text-right">
              <div className="size-8 rounded-lg glass-gold flex items-center justify-center text-sm">🎓</div>
              <span className="text-white text-sm">{u.username}</span>
            </button>
          ))}
        </div>
      </Modal>

      {/* Incoming private chat requests */}
      <Modal open={requestsOpen} onClose={() => setRequestsOpen(false)} title="طلبات الدردشة">
        {incoming.length === 0 ? (
          <p className="text-white/40 text-sm">لا توجد طلبات جديدة</p>
        ) : (
          <div className="flex flex-col gap-3">
            {incoming.map((r) => (
              <div key={r.id} className="flex items-center justify-between glass rounded-xl p-3">
                <span className="text-white text-sm">{r.requester?.username}</span>
                <div className="flex gap-2">
                  <Button size="sm" onClick={async () => { await respond(r.id, true); reloadChannels(); }}>قبول</Button>
                  <Button size="sm" variant="ghost" onClick={() => respond(r.id, false)}>رفض</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Edit message */}
      <Modal open={!!editingMessage} onClose={() => setEditingMessage(null)} title="تعديل الرسالة">
        <div className="flex flex-col gap-3">
          <Input value={editText} onChange={(e) => setEditText(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingMessage(null)}>إلغاء</Button>
            <Button
              onClick={async () => {
                if (editingMessage) await editMessage(editingMessage.id, editText);
                setEditingMessage(null);
              }}
            >
              حفظ
            </Button>
          </div>
        </div>
      </Modal>

      {/* Forward message: choose target channel */}
      <Modal open={!!forwardingMessage} onClose={() => setForwardingMessage(null)} title="إعادة توجيه الرسالة">
        <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
          {channels.map((c) => (
            <button
              key={c.id}
              onClick={async () => {
                if (forwardingMessage) await forwardMessage(forwardingMessage.id, c.id);
                setForwardingMessage(null);
              }}
              className="text-right px-3 py-2.5 rounded-lg hover:bg-white/5 text-white/80 text-sm"
            >
              {c.type === 'global' ? c.name : c.type === 'private' ? c.otherMember?.username : c.name}
            </button>
          ))}
        </div>
      </Modal>

      {/* In-channel search with content filters */}
      <Modal open={searchOpen} onClose={() => setSearchOpen(false)} title="بحث في المحادثة" wide>
        <div className="relative mb-3">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/30" />
          <Input
            placeholder="ابحث في الرسائل..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              runSearch(e.target.value, searchFilter);
            }}
            className="pr-10"
          />
        </div>
        <div className="flex gap-2 mb-4">
          {SEARCH_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => {
                setSearchFilter(f.value);
                runSearch(searchQuery, f.value);
              }}
              className={`text-xs px-3 py-1 rounded-full ${searchFilter === f.value ? 'bg-gold/10 text-gold' : 'text-white/40'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {searching ? (
          <p className="text-white/40 text-sm">جارِ البحث...</p>
        ) : searchResults.length === 0 ? (
          <p className="text-white/40 text-sm">{searchQuery ? 'لا توجد نتائج' : 'اكتب للبحث'}</p>
        ) : (
          <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
            {searchResults.map((m) => (
              <div key={m.id} className="glass rounded-lg px-3 py-2 text-sm text-white/70">
                {m.image_url && <span className="text-gold/60 text-xs">📷 </span>}
                {m.body}
                <div className="text-white/30 text-[10px] mt-1">{new Date(m.created_at).toLocaleString('ar-SA')}</div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {lightboxImages && (
        <ImageLightbox
          images={lightboxImages}
          index={lightboxIndex}
          onClose={() => setLightboxImages(null)}
          onNavigate={setLightboxIndex}
        />
      )}

      <UserMiniProfile
        userId={profileUserId}
        currentUserId={user?.id || ''}
        isAdmin={profile?.role === 'super_admin' || isModerator}
        onClose={() => setProfileUserId(null)}
        onMessage={(id) => {
          setProfileUserId(null);
          handleStartChat(id);
        }}
        onBlock={handleBlock}
        onWarn={handleWarn}
      />
    </>
  );
}
