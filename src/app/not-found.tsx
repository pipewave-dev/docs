import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchButton } from '@/components/search-button';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'This page does not exist. Search the Pipewave docs or start from a quickstart.',
};

const links = [
  {
    href: '/docs/getting-started/quickstart-embedded/',
    title: 'Embedded quickstart',
    description: 'Run Pipewave inside a Go service.',
  },
  {
    href: '/docs/getting-started/quickstart-server/',
    title: 'Server quickstart',
    description: 'Run the standalone server next to any backend.',
  },
  {
    href: '/docs/',
    title: 'All documentation',
    description: 'Start from the introduction.',
  },
];

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-24">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-fd-muted-foreground">
        The address may have changed, or the page was removed. Search for it, or start from one of
        these pages.
      </p>
      <SearchButton className="mt-8 self-start rounded-lg bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground" />
      <ul className="mt-8 divide-y divide-fd-border border-y">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="block px-1 py-4 hover:bg-fd-accent">
              <span className="font-medium">{link.title}</span>
              <span className="mt-1 block text-sm text-fd-muted-foreground">{link.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
