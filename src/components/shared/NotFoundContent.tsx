import Link from 'next/link';

export function NotFoundContent() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 text-center">
      <div>
        <div className="text-gradient-gold text-6xl font-extrabold mb-4">404</div>
        <h1 className="text-xl font-bold mb-2">الصفحة غير موجودة</h1>
        <p className="text-white/50 mb-8">الصفحة التي تبحث عنها غير متاحة أو تم نقلها.</p>
        <Link href="/dashboard" className="inline-block text-black px-6 py-2.5 rounded-xl bg-gold-gradient text-sm font-semibold shadow-gold-sm">
          العودة للرئيسية
        </Link>
      </div>
    </main>
  );
}
