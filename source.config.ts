import { defineDocs, defineConfig } from 'fumadocs-mdx/config';
import { pageSchema } from 'fumadocs-core/source/schema';
import { z } from 'zod';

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
      title: z.string(),
      description: z.string(),
      keywords: z.array(z.string()).optional(),
    }),
  },
});

export default defineConfig();
