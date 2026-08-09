'use client';

import { useRef, useState } from 'react';
import { Download, Upload, Database } from 'lucide-react';
import { exportFullBackup } from '@/lib/exportBackup';
import { exportChatBackup } from '@/lib/exportChatBackup';
import { exportPlatformConfig, importPlatformConfig } from '@/lib/exportPlatformConfig';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function AdminBackupPage() {
  const [busy, setBusy] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<{ applied: string[]; skipped: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  }

  async function handleImport() {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setBusy('import');
    try {
      const result = await importPlatformConfig(file);
      setImportResult(result);
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">النسخ الاحتياطي والاستيراد</h1>

      <Card className="mb-4">
        <h3 className="font-semibold mb-2 flex items-center gap-2"><Database className="size-4 text-gold" /> نسخة احتياطية للمحتوى التعليمي</h3>
        <p className="text-white/40 text-sm mb-4">الأقسام، الأسئلة، الخيارات، الإعلانات، إعدادات الموقع.</p>
        <Button variant="outline" onClick={() => run('content', exportFullBackup)} loading={busy === 'content'}>
          <Download className="size-4" /> تصدير
        </Button>
      </Card>

      <Card className="mb-4">
        <h3 className="font-semibold mb-2 flex items-center gap-2"><Database className="size-4 text-gold" /> نسخة احتياطية للدردشة</h3>
        <p className="text-white/40 text-sm mb-4">القنوات، الرسائل، العضويات، الإنذارات، سجل الإشراف.</p>
        <Button variant="outline" onClick={() => run('chat', exportChatBackup)} loading={busy === 'chat'}>
          <Download className="size-4" /> تصدير
        </Button>
      </Card>

      <Card className="mb-6">
        <h3 className="font-semibold mb-2 flex items-center gap-2"><Database className="size-4 text-gold" /> إعدادات المنصة (Platform Config)</h3>
        <p className="text-white/40 text-sm mb-4">المتجر، إعدادات النظام، إعدادات الدردشة، السمات، التأثيرات، رسائل Alpha Bot، الإنجازات.</p>
        <Button variant="outline" onClick={() => run('config', exportPlatformConfig)} loading={busy === 'config'}>
          <Download className="size-4" /> تصدير
        </Button>
      </Card>

      <Card>
        <h3 className="font-semibold mb-2 flex items-center gap-2"><Upload className="size-4 text-gold" /> استيراد إعدادات المنصة</h3>
        <p className="text-white/40 text-sm mb-4">
          يتم استيراد إعدادات النظام وإعدادات الدردشة فقط (قيم رقمية بسيطة). قوائم المتجر والإنجازات
          لا تُستورد تلقائياً لتفادي تعارض المعرفات — يجب مراجعتها يدوياً.
        </p>
        <div className="flex items-center gap-3">
          <input ref={fileRef} type="file" accept="application/json" className="text-xs text-white/60" />
          <Button onClick={handleImport} loading={busy === 'import'}>
            <Upload className="size-4" /> استيراد
          </Button>
        </div>
        {importResult && (
          <p className="text-emerald-400 text-xs mt-3">
            تم تطبيق: {importResult.applied.join('، ') || 'لا شيء'}
          </p>
        )}
      </Card>
    </div>
  );
}
