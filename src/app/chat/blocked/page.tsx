'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight, Ban } from 'lucide-react';
import { useBlockedUsers } from '@/hooks/useBlockedUsers';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function BlockedUsersPage() {
  const router = useRouter();
  const { blocked, loading, unblock } = useBlockedUsers();

  return (
    <>
      <Navbar />
      <main className="max-w-lg mx-auto px-4 py-10">
        <button onClick={() => router.push('/chat')} className="text-white/40 hover:text-gold text-sm flex items-center gap-1 mb-6">
          <ArrowRight className="size-4" /> العودة للدردشة
        </button>
        <div className="flex items-center gap-2 mb-6">
          <Ban className="size-5 text-gold" />
          <h1 className="text-2xl font-bold">المستخدمون المحظورون</h1>
        </div>

        {loading ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : blocked.length === 0 ? (
          <Card className="text-center py-16 text-white/50">لم تقم بحظر أي مستخدم.</Card>
        ) : (
          <div className="flex flex-col gap-3">
            {blocked.map((u) => (
              <Card key={u.id} className="flex items-center justify-between">
                <span className="text-white text-sm">{u.username}</span>
                <Button variant="ghost" size="sm" onClick={() => unblock(u.id)}>
                  إلغاء الحظر
                </Button>
              </Card>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
