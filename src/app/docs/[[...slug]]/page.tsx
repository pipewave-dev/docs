import { notFound } from 'next/navigation';
import { DocsPage, DocsBody, DocsTitle, DocsDescription } from 'fumadocs-ui/page';
import type { Metadata } from 'next';
import { source } from '@/lib/source';
import { buildMetadata } from '@/lib/metadata';
import { techArticleLd, breadcrumbLd } from '@/lib/structured-data';
import { SITE } from '@/lib/site';

// The site is configured with `trailingSlash: true`, so every emitted HTML
// path ends in `/` (e.g. `/docs/index.html` is served as `/docs/`). Next's
// Metadata API resolves `alternates.canonical` through that config
// automatically, but raw JSON-LD strings are not passed through Next's
// metadata resolver, so trailing slashes must be added here to keep
// canonical URLs from diverging from emitted paths.
function canonicalUrl(path: string): string {
  const url = new URL(path, SITE.url);
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.toString();
}

export default async function Page(props: { params: Promise<{ slug?: string[] }> }) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;

  return (
    <DocsPage toc={page.data.toc} full={false}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            techArticleLd({
              title: page.data.title,
              description: page.data.description,
              url: canonicalUrl(page.url),
            }),
            breadcrumbLd([
              { name: 'Docs', url: canonicalUrl('/docs') },
              { name: page.data.title, url: canonicalUrl(page.url) },
            ]),
          ]),
        }}
      />
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX />
      </DocsBody>
    </DocsPage>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) return {};
  return buildMetadata({
    title: page.data.title,
    description: page.data.description,
    path: page.url,
    keywords: page.data.keywords,
  });
}
