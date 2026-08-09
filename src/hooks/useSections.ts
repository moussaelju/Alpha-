'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Section, SectionProgress } from '@/types/database';

// Public/student-facing sections hook — distinct from useAdminSections
// (Phase 2), which manages unpublished drafts and reordering. This one
// only ever shows published sections, joined with the current user's
// per-section progress via the get_section_progress RPC.
export function useSections() {
  const supabase = createClient();
  const [sections, setSections] = useState<Section[]>([]);
  const [progress, setProgress] = useState<Record<string, SectionProgress>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: sectionsData }, { data: progressData }] = await Promise.all([
      supabase.from('sections').select('*').eq('is_published', true).order('order_index'),
      supabase.rpc('get_section_progress')
    ]);

    setSections((sectionsData as Section[]) || []);

    const map: Record<string, SectionProgress> = {};
    ((progressData as SectionProgress[]) || []).forEach((p) => {
      map[p.section_id] = p;
    });
    setProgress(map);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  function progressFor(sectionId: string) {
    const p = progress[sectionId];
    if (!p || p.total_questions === 0) return { total: p?.total_questions || 0, solved: 0, percent: 0 };
    return {
      total: p.total_questions,
      solved: p.solved_questions,
      percent: Math.round((p.solved_questions / p.total_questions) * 100)
    };
  }

  return { sections, loading, progressFor, reload: load };
}
