'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';

const PAGE_SIZE = 200;

// Phase 7: bounded pagination instead of an unbounded select-all — at
// scale (tens of thousands of students), fetching every profile row
// into the admin Users page was a real, worsening performance problem.
// Client-side search (in UsersManager) now searches within loaded
// pages; "load more" fetches the next batch.
export function useAdminUsers() {
  const supabase = createClient();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error, count } = await supabase
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(0, PAGE_SIZE - 1);
    if (error) setError(error.message);
    const rows = (data as Profile[]) || [];
    setUsers(rows);
    setHasMore((count ?? 0) > rows.length);
    setLoading(false);
  }, [supabase]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .range(users.length, users.length + PAGE_SIZE - 1);
    if (error) setError(error.message);
    const rows = (data as Profile[]) || [];
    setUsers((u) => [...u, ...rows]);
    setHasMore(rows.length === PAGE_SIZE);
    setLoadingMore(false);
  }, [supabase, users.length, loadingMore, hasMore]);

  useEffect(() => {
    load();
  }, [load]);

  // Ban/unban is a plain RLS-governed update — the `profiles_admin_update_any`
  // policy from Phase 0 already permits this for the super admin.
  // Phase 5 addition: also logs to moderation_actions so bans show up
  // in a user's moderation history alongside chat warnings/mutes.
  const setStatus = useCallback(
    async (userId: string, status: 'active' | 'banned') => {
      const { error } = await supabase.from('profiles').update({ status }).eq('id', userId);
      if (error) throw error;
      setUsers((u) => u.map((x) => (x.id === userId ? { ...x, status } : x)));

      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('moderation_actions').insert({
          target_user_id: userId,
          moderator_id: user.id,
          action_type: status === 'banned' ? 'ban' : 'unban'
        });
      }
    },
    [supabase]
  );

  // Deleting the auth.users row requires the service role — routed
  // through a server-only Route Handler that re-verifies admin status.
  const deleteUser = useCallback(async (userId: string) => {
    const res = await fetch('/api/admin/users/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || 'فشل حذف المستخدم');
    }
    setUsers((u) => u.filter((x) => x.id !== userId));
  }, []);

  return { users, loading, loadingMore, hasMore, loadMore, error, setStatus, deleteUser, reload: load };
}
