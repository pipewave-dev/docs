import Link from 'next/link';

// The brief's reference copy links each card to a dedicated modes page
// (/docs/modes/embedded-mode, /docs/modes/server-mode). Those pages don't
// exist yet — only content/docs/index.mdx is built — so linking to them
// would fail the "no broken internal links" test. Both cards point at
// /docs/ instead until the real pages land.
const MODES = [
  {
    name: 'Embedded mode',
    tagline: 'For Go services',
    body: 'Run Pipewave in-process inside your Go application. No intermediate network hop between your business logic and the connection layer — you call Go methods directly.',
    href: '/docs/',
  },
  {
    name: 'Server mode',
    tagline: 'For any language',
    body: 'Run Pipewave as a standalone server and integrate over HTTP webhooks or a pubsub topic. Your application can be written in any language.',
    href: '/docs/',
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
