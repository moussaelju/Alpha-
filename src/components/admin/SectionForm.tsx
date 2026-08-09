'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Switch } from '@/components/ui/Switch';
import { Button } from '@/components/ui/Button';
import { sectionSchema, type SectionInput } from '@/lib/validation/section';
import type { Section } from '@/types/database';

interface Props {
  initial?: Section | null;
  onSubmit: (input: SectionInput) => Promise<void>;
  onCancel: () => void;
}

function slugify(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
}

export function SectionForm({ initial, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title || '');
  const [slug, setSlug] = useState(initial?.slug || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [icon, setIcon] = useState(initial?.icon || '');
  const [isPublished, setIsPublished] = useState(initial?.is_published ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!initial);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const result = sectionSchema.safeParse({
      title,
      slug,
      description,
      icon,
      is_published: isPublished
    });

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
      await onSubmit(result.data);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="عنوان القسم"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          if (!slugTouched) setSlug(slugify(e.target.value));
        }}
        error={errors.title}
      />
      <Input
        label="المعرف (slug)"
        value={slug}
        onChange={(e) => {
          setSlug(e.target.value);
          setSlugTouched(true);
        }}
        error={errors.slug}
        dir="ltr"
        placeholder="ratios-and-proportions"
      />
      <Textarea
        label="الوصف (اختياري)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        error={errors.description}
      />
      <Input label="أيقونة (اختياري)" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="📐" />
      <Switch checked={isPublished} onChange={setIsPublished} label="منشور (ظاهر للطلاب)" />

      <div className="flex justify-end gap-3 mt-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          إلغاء
        </Button>
        <Button type="submit" loading={saving}>
          {initial ? 'حفظ التعديلات' : 'إنشاء القسم'}
        </Button>
      </div>
    </form>
  );
}
