import { notFound } from 'next/navigation';
import { DocsPage, DocsBody, DocsTitle, DocsDescription } from 'fumadocs-ui/page';
import type { Metadata } from 'next';
import { source } from '@/lib/source';
import { buildMetadata, canonicalUrl } from '@/lib/metadata';
import { techArticleLd, breadcrumbLd } from '@/lib/structured-data';
import CopyMarkdown from '@/components/copy-markdown';

// JSON.stringify does not escape `<`, so a title/description containing a
// literal `</script>` could prematurely close this script tag when embedded
// via dangerouslySetInnerHTML. Not currently reachable (frontmatter is
// hand-authored, not user input), but escaping `<` as its unicode sequence
// is a standard, zero-cost hardening for inline JSON-LD.
function serializeLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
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
          __html: serializeLd([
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
      {page.slugs.length > 0 && (
        <CopyMarkdown url={`/llms-mdx/${page.slugs.join('/')}`} />
      )}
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
