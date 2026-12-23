import './globals.css';
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import Script from 'next/script';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { SITE } from '@/lib/site';
import StaticSearchDialog from '@/components/search';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  // A single self-contained SVG icon, served from public/favicon.svg — no
  // external requests. Next's App Router additionally serves
  // public/favicon.ico automatically at /favicon.ico, which covers browsers
  // that probe that path directly regardless of this <link rel="icon">.
  // Together the two eliminate the /favicon.ico 404 in the console.
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        {/* Without JavaScript nobody can switch tabs, so show every panel. */}
        <noscript>
          <style>{'[role="tabpanel"][data-state="inactive"]{display:block!important}'}</style>
        </noscript>
        <RootProvider search={{ SearchDialog: StaticSearchDialog }}>{children}</RootProvider>
        {/*
          react-grab (https://www.react-grab.com/) — hover an element and press
          ⌘C / Ctrl+C to copy its file, component and HTML for a coding agent.
          Development only: `next build` runs with NODE_ENV=production, so this
          branch is statically false and eliminated, and the script never
          reaches the exported `out/` tree. tests/build-output.test.ts asserts
          that, so the guarantee survives future edits to this file.

          Placed here in <body> rather than in a <head>, which is what Next 16
          requires for `beforeInteractive` in the App Router — see
          node_modules/next/dist/docs/01-app/03-api-reference/02-components/script.md.
          The upstream react-grab README shows a <head> instead; that guidance
          is stale for this version.

          The version is pinned and the scheme is explicit: unpinned `latest`
          over a protocol-relative URL would run unreviewed, silently-changing
          third-party JS with full page access in the dev browser.
        */}
        {process.env.NODE_ENV === 'development' && (
          <Script
            src="https://unpkg.com/react-grab@0.2.0/dist/index.global.js"
            crossOrigin="anonymous"
            strategy="beforeInteractive"
          />
        )}
      </body>
    </html>
  );
}
