'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useChatPreferences } from '@/hooks/useChatPreferences';
import { useBrowserNotifications } from '@/hooks/useBrowserNotifications';
import { useAuth } from '@/hooks/useAuth';
import { Navbar } from '@/components/layout/Navbar';
import { Card } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Switch';
import { Select } from '@/components/ui/Select';

export default function ChatSettingsPage() {
  const { prefs, loading, update } = useChatPreferences();
  const { profile } = useAuth();
  const { requestPermission } = useBrowserNotifications(profile?.id || null);

  async function handleDesktopToggle(enabled: boolean) {
    if (enabled) {
      const granted = await requestPermission();
      if (!granted) {
        // Permission denied/blocked at the browser level — still save
        // the preference (it'll simply have no effect until the user
        // changes their browser setting), consistent with not
        // silently overriding an explicit user choice.
        await update({ desktop_notifications: true });
        return;
      }
    }
    await update({ desktop_notifications: enabled });
  }

  if (loading || !prefs) {
    return (
      <>
        <Navbar />
        <main className="max-w-lg mx-auto px-4 py-10 text-white/40">جارِ التحميل...</main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-lg mx-auto px-4 py-10">
        <Link href="/chat" className="text-white/40 hover:text-gold text-sm flex items-center gap-1 mb-6">
          <ArrowRight className="size-4" /> العودة للدردشة
        </Link>
        <h1 className="text-2xl font-bold mb-6">إعدادات الدردشة</h1>

        <Card className="flex flex-col gap-4">
          <Switch checked={prefs.notification_sounds} onChange={(v) => update({ notification_sounds: v })} label="أصوات الإشعارات" />
          <Switch checked={prefs.desktop_notifications} onChange={handleDesktopToggle} label="إشعارات سطح المكتب" />
          <Switch checked={prefs.show_online_status} onChange={(v) => update({ show_online_status: v })} label="إظهار حالة الاتصال" />
          <Switch checked={prefs.show_typing_indicator} onChange={(v) => update({ show_typing_indicator: v })} label="إظهار مؤشر الكتابة" />
          <Switch checked={prefs.auto_download_images} onChange={(v) => update({ auto_download_images: v })} label="تحميل الصور تلقائياً" />
          <Select label="حجم الخط" value={prefs.font_size} onChange={(e) => update({ font_size: e.target.value as any })}>
            <option value="small">صغير</option>
            <option value="medium">متوسط</option>
            <option value="large">كبير</option>
          </Select>
        </Card>
      </main>
    </>
  );
}
