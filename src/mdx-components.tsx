import { Step, Steps } from 'fumadocs-ui/components/steps';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';
import { Accordion, Accordions } from '@/components/mdx/accordion';
import { Mermaid } from '@/components/mdx/mermaid';
import { Tab, Tabs } from '@/components/mdx/tabs';

/**
 * The component map MDX pages are rendered with. Everything listed here can be
 * used in a page without an import.
 *
 * Shiki already highlights fenced code at build time (fumadocs-mdx enables
 * fumadocs-core's `rehypeCode` plugin by default), but the highlighted `<pre>`
 * only gains its chrome — rounded container, language icon, copy button,
 * horizontal-scroll viewport — when `pre` is mapped to Fumadocs' `CodeBlock`.
 * That mapping lives in `defaultMdxComponents`, so a page rendering `<MDX />`
 * with no components emits a bare, unstyled `<pre>`, and the `icon` attribute
 * `rehypeCode` attaches leaks into the DOM as a no-op HTML attribute.
 *
 * `defaultMdxComponents` also provides `Callout`, `Cards` and `Card`.
 */
export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    Accordion,
    Accordions,
    Mermaid,
    Step,
    Steps,
    Tab,
    Tabs,
    ...components,
  };
}
