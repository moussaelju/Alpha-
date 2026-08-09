'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Search, Crown, Shield, UserMinus, VolumeX } from 'lucide-react';
import { useGroupMembers } from '@/hooks/useGroupMembers';
import { useModeration } from '@/hooks/useModeration';
import { useUserSearch } from '@/hooks/useLeaderboard';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';

const roleLabel: Record<string, string> = { owner: 'مالك', admin: 'مشرف', member: 'عضو' };

export default function GroupMembersPage() {
  const params = useParams<{ channelId: string }>();
  const router = useRouter();
  const channelId = params.channelId;
  const { members, loading, setRole, removeMember, inviteMember } = useGroupMembers(channelId);
  const { muteMember, unmuteMember } = useModeration();
  const { results, search } = useUserSearch();
  const [inviteQuery, setInviteQuery] = useState('');

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <button onClick={() => router.push('/chat')} className="text-white/40 hover:text-gold text-sm flex items-center gap-1 mb-6">
          <ArrowRight className="size-4" /> العودة للدردشة
        </button>
        <h1 className="text-2xl font-bold mb-6">إدارة أعضاء المجموعة</h1>

        <Card className="mb-6">
          <h3 className="font-semibold mb-3 text-sm">دعوة عضو جديد</h3>
          <div className="relative mb-2">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/30" />
            <Input
              placeholder="ابحث باسم المستخدم..."
              value={inviteQuery}
              onChange={(e) => {
                setInviteQuery(e.target.value);
                search(e.target.value);
              }}
              className="pr-10"
            />
          </div>
          {results.length > 0 && (
            <div className="flex flex-col gap-1">
              {results.map((u) => (
                <button
                  key={u.id}
                  onClick={async () => {
                    await inviteMember(u.id);
                    setInviteQuery('');
                  }}
                  className="text-right text-xs px-2 py-1.5 rounded-lg hover:bg-white/5 text-white/70"
                >
                  {u.username}
                </button>
              ))}
            </div>
          )}
        </Card>

        {loading ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : (
          <div className="flex flex-col gap-3">
            {members.map((m) => (
              <Card key={m.user_id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-8 rounded-lg glass-gold flex items-center justify-center text-xs shrink-0">🎓</div>
                  <div className="min-w-0">
                    <div className="text-white text-sm truncate">{m.username}</div>
                    <div className="flex items-center gap-2">
                      <Badge variant={m.role === 'owner' ? 'gold' : m.role === 'admin' ? 'success' : 'default'}>
                        {m.role === 'owner' && <Crown className="size-3 inline ml-1" />}
                        {roleLabel[m.role]}
                      </Badge>
                      {m.muted_until && new Date(m.muted_until) > new Date() && (
                        <Badge variant="danger">مكتوم</Badge>
                      )}
                    </div>
                  </div>
                </div>

                {m.role !== 'owner' && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Select
                      value={m.role}
                      onChange={(e) => setRole(m.user_id, e.target.value as any)}
                      className="h-8 text-xs w-24"
                    >
                      <option value="member">عضو</option>
                      <option value="admin">مشرف</option>
                    </Select>
                    {m.muted_until && new Date(m.muted_until) > new Date() ? (
                      <Button variant="ghost" size="sm" onClick={() => unmuteMember(channelId, m.user_id)}>
                        <VolumeX className="size-4" />
                      </Button>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => muteMember(channelId, m.user_id, 60, 'كتم من إدارة المجموعة')}>
                        <Shield className="size-4" />
                      </Button>
                    )}
                    <Button variant="danger" size="sm" onClick={() => removeMember(m.user_id)}>
                      <UserMinus className="size-4" />
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
