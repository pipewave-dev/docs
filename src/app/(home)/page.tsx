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

// The root layout applies the title template `%s | ${SITE.name}`, so passing
// SITE.name here would render as the duplicated "Pipewave | Pipewave" in
// search results. Use the tagline instead, matching the layout's own
// `title.default` composition — this preserves the working metadata from
// Task 6 rather than swapping in a differently-shaped title.
export const metadata: Metadata = buildMetadata({
  title: SITE.tagline,
  description: SITE.description,
  path: '/',
});

// JSON.stringify does not escape `<`, so a title/description containing a
// literal `</script>` could prematurely close this script tag when embedded
// via dangerouslySetInnerHTML. Mirrors the escaping used for docs page
// JSON-LD in src/app/docs/[[...slug]]/page.tsx.
function serializeLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export default function HomePage() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeLd(softwareApplicationLd()) }}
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
