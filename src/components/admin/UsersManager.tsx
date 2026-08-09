'use client';

import { useState } from 'react';
import { Ban, CheckCircle2, Trash2, Shield, Eye, RotateCcw, BadgeCheck, History, Gift } from 'lucide-react';
import { useAdminUsers } from '@/hooks/useAdminUsers';
import { useModeration } from '@/hooks/useModeration';
import { createClient } from '@/lib/supabase/client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useAdminShop } from '@/hooks/useAdminShop';
import type { Profile, AdminUserDetails } from '@/types/database';

const genderLabel: Record<string, string> = { male: 'ذكر', female: 'أنثى' };
const actionLabel: Record<string, string> = {
  warn: 'إنذار', mute: 'كتم', unmute: 'إلغاء كتم', ban: 'حظر', unban: 'إلغاء حظر',
  delete_message: 'حذف رسالة', remove_warning: 'إزالة إنذار'
};

export function UsersManager() {
  const { users, loading, loadingMore, hasMore, loadMore, setStatus, deleteUser } = useAdminUsers();
  const { history, loadHistory } = useModeration();
  const supabase = createClient();
  const [search, setSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Profile | null>(null);
  const [confirmReset, setConfirmReset] = useState<Profile | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detailsUser, setDetailsUser] = useState<Profile | null>(null);
  const [details, setDetails] = useState<AdminUserDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [historyUser, setHistoryUser] = useState<Profile | null>(null);
  const [grantUser, setGrantUser] = useState<Profile | null>(null);
  const { items: shopItems, grantToUser } = useAdminShop();
  const [granting, setGranting] = useState(false);

  const filtered = users.filter((u) => u.username.toLowerCase().includes(search.toLowerCase()));

  async function toggleBan(user: Profile) {
    setBusyId(user.id);
    try {
      await setStatus(user.id, user.status === 'active' ? 'banned' : 'active');
    } finally {
      setBusyId(null);
    }
  }

  // Private fields (email/phone/gender/verification/registration/last
  // login) are ONLY ever fetched via this admin-gated RPC — never a
  // direct table select — per the Phase 4 admin-privacy requirement.
  async function viewDetails(user: Profile) {
    setDetailsUser(user);
    setDetailsLoading(true);
    const { data } = await supabase.rpc('admin_get_user_details', { p_user_id: user.id });
    setDetails(data as AdminUserDetails);
    setDetailsLoading(false);
  }

  async function toggleVerification() {
    if (!detailsUser || !details) return;
    const next = !details.phone_verified;
    await supabase.from('profiles').update({ phone_verified: next }).eq('id', detailsUser.id);
    setDetails({ ...details, phone_verified: next });
  }

  async function resetStatistics(user: Profile) {
    setBusyId(user.id);
    try {
      await supabase
        .from('profiles')
        .update({
          total_correct: 0, total_wrong: 0, xp: 0, alpha_score: 0, level: 1,
          study_streak: 0, longest_streak: 0, alpha_coins: 0
        })
        .eq('id', user.id);
      await supabase.from('answers').delete().eq('user_id', user.id);
      await supabase.from('mistakes').delete().eq('user_id', user.id);
    } finally {
      setBusyId(null);
      setConfirmReset(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">إدارة المستخدمين</h1>
      <Input placeholder="بحث باسم المستخدم..." value={search} onChange={(e) => setSearch(e.target.value)} className="mb-6 max-w-sm" />

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((user) => (
            <Card key={user.id} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 rounded-full bg-gold/10 flex items-center justify-center text-xs text-gold shrink-0">
                  {user.username[0]?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">{user.username}</span>
                    {user.role === 'super_admin' && (
                      <Badge variant="gold">
                        <Shield className="size-3 inline ml-1" />
                        مدير
                      </Badge>
                    )}
                    <Badge variant={user.status === 'active' ? 'success' : 'danger'}>
                      {user.status === 'active' ? 'نشط' : 'محظور'}
                    </Badge>
                  </div>
                  <p className="text-white/40 text-xs">تتابع {user.study_streak} يوم · هدف يومي {user.daily_goal}</p>
                </div>
              </div>

              {user.role !== 'super_admin' && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => viewDetails(user)}>
                    <Eye className="size-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => { setHistoryUser(user); loadHistory(user.id); }}>
                    <History className="size-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setGrantUser(user)}>
                    <Gift className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busyId === user.id}
                    onClick={() => toggleBan(user)}
                  >
                    {user.status === 'active' ? <Ban className="size-4" /> : <CheckCircle2 className="size-4" />}
                    {user.status === 'active' ? 'حظر' : 'إلغاء الحظر'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmReset(user)}>
                    <RotateCcw className="size-4" />
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setConfirmDelete(user)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )}
            </Card>
          ))}
          {hasMore && !search && (
            <Button variant="ghost" onClick={loadMore} loading={loadingMore} className="self-center mt-2">
              تحميل المزيد
            </Button>
          )}
        </div>
      )}

      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="تأكيد حذف المستخدم">
        <p className="text-white/60 mb-6">
          سيتم حذف حساب "{confirmDelete?.username}" نهائياً مع كل بياناته (إجاباته، أخطاءه، مفضلاته). لا يمكن التراجع.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
            إلغاء
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (confirmDelete) await deleteUser(confirmDelete.id);
              setConfirmDelete(null);
            }}
          >
            حذف نهائياً
          </Button>
        </div>
      </Modal>

      <Modal
        open={!!confirmReset}
        onClose={() => setConfirmReset(null)}
        title="تأكيد إعادة تعيين الإحصائيات"
      >
        <p className="text-white/60 mb-6">
          سيتم تصفير جميع إحصائيات "{confirmReset?.username}" (XP، المستوى، Alpha Score، التتابع، سجل الإجابات
          والأخطاء). هذا الإجراء لا يمكن التراجع عنه.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirmReset(null)}>
            إلغاء
          </Button>
          <Button variant="danger" onClick={() => confirmReset && resetStatistics(confirmReset)}>
            إعادة التعيين
          </Button>
        </div>
      </Modal>

      <Modal
        open={!!detailsUser}
        onClose={() => {
          setDetailsUser(null);
          setDetails(null);
        }}
        title={`بيانات ${detailsUser?.username || ''} (سري — للمدير فقط)`}
      >
        {detailsLoading || !details ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : (
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between border-b border-white/[0.06] pb-2">
              <span className="text-white/40">البريد الإلكتروني</span>
              <span dir="ltr">{details.email}</span>
            </div>
            <div className="flex justify-between border-b border-white/[0.06] pb-2">
              <span className="text-white/40">رقم الجوال</span>
              <span dir="ltr">{details.phone || '—'}</span>
            </div>
            <div className="flex justify-between items-center border-b border-white/[0.06] pb-2">
              <span className="text-white/40">حالة التحقق</span>
              <div className="flex items-center gap-2">
                <Badge variant={details.phone_verified ? 'success' : 'danger'}>
                  {details.phone_verified ? 'موثّق' : 'غير موثّق'}
                </Badge>
                <button onClick={toggleVerification} className="text-gold/70 hover:text-gold" title="تبديل حالة التحقق">
                  <BadgeCheck className="size-4" />
                </button>
              </div>
            </div>
            <div className="flex justify-between border-b border-white/[0.06] pb-2">
              <span className="text-white/40">الجنس</span>
              <span>{details.gender ? genderLabel[details.gender] : '—'}</span>
            </div>
            <div className="flex justify-between border-b border-white/[0.06] pb-2">
              <span className="text-white/40">تاريخ التسجيل</span>
              <span>{new Date(details.created_at).toLocaleDateString('ar-SA')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">آخر تسجيل دخول</span>
              <span>{details.last_login ? new Date(details.last_login).toLocaleString('ar-SA') : '—'}</span>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!historyUser}
        onClose={() => setHistoryUser(null)}
        title={`سجل الإشراف — ${historyUser?.username || ''}`}
        wide
      >
        {!history ? (
          <p className="text-white/40">جارِ التحميل...</p>
        ) : (
          <div className="flex flex-col gap-4 max-h-96 overflow-y-auto">
            <div>
              <h4 className="text-xs text-white/40 mb-2">الإجراءات</h4>
              {history.actions.length === 0 ? (
                <p className="text-white/30 text-sm">لا يوجد سجل</p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {history.actions.map((a: any) => (
                    <div key={a.id} className="text-xs flex justify-between glass rounded-lg px-3 py-2">
                      <span className="text-white/70">{actionLabel[a.action_type] || a.action_type}{a.reason ? ` — ${a.reason}` : ''}</span>
                      <span className="text-white/30">{new Date(a.created_at).toLocaleDateString('ar-SA')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <h4 className="text-xs text-white/40 mb-2">الإنذارات</h4>
              {history.warnings.length === 0 ? (
                <p className="text-white/30 text-sm">لا توجد إنذارات</p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {history.warnings.map((w: any) => (
                    <div key={w.id} className="text-xs flex justify-between glass rounded-lg px-3 py-2">
                      <span className={w.removed ? 'text-white/30 line-through' : 'text-white/70'}>{w.reason}</span>
                      <span className="text-white/30">{new Date(w.created_at).toLocaleDateString('ar-SA')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!grantUser} onClose={() => setGrantUser(null)} title={`منح عنصر من المتجر — ${grantUser?.username || ''}`} wide>
        <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
          {shopItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between glass rounded-lg px-3 py-2">
              <div className="flex items-center gap-2 text-sm text-white/70">
                <span>{item.preview && item.preview.length <= 4 ? item.preview : '🎁'}</span>
                {item.label}
                <Badge>{item.type}</Badge>
              </div>
              <Button
                size="sm"
                variant="outline"
                loading={granting}
                onClick={async () => {
                  if (!grantUser) return;
                  setGranting(true);
                  try {
                    await grantToUser(grantUser.id, item.id);
                  } finally {
                    setGranting(false);
                  }
                }}
              >
                منح
              </Button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
