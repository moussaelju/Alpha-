'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import type { Mistake, Section } from '@/types/database';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Loader2, RotateCcw, CheckCircle2, Search } from 'lucide-react';

const SMART_REVIEW_KEY = 'alpha_qudrat_smart_review_queue';
type SortKey = 'most_wrong' | 'recent' | 'oldest';

export default function MistakesPage() {
  const supabase = createClient();
  const router = useRouter();
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('any');
  const [sectionId, setSectionId] = useState('any');
  const [sort, setSort] = useState<SortKey>('most_wrong');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    async function load() {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return setLoading(false);

      const [{ data }, { data: sectionsData }] = await Promise.all([
        supabase
          .from('mistakes')
          .select('*, question:questions(*, choices(*))')
          .eq('user_id', user.id)
          .eq('is_mastered', false),
        supabase.from('sections').select('*').eq('is_published', true)
      ]);

      setMistakes((data as any) || []);
      setSections((sectionsData as Section[]) || []);
      setLoading(false);
    }
    load();
  }, [supabase]);

  async function markMastered(id: string, questionId: string) {
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase
      .from('mistakes')
      .update({ is_mastered: true, mastered_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('question_id', questionId);
    setMistakes((m) => m.filter((x) => x.id !== id));
    setSelected((s) => {
      const next = new Set(s);
      next.delete(questionId);
      return next;
    });
  }

  const filtered = useMemo(() => {
    let list = mistakes.filter((m) => {
      if (search && !m.question?.body.toLowerCase().includes(search.toLowerCase())) return false;
      if (difficulty !== 'any' && m.question?.difficulty !== difficulty) return false;
      if (sectionId !== 'any' && m.question?.section_id !== sectionId) return false;
      return true;
    });

    if (sort === 'most_wrong') list = [...list].sort((a, b) => b.wrong_count - a.wrong_count);
    if (sort === 'recent') list = [...list].sort((a, b) => +new Date(b.last_wrong_at) - +new Date(a.last_wrong_at));
    if (sort === 'oldest') list = [...list].sort((a, b) => +new Date(a.last_wrong_at) - +new Date(b.last_wrong_at));

    return list;
  }, [mistakes, search, difficulty, sectionId, sort]);

  function toggleSelect(questionId: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }

  function selectAllFiltered() {
    setSelected(new Set(filtered.map((m) => m.question_id)));
  }

  function startReview(questionIds: string[]) {
    if (questionIds.length === 0) return;
    sessionStorage.setItem(SMART_REVIEW_KEY, JSON.stringify(questionIds));
    router.push('/questions/smart-review?mode=smart');
  }

  function sectionTitle(id?: string) {
    return sections.find((s) => s.id === id)?.title || '';
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-6 animate-spin text-gold" />
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">ملف الأخطاء</h1>
            <p className="text-white/50 text-sm mt-1">{mistakes.length} سؤال بحاجة لمراجعة</p>
          </div>
          {mistakes.length > 0 && (
            <Button size="sm" onClick={() => startReview(mistakes.map((m) => m.question_id))}>
              <RotateCcw className="size-4" />
              مراجعة الكل
            </Button>
          )}
        </div>

        {mistakes.length > 0 && (
          <div className="flex flex-wrap gap-3 mb-6">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/30" />
              <Input placeholder="بحث..." value={search} onChange={(e) => setSearch(e.target.value)} className="pr-10" />
            </div>
            <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-40">
              <option value="any">كل الأقسام</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </Select>
            <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-36">
              <option value="any">أي صعوبة</option>
              <option value="easy">سهل</option>
              <option value="medium">متوسط</option>
              <option value="hard">صعب</option>
            </Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="w-44">
              <option value="most_wrong">الأكثر خطأً</option>
              <option value="recent">الأحدث خطأً</option>
              <option value="oldest">الأقدم خطأً</option>
            </Select>
          </div>
        )}

        {mistakes.length === 0 ? (
          <Card className="text-center py-16 text-white/50">
            لا توجد أخطاء محفوظة حالياً. استمر في التدريب!
          </Card>
        ) : (
          <>
            {filtered.length > 0 && (
              <div className="flex items-center justify-between mb-4 text-sm">
                <button onClick={selectAllFiltered} className="text-gold/80 hover:text-gold">
                  تحديد الكل ({filtered.length})
                </button>
                {selected.size > 0 && (
                  <div className="flex items-center gap-3">
                    <span className="text-white/40">{selected.size} محدد</span>
                    <Button size="sm" onClick={() => startReview(Array.from(selected))}>
                      مراجعة المحدد
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-4">
              {filtered.map((m) => (
                <Card key={m.id}>
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selected.has(m.question_id)}
                      onChange={() => toggleSelect(m.question_id)}
                      className="mt-1.5 size-4 accent-gold shrink-0"
                      aria-label="تحديد للمراجعة"
                    />
                    <div className="flex-1 min-w-0 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="mb-3">{m.question?.body}</p>
                        <div className="flex items-center gap-4 text-xs text-white/40 flex-wrap">
                          <span>أخطأت {m.wrong_count} مرة</span>
                          <span>آخر مرة: {new Date(m.last_wrong_at).toLocaleDateString('ar-SA')}</span>
                          {m.question?.section_id && <span>{sectionTitle(m.question.section_id)}</span>}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        <Link href={`/questions/${m.question?.section_id}?mode=review`}>
                          <Button variant="outline" size="sm">
                            إعادة المحاولة
                          </Button>
                        </Link>
                        <Button variant="ghost" size="sm" onClick={() => markMastered(m.id, m.question_id)}>
                          <CheckCircle2 className="size-4" />
                          أتقنتها
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </main>
    </>
  );
}
