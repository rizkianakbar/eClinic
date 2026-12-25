import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/tenant';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl('/'), changeFrequency: 'weekly', priority: 1 },
    { url: siteUrl('/signup'), changeFrequency: 'monthly', priority: 0.8 },
  ];
}
