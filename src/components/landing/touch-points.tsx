// Copy reflects only the real integration points shown in
// ../pipewave-example/go-embedded-example/01-echo/README.md and the
// verified adapter/SDK inventory used across the landing page — no
// invented touch points.
const TOUCH_POINTS = [
  {
    title: 'Direct Go calls',
    body: 'In embedded mode, your handlers call the Pipewave instance directly to send messages — no client library, no serialization boundary.',
  },
  {
    title: 'HTTP webhooks',
    body: 'In server mode, your backend receives events over HTTP webhooks, so any language that can run a web server can integrate.',
  },
  {
    title: 'Pubsub topic',
    body: 'Multiple Pipewave instances coordinate delivery through a pubsub adapter, so a message reaches the instance holding the target session.',
  },
  {
    title: 'Client SDKs',
    body: 'React, Vue, and vanilla JS/TS packages connect from the browser; a Flutter core package covers mobile.',
  },
];

export default function TouchPoints() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">Where it fits in your stack</h2>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {TOUCH_POINTS.map((tp) => (
          <div key={tp.title} className="rounded-xl border border-fd-border p-6">
            <h3 className="font-semibold">{tp.title}</h3>
            <p className="mt-2 text-sm text-fd-muted-foreground">{tp.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
