import Link from 'next/link';
import { SITE } from '@/lib/site';

// Both CTAs deliberately point at real, already-emitted pages. The natural
// deep link for "Get started" would be a getting-started/quickstart page,
// but that content does not exist yet (a later task owns it) — linking to it
// now would fail the build-output "no broken internal links" test. Re-point
// this at the quickstart page once it lands.
export default function Hero() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-24 text-center">
      <h1 className="text-balance text-5xl font-bold tracking-tight sm:text-6xl">
        {SITE.tagline}
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-balance text-lg text-fd-muted-foreground">
        Pipewave is an open-source real-time messaging engine for Go. Send to a user and
        every session they have open receives it — across every server instance, with no
        sticky sessions.
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/docs/"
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
