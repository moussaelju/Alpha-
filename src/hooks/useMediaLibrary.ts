'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { MediaLibraryItem } from '@/types/database';

export function useMediaLibrary() {
  const supabase = createClient();
  const [items, setItems] = useState<MediaLibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('media_library').select('*').order('created_at', { ascending: false });
    setItems((data as MediaLibraryItem[]) || []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    load();
  }, [load]);

  const upload = useCallback(
    async (file: File, type: 'image' | 'icon' | 'animation', label: string) => {
      setUploading(true);
      try {
        const {
          data: { user }
        } = await supabase.auth.getUser();
        if (!user) return;
        const path = `${type}/${Date.now()}-${file.name}`;
        const { error: uploadError } = await supabase.storage.from('media-library').upload(path, file);
        if (uploadError) throw uploadError;
        const { data: pub } = supabase.storage.from('media-library').getPublicUrl(path);
        const { error } = await supabase.from('media_library').insert({ url: pub.publicUrl, type, label, uploaded_by: user.id });
        if (error) throw error;
        await load();
      } finally {
        setUploading(false);
      }
    },
    [supabase, load]
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('media_library').delete().eq('id', id);
      if (error) throw error;
      setItems((i) => i.filter((x) => x.id !== id));
    },
    [supabase]
  );

  return { items, loading, uploading, upload, remove };
}
