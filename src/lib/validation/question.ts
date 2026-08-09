import { z } from 'zod';

export const choiceSchema = z.object({
  body: z.string().min(1, 'نص الخيار مطلوب').max(500),
  is_correct: z.boolean(),
  order_index: z.number().int().min(0).default(0)
});

export const questionSchema = z
  .object({
    section_id: z.string().uuid('اختر القسم'),
    body: z.string().min(5, 'نص السؤال قصير جداً'),
    image_url: z.string().url().optional().or(z.literal('')),
    explanation: z.string().min(5, 'الشرح مطلوب'),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    tags: z.array(z.string().min(1)).max(10),
    is_published: z.boolean().default(true),
    choices: z.array(choiceSchema).length(4, 'يجب إدخال 4 خيارات بالضبط')
  })
  .refine((data) => data.choices.filter((c) => c.is_correct).length === 1, {
    message: 'يجب تحديد إجابة صحيحة واحدة فقط',
    path: ['choices']
  });

export type QuestionInput = z.infer<typeof questionSchema>;

// Shape expected by the admin_import_questions RPC (bulk import rows).
export const importRowSchema = z
  .object({
    section_slug: z.string().min(1),
    body: z.string().min(5),
    image_url: z.string().optional().default(''),
    explanation: z.string().min(5),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional().default('medium'),
    tags: z.array(z.string()).optional().default([]),
    choices: z.array(choiceSchema).length(4)
  })
  .refine((data) => data.choices.filter((c) => c.is_correct).length === 1, {
    message: 'Exactly one correct choice required',
    path: ['choices']
  });

export type ImportRow = z.infer<typeof importRowSchema>;
