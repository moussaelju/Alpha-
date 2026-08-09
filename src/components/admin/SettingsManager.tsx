'use client';

import { useEffect, useState } from 'react';
import { Download, AlertTriangle } from 'lucide-react';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Switch } from '@/components/ui/Switch';
import { exportFullBackup } from '@/lib/exportBackup';

export function SettingsManager() {
  const { settings, loading, update } = useSiteSettings();
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (settings) setMessage(settings.maintenance_message || '');
  }, [settings]);

  async function toggleMaintenance(enabled: boolean) {
    setSaving(true);
    try {
      await update({ maintenance_mode: enabled });
    } finally {
      setSaving(false);
    }
  }

  async function saveMessage() {
    setSaving(true);
    try {
      await update({ maintenance_message: message });
    } finally {
      setSaving(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      await exportFullBackup();
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">إعدادات الموقع</h1>

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : (
        <>
          <Card className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold flex items-center gap-2">
                  <AlertTriangle className="size-4 text-gold" />
                  وضع الصيانة
                </h3>
                <p className="text-white/40 text-sm mt-1">عند التفعيل، لن يتمكن الطلاب من استخدام المنصة.</p>
              </div>
              <Switch checked={!!settings?.maintenance_mode} onChange={toggleMaintenance} disabled={saving} />
            </div>

            <Textarea
              label="رسالة الصيانة (تظهر للطلاب)"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="المنصة تحت الصيانة حالياً، نعود قريباً..."
            />
            <div className="flex justify-end mt-3">
              <Button size="sm" onClick={saveMessage} loading={saving}>
                حفظ الرسالة
              </Button>
            </div>
          </Card>

          <Card>
            <h3 className="font-semibold mb-2">نسخة احتياطية كاملة</h3>
            <p className="text-white/40 text-sm mb-4">
              تصدير جميع الأقسام والأسئلة والخيارات والإعلانات كملف JSON واحد.
            </p>
            <Button variant="outline" onClick={handleExport} loading={exporting}>
              <Download className="size-4" />
              تصدير نسخة احتياطية
            </Button>
          </Card>
        </>
      )}
    </div>
  );
}
