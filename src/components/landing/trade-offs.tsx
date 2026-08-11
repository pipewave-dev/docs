// Bullets below are drawn only from verified repository facts (directory
// listings of ../pipewave-gopkg/provider, ../pipewave-js-sdk/packages, and
// ../flutter_sdk/packages, plus the go-embedded-example README). No
// limitation here is invented, and the Verdaccio-only npm distribution is
// listed first as the most material one for a prospective adopter.
const TRADE_OFFS = [
  {
    title: 'JS/TS packages are not on public npm yet',
    body: 'The @pipewave/* packages (core, react, vanilla, vue) are published to an internal Verdaccio registry, not npmjs.org. Each example ships a .npmrc pointing @pipewave at that registry — you need access to it to install the packages today.',
  },
  {
    title: 'Flutter support is core + debugger only',
    body: 'The Flutter SDK currently ships pipewave_core and pipewave_debugger. There is no framework-specific package of hooks or widgets yet, unlike the React and Vue packages on the web side.',
  },
  {
    title: 'Embedded mode requires a Go backend',
    body: 'Embedding Pipewave in-process only makes sense if your backend is written in Go. Services in other languages must run Pipewave in server mode instead, integrating over HTTP webhooks or pubsub.',
  },
  {
    title: 'Server mode adds a network hop',
    body: 'Running Pipewave standalone means your application talks to it over the network rather than through direct Go method calls, unlike embedded mode.',
  },
];

export default function TradeOffs() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">Trade-offs</h2>
      <p className="mx-auto mt-4 max-w-2xl text-center text-fd-muted-foreground">
        No tool is a fit for everything. Here is what to weigh before adopting Pipewave.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {TRADE_OFFS.map((item) => (
          <div key={item.title} className="rounded-xl border border-fd-border p-6">
            <h3 className="font-semibold">{item.title}</h3>
            <p className="mt-2 text-sm text-fd-muted-foreground">{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
