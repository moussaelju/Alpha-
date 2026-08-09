import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans_Arabic } from 'next/font/google';
import './globals.css';
import { AppearanceProvider } from '@/components/appearance/AppearanceProvider';
import { OfflineBanner } from '@/components/shared/OfflineBanner';
import { PwaManager } from '@/components/shared/PwaManager';

// Fixes a real gap: tailwind.config.ts's `sans` font family has
// referenced this exact CSS variable since Phase 0, but nothing ever
// actually loaded the font — every page has silently been rendering
// in the browser's default sans-serif instead of the intended
// premium typography.
const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-arabic',
  display: 'swap'
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://alphaqudrat.com'),
  title: {
    default: 'ألفا قدرات | منصة تدريب القدرات الكمية',
    template: '%s | ألفا قدرات'
  },
  description:
    'منصة تعليمية مستقلة من مجتمع ألفا لتدريب طلاب القدرات على أسئلة القدرات الكمية. للأغراض التعليمية فقط، وغير تابعة لهيئة قياس.',
  keywords: ['قدرات', 'اختبار القدرات', 'القدرة الكمية', 'قياس', 'ألفا قدرات', 'تدريب قدرات'],
  openGraph: {
    type: 'website',
    locale: 'ar_SA',
    siteName: 'ألفا قدرات',
    title: 'ألفا قدرات | منصة تدريب القدرات الكمية',
    description: 'تدرّب على أسئلة القدرات الكمية التي جمعها مجتمع ألفا.'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ألفا قدرات',
    description: 'منصة تدريب القدرات الكمية من مجتمع ألفا'
  },
  robots: { index: true, follow: true },
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.svg',
    apple: '/icons/icon-192.svg'
  },
  alternates: {
    canonical: '/'
  }
};

export const viewport: Viewport = {
  themeColor: '#050505',
  colorScheme: 'dark'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`dark ${ibmPlexSansArabic.variable}`}>
      <body className="bg-background text-white font-sans antialiased selection:bg-gold/30">
        <a href="#main-content" className="skip-link">
          تخطي إلى المحتوى الرئيسي
        </a>
        <AppearanceProvider>{children}</AppearanceProvider>
        <OfflineBanner />
        <PwaManager />
      </body>
    </html>
  );
}
