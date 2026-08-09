'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { signInWithPassword, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(
    params.get('error') === 'banned' ? 'تم إيقاف هذا الحساب. تواصل مع الإدارة إذا كنت تعتقد أن هذا خطأ.' : null
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await signInWithPassword(email, password);
    setLoading(false);
    if (error) {
      setError('البريد الإلكتروني أو كلمة المرور غير صحيحة');
      return;
    }
    router.push(params.get('redirect') || '/dashboard');
    router.refresh();
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-md glass rounded-3xl p-8 shadow-gold-sm"
    >
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-gradient-gold">ألفا قدرات</h1>
        <p className="text-white/50 text-sm mt-2">سجّل الدخول لمتابعة تدريبك</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="البريد الإلكتروني"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="example@email.com"
        />
        <Input
          label="كلمة المرور"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />

        {error && <p className="text-sm text-red-400 text-center">{error}</p>}

        <div className="flex justify-end -mt-2">
          <Link href="/forgot-password" className="text-xs text-gold hover:underline">
            نسيت كلمة المرور؟
          </Link>
        </div>

        <Button type="submit" loading={loading} className="w-full mt-2">
          تسجيل الدخول
        </Button>
      </form>

      <div className="flex items-center gap-3 my-6">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs text-white/30">أو</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <Button variant="ghost" className="w-full" onClick={() => signInWithGoogle()}>
        المتابعة عبر جوجل
      </Button>

      <p className="text-center text-sm text-white/50 mt-6">
        ليس لديك حساب؟{' '}
        <Link href="/register" className="text-gold hover:underline">
          إنشاء حساب
        </Link>
      </p>
    </motion.div>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
