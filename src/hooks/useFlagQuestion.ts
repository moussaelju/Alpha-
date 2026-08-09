'use client';

import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function useFlagQuestion() {
  const supabase = createClient();
  const [flaggedIds, setFlaggedIds] = useState<Set<string>>(new Set());

  const flagQuestion = useCallback(
    async (questionId: string, reason?: string) => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('flagged_questions')
        .insert({ user_id: user.id, question_id: questionId, reason: reason || null });

      // Unique (user_id, question_id) — a duplicate flag attempt is not
      // an error the student needs to see, just treat as already-flagged.
      if (!error || error.code === '23505') {
        setFlaggedIds((s) => new Set(s).add(questionId));
      }
    },
    [supabase]
  );

  return { flaggedIds, flagQuestion };
}
