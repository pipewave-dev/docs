import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';
import { SITE } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = source.getPages().map((page) => ({
    url: new URL(page.url, SITE.url).toString(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));
  return [{ url: SITE.url, changeFrequency: 'weekly', priority: 1 }, ...pages];
}
