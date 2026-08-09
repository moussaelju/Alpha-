'use client';

import { ArrowUp, ArrowDown, Pencil, Trash2, Plus } from 'lucide-react';
import { useState } from 'react';
import { useAdminSections } from '@/hooks/useAdminSections';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { SectionForm } from '@/components/admin/SectionForm';
import type { Section } from '@/types/database';

export function SectionsManager() {
  const { sections, loading, createSection, updateSection, deleteSection, moveSection } = useAdminSections();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Section | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Section | null>(null);

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(section: Section) {
    setEditing(section);
    setModalOpen(true);
  }

  async function handleSubmit(input: Parameters<typeof createSection>[0]) {
    if (editing) await updateSection(editing.id, input);
    else await createSection(input);
    setModalOpen(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إدارة الأقسام</h1>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          قسم جديد
        </Button>
      </div>

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : sections.length === 0 ? (
        <Card className="text-center py-16 text-white/50">لا توجد أقسام بعد. أنشئ أول قسم.</Card>
      ) : (
        <div className="flex flex-col gap-3">
          {sections.map((section, i) => (
            <Card key={section.id} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="flex flex-col">
                  <button
                    disabled={i === 0}
                    onClick={() => moveSection(section.id, 'up')}
                    className="text-white/40 hover:text-gold disabled:opacity-20"
                  >
                    <ArrowUp className="size-4" />
                  </button>
                  <button
                    disabled={i === sections.length - 1}
                    onClick={() => moveSection(section.id, 'down')}
                    className="text-white/40 hover:text-gold disabled:opacity-20"
                  >
                    <ArrowDown className="size-4" />
                  </button>
                </div>
                <span className="text-xl">{section.icon}</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold truncate">{section.title}</h3>
                    <Badge variant={section.is_published ? 'success' : 'default'}>
                      {section.is_published ? 'منشور' : 'مسودة'}
                    </Badge>
                  </div>
                  <p className="text-white/40 text-sm truncate">{section.description || section.slug}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="ghost" size="sm" onClick={() => openEdit(section)}>
                  <Pencil className="size-4" />
                </Button>
                <Button variant="danger" size="sm" onClick={() => setConfirmDelete(section)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل القسم' : 'قسم جديد'}>
        <SectionForm initial={editing} onSubmit={handleSubmit} onCancel={() => setModalOpen(false)} />
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="تأكيد الحذف">
        <p className="text-white/60 mb-6">
          سيتم حذف قسم "{confirmDelete?.title}" وجميع أسئلته نهائياً. هذا الإجراء لا يمكن التراجع عنه.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
            إلغاء
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (confirmDelete) await deleteSection(confirmDelete.id);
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
