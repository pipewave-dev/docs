import type { Metadata } from 'next';
import { SITE } from './site';

export function buildMetadata(args: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}): Metadata {
  const url = new URL(args.path, SITE.url).toString();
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
