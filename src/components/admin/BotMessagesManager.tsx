'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useAdminBotMessages } from '@/hooks/useAdminBotMessages';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { BotMessage } from '@/types/database';

const emptyForm = { kind: 'correct' as 'correct' | 'wrong', category: 'general', message: '', is_active: true };

export function BotMessagesManager() {
  const { messages, loading, create, update, remove } = useAdminBotMessages();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BotMessage | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<BotMessage | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(m: BotMessage) {
    setEditing(m);
    setForm({ kind: m.kind, category: m.category, message: m.message, is_active: m.is_active });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) await update(editing.id, form);
      else await create(form);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">رسائل Alpha Bot</h1>
          <p className="text-white/40 text-sm mt-1">رسائل تحفيزية فقط — لا يشرح البوت الحلول أبداً</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" /> رسالة جديدة
        </Button>
      </div>

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : (
        <div className="flex flex-col gap-3">
          {messages.map((m) => (
            <Card key={m.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={m.kind === 'correct' ? 'success' : 'danger'}>{m.kind === 'correct' ? 'صحيحة' : 'خاطئة'}</Badge>
                  <Badge>{m.category}</Badge>
                  <Badge variant={m.is_active ? 'success' : 'default'}>{m.is_active ? 'مفعّل' : 'معطّل'}</Badge>
                </div>
                <p className="text-white/70 text-sm">{m.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="ghost" size="sm" onClick={() => openEdit(m)}><Pencil className="size-4" /></Button>
                <Button variant="danger" size="sm" onClick={() => setConfirmDelete(m)}><Trash2 className="size-4" /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل الرسالة' : 'رسالة جديدة'}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Select label="النوع" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as any })}>
            <option value="correct">إجابة صحيحة</option>
            <option value="wrong">إجابة خاطئة</option>
          </Select>
          <Input label="الفئة" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <Textarea label="نص الرسالة" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          <Switch checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="مفعّل" />
          <div className="flex justify-end gap-3 mt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>إلغاء</Button>
            <Button type="submit" loading={saving}>{editing ? 'حفظ' : 'إنشاء'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="تأكيد الحذف">
        <p className="text-white/60 mb-6">سيتم حذف هذه الرسالة نهائياً.</p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmDelete(null)}>إلغاء</Button>
          <Button variant="danger" onClick={async () => { if (confirmDelete) await remove(confirmDelete.id); setConfirmDelete(null); }}>حذف</Button>
        </div>
      </Modal>
    </div>
  );
}
