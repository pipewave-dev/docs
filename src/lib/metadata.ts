import type { Metadata } from 'next';
import { SITE } from './site';

// The site is configured with `trailingSlash: true`, so every emitted HTML
// path ends in `/` (e.g. `/docs/index.html` is served as `/docs/`). Next's
// Metadata API resolves `alternates.canonical` through that config
// automatically, but anything we serialize ourselves — JSON-LD strings,
// sitemap <loc> entries — bypasses that resolver entirely. Centralizing the
// trailing-slash normalization here means every URL this project emits
// (canonical tags, OpenGraph/Twitter urls, JSON-LD, sitemap entries) is
// guaranteed to agree, rather than relying on Next's resolver in one place
// and hand-rolled logic in another.
export function canonicalUrl(path: string): string {
  const url = new URL(path, SITE.url);
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.toString();
}

export function buildMetadata(args: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}): Metadata {
  const url = canonicalUrl(args.path);
  return {
    title: args.title,
    description: args.description,
    keywords: args.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: args.title,
      description: args.description,
      url,
      siteName: SITE.name,
      type: 'article',
    },
    twitter: { card: 'summary_large_image', title: args.title, description: args.description },
  };
}
