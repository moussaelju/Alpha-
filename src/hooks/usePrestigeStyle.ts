'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { PrestigeStyleRule } from '@/types/database';

// Cycles through the admin-editable style palette so "unlimited
// prestiges" doesn't require an infinite number of hand-authored rows
// — see the migration note on prestige_style_rules.
export function usePrestigeStyle(prestige: number) {
  const supabase = createClient();
  const [rules, setRules] = useState<PrestigeStyleRule[]>([]);

  useEffect(() => {
    supabase.from('prestige_style_rules').select('*').eq('is_active', true).order('order_index').then(({ data }) => {
      setRules((data as PrestigeStyleRule[]) || []);
    });
  }, [supabase]);

  if (prestige <= 0 || rules.length === 0) return null;
  const rule = rules[(prestige - 1) % rules.length];
  const cycle = Math.floor((prestige - 1) / rules.length) + 1;
  return { ...rule, cycle };
}
