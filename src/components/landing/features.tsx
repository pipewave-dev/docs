const FEATURES = [
  {
    title: 'Long-polling fallback',
    body: 'When WebSocket is blocked by a proxy or firewall, Pipewave falls back to long polling automatically. Batched responses deliver multiple pending messages in one round trip. Your application code does not change.',
  },
  {
    title: 'Reconnect with message replay',
    body: 'If a client briefly loses its connection, messages produced during the gap are still delivered once it reconnects. Clients do not silently miss messages.',
  },
  {
    title: 'Targeted routing across instances',
    body: 'Instances coordinate through pubsub, so a message is routed to the instance holding the target session instead of being broadcast to every container.',
  },
  {
    title: 'Pluggable adapters',
    body: 'Choose your session store and pubsub backend. Adapters are selected at construction time rather than compiled in.',
  },
  {
    title: 'Debug panel',
    body: 'Inspect live connections, sessions, and message flow while developing, instead of reading connection state from logs.',
  },
  {
    title: 'Multiplexed binary protocol',
    body: 'One connection carries many logical message types, addressed by a type string. Binary payloads are sent without Base64 wrapping.',
  },
];

export default function Features() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">WebSocket complexity, handled</h2>
      <p className="mx-auto mt-4 max-w-2xl text-center text-fd-muted-foreground">
        Pipewave packages transport fallback, reconnect safety, user-aware delivery,
        multi-instance routing, and developer tooling into one real-time stack.
      </p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-xl border border-fd-border p-6">
            <h3 className="font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-fd-muted-foreground">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
