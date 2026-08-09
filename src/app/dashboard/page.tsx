'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flame, Target, CheckCircle2, XCircle, ArrowLeft, Sparkles, TrendingUp, TrendingDown } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressChart } from '@/components/dashboard/ProgressChart';

export default function DashboardPage() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [todayCount, setTodayCount] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [correctPct, setCorrectPct] = useState(0);
  const [chartRange, setChartRange] = useState<'week' | 'month'>('week');
  const stats = useDashboardStats();

  useEffect(() => {
    async function load() {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;

      const today = new Date().toISOString().slice(0, 10);
      const { data: progress } = await supabase
        .from('daily_progress')
        .select('questions_answered')
        .eq('user_id', user.id)
        .eq('progress_date', today)
        .maybeSingle();
      setTodayCount(progress?.questions_answered || 0);

      const { count: mCount } = await supabase
        .from('mistakes')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_mastered', false);
      setMistakeCount(mCount || 0);

      const { data: answers } = await supabase.from('answers').select('is_correct').eq('user_id', user.id);
      if (answers && answers.length > 0) {
        setTotalAnswered(answers.length);
        setCorrectPct(Math.round((answers.filter((a) => a.is_correct).length / answers.length) * 100));
      }
    }
    load();
  }, [supabase]);

  const goal = profile?.daily_goal || 20;
  const goalPct = Math.min(100, Math.round((todayCount / goal) * 100));

  return (
    <>
      <Navbar />
      <main id="main-content" className="max-w-6xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-1">أهلاً {profile?.username || ''} 👋</h1>
        <p className="text-white/50 mb-8">استمر في تدريبك اليومي لتصل لهدفك</p>

        <div className="grid md:grid-cols-4 gap-4 mb-10">
          <Card>
            <Flame className="size-5 text-gold mb-3" />
            <div className="text-2xl font-bold">{profile?.study_streak || 0}</div>
            <div className="text-white/40 text-sm">يوم متتابع</div>
          </Card>
          <Card>
            <Target className="size-5 text-gold mb-3" />
            <div className="text-2xl font-bold">
              {todayCount}/{goal}
            </div>
            <div className="text-white/40 text-sm">هدف اليوم</div>
            <div className="h-1.5 bg-white/10 rounded-full mt-3 overflow-hidden">
              <div className="h-full bg-gold-gradient" style={{ width: `${goalPct}%` }} />
            </div>
          </Card>
          <Card>
            <CheckCircle2 className="size-5 text-emerald-400 mb-3" />
            <div className="text-2xl font-bold">{correctPct}%</div>
            <div className="text-white/40 text-sm">نسبة الإجابات الصحيحة</div>
          </Card>
          <Card>
            <XCircle className="size-5 text-red-400 mb-3" />
            <div className="text-2xl font-bold">{mistakeCount}</div>
            <div className="text-white/40 text-sm">أخطاء بحاجة مراجعة</div>
          </Card>
        </div>

        {stats.quickContinue && (
          <Link href={`/questions/${stats.quickContinue.section_id}`} className="block mb-4">
            <Card className="flex items-center justify-between hover:border-gold/30 cursor-pointer">
              <div>
                <h3 className="font-semibold mb-1">متابعة من حيث توقفت</h3>
                <p className="text-white/50 text-sm">{stats.quickContinue.section_title}</p>
              </div>
              <ArrowLeft className="size-5 text-gold shrink-0" />
            </Card>
          </Link>
        )}

        <div className="grid md:grid-cols-2 gap-4 mb-10">
          <Link href="/sections">
            <Card className="hover:shadow-gold cursor-pointer">
              <h3 className="font-semibold mb-1">متابعة التدريب</h3>
              <p className="text-white/50 text-sm">استعرض الأقسام وتابع من حيث توقفت</p>
            </Card>
          </Link>
          <Link href={mistakeCount > 0 ? '/review' : '/mistakes'}>
            <Card className="hover:shadow-gold cursor-pointer flex items-center justify-between">
              <div>
                <h3 className="font-semibold mb-1 flex items-center gap-2">
                  <Sparkles className="size-4 text-gold" />
                  مراجعة موصى بها
                </h3>
                <p className="text-white/50 text-sm">
                  {mistakeCount > 0 ? `${mistakeCount} سؤال بانتظار المراجعة` : 'لا توجد أخطاء — جرّب مراجعة عشوائية'}
                </p>
              </div>
            </Card>
          </Link>
        </div>

        <Card className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">التقدم</h3>
            <div className="flex gap-1 text-xs">
              <button
                onClick={() => setChartRange('week')}
                className={`px-3 py-1 rounded-full ${chartRange === 'week' ? 'bg-gold/10 text-gold' : 'text-white/40'}`}
              >
                أسبوعي
              </button>
              <button
                onClick={() => setChartRange('month')}
                className={`px-3 py-1 rounded-full ${chartRange === 'month' ? 'bg-gold/10 text-gold' : 'text-white/40'}`}
              >
                شهري
              </button>
            </div>
          </div>
          <ProgressChart data={chartRange === 'week' ? stats.weekly : stats.monthly} />
        </Card>

        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <Card>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="size-4 text-emerald-400" />
              أقوى المواضيع
            </h3>
            {stats.strongest.length === 0 ? (
              <p className="text-white/30 text-sm">لا توجد بيانات كافية بعد</p>
            ) : (
              <div className="flex flex-col gap-2">
                {stats.strongest.map((t) => (
                  <div key={t.section_id} className="flex items-center justify-between text-sm">
                    <span className="text-white/70">{t.section_title}</span>
                    <span className="text-emerald-400">{t.accuracy}%</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <TrendingDown className="size-4 text-red-400" />
              أضعف المواضيع
            </h3>
            {stats.weakest.length === 0 ? (
              <p className="text-white/30 text-sm">لا توجد بيانات كافية بعد</p>
            ) : (
              <div className="flex flex-col gap-2">
                {stats.weakest.map((t) => (
                  <div key={t.section_id} className="flex items-center justify-between text-sm">
                    <span className="text-white/70">{t.section_title}</span>
                    <span className="text-red-400">{t.accuracy}%</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {stats.recentActivity.length > 0 && (
          <Card className="mb-6">
            <h3 className="font-semibold mb-4">النشاط الأخير</h3>
            <div className="flex flex-col divide-y divide-white/[0.06]">
              {stats.recentActivity.map((item, i) => (
                <div key={`${item.question_id}-${i}`} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm text-white/70 truncate">{item.body}</p>
                    <p className="text-xs text-white/30">{item.section_title}</p>
                  </div>
                  {item.is_correct ? (
                    <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="size-4 text-red-400 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        <p className="text-white/30 text-xs mt-2 text-center">
          إجمالي الأسئلة المحلولة: {totalAnswered}
        </p>
      </main>
    </>
  );
}
