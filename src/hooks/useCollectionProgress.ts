'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { CollectionProgress } from '@/types/database';

export function useCollectionProgress() {
  const supabase = createClient();
  const [progress, setProgress] = useState<CollectionProgress>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.rpc('get_collection_progress').then(({ data }) => {
      setProgress((data as CollectionProgress) || {});
      setLoading(false);
    });
  }, [supabase]);

  return { progress, loading };
}
