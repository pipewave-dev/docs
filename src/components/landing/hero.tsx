import Link from 'next/link';
import { SITE } from '@/lib/site';

export default function Hero() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-24 text-center">
      <h1 className="text-balance text-5xl font-bold tracking-tight sm:text-6xl">
        {SITE.tagline}
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-balance text-lg text-fd-muted-foreground">
        Pipewave is an open-source real-time stack: embed it in Go or run it as a
        standalone server for any backend, then connect through shared SDKs for React,
        Vue, or vanilla JavaScript. Send once to a user and Pipewave routes the message
        to every open session across server instances, with automatic fallback and
        reconnect replay.
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/docs/getting-started/quickstart-embedded/"
          className="rounded-lg bg-fd-primary px-6 py-3 font-medium text-fd-primary-foreground"
        >
          Get started
        </Link>
        <a
          href={SITE.github}
          className="rounded-lg border border-fd-border px-6 py-3 font-medium"
        >
          View on GitHub
        </a>
      </div>
    </section>
  );
}
