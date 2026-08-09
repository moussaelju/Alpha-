'use client';

import { useEffect, useState } from 'react';
import { Download, X, RefreshCw } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Mounted once app-wide (layout.tsx). Registers the service worker,
// listens for the native install prompt (Android/desktop Chrome —
// iOS Safari has no equivalent API, "Add to Home Screen" is manual
// there), and surfaces an update banner when a new service worker
// version is waiting to activate.
export function PwaManager() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstall, setShowInstall] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(newWorker);
              setUpdateAvailable(true);
            }
          });
        });
      })
      .catch(() => {});

    function onBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
      setShowInstall(true);
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  async function handleInstall() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setShowInstall(false);
    setInstallPrompt(null);
  }

  function handleUpdate() {
    waitingWorker?.postMessage({ type: 'SKIP_WAITING' });
    window.location.reload();
  }

  return (
    <>
      {showInstall && (
        <div className="fixed bottom-4 left-4 right-4 sm:right-auto sm:w-80 z-[75] glass-gold rounded-2xl p-4 shadow-gold-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Download className="size-5 text-gold shrink-0" />
              <div>
                <p className="text-sm font-medium">ثبّت التطبيق</p>
                <p className="text-white/40 text-xs">استخدم ألفا قدرات كتطبيق مستقل</p>
              </div>
            </div>
            <button onClick={() => setShowInstall(false)} className="text-white/30 hover:text-white shrink-0">
              <X className="size-4" />
            </button>
          </div>
          <button onClick={handleInstall} className="w-full mt-3 h-9 rounded-xl bg-gold-gradient text-black text-xs font-semibold">
            تثبيت الآن
          </button>
        </div>
      )}

      {updateAvailable && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[75] glass-gold rounded-full px-4 py-2 flex items-center gap-3 shadow-gold-sm">
          <span className="text-xs text-white/80">يتوفر تحديث جديد</span>
          <button onClick={handleUpdate} className="flex items-center gap-1 text-xs text-gold font-semibold">
            <RefreshCw className="size-3.5" />
            تحديث
          </button>
        </div>
      )}
    </>
  );
}
