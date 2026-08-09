'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Favorite } from '@/types/database';

export function useFavorites() {
  const supabase = createClient();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (!user) return setLoading(false);

    const { data } = await supabase
      .from('favorites')
      .select('*, question:questions(*, choices(*))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    const list = (data as Favorite[]) || [];
    setFavorites(list);
    setFavoriteIds(new Set(list.map((f) => f.question_id)));
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleFavorite = useCallback(
    async (questionId: string) => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;

      if (favoriteIds.has(questionId)) {
        await supabase.from('favorites').delete().eq('user_id', user.id).eq('question_id', questionId);
        setFavoriteIds((s) => {
          const next = new Set(s);
          next.delete(questionId);
          return next;
        });
        setFavorites((f) => f.filter((x) => x.question_id !== questionId));
      } else {
        await supabase.from('favorites').insert({ user_id: user.id, question_id: questionId });
        setFavoriteIds((s) => new Set(s).add(questionId));
        // Full row (with joined question) will be picked up on next load();
        // for immediate list consistency on the Favorites page, reload.
        load();
      }
    },
    [supabase, favoriteIds, load]
  );

  return { favorites, favoriteIds, loading, toggleFavorite, reload: load };
}
