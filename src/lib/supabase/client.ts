'use client';

import { createBrowserClient } from '@supabase/ssr';

// Deliberately untyped (no <Database> generic): the hand-maintained
// Database interface in @/types/database was never kept in sync with
// every table/RPC added since Phase 0 (30+ tables, 50+ RPCs by Phase
// 6), which made the strict generic produce cascading false-positive
// type errors across the app (`never`/`undefined` fallbacks) without
// catching any real bugs — every call site already casts results with
// `as Type` for its actual shape. Matches src/lib/supabase/middleware.ts,
// which never had the generic in the first place.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
