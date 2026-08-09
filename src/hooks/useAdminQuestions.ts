'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Question } from '@/types/database';
import type { QuestionInput, ImportRow } from '@/lib/validation/question';

interface Filters {
  sectionId?: string;
  search?: string;
}

export function useAdminQuestions(filters: Filters = {}) {
  const supabase = createClient();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('questions').select('*, choices(*)').order('order_index');
    if (filters.sectionId) query = query.eq('section_id', filters.sectionId);
    if (filters.search) query = query.ilike('body', `%${filters.search}%`);

    const { data, error } = await query;
    if (error) setError(error.message);
    setQuestions((data as Question[]) || []);
    setLoading(false);
  }, [supabase, filters.sectionId, filters.search]);

  useEffect(() => {
    load();
  }, [load]);

  const createQuestion = useCallback(
    async (input: QuestionInput) => {
      const { choices, ...questionFields } = input;
      const { data, error } = await supabase.from('questions').insert(questionFields).select().single();
      if (error) throw error;

      const question = data as Question;
      const { error: choicesError } = await supabase
        .from('choices')
        .insert(choices.map((c, i) => ({ ...c, question_id: question.id, order_index: i })));
      if (choicesError) throw choicesError;

      await load();
      return question;
    },
    [supabase, load]
  );

  const updateQuestion = useCallback(
    async (id: string, input: QuestionInput) => {
      const { choices, ...questionFields } = input;
      const { error } = await supabase.from('questions').update(questionFields).eq('id', id);
      if (error) throw error;

      // Simplest correct strategy for a 4-choice, admin-authored form:
      // replace all choices atomically from the client's perspective.
      // (Choices carry no independent history worth preserving.)
      const { error: deleteError } = await supabase.from('choices').delete().eq('question_id', id);
      if (deleteError) throw deleteError;

      const { error: insertError } = await supabase
        .from('choices')
        .insert(choices.map((c, i) => ({ ...c, question_id: id, order_index: i })));
      if (insertError) throw insertError;

      await load();
    },
    [supabase, load]
  );

  const deleteQuestion = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('questions').delete().eq('id', id);
      if (error) throw error;
      setQuestions((q) => q.filter((x) => x.id !== id));
    },
    [supabase]
  );

  const moveToSection = useCallback(
    async (questionId: string, sectionId: string) => {
      const { error } = await supabase.from('questions').update({ section_id: sectionId }).eq('id', questionId);
      if (error) throw error;
      await load();
    },
    [supabase, load]
  );

  const uploadImage = useCallback(
    async (file: File, sectionId: string, questionId: string) => {
      const ext = file.name.split('.').pop();
      const path = `${sectionId}/${questionId}.${ext}`;
      const { error } = await supabase.storage.from('question-images').upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from('question-images').getPublicUrl(path);
      return data.publicUrl;
    },
    [supabase]
  );

  const bulkImport = useCallback(
    async (rows: ImportRow[]) => {
      const { data, error } = await supabase.rpc('admin_import_questions', { payload: rows });
      if (error) throw error;
      await load();
      return data as { inserted: number; total: number; errors: { row: number; error: string }[] };
    },
    [supabase, load]
  );

  return {
    questions,
    loading,
    error,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    moveToSection,
    uploadImage,
    bulkImport,
    reload: load
  };
}
