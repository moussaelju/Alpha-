'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Section } from '@/types/database';
import type { SectionInput } from '@/lib/validation/section';

export function useAdminSections() {
  const supabase = createClient();
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('sections').select('*').order('order_index');
    if (error) setError(error.message);
    setSections((data as Section[]) || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const createSection = useCallback(
    async (input: SectionInput) => {
      const { data, error } = await supabase
        .from('sections')
        .insert({ ...input, order_index: sections.length })
        .select()
        .single();
      if (error) throw error;
      setSections((s) => [...s, data as Section]);
      return data as Section;
    },
    [supabase, sections.length]
  );

  const updateSection = useCallback(
    async (id: string, input: Partial<SectionInput>) => {
      const { data, error } = await supabase.from('sections').update(input).eq('id', id).select().single();
      if (error) throw error;
      setSections((s) => s.map((sec) => (sec.id === id ? (data as Section) : sec)));
      return data as Section;
    },
    [supabase]
  );

  const deleteSection = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('sections').delete().eq('id', id);
      if (error) throw error;
      setSections((s) => s.filter((sec) => sec.id !== id));
    },
    [supabase]
  );

  // Moves a section up or down one position and persists the whole
  // new order atomically via the admin_reorder_sections RPC.
  const moveSection = useCallback(
    async (id: string, direction: 'up' | 'down') => {
      const index = sections.findIndex((s) => s.id === id);
      const swapWith = direction === 'up' ? index - 1 : index + 1;
      if (index === -1 || swapWith < 0 || swapWith >= sections.length) return;

      const reordered = [...sections];
      [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];
      setSections(reordered);

      const { error } = await supabase.rpc('admin_reorder_sections', {
        ordered_ids: reordered.map((s) => s.id)
      });
      if (error) {
        setError(error.message);
        load(); // revert to server truth on failure
      }
    },
    [sections, supabase, load]
  );

  return { sections, loading, error, createSection, updateSection, deleteSection, moveSection, reload: load };
}
