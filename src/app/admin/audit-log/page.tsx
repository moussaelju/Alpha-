'use client';

import { useState } from 'react';
import { useAuditLog } from '@/hooks/useAuditLog';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';

const actionColor: Record<string, 'success' | 'danger' | 'gold' | 'default'> = {
  create: 'success', update: 'gold', delete: 'danger', archive: 'default',
  restore: 'success', duplicate: 'gold', bulk_update: 'gold'
};

export default function AdminAuditLogPage() {
  const [entityType, setEntityType] = useState('');
  const { entries, loading } = useAuditLog(entityType || undefined);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">سجل نشاط الإدارة</h1>
      <Input placeholder="تصفية حسب النوع (مثال: cosmetic_items)" value={entityType} onChange={(e) => setEntityType(e.target.value)} className="mb-6 max-w-sm" dir="ltr" />

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : entries.length === 0 ? (
        <Card className="text-center py-16 text-white/50">لا يوجد نشاط مسجّل بعد.</Card>
      ) : (
        <div className="flex flex-col gap-2">
          {entries.map((e) => (
            <Card key={e.id} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <Badge variant={actionColor[e.action] || 'default'}>{e.action}</Badge>
                <span className="text-white/60">{e.entity_type}</span>
                {e.ip_address && <span className="text-white/20" dir="ltr">{e.ip_address}</span>}
              </div>
              <span className="text-white/30 text-xs">{new Date(e.created_at).toLocaleString('ar-SA')}</span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
