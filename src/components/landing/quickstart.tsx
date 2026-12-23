// Commands verified verbatim against
// ../pipewave-example/go-embedded-example/01-echo/README.md.
export default function Quickstart() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">Try it in two terminals</h2>
      <p className="mx-auto mt-4 max-w-2xl text-center text-fd-muted-foreground">
        The echo example: a frontend sends a message, a Go backend echoes it back.
        Ports 8080, 29103, and 29104 must be free.
      </p>
      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-fd-border p-6">
          <h3 className="font-semibold">1. Backend</h3>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-fd-secondary p-4 text-sm">
            <code>{`git clone https://github.com/pipewave-dev/example
cd example/go-embedded-example/01-echo/backend
docker compose up -d
go run .`}</code>
          </pre>
        </div>
        <div className="rounded-xl border border-fd-border p-6">
          <h3 className="font-semibold">2. Frontend</h3>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-fd-secondary p-4 text-sm">
            <code>{`cd example/go-embedded-example/01-echo/frontend-react
# or frontend-vue, frontend-vanilla
pnpm install
pnpm dev`}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
