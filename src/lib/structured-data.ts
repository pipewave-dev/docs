import { SITE } from './site';
import { canonicalUrl } from './metadata';

// Bare `SITE.url` has no trailing slash (`https://pipewave.dev`), but the
// home page's emitted path and canonical tag are `https://pipewave.dev/`
// (trailingSlash: true). Route root-identifying JSON-LD fields through
// canonicalUrl('/') so they agree with the home page's own canonical link
// rather than diverging by a trailing slash.
const SITE_ROOT_URL = canonicalUrl('/');

export function softwareApplicationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE.name,
    description: SITE.description,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Cross-platform',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    url: SITE_ROOT_URL,
  };
}

export function techArticleLd(args: { title: string; description: string; url: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: args.title,
    description: args.description,
    url: args.url,
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE_ROOT_URL },
  };
}

export function breadcrumbLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
