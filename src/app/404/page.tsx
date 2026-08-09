import { NotFoundContent } from '@/components/shared/NotFoundContent';

// This exact route is what src/middleware.ts rewrites unauthorized
// /admin/** requests to (see the admin gate) — it was referenced
// since Phase 0 but the page itself was never created, so those
// requests were falling through to Next.js's generic default 404
// instead of the branded one. Fixed here without touching
// middleware.ts's existing, working rewrite logic.
export default function ExplicitNotFoundPage() {
  return <NotFoundContent />;
}
