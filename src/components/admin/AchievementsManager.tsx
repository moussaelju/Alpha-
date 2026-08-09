'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useAdminAchievements, type AdminAchievement } from '@/hooks/useAdminAchievements';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { AchievementCategory } from '@/types/database';

const CATEGORIES: AchievementCategory[] = [
  'practice', 'streak', 'xp', 'coins', 'level', 'prestige', 'accuracy', 'collections', 'hidden', 'secret'
];

const REQUIREMENT_TYPES = [
  { value: 'questions_solved', label: 'أسئلة محلولة' },
  { value: 'correct_answers', label: 'إجابات صحيحة' },
  { value: 'streak_days', label: 'أيام تتابع' },
  { value: 'xp', label: 'نقاط خبرة' },
  { value: 'coins', label: 'عملات' },
  { value: 'level', label: 'مستوى' },
  { value: 'prestige', label: 'أبراستيج' },
  { value: 'alpha_score', label: 'Alpha Score' }
];

const emptyForm = {
  code: '', title: '', description: '', icon: '🏆', category: 'practice' as AchievementCategory,
  is_hidden: false, requirement: { type: 'questions_solved', value: 100 }, xp_reward: 50, coin_reward: 10
};

export function AchievementsManager() {
  const { achievements, loading, create, update, remove } = useAdminAchievements();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminAchievement | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<AdminAchievement | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(a: AdminAchievement) {
    setEditing(a);
    setForm({
      code: a.code, title: a.title, description: a.description || '', icon: a.icon || '🏆',
      category: a.category, is_hidden: a.is_hidden,
      requirement: a.requirement || { type: 'questions_solved', value: 100 },
      xp_reward: a.xp_reward, coin_reward: a.coin_reward
    });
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
        <h1 className="text-2xl font-bold">إدارة الإنجازات</h1>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          إنجاز جديد
        </Button>
      </div>

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : (
        <div className="flex flex-col gap-3">
          {achievements.map((a) => (
            <Card key={a.id} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-2xl">{a.icon}</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold truncate">{a.title}</h3>
                    <Badge variant="gold">{a.category}</Badge>
                    {a.is_hidden && <Badge>مخفي</Badge>}
                  </div>
                  <p className="text-white/40 text-xs truncate">
                    {a.requirement?.type} ≥ {a.requirement?.value} · مكافأة: {a.xp_reward} XP، {a.coin_reward} عملة
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="ghost" size="sm" onClick={() => openEdit(a)}>
                  <Pencil className="size-4" />
                </Button>
                <Button variant="danger" size="sm" onClick={() => setConfirmDelete(a)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل الإنجاز' : 'إنجاز جديد'} wide>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="الرمز (فريد)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} dir="ltr" />
            <Input label="الأيقونة (إيموجي)" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
          </div>
          <Input label="العنوان" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Textarea label="الوصف" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

          <div className="grid grid-cols-2 gap-4">
            <Select label="الفئة" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as AchievementCategory })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
            <Select
              label="نوع الشرط"
              value={form.requirement.type}
              onChange={(e) => setForm({ ...form, requirement: { ...form.requirement, type: e.target.value } })}
            >
              {REQUIREMENT_TYPES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </Select>
          </div>

          <Input
            label="القيمة المطلوبة"
            type="number"
            value={form.requirement.value}
            onChange={(e) => setForm({ ...form, requirement: { ...form.requirement, value: Number(e.target.value) } })}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input label="مكافأة XP" type="number" value={form.xp_reward} onChange={(e) => setForm({ ...form, xp_reward: Number(e.target.value) })} />
            <Input label="مكافأة عملات" type="number" value={form.coin_reward} onChange={(e) => setForm({ ...form, coin_reward: Number(e.target.value) })} />
          </div>

          <Switch checked={form.is_hidden} onChange={(v) => setForm({ ...form, is_hidden: v })} label="إنجاز مخفي (لا يظهر إلا بعد تحقيقه)" />

          <div className="flex justify-end gap-3 mt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>إلغاء</Button>
            <Button type="submit" loading={saving}>{editing ? 'حفظ' : 'إنشاء'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="تأكيد الحذف">
        <p className="text-white/60 mb-6">سيتم حذف إنجاز "{confirmDelete?.title}" نهائياً.</p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmDelete(null)}>إلغاء</Button>
          <Button variant="danger" onClick={async () => { if (confirmDelete) await remove(confirmDelete.id); setConfirmDelete(null); }}>
            حذف
          </Button>
        </div>
      </Modal>
    </div>
  );
}
