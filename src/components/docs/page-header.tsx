import { MarkdownCopyButton } from 'fumadocs-ui/layouts/docs/page';
import { DocsDescription, DocsTitle } from 'fumadocs-ui/page';
import { canonicalUrl } from '@/lib/metadata';
import { markdownPath, type DocsPage } from '@/lib/source';
import { breadcrumbLd, techArticleLd } from '@/lib/structured-data';

// JSON.stringify does not escape `<`, so a title/description containing a
// literal `</script>` could prematurely close this script tag when embedded
// via dangerouslySetInnerHTML. Not currently reachable (frontmatter is
// hand-authored, not user input), but escaping `<` as its unicode sequence
// is a standard, zero-cost hardening for inline JSON-LD.
function serializeLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Title, description, page actions and JSON-LD: the part every docs page shares. */
export function PageHeader({ page }: { page: DocsPage }) {
  const { title, description } = page.data;
  const markdownUrl = markdownPath(page);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeLd([
            techArticleLd({ title, description, url: canonicalUrl(page.url) }),
            breadcrumbLd([
              { name: 'Docs', url: canonicalUrl('/docs') },
              { name: title, url: canonicalUrl(page.url) },
            ]),
          ]),
        }}
      />
      <DocsTitle>{title}</DocsTitle>
      <DocsDescription className="mb-0">{description}</DocsDescription>
      <div className="flex flex-wrap items-center gap-4 border-b pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl}>Copy page as Markdown</MarkdownCopyButton>
        <a
          href={markdownUrl}
          className="text-xs font-medium text-fd-muted-foreground underline-offset-4 hover:text-fd-foreground hover:underline"
        >
          View as Markdown
        </a>
      </div>
    </>
  );
}
