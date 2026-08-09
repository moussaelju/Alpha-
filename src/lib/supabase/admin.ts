import { createClient as createSupabaseClient } from '@supabase/supabase-js';

// SERVER-ONLY. Never import this file from a Client Component or a
// hook under src/hooks — it bypasses RLS entirely using the service
// role key. It exists only for operations that genuinely cannot be
// done under RLS (e.g. deleting an auth.users row). Every call site
// must independently verify the caller is the super admin before
// using it — this client grants no authorization by itself, it just
// removes the database-level restriction.
export function createAdminClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set — admin client unavailable');
  }
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
