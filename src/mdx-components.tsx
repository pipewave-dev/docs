import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';

/**
 * The component map MDX pages are rendered with.
 *
 * Shiki already highlights fenced code at build time (fumadocs-mdx enables
 * fumadocs-core's `rehypeCode` plugin by default), but the highlighted `<pre>`
 * only gains its chrome — rounded container, language icon, copy button,
 * horizontal-scroll viewport — when `pre` is mapped to Fumadocs' `CodeBlock`.
 * That mapping lives in `defaultMdxComponents`, so a page rendering `<MDX />`
 * with no components emits a bare, unstyled `<pre>`, and the `icon` attribute
 * `rehypeCode` attaches leaks into the DOM as a no-op HTML attribute.
 */
export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    ...components,
  };
}
