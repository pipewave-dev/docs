# Pipewave Documents v2 — Design

**Date:** 2026-08-11
**Status:** Approved
**Replaces:** `pipewave-docpages/` (Vite SPA)

## Problem

The current documentation site (`pipewave-docpages/`) is a Vite + React SPA. It ships a
single empty `index.html` and renders ~60 markdown files client-side at runtime. This
causes two concrete problems as the project prepares to go open source:

1. **Search engines index it poorly.** There is no prerendered HTML, no per-page
   metadata, no sitemap, no structured data, and no canonical URLs.
2. **AI assistants cannot read it accurately.** Most AI crawlers do not execute
   JavaScript. They see an empty shell, so answers about Pipewave are guessed rather
   than sourced.

The content itself is good and technically accurate. The delivery mechanism is the
problem.

A third, smaller problem: the current information architecture (`backend` / `frontend` /
`server`) does not match how the product is described. Users first choose between
**embedded mode** and **server mode**; the docs should be organized around that
decision.

## Goals

- Every documentation page is prerendered to real HTML at build time, readable with
  JavaScript disabled.
- Full-text search across all docs, running entirely in the browser.
- Complete technical SEO: sitemap, robots, canonical URLs, per-page metadata, Open
  Graph images, JSON-LD structured data.
- First-class AI discoverability: `llms.txt`, `llms-full.txt`, raw markdown per page.
- A landing page that presents Pipewave to the open-source community.
- Deployable as pure static files to any static host.

## Non-Goals

These are explicitly out of scope for this spec. Some may become separate projects
later.

- **Internationalization.** English only. No `/vi` routes, no hreflang.
- **Blog and changelog sections.** The community launch content in
  `pipewave-docpages/introduce-community/v2/` stays where it is and is published to
  Medium/Dev.to, not hosted here.
- **Live interactive demo.** No WebSocket connection from the landing page to a demo
  server, and no runnable code playground.
- **Rewriting API semantics.** Migration preserves technical content. Only framing,
  structure, and metadata change.
- **Deleting or modifying v1.** `pipewave-docpages/` remains untouched as a reference.

## Stack

| Concern | Choice | Reason |
|---|---|---|
| Framework | Next.js 15, App Router | Static export with per-page prerendering |
| Build output | `output: 'export'` | Pure static HTML; no server runtime |
| Docs framework | Fumadocs | Sidebar, TOC, breadcrumbs, MDX pipeline, static-compatible search |
| Styling | Tailwind CSS v4 | Matches existing project convention |
| Content | MDX | Markdown plus embedded React components |
| Search | Orama, static mode | Index built at compile time, queried in-browser |
| State | None | Local `useState` only; Fumadocs owns nav/search/TOC state |

### Why no state library

A static documentation site has no meaningful shared client state. Sidebar collapse,
search modal visibility, and theme are each owned by a single component or by Fumadocs
itself. Introducing Zustand or Jotai would add a dependency and indirection with nothing
to manage.

### Why Orama static mode specifically

Fumadocs' default search backend is a Next.js route handler. Route handlers do not exist
under `output: 'export'`. Orama's static mode is the supported alternative: the search
index is serialized to a static JSON asset at build time, fetched by the client, and
queried in the browser. This preserves full-text search with no server.

## Repository Layout

```
pipewave-documents-v2/
├── content/docs/                  MDX source, mirrors the URL structure
├── src/
│   ├── app/
│   │   ├── (home)/page.tsx        Landing page
│   │   ├── docs/[[...slug]]/      Catch-all docs route
│   │   ├── layout.tsx             Root layout, base metadata
│   │   ├── sitemap.ts             Generated sitemap.xml
│   │   └── robots.ts              Generated robots.txt
│   ├── components/
│   │   ├── landing/               Landing page sections
│   │   └── mdx/                   Shared MDX components
│   └── lib/
│       ├── source.ts              Fumadocs source loader
│       ├── metadata.ts            generateMetadata helpers
│       └── structured-data.ts     JSON-LD builders
├── scripts/
│   └── generate-llms.ts           llms.txt + llms-full.txt + raw .md emission
├── source.config.ts               MDX config and frontmatter schema
└── next.config.mjs                output: 'export', trailingSlash: true
```

## Information Architecture

Organized around the embedded-vs-server decision, which is the first choice a user makes.

```
/                                  Landing

/docs                              What Pipewave is, why it exists, mode chooser

/docs/getting-started/
    quickstart-embedded            5-minute Go embedded setup
    quickstart-server              5-minute standalone server setup
    concepts                       Users vs connections, message types, sessions

/docs/modes/
    embedded-mode                  Go in-process, no intermediate layers
    server-mode                    Standalone server, any language
    choosing-a-mode                Decision guide and trade-offs

/docs/architecture/
    overview                       System diagram, component responsibilities
    connection-lifecycle           Handshake, heartbeat, close
    scaling                        Horizontal scale without full container spanout
    long-polling-fallback          Automatic fallback with batching
    reconnect-replay               Message delivery across a reconnect
    adapters                       Pluggable database and pubsub adapters

/docs/embedded/                    Go API surface
    setup                          NewPipewave, config, wiring
    inspect-token                  Authentication callback
    handle-message                 Message handling callback
    lifecycle-hooks                Connect/disconnect/error hooks
    configuration                  Full configuration reference
    module-api/                    One page per method (20 pages)

/docs/server/
    overview                       Standalone server model
    webhook                        Webhook body schema and semantics
    pubsub                         Pubsub message schema and semantics
    rest-admin-api                 Administrative REST endpoints
    configuration                  Server configuration reference
    deployment                     Deployment topologies

/docs/sdk/
    core                           @pipewave/core API
    vanilla                        @pipewave/vanilla API and usage
    react                          @pipewave/react API, hooks, usage
    vue                            @pipewave/vue API, composables, usage
    flutter                        pipewave_core and pipewave_debugger

/docs/guides/
    debug-panel                    Debug panel usage
    tutorial-echo                  From pipewave-example/*/01-echo
    tutorial-hooks                 From pipewave-example/*/02-hooks-demo
    tutorial-chat                  From pipewave-example/go-embedded-example/03-simple-chat

/docs/reference/
    wire-protocol                  Wire protocol v1
    error-codes                    Error code reference
    message-types                  Built-in message type reference
```

### New pages not present in v1

These features are described in the community launch material but have no dedicated
page today, making them invisible to search:

- `modes/embedded-mode`, `modes/server-mode`, `modes/choosing-a-mode`
- `architecture/reconnect-replay`
- `architecture/adapters`
- `server/pubsub`
- `sdk/flutter`

### URL conventions

- `trailingSlash: true`, applied consistently so canonical URLs never diverge.
- No `.html` extensions.
- One page per API method. Each method page targets a specific long-tail query and
  gives AI assistants a precise URL to cite. v1 already does this for `module-api`;
  the convention is preserved.

## Content Frontmatter

Every MDX file carries:

```yaml
---
title: string          # H1 and <title>
description: string    # meta description, search result text, AI summary source
keywords: string[]     # optional, targeted search terms
---
```

`description` is written deliberately per page, never auto-truncated from body text. It
is the single highest-leverage SEO field: it is what appears in search results and what
AI summarizers quote.

## Landing Page

One purpose: convince a Go or React developer within 30 seconds, then route them to a
quickstart.

| Section | Content |
|---|---|
| Hero | Pitch: "Real-time messaging that thinks in users, not connections." CTAs: Get Started, GitHub. |
| Two modes | Side-by-side cards: Embedded (Go, no intermediate layers) vs Server (any language, webhook or pubsub). |
| 3 Touch Points | Tabbed code: `InspectToken`, `HandleMessage`, setup — with the React side alongside. |
| Feature grid | Long-polling fallback; reconnect with full message replay; horizontal scale without full spanout; pluggable DB/pubsub adapters; debug panel; multiplexed binary protocol. |
| SDK row | Go, TypeScript (core/vanilla/react/vue), Flutter — each linking to its docs. |
| Comparison | vs Socket.io, Centrifugo, Pusher. |
| Honest trade-offs | Explicit current limitations. |
| Quickstart | Copy-paste block drawn from `pipewave-example`. |

### Messaging corrections carried over from FEEDBACK.md

The launch material's own review flagged three issues; the landing page must not
reproduce them:

1. **No unsubstantiated benchmark numbers.** Claims such as "20–50% smaller payloads"
   and "near-zero memory at 10K connections" are omitted unless backed by a published
   benchmark. Qualitative statements about the binary protocol and netpoll architecture
   are fine; specific figures are not.
2. **Fair comparison table.** Socket.io is listed as requiring sticky sessions
   "without an adapter", not unconditionally. Framework-specific SDKs are framed as
   purpose-built rather than implicitly inferior to "framework-agnostic".
3. **Limitations stated explicitly.** A visible trade-offs section. This builds trust
   with the target audience and is unique content that search engines reward.

## SEO Implementation

- **Per-page metadata** via `generateMetadata()`: title, description, canonical URL,
  Open Graph tags, Twitter card tags.
- **`sitemap.xml`** generated from the Fumadocs source tree, covering every page.
- **`robots.txt`** allowing all crawlers, referencing the sitemap.
- **Open Graph images** generated per page at build time with `next/og`. Static files,
  not on-demand rendering, so they survive static export.
- **JSON-LD structured data**: `SoftwareApplication` on the landing page, `TechArticle`
  on doc pages, `BreadcrumbList` on all pages, `FAQPage` on pages containing a Q&A
  section.

## AI Discoverability

- **`/llms.txt`** — index of every page with its title, URL, and description.
- **`/llms-full.txt`** — the complete documentation as a single plain-text file.
- **Raw markdown per page** at `/docs/<path>.md`, emitted at build time.
- **"Copy as Markdown" button** on each doc page.

Both `llms.txt` files and the raw `.md` files are produced by `scripts/generate-llms.ts`,
run as part of the build.

### Content-level changes for extraction

Applied during the migration rewrite pass on every page:

- A direct one-paragraph answer immediately below the H1. Extraction engines quote the
  first substantive paragraph; it must stand alone as an answer.
- H2 and H3 headings phrased as real questions where that reads naturally.
- Internal cross-links between related pages, giving crawlers a dense link graph.

## Migration

Approximately 60 files move from `pipewave-docpages/src/docs/*.md` to
`content/docs/**/*.mdx`, remapped into the new IA.

Per file:
1. Convert `.md` to `.mdx`.
2. Add frontmatter (`title`, `description`, optional `keywords`).
3. Rewrite the opening paragraph as a standalone direct answer.
4. Update internal links to the new URL structure.
5. Preserve all technical content verbatim.

New pages listed under "New pages not present in v1" are written from the source
repositories: `pipewave-gopkg/`, `pipewave-js-sdk/`, `flutter_sdk/`, and
`pipewave-example/`.

## Verification

Each of these must pass before the work is considered complete. Every claim of
completion requires the corresponding command output as evidence.

**Definition of "page count"**: the number of `.mdx` files under `content/docs/`. This
is the single source of truth that the search index, sitemap, and `llms.txt` are each
asserted against, so all three stay in sync with the content tree automatically as pages
are added.

| Check | Method |
|---|---|
| Real HTML is produced | Grep built `out/` for prose from doc pages, not just JS bundle references |
| JS-disabled readability | Inspect a built HTML file directly; body content present |
| No broken internal links | Link-check pass over built `out/` |
| Search covers every page | Assert the generated Orama index entry count matches the page count |
| Sitemap completeness | Assert sitemap URL count matches the page count |
| Metadata present | Assert every built page has title, description, and canonical tags |
| `llms.txt` completeness | Assert entry count matches the page count |
| Build is clean | `next build` exits zero with no type errors |

## Risks

| Risk | Mitigation |
|---|---|
| Fumadocs' default search is server-based and breaks under static export | Orama static mode is chosen deliberately; verify search works against the built `out/` directory, not only in `next dev` |
| `next/og` image generation may require a runtime | Generate OG images at build time into static files; verify they exist in `out/` |
| Migration of ~60 files is error-prone | Automated link-check and page-count assertions rather than manual review |
| New pages may document behavior that does not exist | Write them from source repositories, not from the launch blog post |
