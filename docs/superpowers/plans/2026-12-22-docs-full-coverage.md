# Docs full coverage — implementation plan

**Spec:** `docs/superpowers/specs/2026-12-22-docs-full-coverage-design.md`
**Method:** parallel subagents, one per task. Tasks own disjoint files, so they can run at
the same time in one working tree. Only Task 9 runs `pnpm build`, because two builds in one
directory corrupt `.next`.

## Shared contract for content tasks

- Read `AGENTS.md` first. Verify every claim in code before writing it.
- Frontmatter needs `title` and a hand-written `description`. Open with a paragraph that
  answers the page's question by itself.
- Version tokens only: `%GO_VERSION%`, `%SDK_VERSION%`, `%SERVER_IMAGE%`.
- Components available in MDX without an import:
  - `<Tabs items={['npm','pnpm']}><Tab value="npm">…</Tab></Tabs>`
  - `<Mermaid chart={`graph LR; A-->B`} />`
  - `<Callout type="info|warn|error" title="…">`, `<Cards><Card title href>…</Card></Cards>`,
    `<Steps><Step>…</Step></Steps>`, `<Accordions><Accordion title="…">`
- Internal links are absolute: `/docs/sdk/react/`.
- Code samples: complete imports, public Go packages only, compiled in a scratch directory
  under `/tmp/pipewave-docs/work/<task>/`.
- `backendEndpoint` never has a scheme. The SDK sends `Bearer <token>` and the backend passes
  the header through unmodified, so `InspectToken` samples strip the prefix.
- Check syntax and links: `node /tmp/pipewave-docs/mdxcheck.mjs . <files>`.
- Do not edit navigation (`meta.json`), files owned by another task, or other repos. Do not commit.

## Tasks

### Task 0 — Release (controller)
- [ ] SDK: fix published type declarations, peer range, package READMEs; version `0.0.2-beta.1`
- [ ] Go: full test run, tag `v0.2.0-beta.1`, confirm through `proxy.golang.org`
- [ ] npm: publish four packages with `--tag beta`; confirm `latest` did not move
- [ ] Install both from the public registries in a clean directory

### Task 1 — Site features
Owns `src/**`, `source.config.ts`, `package.json`, `tests/**`, `openapi/**`, `content/docs/server/api/**`, `README.md`
- [ ] `src/lib/versions.ts` and token replacement in MDX, code, search, raw Markdown and `llms-full.txt`
- [ ] `Tabs`, `Mermaid`, `Steps`, `Accordions`, `Callout`, `Cards` in `src/mdx-components.tsx`
- [ ] OpenAPI file from the handlers, `fumadocs-openapi@11.2.4` static pages, no proxy or live request
- [ ] Copy-as-Markdown button, per-page OG images, custom 404
- [ ] Tests for every acceptance item in the spec

### Task 2 — Getting started, modes, index
Owns `content/docs/index.mdx`, `getting-started/**`, `modes/**`
- [ ] Keep the user's uncommitted wording in `index.mdx`; fix facts only
- [ ] `installation`: packages, versions, runtime and storage requirements, wire compatibility
- [ ] Both quickstarts go from empty directory to a message in the browser
- [ ] `choosing-a-mode`: decision table and capability matrix

### Task 3 — Embedded Go
Owns `embedded/**`
- [ ] Correct every page against `export/` and `pipewave.go`; complete the config table
- [ ] Module API pages: signature, parameters, behaviour, errors, example, related
- [ ] New `register-device`, `unregister-device`; push options on the send pages

### Task 4 — Server mode
Owns `server/*.mdx` (not `server/api`)
- [ ] Complete configuration reference, including `METRICS`, `PUSH` and callback resilience
- [ ] Webhook and pubsub: payloads, signature verification in two languages, retries, failure rules
- [ ] `rest-admin-api` becomes a task-based guide that links to the generated reference
- [ ] `deployment`: container, health, metrics, reverse proxy, cleanup job, multi-instance

### Task 5 — Client SDKs
Owns `sdk/**`, `guides/debug-panel.mdx`
- [ ] Every item in `/tmp/pipewave-docs/frontend.md` section 7
- [ ] `choosing-a-package`, `errors-and-reconnection`

### Task 6 — Guides
Owns `guides/**` except `debug-panel.mdx`, plus `troubleshooting.mdx`, `faq.mdx`
- [ ] Authentication, acknowledgements, push, observability, sticky sessions, custom client
- [ ] Troubleshooting organised by symptom; FAQ answers only from verified facts

### Task 7 — Architecture and reference
Owns `architecture/**`, `reference/**`
- [ ] Mermaid diagrams for topology, connect sequence, fallback, replay
- [ ] `delivery-guarantees`: loss, duplicates and ordering for each path
- [ ] Correct the ACK frame description; `compatibility` matrix

### Task 8 — Examples
Owns `content/docs/examples/**` and the `pipewave-example` repository
- [ ] Upgrade, fix and document all five apps (spec, "Examples repository")
- [ ] Six docs pages; the chat page builds the app from scratch
- [ ] Run each example end to end

### Task 9 — Integration (controller)
- [ ] Build, test, typecheck; fix cross-page contradictions and broken links
- [ ] Independent accuracy review of the docs against code
- [ ] Browser check: search, tabs, diagrams, API reference, light and dark, mobile
