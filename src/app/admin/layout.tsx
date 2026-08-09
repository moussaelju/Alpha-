import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { LayoutGrid, FileQuestion, Users, Megaphone, Settings, Award, Sliders, MessageCircle, ShoppingBag, Bot, Image as ImageIcon, ScrollText, DatabaseBackup } from 'lucide-react';

// The real gate is src/middleware.ts, which runs before this layout and
// rewrites unauthorized requests to /404 at the edge. This is a defense
// -in-depth check for server-rendered admin pages, resolved the same
// way: by reading `role` from `profiles`, never from client-supplied data.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('role, status').eq('id', user.id).single();

  if (!profile || profile.role !== 'super_admin' || profile.status === 'banned') {
    notFound();
  }

  const links = [
    { href: '/admin', label: 'نظرة عامة', icon: LayoutGrid },
    { href: '/admin/sections', label: 'الأقسام', icon: LayoutGrid },
    { href: '/admin/questions', label: 'الأسئلة', icon: FileQuestion },
    { href: '/admin/users', label: 'المستخدمون', icon: Users },
    { href: '/admin/achievements', label: 'الإنجازات', icon: Award },
    { href: '/admin/game-settings', label: 'إعدادات النظام', icon: Sliders },
    { href: '/admin/shop', label: 'المتجر', icon: ShoppingBag },
    { href: '/admin/media', label: 'مكتبة الوسائط', icon: ImageIcon },
    { href: '/admin/bot-messages', label: 'Alpha Bot', icon: Bot },
    { href: '/admin/chat', label: 'إدارة الدردشة', icon: MessageCircle },
    { href: '/admin/announcements', label: 'الإعلانات', icon: Megaphone },
    { href: '/admin/audit-log', label: 'سجل النشاط', icon: ScrollText },
    { href: '/admin/backup', label: 'النسخ الاحتياطي', icon: DatabaseBackup },
    { href: '/admin/settings', label: 'إعدادات الموقع', icon: Settings }
  ];

  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 border-l border-white/[0.06] p-4 hidden md:block">
        <div className="text-gradient-gold font-bold mb-8 px-2">لوحة تحكم ألفا</div>
        <nav className="flex flex-col gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-white/60 hover:text-gold hover:bg-gold/[0.06] transition-colors"
            >
              <l.icon className="size-4" />
              {l.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
