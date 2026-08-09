'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useAnnouncements } from '@/hooks/useAnnouncements';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Switch } from '@/components/ui/Switch';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { announcementSchema } from '@/lib/validation/announcement';
import type { Announcement } from '@/types/database';

export function AnnouncementsManager() {
  const { announcements, loading, create, update, remove } = useAnnouncements(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Announcement | null>(null);

  function openCreate() {
    setEditing(null);
    setTitle('');
    setBody('');
    setIsActive(true);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(a: Announcement) {
    setEditing(a);
    setTitle(a.title);
    setBody(a.body);
    setIsActive(a.is_active);
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const result = announcementSchema.safeParse({ title, body, is_active: isActive });
    if (!result.success) {
      setError(result.error.errors[0]?.message || 'بيانات غير صالحة');
      return;
    }
    setSaving(true);
    try {
      if (editing) await update(editing.id, result.data);
      else await create(result.data);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">الإعلانات</h1>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          إعلان جديد
        </Button>
      </div>

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : announcements.length === 0 ? (
        <Card className="text-center py-16 text-white/50">لا توجد إعلانات بعد.</Card>
      ) : (
        <div className="flex flex-col gap-3">
          {announcements.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{a.title}</h3>
                    <Badge variant={a.is_active ? 'success' : 'default'}>{a.is_active ? 'مفعّل' : 'متوقف'}</Badge>
                  </div>
                  <p className="text-white/50 text-sm">{a.body}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(a)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setConfirmDelete(a)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل الإعلان' : 'إعلان جديد'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input label="العنوان" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea label="المحتوى" value={body} onChange={(e) => setBody(e.target.value)} />
          <Switch checked={isActive} onChange={setIsActive} label="مفعّل (ظاهر للطلاب)" />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <div className="flex justify-end gap-3 mt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'حفظ' : 'نشر'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="تأكيد الحذف">
        <p className="text-white/60 mb-6">سيتم حذف الإعلان "{confirmDelete?.title}" نهائياً.</p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
            إلغاء
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (confirmDelete) await remove(confirmDelete.id);
              setConfirmDelete(null);
            }}
          >
            حذف
          </Button>
        </div>
      </Modal>
    </div>
  );
}
