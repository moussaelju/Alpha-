'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface DayPoint {
  date: string; // yyyy-mm-dd
  label: string; // short Arabic weekday/day label
  count: number;
}

export interface TopicStat {
  section_id: string;
  section_title: string;
  accuracy: number;
  attempts: number;
}

export interface RecentActivityItem {
  question_id: string;
  section_id: string;
  section_title: string;
  body: string;
  is_correct: boolean;
  answered_at: string;
}

export interface QuickContinue {
  section_id: string;
  section_title: string;
}

const WEEKDAY_LABELS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

function dateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function useDashboardStats() {
  const supabase = createClient();
  const [weekly, setWeekly] = useState<DayPoint[]>([]);
  const [monthly, setMonthly] = useState<DayPoint[]>([]);
  const [strongest, setStrongest] = useState<TopicStat[]>([]);
  const [weakest, setWeakest] = useState<TopicStat[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivityItem[]>([]);
  const [quickContinue, setQuickContinue] = useState<QuickContinue | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const {
        data: { user }
      } = await supabase.auth.getUser();
      if (!user) return setLoading(false);

      const today = new Date();
      const start30 = new Date(today);
      start30.setDate(start30.getDate() - 29);

      const [{ data: progressRows }, { data: answerRows }] = await Promise.all([
        supabase
          .from('daily_progress')
          .select('progress_date, questions_answered')
          .eq('user_id', user.id)
          .gte('progress_date', dateKey(start30)),
        supabase
          .from('answers')
          .select('question_id, is_correct, answered_at, question:questions(section_id, body, sections(title))')
          .eq('user_id', user.id)
          .order('answered_at', { ascending: false })
          .limit(200)
      ]);

      // Weekly (last 7 days) + monthly (last 30 days) from daily_progress
      const byDate: Record<string, number> = {};
      (progressRows || []).forEach((r: any) => {
        byDate[r.progress_date] = r.questions_answered;
      });

      const week: DayPoint[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = dateKey(d);
        week.push({ date: key, label: WEEKDAY_LABELS[d.getDay()], count: byDate[key] || 0 });
      }
      setWeekly(week);

      const month: DayPoint[] = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = dateKey(d);
        month.push({ date: key, label: `${d.getDate()}`, count: byDate[key] || 0 });
      }
      setMonthly(month);

      // Recent activity + topic accuracy from the last 200 answers
      const activity: RecentActivityItem[] = [];
      const bySection: Record<string, { correct: number; total: number; title: string }> = {};

      (answerRows as any[] || []).forEach((a) => {
        const sectionId = a.question?.section_id;
        const title = a.question?.sections?.title || '';
        if (sectionId) {
          bySection[sectionId] ||= { correct: 0, total: 0, title };
          bySection[sectionId].total += 1;
          if (a.is_correct) bySection[sectionId].correct += 1;
        }
        if (activity.length < 8) {
          activity.push({
            question_id: a.question_id,
            section_id: sectionId,
            section_title: title,
            body: a.question?.body || '',
            is_correct: a.is_correct,
            answered_at: a.answered_at
          });
        }
      });
      setRecentActivity(activity);

      const topics = Object.entries(bySection)
        .filter(([, v]) => v.total >= 3)
        .map(([section_id, v]) => ({
          section_id,
          section_title: v.title,
          accuracy: Math.round((v.correct / v.total) * 100),
          attempts: v.total
        }));

      setStrongest([...topics].sort((a, b) => b.accuracy - a.accuracy).slice(0, 3));
      setWeakest([...topics].sort((a, b) => a.accuracy - b.accuracy).slice(0, 3));

      if (activity[0]) {
        setQuickContinue({ section_id: activity[0].section_id, section_title: activity[0].section_title });
      }

      setLoading(false);
    }
    load();
  }, [supabase]);

  return { weekly, monthly, strongest, weakest, recentActivity, quickContinue, loading };
}
