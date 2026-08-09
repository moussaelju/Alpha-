'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Question, Section, Difficulty } from '@/types/database';

export interface SearchFilters {
  query: string;
  sectionId: string | 'any';
  difficulty: Difficulty | 'any';
  tag: string | 'any';
}

const PAGE_SIZE = 20;

// Global search across published questions, with simple pagination
// ("load more") rather than true infinite scroll — appropriate given
// result sets here are expected in the hundreds/low thousands, not the
// scale that needs a virtualized/observer-based approach.
export function useGlobalSearch(filters: SearchFilters) {
  const supabase = createClient();
  const [results, setResults] = useState<Question[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(0);

  useEffect(() => {
    supabase
      .from('sections')
      .select('*')
      .eq('is_published', true)
      .order('order_index')
      .then(({ data }) => setSections((data as Section[]) || []));
  }, [supabase]);

  const runSearch = useCallback(
    async (pageIndex: number, append: boolean) => {
      setLoading(true);
      let query = supabase
        .from('questions')
        .select('*, choices(*)', { count: 'exact' })
        .eq('is_published', true)
        .range(pageIndex * PAGE_SIZE, pageIndex * PAGE_SIZE + PAGE_SIZE - 1);

      if (filters.query) query = query.ilike('body', `%${filters.query}%`);
      if (filters.sectionId !== 'any') query = query.eq('section_id', filters.sectionId);
      if (filters.difficulty !== 'any') query = query.eq('difficulty', filters.difficulty);
      if (filters.tag !== 'any') query = query.contains('tags', [filters.tag]);

      const { data, count } = await query;
      const rows = (data as Question[]) || [];

      setResults((prev) => (append ? [...prev, ...rows] : rows));
      setHasMore((count || 0) > (pageIndex + 1) * PAGE_SIZE);
      setLoading(false);
    },
    [supabase, filters.query, filters.sectionId, filters.difficulty, filters.tag]
  );

  useEffect(() => {
    setPage(0);
    runSearch(0, false);
  }, [runSearch]);

  const loadMore = useCallback(() => {
    const next = page + 1;
    setPage(next);
    runSearch(next, true);
  }, [page, runSearch]);

  return { results, sections, loading, hasMore, loadMore };
}
