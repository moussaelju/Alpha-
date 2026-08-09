'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Announcement } from '@/types/database';
import type { AnnouncementInput } from '@/lib/validation/announcement';

// includeInactive=true is for the admin view (RLS still lets the admin
// see everything via `announcements_select_active` OR is_admin()).
export function useAnnouncements(includeInactive = false) {
  const supabase = createClient();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('announcements').select('*').order('created_at', { ascending: false });
    if (!includeInactive) query = query.eq('is_active', true);
    const { data } = await query;
    setAnnouncements((data as Announcement[]) || []);
    setLoading(false);
  }, [supabase, includeInactive]);

  useEffect(() => {
    load();
  }, [load]);

  const create = useCallback(
    async (input: AnnouncementInput) => {
      const { data, error } = await supabase.from('announcements').insert(input).select().single();
      if (error) throw error;
      setAnnouncements((a) => [data as Announcement, ...a]);
    },
    [supabase]
  );

  const update = useCallback(
    async (id: string, input: Partial<AnnouncementInput>) => {
      const { error } = await supabase.from('announcements').update(input).eq('id', id);
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('announcements').delete().eq('id', id);
      if (error) throw error;
      setAnnouncements((a) => a.filter((x) => x.id !== id));
    },
    [supabase]
  );

  return { announcements, loading, create, update, remove, reload: load };
}
