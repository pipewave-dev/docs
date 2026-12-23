import Link from 'next/link';

const MODES = [
  {
    name: 'Embedded mode',
    tagline: 'Go in-process',
    body: 'Embed Pipewave in your Go application. Your handlers call the runtime directly, while the same client protocol and session model serve the frontend.',
    tradeoff: 'Requires a Go backend and couples the realtime layer to that application process.',
    href: '/docs/modes/embedded-mode/',
  },
  {
    name: 'Server mode',
    tagline: 'Standalone, any backend',
    body: 'Run pipewave-server independently and integrate over signed HTTP webhooks and the REST admin API. Keep the same client-facing protocol while your application uses any language.',
    tradeoff: 'Adds a network hop and a separate service to deploy, but lets you scale the realtime layer independently.',
    href: '/docs/modes/server-mode/',
  },
];

export default function Modes() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">Choose where Pipewave runs</h2>
      <p className="mx-auto mt-4 max-w-2xl text-center text-fd-muted-foreground">
        Both modes keep the same client-facing protocol and SDKs. Choose based on
        where you want the realtime runtime to live.
      </p>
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
            <p className="mt-4 border-t border-fd-border pt-4 text-sm text-fd-muted-foreground">
              <span className="font-medium text-fd-foreground">Trade-off:</span>{' '}
              {mode.tradeoff}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
