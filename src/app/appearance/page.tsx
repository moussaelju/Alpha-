'use client';

import { useState } from 'react';
import { useThemes } from '@/hooks/useThemes';
import { useAuth } from '@/hooks/useAuth';
import { useCollectionProgress } from '@/hooks/useCollectionProgress';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/utils';

const typeLabel: Record<string, string> = {
  character: 'الحيوانات', frame: 'الإطارات', background: 'الخلفيات', title: 'الألقاب',
  effect: 'التأثيرات', chat_theme: 'مظاهر الدردشة', emoji_pack: 'حزم الإيموجي', name_effect: 'تأثيرات الاسم'
};

export default function AppearancePage() {
  const supabase = createClient();
  const { profile } = useAuth();
  const { themes, ambientEffects, loading, setTheme, setAmbient } = useThemes();
  const { progress } = useCollectionProgress();
  const [savingVariant, setSavingVariant] = useState(false);
  const [variantError, setVariantError] = useState<string | null>(null);

  const solved = (profile?.total_correct || 0) + (profile?.total_wrong || 0);
  const variantEligible = solved >= 5000 || (profile?.lifetime_coins_earned || 0) >= 5000;

  async function handleVariantChange(variant: string) {
    setSavingVariant(true);
    setVariantError(null);
    try {
      const { error } = await supabase.rpc('set_animal_variant', { p_variant: variant });
      if (error) throw error;
    } catch (e: any) {
      setVariantError(e.message);
    } finally {
      setSavingVariant(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-1">المظهر</h1>
        <p className="text-white/50 mb-8">خصص تجربتك — يتزامن تلقائياً عبر كل أجهزتك</p>

        {loading ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : (
          <>
            <Card className="mb-6">
              <h3 className="font-semibold mb-4">السمة (Theme)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {themes.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setTheme(t.key)}
                    className={cn(
                      'flex items-center gap-2 p-3 rounded-xl border text-right text-xs',
                      profile?.theme_key === t.key ? 'border-gold/50 bg-gold/[0.06]' : 'border-white/10'
                    )}
                  >
                    <span
                      className="size-4 rounded-full shrink-0 border border-white/20"
                      style={{ background: t.colors.primary }}
                    />
                    <span className="text-white/70">{t.icon} {t.label}</span>
                  </button>
                ))}
              </div>
            </Card>

            <Card className="mb-6">
              <h3 className="font-semibold mb-4">التأثير المحيطي (Ambient Effect)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                {ambientEffects.map((a) => (
                  <button
                    key={a.key}
                    onClick={() => setAmbient(a.key)}
                    className={cn(
                      'flex flex-col items-center gap-1 p-3 rounded-xl border text-xs',
                      profile?.ambient_effect_key === a.key ? 'border-gold/50 bg-gold/[0.06] text-gold' : 'border-white/10 text-white/60'
                    )}
                  >
                    <span className="text-lg">{a.icon}</span>
                    {a.label}
                  </button>
                ))}
              </div>
              <Select
                label="الشدة"
                value={profile?.ambient_intensity || 'medium'}
                onChange={(e) => setAmbient(profile?.ambient_effect_key || 'none', e.target.value as any)}
              >
                <option value="low">منخفضة</option>
                <option value="medium">متوسطة</option>
                <option value="high">عالية</option>
              </Select>
            </Card>

            <Card className="mb-6">
              <h3 className="font-semibold mb-2">شكل الشخصية (Variant)</h3>
              <p className="text-white/40 text-xs mb-4">
                يفتح Golden وCrystal عند 5000 سؤال محلول أو 5000 عملة مجمّعة.
                {!variantEligible && ' لم تصل بعد لأي من الشرطين.'}
              </p>
              <div className="flex gap-3">
                {['default', 'golden', 'crystal'].map((v) => (
                  <button
                    key={v}
                    disabled={v !== 'default' && !variantEligible}
                    onClick={() => handleVariantChange(v)}
                    className={cn(
                      'px-4 py-2 rounded-xl border text-xs disabled:opacity-30',
                      profile?.animal_variant === v ? 'border-gold/50 bg-gold/[0.06] text-gold' : 'border-white/10 text-white/60'
                    )}
                  >
                    {v === 'default' ? 'افتراضي' : v === 'golden' ? '✨ ذهبي' : '💎 كريستالي'}
                  </button>
                ))}
              </div>
              {variantError && <p className="text-red-400 text-xs mt-2">{variantError}</p>}
            </Card>

            <Card>
              <h3 className="font-semibold mb-4">تقدم المجموعة</h3>
              <div className="flex flex-col gap-3">
                {Object.entries(progress).map(([type, p]) => (
                  <div key={type}>
                    <div className="flex justify-between text-xs text-white/50 mb-1">
                      <span>{typeLabel[type] || type}</span>
                      <span className="text-gold">{p.collected} / {p.total}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div className="h-full bg-gold-gradient" style={{ width: `${p.total > 0 ? (p.collected / p.total) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}
      </main>
    </>
  );
}
