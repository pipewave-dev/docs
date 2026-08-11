import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';
import { canonicalUrl } from '@/lib/metadata';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = source.getPages().map((page) => ({
    url: canonicalUrl(page.url),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));
  return [{ url: canonicalUrl('/'), changeFrequency: 'weekly', priority: 1 }, ...pages];
}
