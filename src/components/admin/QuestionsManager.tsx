'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, ImageIcon } from 'lucide-react';
import { useAdminQuestions } from '@/hooks/useAdminQuestions';
import { useAdminSections } from '@/hooks/useAdminSections';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { QuestionForm } from '@/components/admin/QuestionForm';
import type { Question } from '@/types/database';

const difficultyLabel: Record<string, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };

export function QuestionsManager() {
  const { sections } = useAdminSections();
  const [sectionFilter, setSectionFilter] = useState('');
  const [search, setSearch] = useState('');
  const { questions, loading, deleteQuestion, moveToSection, reload } = useAdminQuestions({
    sectionId: sectionFilter || undefined,
    search: search || undefined
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Question | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Question | null>(null);

  function sectionTitle(id: string) {
    return sections.find((s) => s.id === id)?.title || '—';
  }

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(q: Question) {
    setEditing(q);
    setModalOpen(true);
  }

  function handleSaved() {
    setModalOpen(false);
    reload();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-bold">إدارة الأسئلة</h1>
        <Button onClick={openCreate} disabled={sections.length === 0}>
          <Plus className="size-4" />
          سؤال جديد
        </Button>
      </div>

      {sections.length === 0 && (
        <Card className="mb-6 text-white/50">أنشئ قسماً واحداً على الأقل قبل إضافة الأسئلة.</Card>
      )}

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-white/30" />
          <Input
            placeholder="بحث في نص السؤال..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pr-10"
          />
        </div>
        <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} className="w-56">
          <option value="">كل الأقسام</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : questions.length === 0 ? (
        <Card className="text-center py-16 text-white/50">لا توجد أسئلة مطابقة.</Card>
      ) : (
        <div className="flex flex-col gap-3">
          {questions.map((q) => (
            <Card key={q.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Badge variant="gold">{sectionTitle(q.section_id)}</Badge>
                    <Badge>{difficultyLabel[q.difficulty]}</Badge>
                    <Badge variant={q.is_published ? 'success' : 'default'}>
                      {q.is_published ? 'منشور' : 'مسودة'}
                    </Badge>
                    {q.image_url && (
                      <Badge>
                        <ImageIcon className="size-3 inline" />
                      </Badge>
                    )}
                  </div>
                  <p className="text-white/80 line-clamp-2">{q.body}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Select
                    value={q.section_id}
                    onChange={(e) => moveToSection(q.id, e.target.value)}
                    className="h-9 text-xs"
                  >
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </Select>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(q)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setConfirmDelete(q)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل السؤال' : 'سؤال جديد'} wide>
        <QuestionForm
          sections={sections}
          initial={editing}
          defaultSectionId={sectionFilter || undefined}
          onSaved={handleSaved}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="تأكيد الحذف">
        <p className="text-white/60 mb-6">سيتم حذف هذا السؤال نهائياً، ولن يظهر بعد الآن في الإحصائيات أو ملفات الأخطاء الجديدة.</p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
            إلغاء
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (confirmDelete) await deleteQuestion(confirmDelete.id);
              setConfirmDelete(null);
            }}
          >
            حذف نهائياً
          </Button>
        </div>
      </Modal>
    </div>
  );
}
