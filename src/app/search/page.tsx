'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search as SearchIcon, Loader2 } from 'lucide-react';
import { useGlobalSearch } from '@/hooks/useGlobalSearch';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const difficultyLabel: Record<string, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [sectionId, setSectionId] = useState('any');
  const [difficulty, setDifficulty] = useState('any');
  const [tag, setTag] = useState('');

  const { results, sections, loading, hasMore, loadMore } = useGlobalSearch({
    query,
    sectionId: sectionId as any,
    difficulty: difficulty as any,
    tag: (tag || 'any') as any
  });

  function sectionTitle(id: string) {
    return sections.find((s) => s.id === id)?.title || '';
  }

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-6">البحث</h1>

        <div className="flex flex-wrap gap-3 mb-6">
          <div className="relative flex-1 min-w-[220px]">
            <SearchIcon className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/30" />
            <Input
              placeholder="ابحث في نص الأسئلة..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pr-10"
              autoFocus
            />
          </div>
          <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-44">
            <option value="any">كل الأقسام</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </Select>
          <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-40">
            <option value="any">أي صعوبة</option>
            <option value="easy">سهل</option>
            <option value="medium">متوسط</option>
            <option value="hard">صعب</option>
          </Select>
          <Input placeholder="وسم..." value={tag} onChange={(e) => setTag(e.target.value)} className="w-32" />
        </div>

        {loading && results.length === 0 ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-6 animate-spin text-gold" />
          </div>
        ) : results.length === 0 ? (
          <p className="text-white/40 text-center py-16">لا توجد نتائج مطابقة.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {results.map((q) => (
              <Link key={q.id} href={`/questions/${q.section_id}`}>
                <Card className="hover:border-gold/20 cursor-pointer">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Badge variant="gold">{sectionTitle(q.section_id)}</Badge>
                    <Badge>{difficultyLabel[q.difficulty]}</Badge>
                    {q.tags?.slice(0, 3).map((t) => (
                      <Badge key={t}>#{t}</Badge>
                    ))}
                  </div>
                  <p className="text-white/80 line-clamp-2">{q.body}</p>
                </Card>
              </Link>
            ))}

            {hasMore && (
              <Button variant="ghost" onClick={loadMore} loading={loading} className="self-center mt-2">
                تحميل المزيد
              </Button>
            )}
          </div>
        )}
      </main>
    </>
  );
}
