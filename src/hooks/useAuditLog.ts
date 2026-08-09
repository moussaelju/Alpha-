'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { AuditLogEntry, ContentVersion } from '@/types/database';

export function useAuditLog(entityType?: string) {
  const supabase = createClient();
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let query = supabase.from('admin_audit_log').select('*').order('created_at', { ascending: false }).limit(100);
    if (entityType) query = query.eq('entity_type', entityType);
    query.then(({ data }) => {
      setEntries((data as AuditLogEntry[]) || []);
      setLoading(false);
    });
  }, [supabase, entityType]);

  return { entries, loading };
}

// Call this from any admin mutation to log it — routes through the
// server so IP address is captured (unavailable to browser JS).
export async function logAdminAction(
  action: string,
  entityType: string,
  entityId?: string | null,
  oldValue?: unknown,
  newValue?: unknown
) {
  await fetch('/api/admin/log-action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, entityType, entityId, oldValue, newValue })
  }).catch(() => {});
}

export function useVersionHistory(entityType: string, entityId: string | null) {
  const supabase = createClient();
  const [versions, setVersions] = useState<ContentVersion[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!entityId) return;
    setLoading(true);
    const { data } = await supabase
      .from('content_versions')
      .select('*')
      .eq('entity_type', entityType)
      .eq('entity_id', entityId)
      .order('created_at', { ascending: false });
    setVersions((data as ContentVersion[]) || []);
    setLoading(false);
  }, [supabase, entityType, entityId]);

  useEffect(() => {
    load();
  }, [load]);

  const restore = useCallback(
    async (versionId: string) => {
      const { error } = await supabase.rpc('restore_version', { p_version_id: versionId });
      if (error) throw error;
    },
    [supabase]
  );

  return { versions, loading, restore, reload: load };
}
