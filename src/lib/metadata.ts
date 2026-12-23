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

export const OG_SIZE = { width: 1200, height: 630 };

/** Path of the social image of a page, rendered by src/app/og/[...slug]/route.tsx. */
export function ogImagePath(path: string): string {
  return `/og/${path.replace(/^\/|\/$/g, '')}/image.png`.replace('//', '/');
}

export function buildMetadata(args: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}): Metadata {
  const url = canonicalUrl(args.path);
  const image = { url: ogImagePath(args.path), ...OG_SIZE, alt: args.title };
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
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: args.title,
      description: args.description,
      images: [image],
    },
  };
}
