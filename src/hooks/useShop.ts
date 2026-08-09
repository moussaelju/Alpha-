'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { ShopItem } from '@/types/database';

export function useShop(type?: string) {
  const supabase = createClient();
  const [items, setItems] = useState<ShopItem[]>([]);
  const [ownedIds, setOwnedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('cosmetic_items').select('*').eq('is_active', true).order('rarity').order('price_coins');
    if (type) query = query.eq('type', type);
    const { data } = await query;
    setItems((data as ShopItem[]) || []);

    const {
      data: { user }
    } = await supabase.auth.getUser();
    if (user) {
      const { data: owned } = await supabase.from('user_inventory').select('item_id').eq('user_id', user.id);
      setOwnedIds(new Set((owned || []).map((o) => o.item_id)));
    }
    setLoading(false);
  }, [supabase, type]);

  useEffect(() => {
    load();
  }, [load]);

  const purchase = useCallback(
    async (itemId: string) => {
      const { data, error } = await supabase.rpc('purchase_shop_item', { p_item_id: itemId });
      if (error) throw error;
      setOwnedIds((s) => new Set(s).add(itemId));
      return data;
    },
    [supabase]
  );

  const equip = useCallback(
    async (itemId: string) => {
      const { error } = await supabase.rpc('equip_item', { p_item_id: itemId });
      if (error) throw error;
    },
    [supabase]
  );

  return { items, ownedIds, loading, purchase, equip, reload: load };
}
