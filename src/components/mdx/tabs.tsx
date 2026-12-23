'use client';

import { Tab as BaseTab, Tabs } from 'fumadocs-ui/components/tabs';
import type { ComponentProps } from 'react';

export { Tabs };

/**
 * A tab whose panel is in the exported HTML even when it is not selected, so
 * every variant is indexed and readable without JavaScript. The root layout has
 * the matching `<noscript>` rule.
 */
export function Tab(props: ComponentProps<typeof BaseTab>) {
  return <BaseTab forceMount {...props} />;
}
