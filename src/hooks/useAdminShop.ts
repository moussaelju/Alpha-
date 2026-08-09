'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { logAdminAction } from '@/hooks/useAuditLog';
import type { ShopItem } from '@/types/database';

export function useAdminShop() {
  const supabase = createClient();
  const [items, setItems] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('cosmetic_items').select('*').order('type').order('rarity');
    setItems((data as ShopItem[]) || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const create = useCallback(
    async (input: Partial<ShopItem>) => {
      const { data, error } = await supabase.from('cosmetic_items').insert(input).select().single();
      if (error) throw error;
      await logAdminAction('create', 'cosmetic_items', data.id, null, data);
      await load();
    },
    [supabase, load]
  );

  const update = useCallback(
    async (id: string, input: Partial<ShopItem>) => {
      const before = items.find((i) => i.id === id);
      const { error } = await supabase.from('cosmetic_items').update(input).eq('id', id);
      if (error) throw error;
      await logAdminAction('update', 'cosmetic_items', id, before, input);
      await load();
    },
    [supabase, load, items]
  );

  const remove = useCallback(
    async (id: string) => {
      const before = items.find((i) => i.id === id);
      const { error } = await supabase.from('cosmetic_items').delete().eq('id', id);
      if (error) throw error;
      await logAdminAction('delete', 'cosmetic_items', id, before, null);
      setItems((i) => i.filter((x) => x.id !== id));
    },
    [supabase, items]
  );

  const duplicate = useCallback(
    async (id: string) => {
      const { error } = await supabase.rpc('duplicate_cosmetic_item', { p_item_id: id });
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const archive = useCallback(
    async (id: string, archived: boolean) => {
      const { error } = await supabase
        .from('cosmetic_items')
        .update({ archived_at: archived ? new Date().toISOString() : null })
        .eq('id', id);
      if (error) throw error;
      await logAdminAction(archived ? 'archive' : 'restore', 'cosmetic_items', id);
      await load();
    },
    [supabase, load]
  );

  const bulkUpdate = useCallback(
    async (ids: string[], patch: { is_active?: boolean; archived?: boolean; price_coins?: number; type?: string }) => {
      const { error } = await supabase.rpc('bulk_update_cosmetic_items', {
        p_item_ids: ids,
        p_is_active: patch.is_active ?? null,
        p_archived: patch.archived ?? null,
        p_price_coins: patch.price_coins ?? null,
        p_type: patch.type ?? null
      });
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const grantToUser = useCallback(
    async (userId: string, itemId: string) => {
      const { error } = await supabase.rpc('admin_grant_item', { p_user_id: userId, p_item_id: itemId });
      if (error) throw error;
    },
    [supabase]
  );

  const removeFromUser = useCallback(
    async (userId: string, itemId: string) => {
      const { error } = await supabase.rpc('admin_remove_item', { p_user_id: userId, p_item_id: itemId });
      if (error) throw error;
    },
    [supabase]
  );

  return { items, loading, create, update, remove, duplicate, archive, bulkUpdate, grantToUser, removeFromUser, reload: load };
}
