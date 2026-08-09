'use client';

import { useState } from 'react';
import { Coins, Gift, Check, Lock } from 'lucide-react';
import { useShop } from '@/hooks/useShop';
import { useRandomBox } from '@/hooks/useRandomBox';
import { useAuth } from '@/hooks/useAuth';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

const CATEGORIES: { value: string | undefined; label: string; icon: string }[] = [
  { value: undefined, label: 'الكل', icon: '🛍️' },
  { value: 'character', label: 'الحيوانات', icon: '🐾' },
  { value: 'frame', label: 'الإطارات', icon: '🖼' },
  { value: 'background', label: 'الخلفيات', icon: '🌌' },
  { value: 'title', label: 'الألقاب', icon: '👑' },
  { value: 'effect', label: 'التأثيرات', icon: '✨' },
  { value: 'chat_theme', label: 'مظاهر الدردشة', icon: '💬' },
  { value: 'emoji_pack', label: 'حزم الإيموجي', icon: '😂' },
  { value: 'name_effect', label: 'تأثيرات الاسم', icon: '🔆' }
];

const rarityColor: Record<string, string> = {
  common: 'text-white/50 bg-white/[0.06]',
  uncommon: 'text-emerald-400 bg-emerald-400/10',
  rare: 'text-blue-400 bg-blue-400/10',
  epic: 'text-purple-400 bg-purple-400/10',
  legendary: 'text-gold bg-gold/10',
  special: 'text-red-400 bg-red-400/10'
};

const rarityLabel: Record<string, string> = {
  common: 'شائع', uncommon: 'غير شائع', rare: 'نادر', epic: 'ملحمي', legendary: 'أسطوري', special: 'خاص'
};

export default function ShopPage() {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const { items, ownedIds, loading, purchase, equip } = useShop(category);
  const { box, opening, open } = useRandomBox();
  const { profile } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [boxResult, setBoxResult] = useState<{ reward_type: string; amount: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePurchase(itemId: string) {
    setBusyId(itemId);
    setError(null);
    try {
      await purchase(itemId);
    } catch (e: any) {
      setError(e.message || 'حدث خطأ');
    } finally {
      setBusyId(null);
    }
  }

  async function handleEquip(itemId: string) {
    setBusyId(itemId);
    try {
      await equip(itemId);
    } finally {
      setBusyId(null);
    }
  }

  async function handleOpenBox() {
    setBoxResult(null);
    const result = await open();
    if (result) setBoxResult(result);
  }

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">متجر ألفا</h1>
            <p className="text-white/50 text-sm mt-1">خصص شخصيتك وملفك الشخصي</p>
          </div>
          <div className="flex items-center gap-2 glass-gold rounded-xl px-4 py-2">
            <Coins className="size-4 text-gold" />
            <span className="text-gold font-semibold">{profile?.alpha_coins ?? 0}</span>
            <span className="text-white/40 text-xs">عملة</span>
          </div>
        </div>

        {box && (
          <Card className="mb-6 flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Gift className="size-8 text-gold" />
              <div>
                <h3 className="font-semibold">{box.name}</h3>
                <p className="text-white/40 text-sm">جرب حظك واحصل على مكافأة عشوائية</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {boxResult && (
                <span className="text-emerald-400 text-sm">
                  ربحت {boxResult.amount} {boxResult.reward_type === 'refund' ? '(استرداد)' : 'عملة'}!
                </span>
              )}
              <Button onClick={handleOpenBox} loading={opening} disabled={(profile?.alpha_coins ?? 0) < box.cost_coins}>
                فتح مقابل {box.cost_coins} عملة
              </Button>
            </div>
          </Card>
        )}

        <div className="flex flex-wrap gap-2 mb-6">
          {CATEGORIES.map((c) => (
            <button
              key={c.label}
              onClick={() => setCategory(c.value)}
              className={cn(
                'text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5',
                category === c.value ? 'bg-gold/10 text-gold' : 'text-white/50 hover:text-white/80'
              )}
            >
              <span>{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>

        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        {loading ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : items.length === 0 ? (
          <Card className="text-center py-16 text-white/50">لا توجد عناصر في هذه الفئة بعد.</Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => {
              const owned = ownedIds.has(item.id);
              const freeUnlocked = item.price_coins === 0 && (profile?.level ?? 1) >= item.min_level;
              const canEquip = owned || freeUnlocked;
              const locked = !canEquip && (profile?.level ?? 1) < item.min_level && item.price_coins === 0;

              return (
                <Card key={item.id}>
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-3xl">{item.preview && item.preview.length <= 4 ? item.preview : '🎁'}</span>
                    <Badge className={rarityColor[item.rarity]}>{rarityLabel[item.rarity]}</Badge>
                  </div>
                  <h3 className="font-medium text-sm mb-1">{item.label}</h3>
                  <p className="text-white/30 text-xs mb-4">
                    {item.price_coins === 0 ? `يُفتح عند المستوى ${item.min_level}` : `${item.price_coins} عملة`}
                  </p>

                  {canEquip ? (
                    <Button size="sm" variant="outline" className="w-full" onClick={() => handleEquip(item.id)} loading={busyId === item.id}>
                      <Check className="size-4" /> تجهيز
                    </Button>
                  ) : locked ? (
                    <Button size="sm" variant="ghost" className="w-full" disabled>
                      <Lock className="size-4" /> مقفل
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => handlePurchase(item.id)}
                      loading={busyId === item.id}
                      disabled={(profile?.alpha_coins ?? 0) < item.price_coins}
                    >
                      شراء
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
