import type { ReactNode } from 'react';

/**
 * Accordions on native `<details>`: closed content is in the exported HTML, works
 * without JavaScript, and is found by the browser's in-page search. Fumadocs'
 * own accordion leaves closed content out of the HTML.
 */
export function Accordions({ children }: { children: ReactNode }) {
  return (
    <div className="my-6 divide-y divide-fd-border overflow-hidden rounded-xl border bg-fd-card">
      {children}
    </div>
  );
}

export function Accordion({
  title,
  id,
  children,
}: {
  title: ReactNode;
  id?: string;
  children: ReactNode;
}) {
  return (
    <details className="group">
      <summary className="not-prose flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-medium text-fd-card-foreground hover:bg-fd-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fd-ring [&::-webkit-details-marker]:hidden">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
          className="size-4 shrink-0 text-fd-muted-foreground transition-transform group-open:rotate-90 motion-reduce:transition-none"
        >
          <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {title}
      </summary>
      {/* The id is on the content because browsers open a closed <details> when a link targets something inside it. */}
      <div id={id} className="scroll-mt-32 px-4 pb-4 text-[0.9375rem] prose-no-margin">
        {children}
      </div>
    </details>
  );
}
