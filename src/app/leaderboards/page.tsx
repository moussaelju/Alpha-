'use client';

import { useState } from 'react';
import { Search, Trophy } from 'lucide-react';
import { useLeaderboard, useUserSearch, type LeaderboardMetric, type LeaderboardPeriod } from '@/hooks/useLeaderboard';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

const METRICS: { value: LeaderboardMetric; label: string; suffix?: string }[] = [
  { value: 'xp', label: 'نقاط الخبرة (XP)' },
  { value: 'alpha_score', label: 'Alpha Score', suffix: '%' },
  { value: 'alpha_coins', label: 'عملات ألفا' },
  { value: 'questions_solved', label: 'أسئلة محلولة' },
  { value: 'streak', label: 'التتابع اليومي', suffix: ' يوم' },
  { value: 'accuracy', label: 'الدقة', suffix: '%' },
  { value: 'prestige', label: 'الأبراستيج' }
];

const medalByRank: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

export default function LeaderboardsPage() {
  const [metric, setMetric] = useState<LeaderboardMetric>('xp');
  const [period, setPeriod] = useState<LeaderboardPeriod>('all_time');
  const { rows, loading } = useLeaderboard(metric, period);
  const { results, loading: searching, search } = useUserSearch();
  const [query, setQuery] = useState('');

  const suffix = METRICS.find((m) => m.value === metric)?.suffix || '';

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <Trophy className="size-8 text-gold mx-auto mb-3" />
          <h1 className="text-2xl font-bold">لوحة المتصدرين</h1>
        </div>

        <div className="relative mb-6">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/30" />
          <Input
            placeholder="ابحث عن طالب باسم المستخدم..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              search(e.target.value);
            }}
            className="pr-10"
          />
        </div>

        {query && (
          <Card className="mb-6">
            {searching ? (
              <p className="text-white/40 text-sm">جارِ البحث...</p>
            ) : results.length === 0 ? (
              <p className="text-white/40 text-sm">لا توجد نتائج</p>
            ) : (
              <div className="flex flex-col divide-y divide-white/[0.06]">
                {results.map((u) => (
                  <div key={u.id} className="flex items-center justify-between py-3">
                    <span style={{ color: u.name_color }}>{u.username}</span>
                    <div className="flex items-center gap-4 text-xs text-white/40">
                      <span>مستوى {u.level}</span>
                      <span>{u.alpha_score}% Score</span>
                      <span>{u.prestige} Prestige</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        <div className="flex flex-wrap gap-3 mb-6">
          <Select value={metric} onChange={(e) => setMetric(e.target.value as LeaderboardMetric)} className="flex-1 min-w-[180px]">
            {METRICS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
          <Select value={period} onChange={(e) => setPeriod(e.target.value as LeaderboardPeriod)} className="w-40">
            <option value="all_time">كل الأوقات</option>
            <option value="weekly">أسبوعي</option>
            <option value="monthly">شهري</option>
          </Select>
        </div>

        {loading ? (
          <p className="text-white/40 text-center py-10">جارِ التحميل...</p>
        ) : rows.length === 0 ? (
          <p className="text-white/40 text-center py-10">لا توجد بيانات كافية بعد لهذه الفترة.</p>
        ) : (
          <Card>
            <div className="flex flex-col divide-y divide-white/[0.06]">
              {rows.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <span className={cn('w-6 text-center font-bold', r.rank <= 3 ? 'text-lg' : 'text-white/40 text-sm')}>
                      {medalByRank[r.rank] || r.rank}
                    </span>
                    <span>{r.username}</span>
                    <span className="text-white/30 text-xs">مستوى {r.level}</span>
                  </div>
                  <span className="text-gold font-semibold">
                    {r.value}
                    {suffix}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </main>
    </>
  );
}
