const ROWS = [
  ['Addressing', 'User-based', 'Connection-based', 'Channel-based', 'Channel-based'],
  ['Backend', 'Go', 'Node.js', 'Go', 'Hosted service'],
  ['Sticky sessions', 'Not required', 'Required without adapter', 'Not required', 'Not applicable'],
  ['Client SDKs', 'Purpose-built per framework', 'Framework-agnostic', 'Framework-agnostic', 'Framework-agnostic'],
  ['Self-hosted', 'Yes', 'Yes', 'Yes', 'No'],
  ['Licence', 'Open source', 'Open source', 'Open source', 'Commercial'],
];

export default function Comparison() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <h2 className="text-center text-3xl font-bold">How it compares</h2>
      <div className="mt-10 overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-fd-border text-left">
              {['', 'Pipewave', 'Socket.IO', 'Centrifugo', 'Pusher'].map((h, i) => (
                <th key={h || 'feature'} scope="col" className="p-3 font-semibold">
                  {i === 0 ? <span className="sr-only">Feature</span> : h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row[0]} className="border-b border-fd-border">
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="p-3 text-left font-medium">
                      {cell}
                    </th>
                  ) : (
                    <td key={i} className="p-3 text-fd-muted-foreground">
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
