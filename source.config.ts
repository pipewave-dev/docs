import { defineDocs, defineConfig } from 'fumadocs-mdx/config';
import { pageSchema } from 'fumadocs-core/source/schema';
import { z } from 'zod';
import { remarkVersions, resolveVersions } from './src/lib/versions';

export const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    // The installed fumadocs-mdx (15.2.3) does not pass the base page schema
    // into the `schema` callback as a `base` argument — the callback only
    // receives `{ path, source }`. To extend Fumadocs' own page schema while
    // making `description` mandatory, `pageSchema` is imported directly from
    // `fumadocs-core/source/schema` (the non-deprecated source, per
    // fumadocs-mdx/dist/config/index.js) and extended here.
    schema: pageSchema.extend({
      title: z.string().transform(resolveVersions),
      description: z.string().transform(resolveVersions),
      keywords: z.array(z.string()).optional(),
    }),
  },
});

export default defineConfig({
  mdxOptions: {
    // First in the list: headings, search data and highlighted code are all
    // derived from the tree, so they only see resolved versions.
    remarkPlugins: (plugins) => [remarkVersions, ...plugins],
    // Diagram source is not prose. Left in, it fills search results with
    // `<Mermaid chart="graph LR...">` fragments.
    remarkStructureOptions: {
      mdxTypes: (node) => node.name !== 'Mermaid' && node.children.length === 0,
    },
    // Shiki (bundled with fumadocs-core) already runs by default via its
    // `rehypeCode` plugin. Only the themes are overridden here: `vitesse-light`
    // / `vitesse-dark` give code noticeably more tonal contrast between
    // keywords, strings, types and comments than the stock `github-*` pair,
    // while staying legible in both colour schemes.
    //
    // `defaultColor: false` is required — it makes Shiki emit the
    // `--shiki-light` / `--shiki-dark` CSS variables that fumadocs-ui's
    // stylesheet switches between, instead of baking one theme's colours into
    // inline styles. Dropping it breaks dark mode.
    //
    // Only `themes` is set so fumadocs' own default transformers (language
    // icon, code tabs, and the `[!code highlight]` / `[!code ++]` notation
    // family) stay enabled.
    rehypeCodeOptions: {
      themes: {
        light: 'vitesse-light',
        dark: 'vitesse-dark',
      },
      defaultColor: false,
    },
  },
});
