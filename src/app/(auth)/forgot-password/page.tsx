'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await resetPassword(email);
    setLoading(false);
    setSent(true);
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md glass rounded-3xl p-8 shadow-gold-sm">
        <h1 className="text-2xl font-bold text-gradient-gold text-center mb-2">استعادة كلمة المرور</h1>
        <p className="text-white/50 text-sm text-center mb-8">
          أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين
        </p>

        {sent ? (
          <p className="text-center text-sm text-white/70">
            إذا كان البريد مسجلاً لدينا، ستصلك رسالة خلال دقائق. تحقق من صندوق الوارد.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="البريد الإلكتروني"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" loading={loading} className="w-full mt-2">
              إرسال رابط الاستعادة
            </Button>
          </form>
        )}

        <p className="text-center text-sm text-white/50 mt-6">
          <Link href="/login" className="text-gold hover:underline">
            العودة لتسجيل الدخول
          </Link>
        </p>
      </div>
    </main>
  );
}
