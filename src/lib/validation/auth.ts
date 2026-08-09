import { z } from 'zod';

export const usernameSchema = z
  .string()
  .min(3, 'يجب أن يكون 3 أحرف على الأقل')
  .max(20, 'يجب ألا يتجاوز 20 حرفاً')
  .regex(/^[a-zA-Z0-9_]+$/, 'أحرف إنجليزية وأرقام وشرطة سفلية (_) فقط، بدون مسافات');

export const phoneSchema = z
  .string()
  .regex(/^\+?[1-9]\d{7,14}$/, 'رقم جوال غير صالح (بصيغة دولية، مثال: 966501234567+)');

export const emailSchema = z.string().email('بريد إلكتروني غير صالح');

export const passwordSchema = z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل');

export const genderSchema = z.enum(['male', 'female'], { errorMap: () => ({ message: 'اختر الجنس' }) });

export const registrationSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  phone: phoneSchema.optional(),
  gender: genderSchema.optional()
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
