import { createClient } from '@/lib/supabase/server';
import { Card } from '@/components/ui/Card';

export default async function AdminOverviewPage() {
  const supabase = createClient();

  const [{ count: sectionCount }, { count: questionCount }, { count: userCount }, { count: answerCount }] =
    await Promise.all([
      supabase.from('sections').select('*', { count: 'exact', head: true }),
      supabase.from('questions').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('answers').select('*', { count: 'exact', head: true })
    ]);

  const stats = [
    { label: 'الأقسام', value: sectionCount ?? 0 },
    { label: 'الأسئلة', value: questionCount ?? 0 },
    { label: 'الطلاب', value: userCount ?? 0 },
    { label: 'الإجابات المسجلة', value: answerCount ?? 0 }
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-8">نظرة عامة</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <div className="text-3xl font-bold text-gradient-gold">{s.value}</div>
            <div className="text-white/40 text-sm mt-1">{s.label}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
