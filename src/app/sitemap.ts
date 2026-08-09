import type { MetadataRoute } from 'next';

// Only truly public, unauthenticated pages belong in the sitemap —
// everything else requires login and shouldn't be indexed.
export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://alphaqudrat.com';
  const now = new Date();

  return [
    { url: siteUrl, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/login`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${siteUrl}/register`, lastModified: now, changeFrequency: 'yearly', priority: 0.5 }
  ];
}
