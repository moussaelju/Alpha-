'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Users, ArrowRight } from 'lucide-react';
import { usePublicGroups } from '@/hooks/usePublicGroups';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function PublicGroupsPage() {
  const router = useRouter();
  const { groups, loading, myChannelIds, search, join } = usePublicGroups();
  const [query, setQuery] = useState('');
  const [joiningId, setJoiningId] = useState<string | null>(null);

  async function handleJoin(channelId: string) {
    setJoiningId(channelId);
    try {
      await join(channelId);
      router.push('/chat');
    } finally {
      setJoiningId(null);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <Link href="/chat" className="text-white/40 hover:text-gold text-sm flex items-center gap-1 mb-6">
          <ArrowRight className="size-4" /> العودة للدردشة
        </Link>
        <h1 className="text-2xl font-bold mb-1">استكشف المجموعات العامة</h1>
        <p className="text-white/50 mb-6">انضم لمجموعات تهمك وتفاعل مع طلاب آخرين</p>

        <div className="relative mb-6">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/30" />
          <Input
            placeholder="ابحث عن مجموعة..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              search(e.target.value);
            }}
            className="pr-10"
          />
        </div>

        {loading ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : groups.length === 0 ? (
          <Card className="text-center py-16 text-white/50">لا توجد مجموعات عامة بعد.</Card>
        ) : (
          <div className="flex flex-col gap-3">
            {groups.map((g) => {
              const isMember = myChannelIds.has(g.id);
              return (
                <Card key={g.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-xl glass-gold flex items-center justify-center">
                      <Users className="size-4 text-gold" />
                    </div>
                    <div>
                      <div className="text-white text-sm font-medium">{g.name}</div>
                      <div className="text-white/30 text-xs">{g.member_count} عضو</div>
                    </div>
                  </div>
                  {isMember ? (
                    <Link href="/chat">
                      <Button variant="ghost" size="sm">فتح المحادثة</Button>
                    </Link>
                  ) : (
                    <Button size="sm" onClick={() => handleJoin(g.id)} loading={joiningId === g.id}>
                      انضمام
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
