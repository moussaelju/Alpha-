'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Question } from '@/types/database';

interface EngineOptions {
  sectionId?: string;       // normal practice, ordered by section
  mistakesOnly?: boolean;   // Smart Review (legacy mode): pull only from the user's mistake file
  questionIds?: string[];   // Smart Review (Phase 3): a specific, pre-built question set, in this order
  autoContinue?: boolean;   // Phase 3: when in section mode, skip to the first unanswered question
}

export function useQuestionEngine({ sectionId, mistakesOnly, questionIds, autoContinue }: EngineOptions) {
  const supabase = createClient();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number>(Date.now());

  useEffect(() => {
    async function load() {
      setLoading(true);

      if (mistakesOnly) {
        const {
          data: { user }
        } = await supabase.auth.getUser();
        if (!user) return setLoading(false);

        const { data } = await supabase
          .from('mistakes')
          .select('question:questions(*, choices(*))')
          .eq('user_id', user.id)
          .eq('is_mastered', false)
          .order('last_wrong_at', { ascending: false });

        setQuestions(((data as any) || []).map((m: any) => m.question).filter(Boolean));
      } else if (questionIds && questionIds.length > 0) {
        // Smart Review (Phase 3): fetch an explicit, admin/engine-curated
        // set of questions and preserve the caller's ordering exactly.
        const { data } = await supabase.from('questions').select('*, choices(*)').in('id', questionIds);
        const byId = new Map(((data as Question[]) || []).map((q) => [q.id, q]));
        setQuestions(questionIds.map((id) => byId.get(id)).filter(Boolean) as Question[]);
      } else if (sectionId) {
        const { data } = await supabase
          .from('questions')
          .select('*, choices(*)')
          .eq('section_id', sectionId)
          .eq('is_published', true)
          .order('order_index');

        const loaded = (data as Question[]) || [];
        setQuestions(loaded);

        // Continue where the user stopped: skip to the first question in
        // this section they haven't answered yet, instead of always
        // restarting at index 0.
        if (autoContinue && loaded.length > 0) {
          const {
            data: { user }
          } = await supabase.auth.getUser();
          if (user) {
            const { data: answered } = await supabase
              .from('answers')
              .select('question_id')
              .eq('user_id', user.id)
              .in(
                'question_id',
                loaded.map((q) => q.id)
              );
            const answeredIds = new Set((answered || []).map((a) => a.question_id));
            const firstUnanswered = loaded.findIndex((q) => !answeredIds.has(q.id));
            if (firstUnanswered > 0) setIndex(firstUnanswered);
          }
        }
      }

      setLoading(false);
    }
    load();
  }, [sectionId, mistakesOnly, questionIds, autoContinue, supabase]);

  // Per-question timer
  useEffect(() => {
    startedAt.current = Date.now();
    setElapsed(0);
    const interval = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(interval);
  }, [index]);

  const current = questions[index];

  const selectChoice = useCallback(
    async (choiceId: string) => {
      if (revealed || !current) return;
      setSelectedChoiceId(choiceId);
      setRevealed(true);

      const timeTaken = Math.floor((Date.now() - startedAt.current) / 1000);

      // Server-side RPC does the mistake-file bookkeeping atomically:
      // logs the answer, upserts into `mistakes` (never duplicating —
      // it increments wrong_count via ON CONFLICT), updates streak.
      await supabase.rpc('record_answer', {
        p_question_id: current.id,
        p_choice_id: choiceId,
        p_time_taken: timeTaken
      });
    },
    [current, revealed, supabase]
  );

  const next = useCallback(() => {
    setSelectedChoiceId(null);
    setRevealed(false);
    setIndex((i) => Math.min(i + 1, questions.length - 1));
  }, [questions.length]);

  const previous = useCallback(() => {
    setSelectedChoiceId(null);
    setRevealed(false);
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  const markMastered = useCallback(
    async (questionId: string) => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return;
      await supabase
        .from('mistakes')
        .update({ is_mastered: true, mastered_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .eq('question_id', questionId);
      setQuestions((qs) => qs.filter((q) => q.id !== questionId));
    },
    [supabase]
  );

  return {
    questions,
    current,
    index,
    total: questions.length,
    loading,
    selectedChoiceId,
    revealed,
    elapsed,
    selectChoice,
    next,
    previous,
    markMastered,
    isFirst: index === 0,
    isLast: index === questions.length - 1
  };
}
