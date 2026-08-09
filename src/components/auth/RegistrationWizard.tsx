'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { useFieldAvailability } from '@/hooks/useFieldAvailability';
import { Button } from '@/components/ui/Button';
import { ValidatedInput } from '@/components/ui/ValidatedInput';
import { Input } from '@/components/ui/Input';
import { usernameSchema, emailSchema, passwordSchema } from '@/lib/validation/auth';
import { cn } from '@/lib/utils';

export function RegistrationWizard() {
  const router = useRouter();
  const { signUp, signInWithGoogle } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | ''>('');
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [awaitingEmailConfirm, setAwaitingEmailConfirm] = useState(false);

  const usernameFormatValid = usernameSchema.safeParse(username).success;
  const emailFormatValid = emailSchema.safeParse(email).success;

  // Live availability checks are a UX enhancement, not a hard gate:
  // if the check RPC is ever unreachable (e.g. migrations not yet
  // applied on a given environment), the form must still be usable —
  // only an explicit "taken" result blocks submission.
  const usernameStatus = useFieldAvailability('username', username, usernameFormatValid);
  const emailStatus = useFieldAvailability('email', email, emailFormatValid);

  const passwordValid = passwordSchema.safeParse(password).success;
  const passwordsMatch = password === confirm && confirm.length > 0;

  const formValid =
    usernameFormatValid &&
    usernameStatus !== 'taken' &&
    emailFormatValid &&
    emailStatus !== 'taken' &&
    passwordValid &&
    passwordsMatch;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!formValid) {
      setError('يرجى إكمال جميع الحقول بشكل صحيح');
      return;
    }

    setCreating(true);
    const { data, error } = await signUp(email, password, username, gender ? { gender } : undefined);
    setCreating(false);

    if (error) {
      setError(error.message.includes('already registered') ? 'هذا البريد مسجل بالفعل' : 'حدث خطأ، حاول مرة أخرى');
      return;
    }

    // If Supabase's "Confirm email" setting is off, signUp returns an
    // active session immediately — go straight to the dashboard as
    // required. If confirmation is required, there's no session yet
    // (Supabase enforces that server-side), so show the wait state.
    if (data?.session) {
      router.push('/dashboard');
      router.refresh();
    } else {
      setAwaitingEmailConfirm(true);
    }
  }

  if (awaitingEmailConfirm) {
    return (
      <div className="w-full max-w-md glass rounded-3xl p-8 text-center">
        <h1 className="text-xl font-bold text-gradient-gold mb-3">تحقق من بريدك الإلكتروني</h1>
        <p className="text-white/60 text-sm">
          أرسلنا رابط تأكيد إلى بريدك الإلكتروني. اضغط عليه لتفعيل حسابك ثم سجّل الدخول.
        </p>
        <Link href="/login" className="inline-block mt-6 text-gold hover:underline text-sm">
          العودة لتسجيل الدخول
        </Link>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-md glass rounded-3xl p-8 shadow-gold-sm"
    >
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-gradient-gold">إنشاء حساب</h1>
        <p className="text-white/50 text-sm mt-2">انضم لمجتمع ألفا وابدأ التدريب</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ValidatedInput
          label="اسم المستخدم"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          status={usernameStatus}
          takenMessage="اسم المستخدم مستخدم بالفعل."
          availableMessage="اسم المستخدم متاح."
          invalidMessage="3-20 حرفاً، أحرف/أرقام/شرطة سفلية فقط"
        />
        <ValidatedInput
          label="البريد الإلكتروني"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          status={emailStatus}
          takenMessage="هذا البريد مسجل بالفعل."
          availableMessage="البريد الإلكتروني متاح."
          invalidMessage="بريد إلكتروني غير صالح"
          dir="ltr"
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-sm text-white/70">الجنس <span className="text-white/30">(اختياري)</span></span>
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setGender(gender === 'male' ? '' : 'male')}
              className={cn(
                'h-11 rounded-xl border text-xs transition-colors',
                gender === 'male' ? 'border-gold/50 bg-gold/[0.08] text-gold' : 'border-white/10 text-white/60'
              )}
            >
              👨 ذكر
            </button>
            <button
              type="button"
              onClick={() => setGender(gender === 'female' ? '' : 'female')}
              className={cn(
                'h-11 rounded-xl border text-xs transition-colors',
                gender === 'female' ? 'border-gold/50 bg-gold/[0.08] text-gold' : 'border-white/10 text-white/60'
              )}
            >
              👩 أنثى
            </button>
            <button
              type="button"
              onClick={() => setGender('')}
              className={cn(
                'h-11 rounded-xl border text-xs transition-colors',
                gender === '' ? 'border-gold/50 bg-gold/[0.08] text-gold' : 'border-white/10 text-white/60'
              )}
            >
              تفضل عدم التحديد
            </button>
          </div>
        </div>

        <Input
          label="كلمة المرور"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Input
          label="تأكيد كلمة المرور"
          type="password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={confirm && !passwordsMatch ? 'كلمتا المرور غير متطابقتين' : undefined}
        />

        {error && <p className="text-sm text-red-400 text-center">{error}</p>}

        <Button type="submit" loading={creating} disabled={!formValid} className="w-full mt-2">
          إنشاء الحساب
        </Button>
      </form>

      <div className="flex items-center gap-3 my-6">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs text-white/30">أو</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <Button variant="ghost" className="w-full" onClick={() => signInWithGoogle()}>
        التسجيل عبر جوجل
      </Button>

      <p className="text-center text-sm text-white/50 mt-6">
        لديك حساب بالفعل؟{' '}
        <Link href="/login" className="text-gold hover:underline">
          تسجيل الدخول
        </Link>
      </p>
    </motion.div>
  );
}
