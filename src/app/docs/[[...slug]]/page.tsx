import { notFound } from 'next/navigation';
import { DocsBody, DocsPage } from 'fumadocs-ui/page';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/docs/page-header';
import { buildMetadata } from '@/lib/metadata';
import { source } from '@/lib/source';
import { getMDXComponents } from '@/mdx-components';

export default async function Page(props: { params: Promise<{ slug?: string[] }> }) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (page?.type !== 'docs') notFound();

  const MDX = page.data.body;

  return (
    <DocsPage toc={page.data.toc} full={false}>
      <PageHeader page={page} />
      <DocsBody>
        <MDX components={getMDXComponents()} />
      </DocsBody>
    </DocsPage>
  );
}

export function generateStaticParams() {
  // API operations have their own route, src/app/docs/server/api/[operation].
  return source
    .getPages()
    .filter((page) => page.type === 'docs')
    .map((page) => ({ slug: page.slugs }));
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
