import { source } from '@/lib/source';

export const dynamic = 'force-static';

export async function GET(_req: Request, props: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await props.params;
  const last = slug[slug.length - 1];
  if (last !== 'llms.mdx') {
    throw new Error(`unexpected request to docs catch-all route handler: ${slug.join('/')}`);
  }
  const pageSlug = slug.slice(0, -1);
  const page = source.getPage(pageSlug);
  if (!page) {
    throw new Error(`llms.mdx: no page found for slug [${pageSlug.join('/')}]`);
  }
  const raw = await page.data.getText('raw');
  if (!raw.trim()) {
    throw new Error(`llms.mdx: raw source for "${page.url}" is empty`);
  }
  return new Response(raw, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({ slug: [...page.slugs, 'llms.mdx'] }));
}
