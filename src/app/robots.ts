import type { MetadataRoute } from 'next';
import { getHostTenant } from '@/lib/auth';
import { siteUrl } from '@/lib/tenant';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const tenant = await getHostTenant();

  if (tenant.kind === 'site') {
    return {
      rules: { userAgent: '*', allow: '/', disallow: ['/auth/', '/api/'] },
      sitemap: siteUrl('/sitemap.xml'),
    };
  }

  return { rules: { userAgent: '*', allow: '/login', disallow: '/' } };
}
