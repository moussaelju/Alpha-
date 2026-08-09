'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface CosmeticItem {
  id: string;
  type: 'character' | 'frame' | 'background' | 'title' | 'effect';
  key: string;
  label: string;
  preview: string | null;
  min_level: number;
}

// Entirely database-driven catalog (Phase 4 cosmetic_items table) —
// no character/frame/title options are hardcoded in the frontend.
export function useCosmetics() {
  const supabase = createClient();
  const [items, setItems] = useState<CosmeticItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('cosmetic_items')
      .select('*')
      .eq('is_active', true)
      .order('min_level')
      .then(({ data }) => {
        setItems((data as CosmeticItem[]) || []);
        setLoading(false);
      });
  }, [supabase]);

  function byType(type: CosmeticItem['type']) {
    return items.filter((i) => i.type === type);
  }

  return { items, byType, loading };
}
