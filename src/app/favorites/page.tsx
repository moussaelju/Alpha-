'use client';

import Link from 'next/link';
import { Star, Loader2 } from 'lucide-react';
import { useFavorites } from '@/hooks/useFavorites';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const difficultyLabel: Record<string, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };

export default function FavoritesPage() {
  const { favorites, loading, toggleFavorite } = useFavorites();

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-1">المفضلة</h1>
        <p className="text-white/50 mb-8">{favorites.length} سؤال محفوظ للرجوع إليه لاحقاً</p>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-6 animate-spin text-gold" />
          </div>
        ) : favorites.length === 0 ? (
          <Card className="text-center py-16 text-white/50">
            لا توجد أسئلة في المفضلة بعد. اضغط أيقونة النجمة أثناء التدريب لحفظ أي سؤال هنا.
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {favorites.map((f) => (
              <Card key={f.id}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      {f.question?.difficulty && <Badge>{difficultyLabel[f.question.difficulty]}</Badge>}
                    </div>
                    <p className="text-white/80">{f.question?.body}</p>
                  </div>
                  <div className="flex flex-col gap-2 shrink-0">
                    {f.question?.section_id && (
                      <Link href={`/questions/${f.question.section_id}`}>
                        <Button variant="outline" size="sm">
                          حل السؤال
                        </Button>
                      </Link>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => toggleFavorite(f.question_id)}>
                      <Star className="size-4 text-gold" fill="currentColor" />
                      إزالة
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
