'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, Power, Copy, Archive, ArchiveRestore, History, CheckSquare } from 'lucide-react';
import { useAdminShop } from '@/hooks/useAdminShop';
import { useVersionHistory } from '@/hooks/useAuditLog';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { QuickEditMenu } from '@/components/admin/QuickEditMenu';
import type { ShopItem } from '@/types/database';

const TYPES = ['character', 'frame', 'background', 'title', 'effect', 'chat_theme', 'emoji_pack', 'name_effect'];
const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'special'];

const emptyForm = {
  type: 'frame', key: '', label: '', preview: '', min_level: 1, rarity: 'common', price_coins: 100,
  is_active: true, is_limited: false, is_seasonal: false, sale_price_coins: null as number | null
};

export function ShopManager() {
  const { items, loading, create, update, remove, duplicate, archive, bulkUpdate } = useAdminShop();
  const [typeFilter, setTypeFilter] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShopItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ShopItem | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [historyItem, setHistoryItem] = useState<ShopItem | null>(null);
  const { versions, restore } = useVersionHistory('cosmetic_items', historyItem?.id || null);

  const filtered = items.filter((i) => {
    if (typeFilter && i.type !== typeFilter) return false;
    const isArchived = !!(i as any).archived_at;
    return showArchived ? isArchived : !isArchived;
  });

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(item: ShopItem) {
    setEditing(item);
    setForm({
      type: item.type, key: item.key, label: item.label, preview: item.preview || '',
      min_level: item.min_level, rarity: item.rarity, price_coins: item.price_coins,
      is_active: item.is_active, is_limited: item.is_limited, is_seasonal: item.is_seasonal,
      sale_price_coins: item.sale_price_coins
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) await update(editing.id, form as any);
      else await create(form as any);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  function toggleSelect(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-2xl font-bold">إدارة المتجر</h1>
        <Button onClick={openCreate}>
          <Plus className="size-4" /> عنصر جديد
        </Button>
      </div>

      <p className="text-white/30 text-xs mb-4">
        اضغط بزر الفأرة الأيمن (أو اضغط مطولاً على الجوال) على أي عنصر لفتح قائمة التعديل السريع.
      </p>

      <div className="flex flex-wrap items-center gap-3 mb-6">
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-56">
          <option value="">كل الفئات</option>
          {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
        <button
          onClick={() => setShowArchived((s) => !s)}
          className={`text-xs px-3 py-1.5 rounded-full ${showArchived ? 'bg-gold/10 text-gold' : 'text-white/40'}`}
        >
          {showArchived ? 'عرض المؤرشف' : 'عرض النشط'}
        </button>
      </div>

      {selected.size > 0 && (
        <Card className="mb-4 flex items-center justify-between flex-wrap gap-3">
          <span className="text-sm text-white/60 flex items-center gap-2">
            <CheckSquare className="size-4 text-gold" /> {selected.size} محدد
          </span>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => bulkUpdate(Array.from(selected), { is_active: true })}>تفعيل</Button>
            <Button size="sm" variant="ghost" onClick={() => bulkUpdate(Array.from(selected), { is_active: false })}>تعطيل</Button>
            <Button size="sm" variant="ghost" onClick={() => bulkUpdate(Array.from(selected), { archived: true })}>أرشفة</Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>إلغاء التحديد</Button>
          </div>
        </Card>
      )}

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : filtered.length === 0 ? (
        <Card className="text-center py-16 text-white/50">لا توجد عناصر.</Card>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((item) => (
            <QuickEditMenu
              key={item.id}
              actions={[
                { label: 'تعديل', icon: <Pencil className="size-3.5" />, onClick: () => openEdit(item) },
                { label: 'مضاعفة', icon: <Copy className="size-3.5" />, onClick: () => duplicate(item.id) },
                { label: item.is_active ? 'تعطيل' : 'تفعيل', icon: <Power className="size-3.5" />, onClick: () => update(item.id, { is_active: !item.is_active }) },
                (item as any).archived_at
                  ? { label: 'استعادة', icon: <ArchiveRestore className="size-3.5" />, onClick: () => archive(item.id, false) }
                  : { label: 'أرشفة', icon: <Archive className="size-3.5" />, onClick: () => archive(item.id, true) },
                { label: 'سجل الإصدارات', icon: <History className="size-3.5" />, onClick: () => setHistoryItem(item) },
                { label: 'حذف', icon: <Trash2 className="size-3.5" />, onClick: () => setConfirmDelete(item), danger: true }
              ]}
            >
              <Card className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggleSelect(item.id)} className="size-4 accent-gold shrink-0" />
                  <span className="text-2xl shrink-0">{item.preview && item.preview.length <= 4 ? item.preview : '🎁'}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium text-sm truncate">{item.label}</h3>
                      <Badge variant="gold">{item.type}</Badge>
                      <Badge>{item.rarity}</Badge>
                      <Badge variant={item.is_active ? 'success' : 'default'}>{item.is_active ? 'مفعّل' : 'معطّل'}</Badge>
                    </div>
                    <p className="text-white/30 text-xs">
                      {item.price_coins} عملة · مستوى {item.min_level}
                      {item.sale_price_coins ? ` · تخفيض إلى ${item.sale_price_coins}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => update(item.id, { is_active: !item.is_active })}>
                    <Power className="size-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setConfirmDelete(item)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </Card>
            </QuickEditMenu>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'تعديل العنصر' : 'عنصر جديد'} wide>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Select label="الفئة" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Select label="الندرة" value={form.rarity} onChange={(e) => setForm({ ...form, rarity: e.target.value })}>
              {RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="المعرف (key)" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} dir="ltr" />
            <Input label="الاسم المعروض" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          </div>
          <Input label="معاينة (إيموجي)" value={form.preview} onChange={(e) => setForm({ ...form, preview: e.target.value })} />
          <div className="grid grid-cols-3 gap-4">
            <Input label="السعر (عملات)" type="number" value={form.price_coins} onChange={(e) => setForm({ ...form, price_coins: Number(e.target.value) })} />
            <Input label="سعر التخفيض (اختياري)" type="number" value={form.sale_price_coins ?? ''} onChange={(e) => setForm({ ...form, sale_price_coins: e.target.value ? Number(e.target.value) : null })} />
            <Input label="الحد الأدنى للمستوى" type="number" value={form.min_level} onChange={(e) => setForm({ ...form, min_level: Number(e.target.value) })} />
          </div>
          <div className="flex gap-6">
            <Switch checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="مفعّل" />
            <Switch checked={form.is_limited} onChange={(v) => setForm({ ...form, is_limited: v })} label="إصدار محدود" />
            <Switch checked={form.is_seasonal} onChange={(v) => setForm({ ...form, is_seasonal: v })} label="موسمي" />
          </div>
          <div className="flex justify-end gap-3 mt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>إلغاء</Button>
            <Button type="submit" loading={saving}>{editing ? 'حفظ' : 'إنشاء'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="تأكيد الحذف">
        <p className="text-white/60 mb-6">سيتم حذف عنصر "{confirmDelete?.label}" نهائياً من المتجر.</p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmDelete(null)}>إلغاء</Button>
          <Button variant="danger" onClick={async () => { if (confirmDelete) await remove(confirmDelete.id); setConfirmDelete(null); }}>حذف</Button>
        </div>
      </Modal>

      <Modal open={!!historyItem} onClose={() => setHistoryItem(null)} title={`سجل الإصدارات — ${historyItem?.label || ''}`}>
        {versions.length === 0 ? (
          <p className="text-white/40 text-sm">لا يوجد سجل تعديلات بعد.</p>
        ) : (
          <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
            {versions.map((v) => (
              <div key={v.id} className="glass rounded-lg px-3 py-2 flex items-center justify-between">
                <div className="text-xs text-white/60">
                  <div>{(v.snapshot as any).label}</div>
                  <div className="text-white/30">{new Date(v.created_at).toLocaleString('ar-SA')}</div>
                </div>
                <Button size="sm" variant="outline" onClick={() => restore(v.id)}>استرجاع</Button>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
