import { source } from '@/lib/source';
import { SITE } from '@/lib/site';
import { canonicalUrl } from '@/lib/metadata';

export const dynamic = 'force-static';

export async function GET() {
  const parts = await Promise.all(
    source.getPages().map(async (page) => {
      const raw = await page.data.getText('raw');
      const body = raw.replace(/^---[\s\S]*?---\n/, '').trim();
      if (!body) {
        throw new Error(
          `llms-full.txt: page "${page.url}" produced empty body after stripping frontmatter`,
        );
      }
      return `# ${page.data.title}\nURL: ${canonicalUrl(page.url)}\n\n${body}`;
    }),
  );
  return new Response([`# ${SITE.name}`, ...parts].join('\n\n---\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
