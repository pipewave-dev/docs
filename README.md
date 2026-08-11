# pipewave-documents-v2

The documentation site for [Pipewave](https://pipewave.dev), a real-time messaging
engine for Go. This project is a **Next.js + Fumadocs** static site that **replaces**
the previous Vite SPA at [`../pipewave-docpages`](../pipewave-docpages). That project
is kept as a read-only reference during migration and is not modified by this one.

The old SPA shipped its content as client-rendered React, which meant search engines
and JS-disabled clients saw an empty shell. This project statically prerenders every
page to HTML at build time, so the full article text, headings, and navigation are
present in the response with no JavaScript execution required.

## Why this replaces pipewave-docpages

- **Prerendered HTML.** Every route in `content/docs/**` is exported as static HTML
  (`output: 'export'`) — verified by disabling JavaScript in the browser and
  confirming the article is still readable.
- **SEO metadata.** Every page carries a hand-written `title` and `description`,
  canonical URLs, OpenGraph/Twitter tags, and JSON-LD, plus a generated
  `sitemap.xml` and `robots.txt`.
- **LLM-friendly output.** `/llms.txt` and `/llms-full.txt` list every page, and each
  page has a raw-Markdown counterpart plus a "Copy as Markdown" button.
- **Client-side search that works without a server.** Search runs against a static
  Orama index emitted at build time — no search backend to run or scale.

## Commands

This project uses **pnpm**.

```bash
pnpm dev         # start the Next.js dev server
pnpm build       # produce the static export in out/
pnpm test        # run the vitest suite against the built output (run `pnpm build` first)
pnpm typecheck   # tsc --noEmit
```

`pnpm start` serves the built `out/` directory with `npx serve` as a sanity check
that the site behaves as pure static files (see Deployment below).

A full clean-build verification looks like:

```bash
rm -rf .next out .source
pnpm build && pnpm test && pnpm typecheck
```

## Where content lives

All documentation content is under `content/docs/**`, one `.mdx` file per page.
The directory structure maps directly to the URL structure (e.g.
`content/docs/embedded/module-api/send-to-user.mdx` becomes
`/docs/embedded/module-api/send-to-user/`). Navigation order and grouping within
each folder is controlled by the adjacent `meta.json` files.

Every `.mdx` page **must** carry hand-written frontmatter:

```md
---
title: "Page Title"
description: A one- or two-sentence, human-written summary of the page.
---
```

Both fields are enforced by the content schema in `source.config.ts` (`description`
is a required field, not optional) — a page without one fails the build, not just a
lint pass.

## Deployment

This site is a **static export** (`output: 'export'` in `next.config.mjs`) with
`trailingSlash: true`. The build produces a self-contained `out/` directory that can
be uploaded to any static host (S3 + CloudFront, Netlify, Vercel static hosting,
GitHub Pages, nginx, etc.) with no Node.js process serving requests at runtime.

This has one binding consequence for future changes to this repository:

> **No server-only features may be added.** Route Handlers must stay `GET`-only and
> export `dynamic = 'force-static'` (see `src/app/api/search/route.ts`,
> `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/llms.txt/route.ts`,
> `src/app/llms-full.txt/route.ts` for the existing examples). Anything that needs a
> live server — middleware, dynamic API responses, ISR/on-demand revalidation,
> `next/image` optimization — is off the table. If a feature can't be expressed as
> content generated once at build time, it doesn't belong in this project.

### Hosting requirement: do not force-append trailing slashes to `/api/search`

The static search index is emitted at **`/api/search`** — a bare file with **no**
trailing slash — even though the rest of the site uses `trailingSlash: true` (every
docs page is emitted as `/docs/foo/index.html`, served at `/docs/foo/`). This is
intentional and internally consistent: the search client fetches the literal path
`/api/search`, and that is exactly the path Next emits for a static Route Handler
under `output: 'export'`.

This means the site is only correct on a host that serves `/api/search` byte-for-byte
as requested. **Do not** put this site behind a static host or CDN rule that
force-redirects or force-rewrites all paths to add a trailing slash (e.g. a blanket
"add trailing slash" redirect rule) — that would turn `/api/search` into
`/api/search/`, which does not exist, and search would fail with a 404 while every
other page continues to work normally. If your host applies such a rule globally,
add an explicit exception for `/api/search`.

## Testing

`pnpm test` runs `tests/build-output.test.ts` against the contents of `out/` (run
`pnpm build` first). It verifies, among other things, that every MDX page emits an
HTML file, that every page has a title/description/canonical link, that the search
index and `llms.txt` cover every page, that there are no broken internal links, and
that every `sitemap.xml` `<loc>` entry exactly matches the canonical URL of the page
it points to.
