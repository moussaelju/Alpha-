import { z } from 'zod';

export const announcementSchema = z.object({
  title: z.string().min(2, 'العنوان مطلوب').max(150),
  body: z.string().min(2, 'المحتوى مطلوب').max(2000),
  is_active: z.boolean().default(true)
});

export type AnnouncementInput = z.infer<typeof announcementSchema>;
