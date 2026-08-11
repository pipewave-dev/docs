'use client';

import { useState } from 'react';

export default function CopyMarkdown({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const res = await fetch(url);
    await navigator.clipboard.writeText(await res.text());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      onClick={copy}
      className="rounded-md border border-fd-border px-3 py-1.5 text-sm"
      type="button"
    >
      {copied ? 'Copied' : 'Copy as Markdown'}
    </button>
  );
}
