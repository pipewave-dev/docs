import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/metadata';
import { SITE } from '@/lib/site';

// The root layout applies the title template `%s | ${SITE.name}`, so passing
// SITE.name here would render as the duplicated "Pipewave | Pipewave" in
// search results. Use the tagline instead, matching the layout's own
// `title.default` composition (`${SITE.name} — ${SITE.tagline}`).
export const metadata: Metadata = buildMetadata({
  title: SITE.tagline,
  description: SITE.description,
  path: '/',
});

export default function HomePage() {
  return <main className="p-8"><h1 className="text-2xl font-bold">Pipewave</h1></main>;
}
