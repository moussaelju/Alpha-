'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useSections } from '@/hooks/useSections';
import { Navbar } from '@/components/layout/Navbar';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SectionCard } from '@/components/section/SectionCard';

type StatusFilter = 'all' | 'not_started' | 'in_progress' | 'completed';

export default function SectionsPage() {
  const { sections, loading, progressFor } = useSections();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');

  const filtered = useMemo(() => {
    return sections.filter((s) => {
      const matchesSearch =
        !search ||
        s.title.toLowerCase().includes(search.toLowerCase()) ||
        (s.description || '').toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;

      if (status === 'all') return true;
      const p = progressFor(s.id);
      if (status === 'not_started') return p.solved === 0;
      if (status === 'completed') return p.total > 0 && p.percent === 100;
      if (status === 'in_progress') return p.solved > 0 && p.percent < 100;
      return true;
    });
  }, [sections, search, status, progressFor]);

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-1">الأقسام</h1>
          <p className="text-white/50">اختر قسماً وابدأ التدريب على أسئلته</p>
        </div>

        <div className="flex flex-wrap gap-3 mb-8">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/30" />
            <Input
              placeholder="ابحث عن قسم..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pr-10"
            />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className="w-52">
            <option value="all">كل الأقسام</option>
            <option value="not_started">لم يبدأ بعد</option>
            <option value="in_progress">قيد التقدم</option>
            <option value="completed">مكتمل</option>
          </Select>
        </div>

        {loading ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : filtered.length === 0 ? (
          <p className="text-white/40 text-center py-16">لا توجد أقسام مطابقة.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((section, i) => (
              <SectionCard key={section.id} section={section} progress={progressFor(section.id)} index={i} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
