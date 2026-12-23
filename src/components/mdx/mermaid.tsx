'use client';

import { useTheme } from 'fumadocs-ui/provider/base';
import { useEffect, useId, useRef, useState } from 'react';

/**
 * The body font of the site. Mermaid measures labels on a canvas, which cannot
 * resolve `inherit`, and would draw boxes smaller than their text.
 */
const FONT_FAMILY = 'ui-sans-serif, system-ui, sans-serif';

/** The built-in `dark` theme is purple; these are the greys of the site. */
const DARK_VARIABLES = {
  darkMode: true,
  background: '#171717',
  mainBkg: '#262626',
  primaryColor: '#262626',
  primaryTextColor: '#f5f5f5',
  primaryBorderColor: '#737373',
  secondaryColor: '#303030',
  tertiaryColor: '#1f1f1f',
  lineColor: '#a3a3a3',
  textColor: '#f5f5f5',
  nodeBorder: '#737373',
  clusterBkg: '#1f1f1f',
  clusterBorder: '#525252',
  edgeLabelBackground: '#171717',
  actorBkg: '#262626',
  actorBorder: '#737373',
  actorTextColor: '#f5f5f5',
  actorLineColor: '#737373',
  signalColor: '#d4d4d4',
  signalTextColor: '#f5f5f5',
  labelBoxBkgColor: '#262626',
  labelBoxBorderColor: '#737373',
  labelTextColor: '#f5f5f5',
  loopTextColor: '#f5f5f5',
  noteBkgColor: '#303030',
  noteBorderColor: '#737373',
  noteTextColor: '#f5f5f5',
  activationBkgColor: '#404040',
  activationBorderColor: '#737373',
};

const themeConfig = (dark: boolean) =>
  dark
    ? { theme: 'base' as const, themeVariables: DARK_VARIABLES }
    : { theme: 'neutral' as const };

/** Wide charts scroll on small screens instead of shrinking to unreadable text. */
function minWidth(svg: string): string {
  const width = /viewBox="\S+ \S+ (\S+)/.exec(svg)?.[1];
  return width ? `min(${Math.ceil(Number(width))}px, 36rem)` : '0';
}

/**
 * Renders a Mermaid chart in the browser.
 *
 * The exported HTML contains the chart source, so the page is complete without
 * JavaScript, for crawlers, and if a chart fails to render. The Mermaid bundle
 * is only downloaded when a chart comes close to the viewport.
 */
export function Mermaid({ chart }: { chart: string }) {
  const id = `mermaid-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const container = useRef<HTMLElement>(null);
  const { resolvedTheme } = useTheme();
  const [visible, setVisible] = useState(false);
  const [svg, setSvg] = useState<string>();
  const source = chart.trim();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px' },
    );
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    import('mermaid')
      .then(({ default: mermaid }) =>
        mermaid.render(id, source, {
          config: { ...themeConfig(resolvedTheme === 'dark'), fontFamily: FONT_FAMILY },
        }),
      )
      .then((result) => {
        if (!cancelled) setSvg(result.svg);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setSvg(undefined);
        console.error('Could not render a Mermaid chart', error);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, resolvedTheme, id, source]);

  return (
    <figure
      ref={container}
      className="not-prose my-6 overflow-x-auto rounded-xl border bg-fd-card p-4"
    >
      {svg && (
        <div
          aria-hidden
          className="[&_svg]:mx-auto [&_svg]:h-auto"
          style={{ minWidth: minWidth(svg) }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
      {/* Stays in the document as the text alternative of the drawing. */}
      <pre
        data-mermaid-source=""
        className={svg ? 'sr-only' : 'text-xs leading-relaxed text-fd-muted-foreground'}
      >
        <code>{source}</code>
      </pre>
    </figure>
  );
}
