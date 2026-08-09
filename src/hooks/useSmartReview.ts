'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Difficulty, Section } from '@/types/database';

export type ReviewSource = 'mistakes' | 'weak_topics' | 'all';

export interface ReviewFilters {
  source: ReviewSource;
  difficulty: Difficulty | 'any';
  tag: string | 'any';
  count: number;
}

interface WeakTopic {
  section_id: string;
  section_title: string;
  accuracy: number;
  attempts: number;
}

// Shuffles in place (Fisher–Yates) — used so "20 questions" isn't just
// the first 20 rows returned by Postgres in insertion order every time.
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function useSmartReview() {
  const supabase = createClient();
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  useEffect(() => {
    async function loadMeta() {
      setLoadingMeta(true);
      const {
        data: { user }
      } = await supabase.auth.getUser();

      const { data: tagRows } = await supabase.from('questions').select('tags').eq('is_published', true);
      const tagSet = new Set<string>();
      (tagRows || []).forEach((r: any) => (r.tags || []).forEach((t: string) => tagSet.add(t)));
      setAvailableTags(Array.from(tagSet).sort());

      if (user) {
        const { data: answers } = await supabase
          .from('answers')
          .select('is_correct, question:questions(section_id, sections(title))')
          .eq('user_id', user.id);

        const bySection: Record<string, { correct: number; total: number; title: string }> = {};
        (answers as any[] || []).forEach((a) => {
          const sectionId = a.question?.section_id;
          if (!sectionId) return;
          const title = a.question?.sections?.title || '';
          bySection[sectionId] ||= { correct: 0, total: 0, title };
          bySection[sectionId].total += 1;
          if (a.is_correct) bySection[sectionId].correct += 1;
        });

        const topics = Object.entries(bySection)
          .filter(([, v]) => v.total >= 3) // need a minimum sample to call it "weak"
          .map(([section_id, v]) => ({
            section_id,
            section_title: v.title,
            accuracy: Math.round((v.correct / v.total) * 100),
            attempts: v.total
          }))
          .sort((a, b) => a.accuracy - b.accuracy);

        setWeakTopics(topics);
      }

      setLoadingMeta(false);
    }
    loadMeta();
  }, [supabase]);

  const buildSession = useCallback(
    async (filters: ReviewFilters): Promise<string[]> => {
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return [];

      let candidateIds: string[] = [];

      if (filters.source === 'mistakes') {
        const { data } = await supabase
          .from('mistakes')
          .select('question_id, question:questions!inner(difficulty, tags, is_published)')
          .eq('user_id', user.id)
          .eq('is_mastered', false);

        candidateIds = ((data as any[]) || [])
          .filter((m) => m.question?.is_published)
          .filter((m) => filters.difficulty === 'any' || m.question?.difficulty === filters.difficulty)
          .filter((m) => filters.tag === 'any' || (m.question?.tags || []).includes(filters.tag))
          .map((m) => m.question_id);
      } else if (filters.source === 'weak_topics') {
        const weakSectionIds = weakTopics.slice(0, 3).map((t) => t.section_id);
        if (weakSectionIds.length === 0) return [];

        let query = supabase
          .from('questions')
          .select('id, difficulty, tags')
          .in('section_id', weakSectionIds)
          .eq('is_published', true);
        if (filters.difficulty !== 'any') query = query.eq('difficulty', filters.difficulty);

        const { data } = await query;
        candidateIds = ((data as any[]) || [])
          .filter((q) => filters.tag === 'any' || (q.tags || []).includes(filters.tag))
          .map((q) => q.id);
      } else {
        let query = supabase.from('questions').select('id, tags').eq('is_published', true);
        if (filters.difficulty !== 'any') query = query.eq('difficulty', filters.difficulty);
        const { data } = await query;
        candidateIds = ((data as any[]) || [])
          .filter((q) => filters.tag === 'any' || (q.tags || []).includes(filters.tag))
          .map((q) => q.id);
      }

      return shuffle(candidateIds).slice(0, filters.count);
    },
    [supabase, weakTopics]
  );

  return { availableTags, weakTopics, loadingMeta, buildSession };
}
