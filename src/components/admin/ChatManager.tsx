'use client';

import { useState } from 'react';
import { Plus, Trash2, Download } from 'lucide-react';
import { useAdminChatSettings, useAdminGroups } from '@/hooks/useAdminChat';
import { useUserSearch } from '@/hooks/useLeaderboard';
import { exportChatBackup } from '@/lib/exportChatBackup';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';

export function ChatManager() {
  const { settings, loading: settingsLoading, update: updateSettings } = useAdminChatSettings();
  const { groups, loading: groupsLoading, createGroup, deleteGroup } = useAdminGroups();
  const { results, search } = useUserSearch();

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupPublic, setGroupPublic] = useState(true);
  const [ownerQuery, setOwnerQuery] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  async function saveSettings(patch: Record<string, unknown>) {
    setSaving(true);
    try {
      await updateSettings(patch);
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateGroup() {
    if (!groupName || !ownerId) return;
    await createGroup(groupName, groupPublic, ownerId);
    setGroupModalOpen(false);
    setGroupName('');
    setOwnerId('');
    setOwnerQuery('');
  }

  async function handleExport() {
    setExporting(true);
    try {
      await exportChatBackup();
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إدارة الدردشة</h1>
        <Button variant="outline" size="sm" onClick={handleExport} loading={exporting}>
          <Download className="size-4" /> تصدير نسخة احتياطية للدردشة
        </Button>
      </div>

      {!settingsLoading && settings && (
        <Card className="mb-6">
          <h3 className="font-semibold mb-4">إعدادات عامة</h3>
          <div className="flex flex-col gap-4 mb-4">
            <Switch checked={settings.global_chat_enabled} onChange={(v) => saveSettings({ global_chat_enabled: v })} label="تفعيل الدردشة العامة" />
            <Switch checked={settings.private_chat_enabled} onChange={(v) => saveSettings({ private_chat_enabled: v })} label="تفعيل الدردشة الخاصة" />
            <Switch checked={settings.groups_enabled} onChange={(v) => saveSettings({ groups_enabled: v })} label="تفعيل المجموعات" />
            <Switch checked={settings.admins_can_pin} onChange={(v) => saveSettings({ admins_can_pin: v })} label="السماح لمشرفي القنوات بالتثبيت في الدردشة العامة" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <Input
              label="الحد الأقصى لطول الرسالة"
              type="number"
              defaultValue={settings.max_message_length}
              onBlur={(e) => saveSettings({ max_message_length: Number(e.target.value) })}
            />
            <Input
              label="الحد الأقصى لحجم الرفع (MB)"
              type="number"
              defaultValue={settings.max_upload_mb}
              onBlur={(e) => saveSettings({ max_upload_mb: Number(e.target.value) })}
            />
          </div>
          <Textarea
            label="إعلان مثبت أعلى الدردشة العامة (اختياري)"
            defaultValue={settings.pinned_announcement || ''}
            onBlur={(e) => saveSettings({ pinned_announcement: e.target.value || null })}
          />
          {saving && <p className="text-emerald-400 text-xs mt-2">تم الحفظ ✓</p>}
        </Card>
      )}

      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">المجموعات</h3>
        <Button size="sm" onClick={() => setGroupModalOpen(true)}>
          <Plus className="size-4" /> مجموعة جديدة
        </Button>
      </div>

      {groupsLoading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : groups.length === 0 ? (
        <Card className="text-center py-10 text-white/50">لا توجد مجموعات بعد.</Card>
      ) : (
        <div className="flex flex-col gap-3">
          {groups.map((g) => (
            <Card key={g.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-white text-sm font-medium">{g.name}</span>
                <Badge variant={g.is_public ? 'success' : 'default'}>{g.is_public ? 'عامة' : 'خاصة'}</Badge>
              </div>
              <Button variant="danger" size="sm" onClick={() => setConfirmDelete(g.id)}>
                <Trash2 className="size-4" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={groupModalOpen} onClose={() => setGroupModalOpen(false)} title="مجموعة جديدة">
        <div className="flex flex-col gap-4">
          <Input label="اسم المجموعة" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
          <Switch checked={groupPublic} onChange={setGroupPublic} label="مجموعة عامة" />
          <div>
            <Input
              label="البحث عن المالك (اسم المستخدم)"
              value={ownerQuery}
              onChange={(e) => {
                setOwnerQuery(e.target.value);
                search(e.target.value);
              }}
            />
            {results.length > 0 && (
              <div className="flex flex-col gap-1 mt-2 max-h-32 overflow-y-auto">
                {results.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => {
                      setOwnerId(u.id);
                      setOwnerQuery(u.username);
                    }}
                    className={`text-right text-xs px-2 py-1.5 rounded-lg ${ownerId === u.id ? 'bg-gold/10 text-gold' : 'text-white/60 hover:bg-white/5'}`}
                  >
                    {u.username}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setGroupModalOpen(false)}>إلغاء</Button>
            <Button onClick={handleCreateGroup} disabled={!groupName || !ownerId}>إنشاء</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="تأكيد حذف المجموعة">
        <p className="text-white/60 mb-6">سيتم حذف المجموعة وجميع رسائلها نهائياً.</p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmDelete(null)}>إلغاء</Button>
          <Button variant="danger" onClick={async () => { if (confirmDelete) await deleteGroup(confirmDelete); setConfirmDelete(null); }}>حذف</Button>
        </div>
      </Modal>
    </div>
  );
}
