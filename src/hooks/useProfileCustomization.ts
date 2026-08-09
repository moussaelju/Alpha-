'use client';

import { useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface CustomizationInput {
  avatar_character?: string;
  current_frame?: string;
  current_background?: string;
  current_title?: string;
  name_color?: string;
  profile_effect?: string;
  bio?: string;
  full_name?: string;
}

export function useProfileCustomization() {
  const supabase = createClient();

  const update = useCallback(
    async (input: CustomizationInput) => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) throw new Error('not authenticated');

      const { error } = await supabase.from('profiles').update(input).eq('id', user.id);
      if (error) throw error;
    },
    [supabase]
  );

  return { update };
}
