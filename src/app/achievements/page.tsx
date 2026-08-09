'use client';

import { useState } from 'react';
import { Award, Lock } from 'lucide-react';
import { useAchievements } from '@/hooks/useAchievements';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { AchievementCategory } from '@/types/database';

const categoryLabel: Record<AchievementCategory, string> = {
  practice: 'التدريب',
  streak: 'التتابع',
  xp: 'نقاط الخبرة',
  coins: 'العملات',
  level: 'المستوى',
  prestige: 'الأبراستيج',
  accuracy: 'الدقة',
  collections: 'المجموعات',
  hidden: 'مخفي',
  secret: 'سرّي'
};

export default function AchievementsPage() {
  const { achievements, loading } = useAchievements();
  const [category, setCategory] = useState<AchievementCategory | 'all'>('all');

  const categories = Array.from(new Set(achievements.map((a) => a.category)));
  const filtered = category === 'all' ? achievements : achievements.filter((a) => a.category === category);
  const earnedCount = achievements.filter((a) => a.earned_at).length;

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <Award className="size-8 text-gold mx-auto mb-3" />
          <h1 className="text-2xl font-bold">الإنجازات</h1>
          <p className="text-white/50 text-sm mt-2">
            {earnedCount} من {achievements.length} إنجاز مُحقق
          </p>
        </div>

        <div className="flex flex-wrap gap-2 justify-center mb-8">
          <button
            onClick={() => setCategory('all')}
            className={cn('px-3 py-1.5 rounded-full text-xs', category === 'all' ? 'bg-gold/10 text-gold' : 'text-white/40')}
          >
            الكل
          </button>
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn('px-3 py-1.5 rounded-full text-xs', category === c ? 'bg-gold/10 text-gold' : 'text-white/40')}
            >
              {categoryLabel[c]}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-white/40 text-center py-10">جارِ التحميل...</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filtered.map((a) => {
              const earned = !!a.earned_at;
              const pct = a.progress_target > 0 ? Math.min(100, Math.round((a.progress_current / a.progress_target) * 100)) : 0;
              return (
                <Card key={a.id} className={cn(!earned && 'opacity-70')}>
                  <div className="flex items-start gap-3">
                    <div className={cn('size-11 rounded-xl flex items-center justify-center text-xl shrink-0', earned ? 'glass-gold' : 'bg-white/[0.04]')}>
                      {earned ? a.icon || '🏆' : <Lock className="size-4 text-white/30" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold">{a.title}</h3>
                        {earned && <Badge variant="success">مُحقق</Badge>}
                      </div>
                      {a.description && <p className="text-white/40 text-sm mt-1">{a.description}</p>}
                      {!earned && (
                        <div className="mt-3">
                          <div className="flex justify-between text-xs text-white/40 mb-1">
                            <span>
                              {a.progress_current} / {a.progress_target}
                            </span>
                            <span>{pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                            <div className="h-full bg-gold-gradient" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
