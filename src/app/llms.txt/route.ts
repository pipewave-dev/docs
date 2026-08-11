import { source } from '@/lib/source';
import { SITE } from '@/lib/site';
import { canonicalUrl } from '@/lib/metadata';

export const dynamic = 'force-static';

export function GET() {
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    '## Documentation',
    '',
    ...source.getPages().map(
      (page) => `- [${page.data.title}](${canonicalUrl(page.url)}): ${page.data.description}`,
    ),
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
