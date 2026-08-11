'use client';

import SearchDialog from 'fumadocs-ui/components/dialog/search-default';
import type { SharedProps } from 'fumadocs-ui/components/dialog/search';

// The installed fumadocs-ui version's `DefaultSearchDialog` has no `client` prop —
// it takes `type="static"` and internally dynamic-imports and calls
// `staticClient()` from 'fumadocs-core/search/client/orama-static' itself.
// See task-4-report.md for verification details on why this deviates from
// the original brief (which assumed a `client` prop that does not exist).
export default function StaticSearchDialog(props: SharedProps) {
  return <SearchDialog {...props} type="static" />;
}
