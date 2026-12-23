import { ImageResponse } from 'next/og';
import { OG_SIZE, ogImagePath } from '@/lib/metadata';
import { SITE } from '@/lib/site';
import { source } from '@/lib/source';

export const dynamic = 'force-static';

interface Card {
  path: string;
  title: string;
  description: string;
}

const cards = (): Card[] => [
  { path: ogImagePath('/'), title: SITE.tagline, description: '' },
  ...source.getPages().map((page) => ({
    path: ogImagePath(page.url),
    title: page.data.title,
    description: page.data.description,
  })),
];

export async function GET(_req: Request, props: { params: Promise<{ slug: string[] }> }) {
  const path = `/og/${(await props.params).slug.join('/')}`;
  const card = cards().find((candidate) => candidate.path === path);
  if (!card) throw new Error(`og: no page found for ${path}`);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          backgroundColor: '#0a0a0a',
          color: '#fafafa',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 32 }}>
          <div
            style={{
              width: 56,
              height: 56,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 12,
              backgroundColor: '#fafafa',
              color: '#0a0a0a',
              fontSize: 36,
            }}
          >
            P
          </div>
          {SITE.name}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div
            style={{ display: 'block', fontSize: 72, lineHeight: 1.1, letterSpacing: -2, lineClamp: 3 }}
          >
            {card.title}
          </div>
          {card.description && (
            <div
              style={{ display: 'block', fontSize: 32, lineHeight: 1.4, color: '#a3a3a3', lineClamp: 3 }}
            >
              {card.description}
            </div>
          )}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}

export function generateStaticParams() {
  return cards().map((card) => ({ slug: card.path.split('/').slice(2) }));
}
