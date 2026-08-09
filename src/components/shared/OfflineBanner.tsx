'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

// Simple, real network-status detection (navigator.onLine + events) —
// shows a persistent banner while offline and auto-hides on recovery.
// Mounted once, app-wide, via layout.tsx.
export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-[80] bg-red-500/10 border-t border-red-500/30 backdrop-blur-md px-4 py-2 flex items-center justify-center gap-2 text-xs text-red-300">
      <WifiOff className="size-3.5" />
      لا يوجد اتصال بالإنترنت — سيتم استئناف العمل تلقائياً عند عودة الاتصال
    </div>
  );
}
