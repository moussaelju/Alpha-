'use client';

import { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useStatistics } from '@/hooks/useStatistics';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { ProgressChart } from '@/components/dashboard/ProgressChart';
import { formatTime } from '@/lib/utils';

const difficultyLabel: Record<string, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const COLORS = ['#D4AF37', '#3b3b3b'];

export default function StatisticsPage() {
  const { stats, loading } = useStatistics();
  const dashboardStats = useDashboardStats();
  const [range, setRange] = useState<'week' | 'month'>('week');

  if (loading || !stats) {
    return (
      <>
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 py-10 text-white/40">جارِ التحميل...</main>
      </>
    );
  }

  const pieData = [
    { name: 'صحيحة', value: stats.total_correct },
    { name: 'خاطئة', value: stats.total_wrong }
  ];

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-8">الإحصائيات</h1>

        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">التقدم</h3>
              <div className="flex gap-1 text-xs">
                <button onClick={() => setRange('week')} className={`px-3 py-1 rounded-full ${range === 'week' ? 'bg-gold/10 text-gold' : 'text-white/40'}`}>
                  أسبوعي
                </button>
                <button onClick={() => setRange('month')} className={`px-3 py-1 rounded-full ${range === 'month' ? 'bg-gold/10 text-gold' : 'text-white/40'}`}>
                  شهري
                </button>
              </div>
            </div>
            <ProgressChart data={range === 'week' ? dashboardStats.weekly : dashboardStats.monthly} />
          </Card>

          <Card>
            <h3 className="font-semibold mb-4">الصحيح مقابل الخاطئ</h3>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={pieData} dataKey="value" innerRadius={40} outerRadius={65} paddingAngle={2}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#0D0D0D', border: '1px solid rgba(212,175,55,0.2)', borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6 text-center">
          <Card>
            <div className="text-lg font-bold">{stats.total_answered}</div>
            <div className="text-white/40 text-xs">إجمالي الأسئلة</div>
          </Card>
          <Card>
            <div className="text-lg font-bold">{stats.avg_time_seconds ? formatTime(Math.round(stats.avg_time_seconds)) : '—'}</div>
            <div className="text-white/40 text-xs">متوسط وقت الحل</div>
          </Card>
          <Card>
            <div className="text-lg font-bold">{formatTime(stats.total_time_seconds)}</div>
            <div className="text-white/40 text-xs">إجمالي وقت التدريب</div>
          </Card>
        </div>

        <Card className="mb-6">
          <h3 className="font-semibold mb-4">تحليل حسب الصعوبة</h3>
          <div className="flex flex-col gap-3">
            {Object.entries(stats.by_difficulty || {}).map(([diff, d]) => (
              <div key={diff}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-white/60">{difficultyLabel[diff] || diff}</span>
                  <span className="text-gold">{d.accuracy}% ({d.correct}/{d.total})</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div className="h-full bg-gold-gradient" style={{ width: `${d.accuracy}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold mb-4">تحليل حسب القسم</h3>
          <div className="flex flex-col gap-3">
            {(stats.by_section || []).map((s) => (
              <div key={s.section_id}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-white/60">{s.title}</span>
                  <span className="text-gold">
                    {s.accuracy}% ({s.attempts} محاولة)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <div className="h-full bg-gold-gradient" style={{ width: `${s.accuracy}%` }} />
                </div>
              </div>
            ))}
            {(!stats.by_section || stats.by_section.length === 0) && (
              <p className="text-white/30 text-sm">لا توجد بيانات كافية بعد</p>
            )}
          </div>
        </Card>
      </main>
    </>
  );
}
