'use client';

import { useState } from 'react';
import { X, Upload, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Button } from '@/components/ui/Button';
import { questionSchema, type QuestionInput } from '@/lib/validation/question';
import type { Question, Section } from '@/types/database';
import { useAdminQuestions } from '@/hooks/useAdminQuestions';
import { cn } from '@/lib/utils';

interface Props {
  sections: Section[];
  initial?: Question | null;
  defaultSectionId?: string;
  onSaved: () => void;
  onCancel: () => void;
}

const emptyChoices = [
  { body: '', is_correct: true, order_index: 0 },
  { body: '', is_correct: false, order_index: 1 },
  { body: '', is_correct: false, order_index: 2 },
  { body: '', is_correct: false, order_index: 3 }
];

export function QuestionForm({ sections, initial, defaultSectionId, onSaved, onCancel }: Props) {
  const { createQuestion, updateQuestion, uploadImage } = useAdminQuestions({});
  const [sectionId, setSectionId] = useState(initial?.section_id || defaultSectionId || sections[0]?.id || '');
  const [body, setBody] = useState(initial?.body || '');
  const [explanation, setExplanation] = useState(initial?.explanation || '');
  const [difficulty, setDifficulty] = useState(initial?.difficulty || 'medium');
  const [tagsText, setTagsText] = useState((initial?.tags || []).join(', '));
  const [isPublished, setIsPublished] = useState(initial?.is_published ?? true);
  const [choices, setChoices] = useState(
    initial?.choices?.length
      ? [...initial.choices]
          .sort((a, b) => a.order_index - b.order_index)
          .map((c) => ({ body: c.body, is_correct: c.is_correct, order_index: c.order_index }))
      : emptyChoices
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(initial?.image_url || null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function updateChoice(index: number, body: string) {
    setChoices((cs) => cs.map((c, i) => (i === index ? { ...c, body } : c)));
  }

  function setCorrect(index: number) {
    setChoices((cs) => cs.map((c, i) => ({ ...c, is_correct: i === index })));
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrors((er) => ({ ...er, image: 'الحد الأقصى لحجم الصورة 2 ميجابايت' }));
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const input: QuestionInput = {
      section_id: sectionId,
      body,
      explanation,
      difficulty: difficulty as 'easy' | 'medium' | 'hard',
      tags,
      is_published: isPublished,
      image_url: imagePreview && !imageFile ? imagePreview : '',
      choices
    };

    const result = questionSchema.safeParse(input);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      if (initial) {
        await updateQuestion(initial.id, result.data);
        if (imageFile) {
          const url = await uploadImage(imageFile, sectionId, initial.id);
          await updateQuestion(initial.id, { ...result.data, image_url: url });
        }
      } else {
        const created = await createQuestion(result.data);
        if (imageFile) {
          const url = await uploadImage(imageFile, sectionId, created.id);
          await updateQuestion(created.id, { ...result.data, image_url: url });
        }
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Select label="القسم" value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
        {sections.map((s) => (
          <option key={s.id} value={s.id}>
            {s.title}
          </option>
        ))}
      </Select>

      <Textarea label="نص السؤال" value={body} onChange={(e) => setBody(e.target.value)} error={errors.body} />

      <div className="flex flex-col gap-1.5">
        <label className="text-sm text-white/70">صورة السؤال (اختياري)</label>
        {imagePreview && (
          <div className="relative w-full h-40 rounded-xl overflow-hidden border border-white/10 mb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imagePreview} alt="preview" className="w-full h-full object-contain" />
            <button
              type="button"
              onClick={() => {
                setImageFile(null);
                setImagePreview(null);
              }}
              className="absolute top-2 left-2 bg-black/70 rounded-full p-1"
            >
              <X className="size-4" />
            </button>
          </div>
        )}
        <label className="flex items-center justify-center gap-2 h-11 rounded-xl border border-dashed border-white/20 text-white/50 text-sm cursor-pointer hover:border-gold/40">
          <Upload className="size-4" />
          {imagePreview ? 'استبدال الصورة' : 'رفع صورة'}
          <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
        </label>
        {errors.image && <span className="text-xs text-red-400">{errors.image}</span>}
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm text-white/70">الخيارات (حدد الإجابة الصحيحة)</label>
        {choices.map((choice, i) => (
          <div key={i} className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCorrect(i)}
              className={cn(
                'size-6 rounded-full border shrink-0 transition-colors',
                choice.is_correct ? 'bg-emerald-400 border-emerald-400' : 'border-white/20'
              )}
              aria-label="تحديد كإجابة صحيحة"
            />
            <Input
              value={choice.body}
              onChange={(e) => updateChoice(i, e.target.value)}
              placeholder={`الخيار ${i + 1}`}
              className="flex-1"
            />
          </div>
        ))}
        {errors.choices && <span className="text-xs text-red-400">{errors.choices}</span>}
      </div>

      <Textarea
        label="الشرح"
        value={explanation}
        onChange={(e) => setExplanation(e.target.value)}
        error={errors.explanation}
      />

      <div className="grid grid-cols-2 gap-4">
        <Select label="الصعوبة" value={difficulty} onChange={(e) => setDifficulty(e.target.value as any)}>
          <option value="easy">سهل</option>
          <option value="medium">متوسط</option>
          <option value="hard">صعب</option>
        </Select>
        <Input label="الوسوم (مفصولة بفاصلة)" value={tagsText} onChange={(e) => setTagsText(e.target.value)} />
      </div>

      <Switch checked={isPublished} onChange={setIsPublished} label="منشور (ظاهر للطلاب)" />

      <div className="flex justify-end gap-3 mt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          إلغاء
        </Button>
        <Button type="submit" loading={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />}
          {initial ? 'حفظ التعديلات' : 'إضافة السؤال'}
        </Button>
      </div>
    </form>
  );
}
