import { createClient } from '@/lib/supabase/server';
import { Wrench } from 'lucide-react';

export default async function MaintenancePage() {
  const supabase = createClient();
  const { data: settings } = await supabase.from('site_settings').select('maintenance_message').eq('id', true).single();

  return (
    <main className="min-h-screen flex items-center justify-center px-4 text-center">
      <div className="max-w-md">
        <div className="size-14 rounded-2xl glass-gold flex items-center justify-center mx-auto mb-6">
          <Wrench className="size-6 text-gold" />
        </div>
        <h1 className="text-2xl font-bold mb-3">المنصة تحت الصيانة</h1>
        <p className="text-white/50">
          {settings?.maintenance_message || 'نعمل حالياً على تحسين المنصة. نعتذر عن الإزعاج وسنعود قريباً.'}
        </p>
      </div>
    </main>
  );
}
