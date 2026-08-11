'use client';

import SearchDialog from 'fumadocs-ui/components/dialog/search-default';
import type { SharedProps } from 'fumadocs-ui/components/dialog/search';

// The installed fumadocs-ui version's `DefaultSearchDialog` has no `client` prop —
// it takes `type="static"` and internally dynamic-imports and calls
// `staticClient()` from 'fumadocs-core/search/client/orama-static' itself.
// See task-4-report.md for verification details on why this deviates from
// the original brief (which assumed a `client` prop that does not exist).
//
// NOTE (2026-08-11): fumadocs-ui's own `search.d.ts` marks this `type` prop
// as `@deprecated` upstream — "re-create the dialog instead for other
// clients" (https://fumadocs.dev/docs/search/orama). It is the only working
// mechanism in the installed version and search works correctly today, so
// this is left as-is. Do not change it opportunistically. A future
// fumadocs-ui upgrade could remove or change this prop's behavior silently
// (no compile error, search just breaks) — if the search dialog stops
// returning results after a dependency bump, check this file first.
export default function StaticSearchDialog(props: SharedProps) {
  return <SearchDialog {...props} type="static" />;
}
