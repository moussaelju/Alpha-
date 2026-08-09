'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Target, Layers, Shuffle } from 'lucide-react';
import { useSmartReview, type ReviewSource } from '@/hooks/useSmartReview';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/utils';

const SMART_REVIEW_KEY = 'alpha_qudrat_smart_review_queue';
const COUNT_OPTIONS = [10, 20, 50];

const sourceOptions: { value: ReviewSource; label: string; desc: string; icon: typeof Target }[] = [
  { value: 'mistakes', label: 'من ملف الأخطاء', desc: 'مراجعة الأسئلة التي أخطأت فيها سابقاً', icon: Target },
  { value: 'weak_topics', label: 'من نقاط الضعف', desc: 'أسئلة من أضعف 3 أقسام لديك حسب دقتك', icon: Layers },
  { value: 'all', label: 'عشوائي شامل', desc: 'مزيج عشوائي من كل الأسئلة المنشورة', icon: Shuffle }
];

export function ReviewSetup() {
  const router = useRouter();
  const { availableTags, weakTopics, loadingMeta, buildSession } = useSmartReview();
  const [source, setSource] = useState<ReviewSource>('mistakes');
  const [difficulty, setDifficulty] = useState<'any' | 'easy' | 'medium' | 'hard'>('any');
  const [tag, setTag] = useState('any');
  const [count, setCount] = useState(20);
  const [customCount, setCustomCount] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    setError(null);
    const finalCount = useCustom ? Math.max(1, Math.min(200, Number(customCount) || 0)) : count;
    if (useCustom && (!customCount || finalCount < 1)) {
      setError('أدخل عدداً صحيحاً أكبر من صفر');
      return;
    }

    setStarting(true);
    try {
      const ids = await buildSession({ source, difficulty, tag, count: finalCount });
      if (ids.length === 0) {
        setError('لا توجد أسئلة كافية مطابقة لهذه الفلاتر. جرّب تغيير الخيارات.');
        return;
      }
      sessionStorage.setItem(SMART_REVIEW_KEY, JSON.stringify(ids));
      router.push('/questions/smart-review?mode=smart');
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <div className="size-12 rounded-2xl glass-gold flex items-center justify-center mx-auto mb-4">
          <Sparkles className="size-5 text-gold" />
        </div>
        <h1 className="text-2xl font-bold">المراجعة الذكية</h1>
        <p className="text-white/50 text-sm mt-2">اختر مصدر الأسئلة والفلاتر لبناء جلسة مراجعة مخصصة</p>
      </div>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">مصدر الأسئلة</h3>
        <div className="grid gap-3">
          {sourceOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setSource(opt.value)}
              className={cn(
                'flex items-start gap-3 text-right p-4 rounded-xl border transition-colors',
                source === opt.value ? 'border-gold/50 bg-gold/[0.06]' : 'border-white/10 hover:border-white/20'
              )}
            >
              <opt.icon className={cn('size-5 mt-0.5 shrink-0', source === opt.value ? 'text-gold' : 'text-white/40')} />
              <div>
                <div className="font-medium">{opt.label}</div>
                <div className="text-white/40 text-sm">{opt.desc}</div>
              </div>
            </button>
          ))}
        </div>
        {source === 'weak_topics' && !loadingMeta && weakTopics.length === 0 && (
          <p className="text-white/40 text-sm mt-3">لا توجد بيانات كافية بعد لتحديد نقاط ضعفك — حل المزيد من الأسئلة أولاً.</p>
        )}
      </Card>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">فلاتر إضافية (اختياري)</h3>
        <div className="grid grid-cols-2 gap-4">
          <Select label="الصعوبة" value={difficulty} onChange={(e) => setDifficulty(e.target.value as any)}>
            <option value="any">أي صعوبة</option>
            <option value="easy">سهل</option>
            <option value="medium">متوسط</option>
            <option value="hard">صعب</option>
          </Select>
          <Select label="الوسم" value={tag} onChange={(e) => setTag(e.target.value)}>
            <option value="any">كل الوسوم</option>
            {availableTags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">عدد الأسئلة</h3>
        <div className="flex flex-wrap gap-3">
          {COUNT_OPTIONS.map((n) => (
            <button
              key={n}
              onClick={() => {
                setCount(n);
                setUseCustom(false);
              }}
              className={cn(
                'h-11 px-6 rounded-xl border text-sm transition-colors',
                !useCustom && count === n ? 'border-gold/50 bg-gold/[0.08] text-gold' : 'border-white/10 text-white/60'
              )}
            >
              {n} سؤال
            </button>
          ))}
          <input
            type="number"
            min={1}
            max={200}
            placeholder="عدد مخصص"
            value={customCount}
            onFocus={() => setUseCustom(true)}
            onChange={(e) => {
              setUseCustom(true);
              setCustomCount(e.target.value);
            }}
            className={cn(
              'h-11 w-32 px-4 rounded-xl border bg-white/[0.03] text-sm focus:outline-none',
              useCustom ? 'border-gold/50' : 'border-white/10'
            )}
          />
        </div>
      </Card>

      {error && <p className="text-red-400 text-sm text-center mb-4">{error}</p>}

      <Button size="lg" className="w-full" onClick={handleStart} loading={starting}>
        بدء المراجعة
      </Button>
    </div>
  );
}
