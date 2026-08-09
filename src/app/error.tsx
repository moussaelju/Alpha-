'use client';

import { useEffect } from 'react';
import { RefreshCw, Home } from 'lucide-react';
import Link from 'next/link';

// Next.js App Router error boundary — catches any uncaught error in a
// page/layout below it and shows a friendly recovery screen with a
// retry button instead of a raw stack trace or blank page.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center px-4 text-center">
      <div className="max-w-sm">
        <div className="text-5xl mb-4">⚠️</div>
        <h1 className="text-xl font-bold mb-2">حدث خطأ غير متوقع</h1>
        <p className="text-white/50 mb-8 text-sm">نعتذر عن الإزعاج. حاول مرة أخرى أو عد للرئيسية.</p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={reset}
            className="flex items-center gap-2 text-black px-5 py-2.5 rounded-xl bg-gold-gradient text-sm font-semibold shadow-gold-sm"
          >
            <RefreshCw className="size-4" />
            إعادة المحاولة
          </button>
          <Link href="/dashboard" className="flex items-center gap-2 text-white/60 px-5 py-2.5 rounded-xl bg-white/5 text-sm">
            <Home className="size-4" />
            الرئيسية
          </Link>
        </div>
      </div>
    </main>
  );
}
