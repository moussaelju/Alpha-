import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Thin route whose only job is capturing the client IP (unavailable
// to browser JS) before delegating to log_admin_action, which itself
// re-verifies admin status — this route grants no authority by itself.
export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { action, entityType, entityId, oldValue, newValue } = await request.json();
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null;

  const { error } = await supabase.rpc('log_admin_action', {
    p_action: action,
    p_entity_type: entityType,
    p_entity_id: entityId || null,
    p_old_value: oldValue || null,
    p_new_value: newValue || null,
    p_ip_address: ip
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 403 });
  return NextResponse.json({ success: true });
}
