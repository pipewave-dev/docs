import { loader, type Source } from 'fumadocs-core/source';
import { openapiPlugin } from 'fumadocs-openapi/server';
import { docs } from '@/.source';
import { operationMarkdown, operationSearchData } from './openapi/markdown';
import { operations, type ApiOperation } from './openapi/spec';
import { canonicalUrl } from './metadata';
import { resolveVersions } from './versions';

interface ApiPageData {
  title: string;
  description: string;
  keywords?: string[];
  operation: ApiOperation;
  structuredData: ReturnType<typeof operationSearchData>;
  /** Read by `openapiPlugin` to show the HTTP method in the sidebar. */
  _openapi: { method: string };
}

/**
 * API reference pages have no MDX file. They are generated from
 * `openapi/pipewave-server.yaml` and join the same page tree as the MDX pages, so
 * navigation, search, the sitemap and the llms files all include them.
 * Their order in the sidebar comes from `content/docs/server/api/meta.json`.
 */
const apiSource: Source<{ pageData: ApiPageData; metaData: { pages?: string[] } }> = {
  files: operations.map((operation) => ({
    type: 'page',
    path: `server/api/${operation.slug}.mdx`,
    data: {
      title: operation.title,
      description: operation.summary,
      operation,
      structuredData: operationSearchData(operation),
      _openapi: { method: operation.method },
    },
  })),
};

export const source = loader({
  baseUrl: '/docs',
  source: { docs: docs.toFumadocsSource(), api: apiSource },
  plugins: [openapiPlugin()],
});

export type DocsPage = ReturnType<typeof source.getPages>[number];

/** The page as Markdown, with version tokens resolved. Used by every plain-text output. */
export async function getPageMarkdown(page: DocsPage): Promise<string> {
  const body =
    page.type === 'api'
      ? operationMarkdown(page.data.operation)
      : resolveVersions(await page.data.getText('raw'))
          .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
          .trim();
  if (!body) throw new Error(`"${page.url}" has no content`);
  return `# ${page.data.title}\n\nURL: ${canonicalUrl(page.url)}\n\n${page.data.description}\n\n${body}\n`;
}

/**
 * Path of the Markdown version of a page. The `.md` suffix is required: without
 * it, a section page and its children would need `examples` to be both a file
 * and a directory in the static export.
 */
export function markdownPath(page: DocsPage): string {
  return `/llms-mdx/${page.slugs.length > 0 ? page.slugs.join('/') : 'index'}.md`;
}
