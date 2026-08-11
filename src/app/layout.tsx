import './globals.css';
import type { ReactNode } from 'react';
import type { Metadata } from 'next';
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
        <RootProvider search={{ SearchDialog: StaticSearchDialog }}>{children}</RootProvider>
      </body>
    </html>
  );
}
