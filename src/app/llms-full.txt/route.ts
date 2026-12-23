import { SITE } from '@/lib/site';
import { getPageMarkdown, source } from '@/lib/source';

export const dynamic = 'force-static';

export async function GET() {
  const pages = await Promise.all(source.getPages().map(getPageMarkdown));
  return new Response([`# ${SITE.name}\n`, ...pages].join('\n---\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
