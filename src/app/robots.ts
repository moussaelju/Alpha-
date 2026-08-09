import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://alphaqudrat.com';
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/login', '/register'],
        disallow: ['/admin', '/dashboard', '/api', '/chat', '/shop', '/profile', '/settings']
      }
    ],
    sitemap: `${siteUrl}/sitemap.xml`
  };
}
