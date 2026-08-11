# Pipewave Documents v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a statically-exported Next.js documentation site for Pipewave that search engines and AI assistants can read, replacing the client-rendered Vite SPA at `pipewave-docpages/`.

**Architecture:** Next.js 16 App Router with `output: 'export'` produces one prerendered HTML file per page — no server runtime. Fumadocs supplies the MDX pipeline, sidebar, TOC, and a search index that is compiled to a static JSON asset at build time and queried entirely in the browser. Content lives as MDX under `content/docs/`, and that directory is the single source of truth from which the sidebar, search index, sitemap, and `llms.txt` are all derived.

**Tech Stack:** Next.js 16.3, React 19, Fumadocs UI/Core 16.14, fumadocs-mdx 15.2, Tailwind CSS v4, TypeScript 5.9, pnpm 10, Vitest (for build-output assertions).

**Spec:** `docs/superpowers/specs/2026-08-11-pipewave-documents-v2-design.md`

## Global Constraints

- **Static export only.** `output: 'export'` in `next.config.mjs`. Never add a feature requiring a Node.js server. No cookies, no rewrites/redirects/headers, no middleware, no Server Actions, no ISR.
- **Route Handlers must be static.** Only `GET`, and every handler must `export const dynamic = 'force-static'`. A handler that reads from `Request` cannot be used.
- **`trailingSlash: true`** so canonical URLs never diverge from emitted paths.
- **No unsubstantiated benchmark numbers** in any user-facing copy. Specifically forbidden: "20–50% smaller payloads", "near-zero memory", any figure for connection counts or memory. Qualitative descriptions of the binary protocol and netpoll architecture are permitted.
- **Comparison-table fairness:** Socket.io sticky sessions must read "Required without adapter", never an unconditional "Required". Framework SDKs are described as purpose-built, never as a limitation versus "framework-agnostic".
- **Every MDX file carries frontmatter** with a hand-written `title` and `description`. `description` is never auto-truncated from body text.
- **English only.** No i18n routing, no `locale` parameters.
- **Never modify `pipewave-docpages/`.** It is read-only reference for the entire project.
- **Page count** means the number of `.mdx` files under `content/docs/`. Search index, sitemap, and `llms.txt` entry counts are each asserted against it.
- Package manager is **pnpm**. Node 24, pnpm 10 are installed.

## File Structure

| File | Responsibility |
|---|---|
| `next.config.mjs` | Static export, trailing slash, MDX plugin wiring |
| `source.config.ts` | Fumadocs MDX collection + frontmatter schema |
| `src/lib/source.ts` | Loader exposing the content tree (`source`) to every consumer |
| `src/lib/site.ts` | Single source of site constants (URL, name, social handles) |
| `src/lib/metadata.ts` | `buildMetadata()` — per-page title/description/canonical/OG |
| `src/lib/structured-data.ts` | JSON-LD builders (SoftwareApplication, TechArticle, Breadcrumb, FAQ) |
| `src/app/layout.tsx` | Root layout, `RootProvider`, base metadata |
| `src/app/docs/layout.tsx` | Docs shell (sidebar from `source.pageTree`) |
| `src/app/docs/[[...slug]]/page.tsx` | Catch-all docs page + `generateStaticParams` |
| `src/app/api/search/route.ts` | Static search index (`staticGET`) |
| `src/app/sitemap.ts` / `robots.ts` | Generated sitemap.xml and robots.txt |
| `src/app/llms.txt/route.ts` | Page index for AI consumers |
| `src/app/llms-full.txt/route.ts` | Entire docs as one text file |
| `src/app/docs/[...slug]/llms.mdx/route.ts` | Raw markdown per page |
| `src/components/search.tsx` | Search dialog wired to `staticClient` |
| `src/components/landing/*.tsx` | One file per landing section |
| `tests/build-output.test.ts` | Assertions against the built `out/` directory |
| `content/docs/**/*.mdx` | Documentation content |

## Task Sequence

Tasks 1–5 build the working skeleton (a site that builds, renders real HTML, and searches). Tasks 6–8 add SEO and AI surfaces. Tasks 9–12 migrate and author content. Task 13 is final verification.

The verification tests in Task 5 are written **before** the bulk content migration so that every later task is guarded by them.

---

### Task 1: Project scaffold that builds to static HTML

**Files:**
- Create: `package.json`, `next.config.mjs`, `tsconfig.json`, `postcss.config.mjs`
- Create: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/(home)/page.tsx`
- Create: `src/lib/site.ts`
- Create: `.gitignore` (already exists — verify contents)

**Interfaces:**
- Consumes: nothing.
- Produces: `SITE` constant from `src/lib/site.ts` with the exact shape:
  ```ts
  export const SITE = {
    name: 'Pipewave',
    url: 'https://pipewave.dev',
    tagline: 'Real-time messaging that thinks in users, not connections.',
    github: 'https://github.com/pipewave-dev',
    description: string,
  } as const
  ```
  Every later task imports `SITE` rather than hardcoding these values.

- [ ] **Step 1: Initialize the package**

Run from `pipewave-documents-v2/`:

```bash
cat > package.json <<'EOF'
{
  "name": "pipewave-documents-v2",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "npx serve out",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  }
}
EOF
pnpm add next@16.3.0 react@19 react-dom@19 fumadocs-ui@16.14.3 fumadocs-core@16.14.3 fumadocs-mdx@15.2.3
pnpm add -D typescript@5.9 @types/node @types/react @types/react-dom tailwindcss@4 @tailwindcss/postcss postcss vitest
```

- [ ] **Step 2: Write the Next.js and TypeScript config**

`next.config.mjs`:

```js
import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default withMDX(config);
```

`images.unoptimized` is required: the default image loader needs a server and is unsupported under static export.

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"], "@/.source": ["./.source/index.ts"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules", "out"]
}
```

- [ ] **Step 3: Write the site constants**

`src/lib/site.ts`:

```ts
export const SITE = {
  name: 'Pipewave',
  url: 'https://pipewave.dev',
  tagline: 'Real-time messaging that thinks in users, not connections.',
  github: 'https://github.com/pipewave-dev',
  description:
    'Pipewave is an open-source real-time messaging engine for Go. Run it embedded in your Go service or as a standalone server for any language, with WebSocket transport, automatic long-polling fallback, and message replay across reconnects.',
} as const;
```

- [ ] **Step 4: Write the Tailwind and root layout**

`postcss.config.mjs`:

```js
export default { plugins: { '@tailwindcss/postcss': {} } };
```

`src/app/globals.css`:

```css
@import 'tailwindcss';
@import 'fumadocs-ui/css/neutral.css';
@import 'fumadocs-ui/css/preset.css';
```

`src/app/layout.tsx`:

```tsx
import './globals.css';
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}
```

`src/app/(home)/page.tsx` — placeholder, replaced in Task 7:

```tsx
export default function HomePage() {
  return <main className="p-8"><h1 className="text-2xl font-bold">Pipewave</h1></main>;
}
```

- [ ] **Step 5: Verify the build emits real static HTML**

```bash
pnpm build
test -f out/index.html && grep -q "Pipewave" out/index.html && echo "PASS: static HTML emitted"
```

Expected: `PASS: static HTML emitted`. If `out/` does not exist, `output: 'export'` is not applied.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js static export with Tailwind and Fumadocs provider"
```

---

### Task 2: MDX pipeline and content source

**Files:**
- Create: `source.config.ts`
- Create: `src/lib/source.ts`
- Create: `content/docs/index.mdx`, `content/docs/meta.json`
- Modify: `.gitignore` (add `.source/`)

**Interfaces:**
- Consumes: nothing.
- Produces: `source` from `src/lib/source.ts`. Every later task uses exactly these members:
  - `source.getPages()` → array of pages, each with `.url: string`, `.slugs: string[]`, `.data.title`, `.data.description`, `.data.body`, `.data.toc`
  - `source.getPage(slugs?: string[])` → single page or `undefined`
  - `source.pageTree` → sidebar tree consumed by `DocsLayout`
  - `source.generateParams()` → `{ slug: string[] }[]` for `generateStaticParams`

- [ ] **Step 1: Write the MDX collection config**

`source.config.ts`:

```ts
import { defineDocs, defineConfig } from 'fumadocs-mdx/config';
import { z } from 'zod';

export const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: (base) =>
      base.extend({
        title: z.string(),
        description: z.string(),
        keywords: z.array(z.string()).optional(),
      }),
  },
});

export default defineConfig();
```

Extending the base schema (rather than replacing it) keeps Fumadocs' own fields intact while making `description` mandatory — the constraint that every page must carry one is enforced by the build, not by review.

- [ ] **Step 2: Write the source loader**

`src/lib/source.ts`:

```ts
import { loader } from 'fumadocs-core/source';
import { docs } from '@/.source';

export const source = loader({
  baseUrl: '/docs',
  source: docs.toFumadocsSource(),
});
```

- [ ] **Step 3: Add a first content page**

`content/docs/index.mdx`:

```mdx
---
title: What is Pipewave?
description: Pipewave is an open-source real-time messaging engine for Go that addresses users rather than connections, with WebSocket transport and automatic long-polling fallback.
---

Pipewave is an open-source real-time messaging engine for Go. You send messages to a
user, and Pipewave delivers them to every session that user has open, across every
server instance — without sticky sessions.
```

`content/docs/meta.json`:

```json
{ "title": "Documentation", "pages": ["index"] }
```

- [ ] **Step 4: Verify the schema rejects a page missing a description**

Create a temporary invalid file and confirm the build fails:

```bash
printf -- '---\ntitle: Broken\n---\n\nbody\n' > content/docs/__tmp-invalid.mdx
pnpm build 2>&1 | tail -20
```

Expected: build FAILS with a Zod validation error naming `description`. This proves the mandatory-description constraint is enforced.

```bash
rm content/docs/__tmp-invalid.mdx
```

- [ ] **Step 5: Verify the source loads**

```bash
echo '.source/' >> .gitignore
pnpm build && node -e "
const {source} = await import('./.source/index.js').catch(() => ({}));
" 2>/dev/null; pnpm typecheck && echo "PASS: types resolve"
```

Expected: build succeeds and `pnpm typecheck` passes.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add fumadocs-mdx pipeline with mandatory description frontmatter"
```

---

### Task 3: Docs route with prerendered pages

**Files:**
- Create: `src/app/docs/layout.tsx`
- Create: `src/app/docs/[[...slug]]/page.tsx`

**Interfaces:**
- Consumes: `source` (Task 2), `SITE` (Task 1).
- Produces: prerendered `/docs/**` HTML. Later tasks assume `generateStaticParams` covers every page in `source.getPages()`.

- [ ] **Step 1: Write the docs layout**

`src/app/docs/layout.tsx`:

```tsx
import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from '@/lib/source';
import { SITE } from '@/lib/site';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DocsLayout
      tree={source.pageTree}
      nav={{ title: SITE.name }}
      githubUrl={SITE.github}
    >
      {children}
    </DocsLayout>
  );
}
```

- [ ] **Step 2: Write the catch-all docs page**

`src/app/docs/[[...slug]]/page.tsx`:

```tsx
import { notFound } from 'next/navigation';
import { DocsPage, DocsBody, DocsTitle, DocsDescription } from 'fumadocs-ui/page';
import { source } from '@/lib/source';

export default async function Page(props: { params: Promise<{ slug?: string[] }> }) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;

  return (
    <DocsPage toc={page.data.toc} full={false}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <MDX />
      </DocsBody>
    </DocsPage>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}
```

`params` is a Promise in Next 15+; awaiting it is required.

- [ ] **Step 3: Verify the page prerenders to real HTML**

```bash
pnpm build
test -f out/docs/index.html && echo "docs page emitted"
grep -q "real-time messaging engine" out/docs/index.html && echo "PASS: prose is in the HTML"
```

Expected both lines print. The second is the crucial one — it proves content is in the initial HTML response rather than rendered by JavaScript, which is the entire reason for this project.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add prerendered docs route with sidebar and TOC"
```

---

### Task 4: Client-side search

**Files:**
- Create: `src/app/api/search/route.ts`
- Create: `src/components/search.tsx`
- Modify: `src/app/layout.tsx` (register the search dialog)

**Interfaces:**
- Consumes: `source` (Task 2).
- Produces: a static search index at `out/api/search/index.html` (or `out/api/search.json` depending on trailing-slash handling — Step 3 determines which) and a working search dialog.

This is the highest-risk task in the plan. Fumadocs' default search is a route handler, which normally cannot exist under static export; `staticGET` exists precisely to prerender it into a static asset. Verification happens against the built output, never against `next dev`, because the dev server would mask a failure here.

- [ ] **Step 1: Write the static search route**

`src/app/api/search/route.ts`:

```ts
import { source } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';

export const dynamic = 'force-static';
export const revalidate = false;
export const { staticGET: GET } = createFromSource(source);
```

`dynamic = 'force-static'` is required by Next.js to prerender any route handler under `output: 'export'`.

- [ ] **Step 2: Write the search dialog using the static client**

`src/components/search.tsx`:

```tsx
'use client';

import SearchDialog from 'fumadocs-ui/components/dialog/search-default';
import { staticClient } from 'fumadocs-core/search/client/orama-static';
import type { SharedProps } from 'fumadocs-ui/components/dialog/search';

export default function StaticSearchDialog(props: SharedProps) {
  return <SearchDialog {...props} client={staticClient()} />;
}
```

Register it in `src/app/layout.tsx` by replacing the bare `<RootProvider>` opening tag with:

```tsx
<RootProvider search={{ SearchDialog: StaticSearchDialog }}>
```

and adding the import:

```tsx
import StaticSearchDialog from '@/components/search';
```

- [ ] **Step 3: Verify the index is emitted as a static file**

```bash
pnpm build
find out -path '*api/search*' -print
```

Expected: at least one file. Record its exact path — Task 5 asserts against it.

If nothing is emitted, do not work around it by shipping a hand-rolled index. Stop and re-read <https://fumadocs.dev/docs/headless/search/orama> — the `staticGET` export name or path may have changed in a patch release.

- [ ] **Step 4: Verify search returns results in a real browser**

```bash
pnpm build && npx serve out -p 4173 &
sleep 3
```

Open `http://localhost:4173`, press `Ctrl+K` (or `Cmd+K`), type `pipewave`, and confirm a result appears and navigates correctly. Then stop the server.

This manual check is deliberate: an emitted index file does not prove the client can parse and query it.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add client-side search via Orama static index"
```

---

### Task 5: Build-output verification suite

**Files:**
- Create: `tests/build-output.test.ts`
- Create: `vitest.config.ts`

**Interfaces:**
- Consumes: the built `out/` directory and `source` (Task 2).
- Produces: `pnpm test` — the gate every later task must keep green.

Written now, before bulk content work, so the remaining tasks are guarded rather than reviewed by eye. These tests encode the spec's verification table.

- [ ] **Step 1: Write the config**

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000 },
});
```

- [ ] **Step 2: Write the failing tests**

`tests/build-output.test.ts`:

```ts
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const OUT = 'out';
const CONTENT = 'content/docs';

function walk(dir: string, ext: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    if (e.isDirectory()) return walk(full, ext);
    return extname(e.name) === ext ? [full] : [];
  });
}

const mdxFiles = () => walk(CONTENT, '.mdx');
const htmlFiles = () => walk(OUT, '.html');

describe('static export', () => {
  beforeAll(() => {
    if (!existsSync(OUT)) throw new Error('out/ missing — run `pnpm build` first');
  });

  it('emits one HTML file per MDX page', () => {
    // Every content page must have a corresponding prerendered HTML file.
    for (const mdx of mdxFiles()) {
      const slug = mdx.replace(`${CONTENT}/`, '').replace(/\.mdx$/, '');
      const candidates =
        slug === 'index'
          ? [join(OUT, 'docs', 'index.html')]
          : [join(OUT, 'docs', slug, 'index.html'), join(OUT, 'docs', `${slug}.html`)];
      expect(candidates.some(existsSync), `no HTML emitted for ${mdx}`).toBe(true);
    }
  });

  it('renders prose into the HTML, not just a JS bundle', () => {
    const html = readFileSync(join(OUT, 'docs', 'index.html'), 'utf8');
    const withoutScripts = html.replace(/<script[\s\S]*?<\/script>/g, '');
    const text = withoutScripts.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    expect(text.length).toBeGreaterThan(200);
  });

  it('gives every page a title, description and canonical link', () => {
    for (const file of htmlFiles()) {
      if (file.includes('/api/') || file.endsWith('404.html')) continue;
      const html = readFileSync(file, 'utf8');
      expect(html, `${file} missing <title>`).toMatch(/<title>/);
      expect(html, `${file} missing description`).toMatch(/name="description"/);
      expect(html, `${file} missing canonical`).toMatch(/rel="canonical"/);
    }
  });

  it('emits a search index covering every page', () => {
    // Verified in Task 4: the static search route exports as a bare extensionless
    // file at out/api/search — not a directory with index.html, and not .json.
    const indexPath = join(OUT, 'api', 'search');
    expect(
      existsSync(indexPath) && statSync(indexPath).isFile(),
      `no search index at ${indexPath}`,
    ).toBe(true);
    const raw = readFileSync(indexPath, 'utf8');
    for (const mdx of mdxFiles()) {
      const slug = mdx.replace(`${CONTENT}/`, '').replace(/\.mdx$/, '').replace(/\/index$/, '');
      if (slug === 'index') continue;
      expect(raw.includes(slug), `search index missing ${slug}`).toBe(true);
    }
  });

  it('lists every page in the sitemap', () => {
    const sitemap = readFileSync(join(OUT, 'sitemap.xml'), 'utf8');
    const urls = (sitemap.match(/<loc>/g) ?? []).length;
    expect(urls).toBeGreaterThanOrEqual(mdxFiles().length);
  });

  it('lists every page in llms.txt', () => {
    // Next may emit a route handler named `llms.txt` either as a plain file or as a
    // directory containing index.html, depending on trailingSlash handling. Resolve
    // rather than assume, so a path change fails loudly instead of silently.
    const candidates = [join(OUT, 'llms.txt'), join(OUT, 'llms.txt', 'index.html')];
    const path = candidates.find((c) => existsSync(c) && statSync(c).isFile());
    expect(path, `llms.txt not emitted (looked in ${candidates.join(', ')})`).toBeDefined();
    const plain = readFileSync(path!, 'utf8').replace(/<[^>]+>/g, '');
    for (const mdx of mdxFiles()) {
      const slug = mdx.replace(`${CONTENT}/`, '').replace(/\.mdx$/, '').replace(/\/index$/, '');
      if (slug === 'index') continue;
      expect(plain.includes(slug), `llms.txt missing ${slug}`).toBe(true);
    }
  });

  it('has no broken internal links', () => {
    const targets = new Set(
      htmlFiles().map((f) =>
        f.replace(new RegExp(`^${OUT}`), '').replace(/\/index\.html$/, '/').replace(/\.html$/, ''),
      ),
    );
    const broken: string[] = [];
    for (const file of htmlFiles()) {
      const html = readFileSync(file, 'utf8');
      for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
        const href = m[1];
        if (href.startsWith('/_next') || /\.[a-z0-9]+$/i.test(href)) continue;
        const norm = href.endsWith('/') ? href : `${href}/`;
        if (!targets.has(norm) && !targets.has(href)) broken.push(`${file} -> ${href}`);
      }
    }
    expect(broken, `broken links:\n${broken.join('\n')}`).toEqual([]);
  });

  it('contains no forbidden benchmark claims', () => {
    const forbidden = [/\b20[–-]50%\s*smaller/i, /near[- ]zero memory/i];
    for (const file of htmlFiles()) {
      const html = readFileSync(file, 'utf8');
      for (const pattern of forbidden) {
        expect(pattern.test(html), `${file} contains forbidden claim ${pattern}`).toBe(false);
      }
    }
  });
});
```

- [ ] **Step 3: Run the suite and confirm which tests fail**

```bash
pnpm build && pnpm test
```

Expected at this point: the HTML/prose/search tests PASS; the canonical, sitemap, and `llms.txt` tests FAIL because Tasks 6 and 8 have not been done. This is the correct starting state — it defines the work remaining.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "test: add build-output verification suite"
```

---

### Task 6: SEO metadata, sitemap, robots, structured data

**Files:**
- Create: `src/lib/metadata.ts`, `src/lib/structured-data.ts`
- Create: `src/app/sitemap.ts`, `src/app/robots.ts`
- Modify: `src/app/docs/[[...slug]]/page.tsx` (add `generateMetadata` + JSON-LD)

**Interfaces:**
- Consumes: `source` (Task 2), `SITE` (Task 1).
- Produces:
  - `buildMetadata({ title, description, path, keywords? }): Metadata`
  - `techArticleLd(args: { title, description, url }): object`
  - `breadcrumbLd(items: { name: string; url: string }[]): object`
  - `softwareApplicationLd(): object`

- [ ] **Step 1: Write the metadata helper**

`src/lib/metadata.ts`:

```ts
import type { Metadata } from 'next';
import { SITE } from './site';

export function buildMetadata(args: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}): Metadata {
  const url = new URL(args.path, SITE.url).toString();
  return {
    title: args.title,
    description: args.description,
    keywords: args.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: args.title,
      description: args.description,
      url,
      siteName: SITE.name,
      type: 'article',
    },
    twitter: { card: 'summary_large_image', title: args.title, description: args.description },
  };
}
```

- [ ] **Step 2: Write the JSON-LD builders**

`src/lib/structured-data.ts`:

```ts
import { SITE } from './site';

export function softwareApplicationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE.name,
    description: SITE.description,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Cross-platform',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    url: SITE.url,
  };
}

export function techArticleLd(args: { title: string; description: string; url: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: args.title,
    description: args.description,
    url: args.url,
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url },
  };
}

export function breadcrumbLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
```

- [ ] **Step 3: Write sitemap and robots**

`src/app/sitemap.ts`:

```ts
import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';
import { SITE } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = source.getPages().map((page) => ({
    url: new URL(page.url, SITE.url).toString(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));
  return [
    { url: SITE.url, changeFrequency: 'weekly', priority: 1 },
    ...pages,
  ];
}
```

`src/app/robots.ts`:

```ts
import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: new URL('sitemap.xml', SITE.url).toString(),
  };
}
```

- [ ] **Step 4: Add metadata and JSON-LD to the docs page**

In `src/app/docs/[[...slug]]/page.tsx`, add these imports:

```tsx
import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/metadata';
import { techArticleLd, breadcrumbLd } from '@/lib/structured-data';
import { SITE } from '@/lib/site';
```

Add this export:

```tsx
export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) return {};
  return buildMetadata({
    title: page.data.title,
    description: page.data.description,
    path: page.url,
    keywords: page.data.keywords,
  });
}
```

Inside the returned `<DocsPage>`, before `<DocsTitle>`, insert the JSON-LD:

```tsx
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{
    __html: JSON.stringify([
      techArticleLd({
        title: page.data.title,
        description: page.data.description,
        url: new URL(page.url, SITE.url).toString(),
      }),
      breadcrumbLd([
        { name: 'Docs', url: new URL('/docs', SITE.url).toString() },
        { name: page.data.title, url: new URL(page.url, SITE.url).toString() },
      ]),
    ]),
  }}
/>
```

- [ ] **Step 5: Verify metadata and sitemap tests now pass**

```bash
pnpm build && pnpm test -- -t "canonical"
pnpm test -- -t "sitemap"
```

Expected: both PASS. Also confirm the files exist:

```bash
test -f out/sitemap.xml && test -f out/robots.txt && echo "PASS: sitemap + robots emitted"
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add per-page metadata, sitemap, robots and JSON-LD"
```

---

### Task 7: Landing page

**Files:**
- Create: `src/components/landing/hero.tsx`, `modes.tsx`, `touch-points.tsx`, `features.tsx`, `sdks.tsx`, `comparison.tsx`, `trade-offs.tsx`, `quickstart.tsx`
- Modify: `src/app/(home)/page.tsx`

**Interfaces:**
- Consumes: `SITE` (Task 1), `softwareApplicationLd` (Task 6).
- Produces: the landing page at `/`. Each section is a self-contained default-exported component taking no props.

Re-read the Global Constraints before writing copy. The forbidden-claims test in Task 5 will fail the build if benchmark numbers slip in.

- [ ] **Step 1: Write the hero**

`src/components/landing/hero.tsx`:

```tsx
import Link from 'next/link';
import { SITE } from '@/lib/site';

export default function Hero() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-24 text-center">
      <h1 className="text-balance text-5xl font-bold tracking-tight sm:text-6xl">
        {SITE.tagline}
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-balance text-lg text-fd-muted-foreground">
        Pipewave is an open-source real-time messaging engine for Go. Send to a user and
        every session they have open receives it — across every server instance, with no
        sticky sessions.
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/docs/getting-started/quickstart-embedded"
          className="rounded-lg bg-fd-primary px-6 py-3 font-medium text-fd-primary-foreground"
        >
          Get started
        </Link>
        <a
          href={SITE.github}
          className="rounded-lg border border-fd-border px-6 py-3 font-medium"
        >
          View on GitHub
        </a>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Write the two-modes section**

`src/components/landing/modes.tsx`:

```tsx
import Link from 'next/link';

const MODES = [
  {
    name: 'Embedded mode',
    tagline: 'For Go services',
    body: 'Run Pipewave in-process inside your Go application. No intermediate network hop between your business logic and the connection layer — you call Go methods directly.',
    href: '/docs/modes/embedded-mode',
  },
  {
    name: 'Server mode',
    tagline: 'For any language',
    body: 'Run Pipewave as a standalone server and integrate over HTTP webhooks or a pubsub topic. Your application can be written in any language.',
    href: '/docs/modes/server-mode',
  },
];

export default function Modes() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">Two ways to run it</h2>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {MODES.map((mode) => (
          <Link
            key={mode.name}
            href={mode.href}
            className="rounded-xl border border-fd-border p-6 transition-colors hover:bg-fd-accent"
          >
            <div className="text-sm font-medium text-fd-muted-foreground">{mode.tagline}</div>
            <h3 className="mt-1 text-xl font-semibold">{mode.name}</h3>
            <p className="mt-3 text-fd-muted-foreground">{mode.body}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 3: Write the remaining sections**

`src/components/landing/features.tsx` — the feature grid. Use exactly these six items, wording constrained by the no-benchmarks rule:

```tsx
const FEATURES = [
  {
    title: 'Long-polling fallback',
    body: 'When WebSocket is blocked by a proxy or firewall, Pipewave falls back to long polling automatically. Batched responses deliver multiple pending messages in one round trip. Your application code does not change.',
  },
  {
    title: 'Reconnect with message replay',
    body: 'If a client briefly loses its connection, messages produced during the gap are still delivered once it reconnects. Clients do not silently miss messages.',
  },
  {
    title: 'Horizontal scale without full spanout',
    body: 'Instances coordinate through pubsub, so a message is delivered to the instance holding the target session rather than being broadcast to every container.',
  },
  {
    title: 'Pluggable adapters',
    body: 'Choose your session store and pubsub backend. Adapters are selected at construction time rather than compiled in.',
  },
  {
    title: 'Debug panel',
    body: 'Inspect live connections, sessions, and message flow while developing, instead of reading connection state from logs.',
  },
  {
    title: 'Multiplexed binary protocol',
    body: 'One connection carries many logical message types, addressed by a type string. Binary payloads are sent without Base64 wrapping.',
  },
];

export default function Features() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">What you get</h2>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-xl border border-fd-border p-6">
            <h3 className="font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-fd-muted-foreground">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
```

`src/components/landing/comparison.tsx` — the comparison table. The Socket.io sticky-session cell must read exactly `Required without adapter`, and the SDK row must not imply framework-specific SDKs are inferior:

```tsx
const ROWS = [
  ['Addressing', 'User-based', 'Connection-based', 'Channel-based', 'Channel-based'],
  ['Backend', 'Go', 'Node.js', 'Go', 'Hosted service'],
  ['Sticky sessions', 'Not required', 'Required without adapter', 'Not required', 'Not applicable'],
  ['Client SDKs', 'Purpose-built per framework', 'Framework-agnostic', 'Framework-agnostic', 'Framework-agnostic'],
  ['Self-hosted', 'Yes', 'Yes', 'Yes', 'No'],
  ['Licence', 'Open source', 'Open source', 'Open source', 'Commercial'],
];

export default function Comparison() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">How it compares</h2>
      <div className="mt-10 overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-fd-border text-left">
              {['', 'Pipewave', 'Socket.IO', 'Centrifugo', 'Pusher'].map((h) => (
                <th key={h} className="p-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row[0]} className="border-b border-fd-border">
                {row.map((cell, i) => (
                  <td key={i} className={i === 0 ? 'p-3 font-medium' : 'p-3 text-fd-muted-foreground'}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
```

`src/components/landing/trade-offs.tsx` — the honest-limitations section. Before writing it, run these commands and state only what they show:

```bash
ls ../pipewave-gopkg/provider
ls ../pipewave-js-sdk/packages
ls ../flutter_sdk/packages
```

Write one bullet per genuine limitation found (which adapters exist, which SDKs exist, what is not yet available). Do not invent limitations and do not omit real ones.

`src/components/landing/touch-points.tsx`, `sdks.tsx`, and `quickstart.tsx` follow the same pattern: a default-exported component, no props, copy drawn from `pipewave-example/*/01-echo/README.md` for the quickstart. Read that README first and use its actual commands.

- [ ] **Step 4: Compose the landing page**

`src/app/(home)/page.tsx`:

```tsx
import type { Metadata } from 'next';
import Hero from '@/components/landing/hero';
import Modes from '@/components/landing/modes';
import TouchPoints from '@/components/landing/touch-points';
import Features from '@/components/landing/features';
import Sdks from '@/components/landing/sdks';
import Comparison from '@/components/landing/comparison';
import TradeOffs from '@/components/landing/trade-offs';
import Quickstart from '@/components/landing/quickstart';
import { buildMetadata } from '@/lib/metadata';
import { softwareApplicationLd } from '@/lib/structured-data';
import { SITE } from '@/lib/site';

export const metadata: Metadata = buildMetadata({
  title: `${SITE.name} — ${SITE.tagline}`,
  description: SITE.description,
  path: '/',
});

export default function HomePage() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationLd()) }}
      />
      <Hero />
      <Modes />
      <TouchPoints />
      <Features />
      <Sdks />
      <Comparison />
      <TradeOffs />
      <Quickstart />
    </main>
  );
}
```

- [ ] **Step 5: Verify the landing page and the claims guard**

```bash
pnpm build && pnpm test -- -t "forbidden benchmark"
grep -c "Required without adapter" out/index.html
```

Expected: test PASSES and the grep prints `1`.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add landing page with modes, features, comparison and trade-offs"
```

---

### Task 8: AI discoverability surfaces

**Files:**
- Create: `src/app/llms.txt/route.ts`
- Create: `src/app/llms-full.txt/route.ts`
- Create: `src/app/docs/[...slug]/llms.mdx/route.ts`
- Create: `src/components/copy-markdown.tsx`
- Modify: `src/app/docs/[[...slug]]/page.tsx` (mount the copy button)

**Interfaces:**
- Consumes: `source` (Task 2), `SITE` (Task 1).
- Produces: `/llms.txt`, `/llms-full.txt`, and `/docs/<path>/llms.mdx` as static files.

All three are route handlers and therefore need `dynamic = 'force-static'`. The per-page route additionally needs `generateStaticParams`.

- [ ] **Step 1: Write the llms.txt index**

`src/app/llms.txt/route.ts`:

```ts
import { source } from '@/lib/source';
import { SITE } from '@/lib/site';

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
      (page) => `- [${page.data.title}](${new URL(page.url, SITE.url)}): ${page.data.description}`,
    ),
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
```

- [ ] **Step 2: Write the full-text dump**

`src/app/llms-full.txt/route.ts`:

```ts
import { readFileSync } from 'node:fs';
import { source } from '@/lib/source';
import { SITE } from '@/lib/site';

export const dynamic = 'force-static';

export function GET() {
  const parts = source.getPages().map((page) => {
    const raw = readFileSync(page.data._file.absolutePath, 'utf8');
    const body = raw.replace(/^---[\s\S]*?---\n/, '').trim();
    return `# ${page.data.title}\nURL: ${new URL(page.url, SITE.url)}\n\n${body}`;
  });
  return new Response([`# ${SITE.name}`, '', ...parts].join('\n\n---\n\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
```

Reading the file from disk is safe here: route handlers execute at build time under static export, so Node APIs are available.

If `page.data._file.absolutePath` is not present in this Fumadocs version, log one page's `data` keys and use the equivalent path field:

```bash
node -e "import('./.source/index.js').then(m => console.log(Object.keys(m.docs[0] ?? {})))"
```

- [ ] **Step 3: Write the per-page raw markdown route**

`src/app/docs/[...slug]/llms.mdx/route.ts`:

```ts
import { readFileSync } from 'node:fs';
import { notFound } from 'next/navigation';
import { source } from '@/lib/source';

export const dynamic = 'force-static';

export async function GET(_req: Request, props: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await props.params;
  const page = source.getPage(slug);
  if (!page) notFound();
  const raw = readFileSync(page.data._file.absolutePath, 'utf8');
  return new Response(raw, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({ slug: page.slugs }));
}
```

- [ ] **Step 4: Write the copy button**

`src/components/copy-markdown.tsx`:

```tsx
'use client';

import { useState } from 'react';

export default function CopyMarkdown({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const res = await fetch(url);
    await navigator.clipboard.writeText(await res.text());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      onClick={copy}
      className="rounded-md border border-fd-border px-3 py-1.5 text-sm"
      type="button"
    >
      {copied ? 'Copied' : 'Copy as Markdown'}
    </button>
  );
}
```

Mount it in `src/app/docs/[[...slug]]/page.tsx` directly after `<DocsDescription>`:

```tsx
<CopyMarkdown url={`${page.url}/llms.mdx`} />
```

with `import CopyMarkdown from '@/components/copy-markdown';`.

- [ ] **Step 5: Verify all three surfaces are emitted**

```bash
pnpm build
find out -name 'llms*' -o -name 'llms.mdx' | head -20
pnpm test -- -t "llms.txt"
```

Expected: `llms.txt` and `llms-full.txt` exist in `out/`, per-page `llms.mdx` files exist, and the test PASSES.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add llms.txt, llms-full.txt and per-page raw markdown"
```

---

### Task 9: Content skeleton and navigation

**Files:**
- Create: `content/docs/**/meta.json` for every section
- Create: a stub `.mdx` for every page in the spec's IA

**Interfaces:**
- Consumes: the frontmatter schema (Task 2).
- Produces: the full page tree. Tasks 10–12 fill these stubs with real content.

Creating the skeleton first means the sidebar, sitemap, search index, and link-checker all operate on the final URL structure from this point on, so no later task has to fix links.

- [ ] **Step 1: Create the section directories and meta files**

Each `meta.json` controls sidebar order. Example for `content/docs/getting-started/meta.json`:

```json
{
  "title": "Getting Started",
  "pages": ["quickstart-embedded", "quickstart-server", "concepts"]
}
```

Create equivalent files for: `modes`, `architecture`, `embedded`, `embedded/module-api`, `server`, `sdk`, `guides`, `reference`, using the page lists from the spec's IA section.

Root `content/docs/meta.json`:

```json
{
  "title": "Documentation",
  "pages": ["index", "getting-started", "modes", "architecture", "embedded", "server", "sdk", "guides", "reference"]
}
```

- [ ] **Step 2: Create a stub for every page in the IA**

Every stub must satisfy the schema, so each needs a real title and description. Write them by hand — the description is permanent SEO copy, not a placeholder.

```bash
mkdir -p content/docs/{getting-started,modes,architecture,embedded/module-api,server,sdk,guides,reference}
```

Example stub, `content/docs/modes/choosing-a-mode.mdx`:

```mdx
---
title: Choosing between embedded and server mode
description: Embedded mode runs Pipewave inside your Go process for the lowest latency; server mode runs it standalone so applications in any language can integrate over webhooks or pubsub.
---

Choose embedded mode if your application is written in Go and you want no network
hop between your business logic and the connection layer. Choose server mode if your
application is written in another language, or if you want to scale the messaging
layer independently.
```

Do this for all pages listed in the spec IA. The 20 `embedded/module-api/*` pages are migrated in Task 11 and may be stubbed minimally here.

- [ ] **Step 3: Verify the tree builds and no links are broken**

```bash
pnpm build && pnpm test
```

Expected: all tests PASS, including the sitemap, `llms.txt`, and broken-link checks now covering every page.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add full docs page tree with navigation metadata"
```

---

### Task 10: Migrate getting-started, architecture and concepts

**Files:**
- Modify: `content/docs/index.mdx`, `getting-started/*.mdx`, `architecture/*.mdx`
- Read-only source: `pipewave-docpages/src/docs/{index,concepts,tutorial,architecture}.md`, `pipewave-docpages/src/docs/backend/scaling.md`, `pipewave-docpages/src/docs/frontend/long-polling-fallback.md`

**Interfaces:**
- Consumes: the stubs from Task 9.
- Produces: finished content for the entry-point pages.

Migration rules, applied to every file in Tasks 10–12:
1. Copy the technical content verbatim. Do not reword API descriptions, change parameter names, or alter code samples.
2. Add hand-written `title` and `description` frontmatter.
3. Replace the opening paragraph with a direct, self-contained answer to the page's implied question. This paragraph is what AI assistants quote.
4. Rewrite internal links to the new URL structure.
5. Delete any content contradicting the Global Constraints (benchmark figures in particular).

- [ ] **Step 1: Migrate the docs index**

Read `pipewave-docpages/src/docs/index.md`, then rewrite `content/docs/index.mdx` following the migration rules. The first paragraph must answer "what is Pipewave?" without requiring surrounding context.

- [ ] **Step 2: Migrate concepts and the two quickstarts**

`concepts.mdx` comes from `src/docs/concepts.md`. The two quickstarts are split by mode: `quickstart-embedded.mdx` from `src/docs/backend/quick-start.md`, and `quickstart-server.mdx` from `src/docs/server/quick-start.md`. Verify the commands against `pipewave-example/go-embedded-example/01-echo/README.md` and `pipewave-example/pw-server-example/01-echo/README.md` respectively, and use the versions that actually run.

- [ ] **Step 3: Migrate the architecture pages**

- `architecture/overview.mdx` ← `src/docs/architecture.md`
- `architecture/scaling.mdx` ← `src/docs/backend/scaling.md`
- `architecture/long-polling-fallback.mdx` ← `src/docs/frontend/long-polling-fallback.md`
- `architecture/connection-lifecycle.mdx` — new; write from `pipewave-gopkg/core` and `pipewave-gopkg/docs/wire-protocol-v1.md`
- `architecture/reconnect-replay.mdx` — new; write from the Go source, not from the launch blog post
- `architecture/adapters.mdx` — new; enumerate only the adapters that exist in `pipewave-gopkg/provider`

- [ ] **Step 4: Verify**

```bash
pnpm build && pnpm test
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "docs: migrate getting-started, concepts and architecture pages"
```

---

### Task 11: Migrate the Go embedded API reference

**Files:**
- Modify: `content/docs/embedded/*.mdx` and `content/docs/embedded/module-api/*.mdx` (20 pages)
- Read-only source: `pipewave-docpages/src/docs/backend/**`

**Interfaces:**
- Consumes: the stubs from Task 9.
- Produces: the complete Go API reference.

- [ ] **Step 1: Migrate the top-level embedded pages**

- `embedded/setup.mdx` ← `src/docs/backend/quick-start.md` (setup portion)
- `embedded/inspect-token.mdx` ← `src/docs/backend/inspect-fn.md`
- `embedded/handle-message.mdx` ← `src/docs/backend/handler-fn.md`
- `embedded/lifecycle-hooks.mdx` ← `src/docs/backend/lifecycle-hooks.md`
- `embedded/configuration.mdx` ← `src/docs/backend/configuration.md`

- [ ] **Step 2: Migrate the 20 module-api pages**

Source directory `pipewave-docpages/src/docs/backend/module-api/` contains exactly 20 files. Each becomes one page at the same filename under `content/docs/embedded/module-api/`.

Per page, the description follows a consistent pattern so search results read uniformly. For example, for `send-to-user.md`:

```mdx
---
title: SendToUser
description: SendToUser delivers a message to every active session belonging to a single user, across all Pipewave instances, without requiring sticky sessions.
keywords: ['pipewave SendToUser', 'go websocket send to user']
---
```

The body's opening line states what the method does and returns before showing the signature.

- [ ] **Step 3: Verify all 20 pages exist and carry descriptions**

```bash
ls content/docs/embedded/module-api/*.mdx | wc -l
grep -L "^description:" content/docs/embedded/module-api/*.mdx || echo "PASS: all have descriptions"
```

Expected: `20`, then `PASS: all have descriptions`.

- [ ] **Step 4: Run the suite**

```bash
pnpm build && pnpm test
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "docs: migrate Go embedded API reference"
```

---

### Task 12: Migrate server mode, SDKs, guides and reference

**Files:**
- Modify: `content/docs/server/*.mdx`, `content/docs/sdk/*.mdx`, `content/docs/guides/*.mdx`, `content/docs/reference/*.mdx`
- Read-only source: `pipewave-docpages/src/docs/{server,frontend}/**`, `pipewave-gopkg/docs/wire-protocol-v1.md`, `pipewave-js-sdk/packages/**`, `flutter_sdk/packages/**`, `pipewave-example/**`

**Interfaces:**
- Consumes: the stubs from Task 9.
- Produces: the remaining content. Completes the site.

- [ ] **Step 1: Migrate server mode**

- `server/overview.mdx` ← `src/docs/server/overview.md`
- `server/webhook.mdx` ← `src/docs/server/callbacks.md`; document the webhook body schema explicitly, verified against `pipewave-gopkg/server/webhook`
- `server/pubsub.mdx` — new; document the pubsub message schema from `pipewave-gopkg/server` source
- `server/rest-admin-api.mdx` ← `src/docs/server/admin-api.md`
- `server/configuration.mdx` ← `src/docs/server/configuration.md`
- `server/deployment.mdx` ← `src/docs/server/deployment.md`

- [ ] **Step 2: Migrate the SDK pages**

- `sdk/core.mdx` ← `src/docs/frontend/core-client.md`
- `sdk/vanilla.mdx` ← `src/docs/frontend/vanilla.md`
- `sdk/react.mdx` ← merge `src/docs/frontend/{hooks,pipewave-provider,api-reference}.md` and the nine `frontend/hooks/*.md` files into one page with a section per hook
- `sdk/vue.mdx` ← merge `src/docs/frontend/vue/{quick-start,composables}.md`
- `sdk/flutter.mdx` — new; write from `flutter_sdk/packages/pipewave_core` and `pipewave_debugger`. Document only what those packages actually export.

Verify package names against the real manifests before writing install commands:

```bash
cat ../pipewave-js-sdk/packages/*/package.json | grep '"name"'
```

- [ ] **Step 3: Write the guides**

- `guides/debug-panel.mdx` ← `src/docs/frontend/pipewave-debugger.md`
- `guides/tutorial-echo.mdx` ← `pipewave-example/go-embedded-example/01-echo/README.md`
- `guides/tutorial-hooks.mdx` ← `pipewave-example/go-embedded-example/02-hooks-demo/README.md`
- `guides/tutorial-chat.mdx` ← `pipewave-example/go-embedded-example/03-simple-chat/README.md`

Each tutorial states its prerequisites, then gives numbered steps ending in a verifiable result.

- [ ] **Step 4: Write the reference pages**

- `reference/wire-protocol.mdx` ← `pipewave-gopkg/docs/wire-protocol-v1.md`
- `reference/error-codes.mdx` ← grep the Go source for error definitions
- `reference/message-types.mdx` ← built-in message type constants in the Go source

- [ ] **Step 5: Confirm no v1 page was dropped**

```bash
find ../pipewave-docpages/src/docs -name '*.md' | wc -l
find content/docs -name '*.mdx' | wc -l
```

The v2 count should be at least the v1 count minus the merges (nine `hooks/*` files and two `vue/*` files merged into two pages) plus the seven new pages. Account for any shortfall explicitly; do not leave a page silently dropped.

- [ ] **Step 6: Verify and commit**

```bash
pnpm build && pnpm test
git add -A
git commit -m "docs: migrate server mode, SDK, guides and reference pages"
```

---

### Task 13: Final verification and deployment readiness

**Files:**
- Create: `README.md`
- Modify: none

**Interfaces:**
- Consumes: everything.
- Produces: a verified, deployable site.

- [ ] **Step 1: Run the full suite from clean**

```bash
rm -rf .next out .source
pnpm build && pnpm test && pnpm typecheck
```

Expected: build succeeds, all tests PASS, no type errors. A clean build matters — stale `.source` output can mask a generation bug.

- [ ] **Step 2: Verify the site works as static files with no server**

```bash
npx serve out -p 4173 &
sleep 3
curl -s http://localhost:4173/docs/ | grep -c "<title>"
curl -s http://localhost:4173/llms.txt | head -5
curl -s http://localhost:4173/sitemap.xml | grep -c "<loc>"
```

Then open `http://localhost:4173` in a browser and confirm: the landing page renders, sidebar navigation works, search returns results, and the "Copy as Markdown" button copies. Stop the server afterwards.

- [ ] **Step 3: Verify the JS-disabled reading experience**

In the browser, disable JavaScript and reload a deep docs page. The full article text, headings, and navigation links must still be present. This is the single check that proves the SEO problem is solved.

- [ ] **Step 4: Write the README**

`README.md` documents: what this project is, that it replaces `pipewave-docpages/`, the commands (`pnpm dev`, `pnpm build`, `pnpm test`), where content lives, and the static-export constraint with its consequence — no server-only features may be added.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "docs: add README and verify static deployment"
```

---

## Spec Coverage

| Spec requirement | Task |
|---|---|
| Static export, prerendered HTML | 1, 3 |
| Client-side search (Orama static) | 4 |
| Sitemap, robots, canonical, OG, JSON-LD | 6 |
| OG images | 6 (metadata); see Deferred below |
| llms.txt, llms-full.txt, raw markdown, copy button | 8 |
| Landing page with all eight sections | 7 |
| FEEDBACK.md messaging corrections | 7, enforced by test in 5 |
| IA reorganized around modes | 9 |
| Migration of 61 v1 files | 10, 11, 12 |
| Seven new pages | 10 (3), 12 (4) |
| Verification table | 5, 13 |

## Deferred

**Per-page Open Graph images.** Task 6 emits OG metadata but no generated image. `next/og` is not listed among the unsupported static-export features, but generating one image per page adds build cost and a failure mode that would block content work. Add it after Task 13 as a follow-up: an `opengraph-image.tsx` under the docs route with `generateStaticParams`, verified by asserting the PNGs exist in `out/`. If it cannot be made to work under static export, a single shared OG image referenced from `SITE` is an acceptable fallback.
