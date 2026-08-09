import { z } from 'zod';

export const sectionSchema = z.object({
  title: z.string().min(2, 'العنوان يجب أن يكون حرفين على الأقل').max(120),
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'المعرف يجب أن يحتوي أحرف إنجليزية صغيرة وأرقام وشرطات فقط'),
  description: z.string().max(500).optional().or(z.literal('')),
  icon: z.string().max(50).optional().or(z.literal('')),
  is_published: z.boolean().default(true)
});

export type SectionInput = z.infer<typeof sectionSchema>;
