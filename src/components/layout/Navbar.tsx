'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BookOpen, XCircle, BarChart3, Star, Settings, Search, Sparkles, Trophy, Award, MessageCircle, ShoppingBag, Palette } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useBrowserNotifications } from '@/hooks/useBrowserNotifications';
import { useUnreadChatCount } from '@/hooks/useUnreadChatCount';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { cn } from '@/lib/utils';

const links = [
  { href: '/dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { href: '/sections', label: 'الأقسام', icon: BookOpen },
  { href: '/mistakes', label: 'ملف الأخطاء', icon: XCircle },
  { href: '/statistics', label: 'الإحصائيات', icon: BarChart3 },
  { href: '/favorites', label: 'المفضلة', icon: Star },
  { href: '/settings', label: 'الإعدادات', icon: Settings }
];

export function Navbar() {
  const pathname = usePathname();
  const { profile, signOut } = useAuth();
  // Phase 5 Polish: fires native browser notifications for chat events
  // whenever the user has the desktop_notifications preference on and
  // has granted permission — active on every authenticated page, not
  // just /chat, since the navbar renders on all of them.
  useBrowserNotifications(profile?.id || null);
  const unreadChatCount = useUnreadChatCount(profile?.id || null);

  return (
    <header className="sticky top-0 z-40 glass border-b border-white/[0.06]">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 h-16">
        <Link href="/dashboard" className="font-bold text-gradient-gold">
          ألفا قدرات
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors',
                  active ? 'text-gold bg-gold/[0.08]' : 'text-white/60 hover:text-white'
                )}
              >
                <l.icon className="size-4" />
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/chat" aria-label="الدردشة" title="الدردشة" className="relative text-white/50 hover:text-gold">
            <MessageCircle className="size-4" />
            {unreadChatCount > 0 && (
              <span className="absolute -top-1.5 -left-1.5 size-3.5 rounded-full bg-gold text-black text-[9px] flex items-center justify-center font-bold">
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            )}
          </Link>
          <Link href="/search" aria-label="بحث" title="بحث" className="text-white/50 hover:text-gold">
            <Search className="size-4" />
          </Link>
          <Link href="/review" aria-label="مراجعة ذكية" title="مراجعة ذكية" className="text-white/50 hover:text-gold">
            <Sparkles className="size-4" />
          </Link>
          <Link href="/shop" aria-label="المتجر" title="المتجر" className="text-white/50 hover:text-gold">
            <ShoppingBag className="size-4" />
          </Link>
          <Link href="/appearance" aria-label="المظهر" title="المظهر" className="text-white/50 hover:text-gold">
            <Palette className="size-4" />
          </Link>
          <Link href="/leaderboards" aria-label="المتصدرون" title="المتصدرون" className="text-white/50 hover:text-gold">
            <Trophy className="size-4" />
          </Link>
          <Link href="/achievements" aria-label="الإنجازات" title="الإنجازات" className="text-white/50 hover:text-gold">
            <Award className="size-4" />
          </Link>
          <NotificationBell />
          {profile?.role === 'super_admin' && (
            <Link href="/admin" className="text-xs text-gold/70 hover:text-gold">
              لوحة التحكم
            </Link>
          )}
          <Link href="/profile" className="size-8 rounded-full bg-gold/10 flex items-center justify-center text-xs text-gold">
            {profile?.username?.[0]?.toUpperCase() || '?'}
          </Link>
          <button onClick={() => signOut()} className="text-xs text-white/40 hover:text-white/70">
            خروج
          </button>
        </div>
      </div>
    </header>
  );
}
