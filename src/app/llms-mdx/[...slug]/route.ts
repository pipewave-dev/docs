import { getPageMarkdown, markdownPath, source } from '@/lib/source';

export const dynamic = 'force-static';

const slugOf = (path: string) => path.replace('/llms-mdx/', '').split('/');

// Serves the Markdown for a docs page at the path `markdownPath` returns.
// This lives outside app/docs because Next.js forbids a required catch-all
// ("[...slug]") and an optional one ("[[...slug]]") at the same level, and
// app/docs/[[...slug]] already owns the docs pages themselves.
export async function GET(_req: Request, props: { params: Promise<{ slug: string[] }> }) {
  const path = `/llms-mdx/${(await props.params).slug.join('/')}`;
  const page = source.getPages().find((candidate) => markdownPath(candidate) === path);
  if (!page) throw new Error(`llms-mdx: no page found for ${path}`);
  return new Response(await getPageMarkdown(page), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({ slug: slugOf(markdownPath(page)) }));
}
