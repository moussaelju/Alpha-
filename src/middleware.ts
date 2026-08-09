import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

// Every request to /admin/** is checked here, server-side, before any
// admin page or layout even renders. This is the real gate — the
// client-side check in the admin layout is a secondary UX convenience,
// never the source of truth.
export async function middleware(request: NextRequest) {
  const { response, user, supabase } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const protectedPaths = ['/dashboard', '/sections', '/questions', '/mistakes', '/favorites', '/statistics', '/profile', '/settings', '/admin', '/review', '/search', '/leaderboards', '/achievements', '/chat', '/shop', '/appearance'];
  const isProtected = protectedPaths.some((p) => pathname.startsWith(p));

  if (isProtected && !user) {
    const redirectUrl = new URL('/login', request.url);
    redirectUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (pathname.startsWith('/admin')) {
    if (!user) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .single();

    // Deny access outright — no error page hinting an admin area exists,
    // just a plain 404 so the route surface isn't discoverable.
    if (!profile || profile.role !== 'super_admin' || profile.status === 'banned') {
      return NextResponse.rewrite(new URL('/404', request.url));
    }
  }

  // Maintenance mode + ban enforcement, scoped to protected student
  // routes only — /admin is exempt so the super admin can always get
  // in to turn maintenance mode back off.
  if (isProtected && user && !pathname.startsWith('/admin')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (profile?.status === 'banned') {
      const redirectUrl = new URL('/login', request.url);
      redirectUrl.searchParams.set('error', 'banned');
      return NextResponse.redirect(redirectUrl);
    }

    if (profile?.role !== 'super_admin') {
      const { data: settings } = await supabase
        .from('site_settings')
        .select('maintenance_mode')
        .eq('id', true)
        .single();

      if (settings?.maintenance_mode) {
        return NextResponse.rewrite(new URL('/maintenance', request.url));
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)'
  ]
};
