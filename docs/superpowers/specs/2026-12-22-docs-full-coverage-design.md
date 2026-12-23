# Pipewave docs: full feature coverage — design

**Date:** 2026-12-22
**Extends:** `2026-08-11-pipewave-documents-v2-design.md` (stack, static export and SEO rules still apply)

## Goal

A developer who has never seen Pipewave can pick a mode, install the pre-release, get a
message on screen, and later find every public feature documented correctly, using only
this site. The site builds and runs locally as static files.

## What changed since the August docs

| Area | Change |
|---|---|
| Backend | FCM push with device registry, metrics listener, pubsub callback transport, wire protocol v1, callback resilience |
| SDK | `@pipewave/react` supports React 17 to 20; packages speak wire v1 only |
| Positioning | "Real-time stack" with embedded and standalone modes. The uncommitted landing-page edits in the working tree set this direction and are kept as they are |

Existing pages also contain wrong statements. They are listed per page in the audit reports
and must be corrected, not only extended.

## Principles

1. **Code is the source of truth.** A claim that cannot be found in `pipewave-gopkg` or
   `pipewave-js-sdk` is not published.
2. **Versions are placeholders.** MDX uses the tokens `%GO_VERSION%`, `%SDK_VERSION%` and
   `%SERVER_IMAGE%`. One file, `src/lib/versions.ts`, defines what they render as
   (`vX.Y.Z`, `X.Y.Z`, `pipewave-server:X.Y.Z`). They resolve in prose, code blocks, search
   and the raw-Markdown/`llms` output. Releasing a version is a one-file edit.
3. **Every feature page has a runnable example** and links to the matching app in
   `pipewave-example` when there is one.
4. **Known limits are stated** on the page of the feature they affect.
5. **No internal material:** no Verdaccio or company hostnames, launch plans, roadmap dates,
   internal bug lists or unmeasured performance figures.

## Information architecture

`+` new page, `~` corrected or extended, unmarked pages only checked.

```
getting-started/  +installation ~quickstart-embedded ~quickstart-server ~concepts
modes/            ~embedded-mode ~server-mode ~choosing-a-mode
architecture/     ~overview ~connection-lifecycle scaling ~long-polling-fallback
                  ~reconnect-replay adapters +delivery-guarantees
embedded/         ~setup ~inspect-token handle-message lifecycle-hooks ~configuration
                  module-api/ (existing, ACK pages corrected) +register-device +unregister-device
server/           ~overview ~webhook ~pubsub ~configuration ~deployment
                  ~rest-admin-api (guide) +api/ (generated from OpenAPI)
sdk/              +choosing-a-package ~react ~vue ~vanilla ~core
                  +errors-and-reconnection
guides/           +authentication +push-notifications +acknowledgements +observability
                  +sticky-sessions +custom-client ~debug-panel
examples/         +index (which to read first, ports) and the tutorials:
                  ~echo (embedded) +echo-server ~hooks +hooks-server ~chat (from scratch)
reference/        ~wire-protocol ~error-codes ~message-types +compatibility
troubleshooting   +
faq               +
```

Tutorials move from `guides/` to `examples/`. The old URLs were never deployed, so no
redirects are needed.

### Salvaged from the old docs

`troubleshooting.md`, `frontend/choosing-a-package.md`, `frontend/quick-start.md`,
`backend/cookie.md`, `tutorial.md` and `examples.md`, each corrected against current code.
Not carried over: the msgpack envelope docs, the "no Prometheus" note, `v0.2.0` strings,
roadmap and support sections.

## Site features

| Feature | Decision |
|---|---|
| Global search | Exists (static Orama). Must index the new pages, including API operations |
| REST API reference | `openapi/pipewave-server.yaml`, hand-written from the handlers, rendered by `fumadocs-openapi` as static pages. No "try it" proxy, since the site has no server |
| Diagrams | `<Mermaid chart="..." />`, rendered in the browser, follows the theme, bundled locally |
| Code tabs | Fumadocs `Tabs` for npm/pnpm/yarn/bun, and for React/Vue/vanilla |
| Copy page as Markdown | Button on every page, using the existing `/llms-mdx/` route |
| Open Graph images | Generated per page at build time |
| 404 page | Custom, with links to search and quickstarts |
| Versioning, i18n, blog, feedback widget | Out of scope: one version exists, and the others need a server or an owner |

## Examples repository

All examples are upgraded together, because wire v1 breaks the old pairs.

- Pin the exact new Go and npm pre-release versions; remove internal registry files and stale
  overrides; regenerate lockfiles.
- Fix the chat delivery ticks by using `usePipewaveSendWaitAck` and replying with the same
  message type.
- Correct the READMEs (ports, links, run steps) and add a root README with a port table.
- Add an acknowledgement example and a note on older React versions. FCM push stays a documentation-only
  recipe, since a runnable demo needs a private Firebase project.

## Release

| Package | Pre-release | Reason |
|---|---|---|
| `github.com/pipewave-dev/go-pkg` | `v0.2.0-beta.1` | Breaking wire change after `v0.1.3-d05`; sorts after every existing tag |
| `@pipewave/{core,react,vue,vanilla}` | `0.0.2-beta.2`, dist-tag `beta` | Pre-release of the version already in the code; `latest` is not moved |

Published versions cannot be replaced, so tests and builds pass first.

## Acceptance

- `pnpm build`, `pnpm test` and `pnpm typecheck` pass.
- Tests cover: every page emitted, in search, in the sitemap and in `llms.txt`; no broken
  internal links or anchors; no unresolved version tokens; no internal hostnames; every
  OpenAPI operation has a page.
- Go and TypeScript snippets in quickstarts and tutorials compile against the current code.
- Pages checked in a real browser: light and dark, desktop and mobile, search, tabs,
  diagrams, API reference.
