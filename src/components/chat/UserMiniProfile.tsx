'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { MessageSquare, Ban, Shield } from 'lucide-react';

interface Props {
  userId: string | null;
  currentUserId: string;
  isAdmin: boolean;
  onClose: () => void;
  onMessage: (userId: string) => void;
  onBlock: (userId: string) => void;
  onWarn: (userId: string) => void;
}

export function UserMiniProfile({ userId, currentUserId, isAdmin, onClose, onMessage, onBlock, onWarn }: Props) {
  const supabase = createClient();
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (!userId) return setProfile(null);
    supabase.rpc('get_public_profile', { p_user_id: userId }).then(({ data }) => setProfile(data));
  }, [userId, supabase]);

  return (
    <Modal open={!!userId} onClose={onClose} title="البطاقة الشخصية">
      {!profile ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="size-14 rounded-2xl glass-gold flex items-center justify-center text-2xl">🎓</div>
            <div>
              <div className="font-bold" style={{ color: profile.name_color }}>{profile.username}</div>
              {profile.current_title && <div className="text-gold/70 text-xs">{profile.current_title}</div>}
            </div>
          </div>
          {profile.bio && <p className="text-white/60 text-sm mb-4">{profile.bio}</p>}
          <div className="grid grid-cols-3 gap-2 mb-5 text-center">
            <div className="glass rounded-lg p-2"><div className="text-white font-bold text-sm">{profile.level}</div><div className="text-white/30 text-[9px]">المستوى</div></div>
            <div className="glass rounded-lg p-2"><div className="text-white font-bold text-sm">{profile.prestige}</div><div className="text-white/30 text-[9px]">Prestige</div></div>
            <div className="glass rounded-lg p-2"><div className="text-gold font-bold text-sm">{profile.alpha_score}%</div><div className="text-white/30 text-[9px]">Alpha Score</div></div>
          </div>
          {userId !== currentUserId && (
            <div className="flex gap-2">
              <Button size="sm" className="flex-1" onClick={() => onMessage(userId!)}>
                <MessageSquare className="size-4" /> مراسلة
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onBlock(userId!)}>
                <Ban className="size-4" />
              </Button>
              {isAdmin && (
                <Button size="sm" variant="ghost" onClick={() => onWarn(userId!)}>
                  <Shield className="size-4" />
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
