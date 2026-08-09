'use client';

import { useEffect, useState } from 'react';
import { useGameSettings } from '@/hooks/useGameSettings';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';

export function GameSettingsManager() {
  const { settings, loading, update } = useGameSettings();
  const [form, setForm] = useState<Record<string, number | boolean>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      const { id, updated_at, ...rest } = settings;
      setForm(rest);
    }
  }, [settings]);

  function setField(key: string, value: number | boolean) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await update(form as any);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  if (loading || !settings) return <p className="text-white/40">جارِ التحميل...</p>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">إعدادات النظام (Alpha Score والتتابع)</h1>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">قواعد Alpha Score</h3>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="الزيادة لكل 100 إجابة صحيحة (%)"
            type="number"
            value={(form.alpha_score_gain_per_100_correct as number) ?? ''}
            onChange={(e) => setField('alpha_score_gain_per_100_correct', Number(e.target.value))}
          />
          <Input
            label="النقصان لكل 100 إجابة خاطئة (%)"
            type="number"
            value={(form.alpha_score_loss_per_100_wrong as number) ?? ''}
            onChange={(e) => setField('alpha_score_loss_per_100_wrong', Number(e.target.value))}
          />
        </div>
      </Card>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">قواعد نقاط الخبرة (XP)</h3>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="XP لكل سؤال يُجاب عليه"
            type="number"
            value={(form.xp_per_question_answered as number) ?? ''}
            onChange={(e) => setField('xp_per_question_answered', Number(e.target.value))}
          />
          <Input
            label="XP إضافية للإجابة الصحيحة"
            type="number"
            value={(form.xp_per_correct_answer as number) ?? ''}
            onChange={(e) => setField('xp_per_correct_answer', Number(e.target.value))}
          />
        </div>
      </Card>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">قواعد التتابع اليومي (Streak)</h3>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Input
            label="عدد الأسئلة المطلوبة يومياً للحفاظ على التتابع"
            type="number"
            value={(form.streak_daily_question_target as number) ?? ''}
            onChange={(e) => setField('streak_daily_question_target', Number(e.target.value))}
          />
          <Input
            label="عدد الإحياءات المجانية شهرياً"
            type="number"
            value={(form.streak_free_monthly_revives as number) ?? ''}
            onChange={(e) => setField('streak_free_monthly_revives', Number(e.target.value))}
          />
        </div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Input
            label="سعر إحياء إضافي (عملات ألفا)"
            type="number"
            value={(form.streak_revive_price_coins as number) ?? ''}
            onChange={(e) => setField('streak_revive_price_coins', Number(e.target.value))}
          />
          <Input
            label="الحد الأقصى للإحياءات شهرياً"
            type="number"
            value={(form.streak_revive_max_monthly as number) ?? ''}
            onChange={(e) => setField('streak_revive_max_monthly', Number(e.target.value))}
          />
        </div>
        <Switch
          checked={!!form.streak_revive_purchase_enabled}
          onChange={(v) => setField('streak_revive_purchase_enabled', v)}
          label="السماح بشراء إحياءات إضافية من المتجر"
        />
      </Card>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">نقاط الخبرة (XP) حسب الصعوبة</h3>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Input label="سهل" type="number" value={(form.xp_easy as number) ?? ''} onChange={(e) => setField('xp_easy', Number(e.target.value))} />
          <Input label="متوسط" type="number" value={(form.xp_medium as number) ?? ''} onChange={(e) => setField('xp_medium', Number(e.target.value))} />
          <Input label="صعب" type="number" value={(form.xp_hard as number) ?? ''} onChange={(e) => setField('xp_hard', Number(e.target.value))} />
          <Input label="صعب جداً" type="number" value={(form.xp_very_hard as number) ?? ''} onChange={(e) => setField('xp_very_hard', Number(e.target.value))} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="مكافأة الحل السريع (%)"
            type="number"
            value={(form.xp_bonus_fast_solve_pct as number) ?? ''}
            onChange={(e) => setField('xp_bonus_fast_solve_pct', Number(e.target.value))}
          />
          <Input
            label="الحل السريع = أقل من (ثانية)"
            type="number"
            value={(form.xp_bonus_fast_solve_seconds as number) ?? ''}
            onChange={(e) => setField('xp_bonus_fast_solve_seconds', Number(e.target.value))}
          />
          <Input
            label="مكافأة تتابع الإجابات (% لكل 5)"
            type="number"
            value={(form.xp_bonus_streak_pct as number) ?? ''}
            onChange={(e) => setField('xp_bonus_streak_pct', Number(e.target.value))}
          />
          <Input
            label="الحد الأقصى لمكافأة التتابع (%)"
            type="number"
            value={(form.xp_bonus_streak_cap_pct as number) ?? ''}
            onChange={(e) => setField('xp_bonus_streak_cap_pct', Number(e.target.value))}
          />
        </div>
      </Card>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">اقتصاد العملات</h3>
        <div className="grid grid-cols-2 gap-4">
          <Input label="عملات لكل سؤال" type="number" value={(form.coins_per_question as number) ?? ''} onChange={(e) => setField('coins_per_question', Number(e.target.value))} />
          <Input label="عملات إضافية للإجابة الصحيحة" type="number" value={(form.coins_per_correct as number) ?? ''} onChange={(e) => setField('coins_per_correct', Number(e.target.value))} />
          <Input label="مكافأة الهدف اليومي" type="number" value={(form.coins_daily_goal_bonus as number) ?? ''} onChange={(e) => setField('coins_daily_goal_bonus', Number(e.target.value))} />
          <Input label="مكافأة الهدف الأسبوعي" type="number" value={(form.coins_weekly_goal_bonus as number) ?? ''} onChange={(e) => setField('coins_weekly_goal_bonus', Number(e.target.value))} />
          <Input label="عدد أسئلة الهدف الأسبوعي" type="number" value={(form.weekly_goal_questions as number) ?? ''} onChange={(e) => setField('weekly_goal_questions', Number(e.target.value))} />
        </div>
      </Card>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">المستويات والمكافآت المفاجئة</h3>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <Input label="سقف المستوى قبل الترقية (Prestige)" type="number" value={(form.level_cap as number) ?? ''} onChange={(e) => setField('level_cap', Number(e.target.value))} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="أقل فجوة أسئلة للمكافأة المفاجئة" type="number" value={(form.surprise_reward_min_gap as number) ?? ''} onChange={(e) => setField('surprise_reward_min_gap', Number(e.target.value))} />
          <Input label="أكبر فجوة أسئلة للمكافأة المفاجئة" type="number" value={(form.surprise_reward_max_gap as number) ?? ''} onChange={(e) => setField('surprise_reward_max_gap', Number(e.target.value))} />
        </div>
      </Card>

      <Card className="mb-6">
        <h3 className="font-semibold mb-4">فتح أشكال الحيوانات (Golden / Crystal)</h3>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="عدد الأسئلة المحلولة المطلوب"
            type="number"
            value={(form.variant_unlock_solved_threshold as number) ?? ''}
            onChange={(e) => setField('variant_unlock_solved_threshold', Number(e.target.value))}
          />
          <Input
            label="أو عدد العملات المجمّعة المطلوب"
            type="number"
            value={(form.variant_unlock_coins_threshold as number) ?? ''}
            onChange={(e) => setField('variant_unlock_coins_threshold', Number(e.target.value))}
          />
        </div>
      </Card>

      <div className="flex items-center gap-4">
        <Button onClick={handleSave} loading={saving}>
          حفظ الإعدادات
        </Button>
        {saved && <span className="text-emerald-400 text-sm">تم الحفظ ✓</span>}
      </div>
    </div>
  );
}
