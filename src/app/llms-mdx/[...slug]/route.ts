import { source } from '@/lib/source';

export const dynamic = 'force-static';

// Serves the raw MDX for a docs page at /llms-mdx/<page-slug>.
// This lives outside app/docs because Next.js forbids a required catch-all
// ("[...slug]") and an optional one ("[[...slug]]") at the same level, and
// app/docs/[[...slug]] already owns the docs pages themselves.
export async function GET(_req: Request, props: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await props.params;
  const page = source.getPage(slug);
  if (!page) {
    throw new Error(`llms.mdx: no page found for slug [${slug.join('/')}]`);
  }
  const raw = await page.data.getText('raw');
  if (!raw.trim()) {
    throw new Error(`llms.mdx: raw source for "${page.url}" is empty`);
  }
  return new Response(raw, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}

export function generateStaticParams() {
  // A required catch-all cannot represent an empty slug, so the docs index page
  // (slugs: []) is skipped -- it would export to "/llms-mdx", which does not
  // match "/llms-mdx/[...slug]".
  return source
    .getPages()
    .filter((page) => page.slugs.length > 0)
    .map((page) => ({ slug: page.slugs }));
}
