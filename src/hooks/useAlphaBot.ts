'use client';

import { useCallback, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

// Alpha Bot never explains solutions — it only ever fetches a random
// motivational/constructive message keyed by correct/wrong, from the
// admin-managed bot_messages table. The practice page calls trigger()
// right after record_answer resolves.
export function useAlphaBot() {
  const supabase = createClient();
  const [message, setMessage] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  const trigger = useCallback(
    async (isCorrect: boolean) => {
      const { data } = await supabase.rpc('get_bot_message', { p_kind: isCorrect ? 'correct' : 'wrong' });
      if (data) {
        setMessage(data as string);
        setVisible(true);
        setTimeout(() => setVisible(false), 4000);
      }
    },
    [supabase]
  );

  return { message, visible, trigger };
}
