import { createMarkdownRenderer } from 'fumadocs-core/content/md';
import { remarkGfm } from 'fumadocs-core/mdx-plugins/remark-gfm';
import defaultMdxComponents from 'fumadocs-ui/mdx';

const { MarkdownServer } = createMarkdownRenderer({ remarkPlugins: [remarkGfm] });

/** Renders a Markdown string from the OpenAPI file on the server. */
export function Markdown({ children }: { children: string }) {
  return <MarkdownServer components={defaultMdxComponents}>{children}</MarkdownServer>;
}
