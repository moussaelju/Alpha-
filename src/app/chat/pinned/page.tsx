'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight, Pin } from 'lucide-react';
import { usePinnedMessages } from '@/hooks/usePinnedMessages';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function PinnedMessagesPage() {
  const router = useRouter();
  const { pinned, loading } = usePinnedMessages();

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <button onClick={() => router.push('/chat')} className="text-white/40 hover:text-gold text-sm flex items-center gap-1 mb-6">
          <ArrowRight className="size-4" /> العودة للدردشة
        </button>
        <div className="flex items-center gap-2 mb-6">
          <Pin className="size-5 text-gold" />
          <h1 className="text-2xl font-bold">الرسائل المثبتة</h1>
        </div>

        {loading ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : pinned.length === 0 ? (
          <Card className="text-center py-16 text-white/50">لا توجد رسائل مثبتة في أي قناة تنتمي إليها.</Card>
        ) : (
          <div className="flex flex-col gap-3">
            {pinned.map((m) => (
              <Card key={m.id}>
                <p className="text-white/80 text-sm mb-2">{m.body || 'صورة'}</p>
                <div className="flex items-center justify-between">
                  <span className="text-white/30 text-xs">{new Date(m.pinned_at || m.created_at).toLocaleDateString('ar-SA')}</span>
                  <Button variant="ghost" size="sm" onClick={() => router.push('/chat')}>
                    الانتقال للمحادثة
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
