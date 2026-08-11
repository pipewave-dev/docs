import Link from 'next/link';
import { SITE } from '@/lib/site';

// Package names verified against ../pipewave-js-sdk/packages and
// ../flutter_sdk/packages. No package is listed here that does not exist in
// those directories today.
// href targets verified against content/docs/sdk/* and content/docs/embedded/setup.mdx.
const SDKS = [
  { name: '@pipewave/react', body: 'Hooks-based bindings: usePipewaveConnectionInfo, usePipewaveMessage, and a <PipewaveProvider> for the connection.', href: '/docs/sdk/react/' },
  { name: '@pipewave/vue', body: 'A Vue plugin and composables that return refs, so templates unwrap connection state automatically.', href: '/docs/sdk/vue/' },
  { name: '@pipewave/vanilla', body: 'A plain client with callback-based subscriptions, for use without a framework.', href: '/docs/sdk/vanilla/' },
  { name: '@pipewave/core', body: 'The underlying client shared by the framework packages, for building custom bindings.', href: '/docs/sdk/core/' },
  { name: 'pipewave_core (Flutter)', body: 'A Dart client for connecting from Flutter apps.', href: '/docs/sdk/flutter/' },
  { name: 'pipewave_debugger (Flutter)', body: 'A debug overlay for inspecting connection and session state during development.', href: '/docs/sdk/flutter/' },
];

export default function Sdks() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">Client SDKs</h2>
      <p className="mx-auto mt-4 max-w-2xl text-center text-fd-muted-foreground">
        Purpose-built packages for the frameworks you already use, all backed by the
        same protocol.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {SDKS.map((sdk) => (
          <Link
            key={sdk.name}
            href={sdk.href}
            className="rounded-xl border border-fd-border p-6 transition-colors hover:bg-fd-accent"
          >
            <h3 className="font-mono text-sm font-semibold">{sdk.name}</h3>
            <p className="mt-2 text-sm text-fd-muted-foreground">{sdk.body}</p>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-center text-sm text-fd-muted-foreground">
        Source for every package is in the{' '}
        <a href={SITE.github} className="underline underline-offset-4">
          {SITE.name} GitHub organization
        </a>
        .
      </p>
    </section>
  );
}
