import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const OUT = 'out';
const CONTENT = 'content/docs';

function walk(dir: string, ext: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    if (e.isDirectory()) return walk(full, ext);
    return extname(e.name) === ext ? [full] : [];
  });
}

const mdxFiles = () => walk(CONTENT, '.mdx');
const htmlFiles = () => walk(OUT, '.html');

describe('static export', () => {
  beforeAll(() => {
    if (!existsSync(OUT)) throw new Error('out/ missing — run `pnpm build` first');
  });

  it('emits one HTML file per MDX page', () => {
    // Every content page must have a corresponding prerendered HTML file.
    for (const mdx of mdxFiles()) {
      const slug = mdx.replace(`${CONTENT}/`, '').replace(/\.mdx$/, '');
      const candidates =
        slug === 'index'
          ? [join(OUT, 'docs', 'index.html')]
          : [join(OUT, 'docs', slug, 'index.html'), join(OUT, 'docs', `${slug}.html`)];
      expect(candidates.some(existsSync), `no HTML emitted for ${mdx}`).toBe(true);
    }
  });

  it('renders prose into the HTML, not just a JS bundle', () => {
    const html = readFileSync(join(OUT, 'docs', 'index.html'), 'utf8');
    const withoutScripts = html.replace(/<script[\s\S]*?<\/script>/g, '');
    const text = withoutScripts.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    expect(text.length).toBeGreaterThan(200);
  });

  it('gives every page a title, description and canonical link', () => {
    // Next's static export emits three artifacts for the same not-found
    // route: out/404.html, out/404/index.html, and out/_not-found/index.html
    // (the App Router's /_not-found segment). All three are skipped here,
    // not just the first: a 404 responds for every unmatched URL, so it has
    // no single canonical location, and it already carries
    // `<meta name="robots" content="noindex">` — pairing that with a
    // `rel="canonical"` would tell crawlers to both ignore this page AND
    // treat some URL as its authoritative copy, a contradictory signal.
    // Excluding all three forms is the SEO-correct outcome, not a test
    // convenience.
    //
    // The paths are anchored to the OUT root specifically (not matched by
    // suffix) so a future legitimate content page such as
    // content/docs/errors/404.mdx — which would emit
    // out/docs/errors/404/index.html — is NOT swept up by this exclusion.
    const notFoundArtifacts = new Set([
      join(OUT, '404.html'),
      join(OUT, '404', 'index.html'),
      join(OUT, '_not-found', 'index.html'),
    ]);
    for (const file of htmlFiles()) {
      if (file.includes('/api/') || notFoundArtifacts.has(file)) continue;
      const html = readFileSync(file, 'utf8');
      expect(html, `${file} missing <title>`).toMatch(/<title>/);
      expect(html, `${file} missing description`).toMatch(/name="description"/);
      expect(html, `${file} missing canonical`).toMatch(/rel="canonical"/);
    }
  });

  it('emits a search index covering every page', () => {
    // Verified in Task 4: the static search route exports as a bare extensionless
    // file at out/api/search — not a directory with index.html, and not .json.
    const indexPath = join(OUT, 'api', 'search');
    expect(
      existsSync(indexPath) && statSync(indexPath).isFile(),
      `no search index at ${indexPath}`,
    ).toBe(true);
    const raw = readFileSync(indexPath, 'utf8');
    for (const mdx of mdxFiles()) {
      const slug = mdx.replace(`${CONTENT}/`, '').replace(/\.mdx$/, '').replace(/\/index$/, '');
      if (slug === 'index') continue;
      expect(raw.includes(slug), `search index missing ${slug}`).toBe(true);
    }
  });

  it('lists every page in the sitemap', () => {
    const sitemapPath = join(OUT, 'sitemap.xml');
    expect(existsSync(sitemapPath), `sitemap not emitted at ${sitemapPath}`).toBe(true);
    const sitemap = readFileSync(sitemapPath, 'utf8');
    const urls = (sitemap.match(/<loc>/g) ?? []).length;
    expect(urls).toBeGreaterThanOrEqual(mdxFiles().length);
  });

  it('matches every sitemap <loc> to the emitted page’s own canonical URL', () => {
    // Counting <loc> entries (previous test) only proves the sitemap has enough
    // *rows* — it says nothing about whether those rows are actually right. A
    // trailing-slash divergence (sitemap says `/docs/foo`, the page's own
    // `rel="canonical"` says `/docs/foo/`) would sail through a count check.
    // This test resolves each <loc> to the HTML file Next actually emitted for
    // that path and asserts the two URLs are byte-for-byte identical.
    const sitemapPath = join(OUT, 'sitemap.xml');
    const sitemap = readFileSync(sitemapPath, 'utf8');
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThan(0);

    for (const loc of locs) {
      const pathname = new URL(loc).pathname; // e.g. "/" or "/docs/foo/"
      const trimmed = pathname.replace(/^\/|\/$/g, ''); // "" or "docs/foo"
      const htmlPath = trimmed === '' ? join(OUT, 'index.html') : join(OUT, trimmed, 'index.html');
      expect(existsSync(htmlPath), `sitemap references ${loc} but ${htmlPath} was not emitted`).toBe(
        true,
      );
      const html = readFileSync(htmlPath, 'utf8');
      const canonicalMatch = html.match(/rel="canonical" href="([^"]+)"/);
      expect(canonicalMatch, `${htmlPath} has no rel="canonical" link`).not.toBeNull();
      expect(canonicalMatch![1], `sitemap <loc> ${loc} does not match ${htmlPath}'s canonical`).toBe(
        loc,
      );
    }
  });

  it('lists every page in llms.txt', () => {
    // Next may emit a route handler named `llms.txt` either as a plain file or as a
    // directory containing index.html, depending on trailingSlash handling. Resolve
    // rather than assume, so a path change fails loudly instead of silently.
    const candidates = [join(OUT, 'llms.txt'), join(OUT, 'llms.txt', 'index.html')];
    const path = candidates.find((c) => existsSync(c) && statSync(c).isFile());
    expect(path, `llms.txt not emitted (looked in ${candidates.join(', ')})`).toBeDefined();
    const plain = readFileSync(path!, 'utf8').replace(/<[^>]+>/g, '');
    for (const mdx of mdxFiles()) {
      const slug = mdx.replace(`${CONTENT}/`, '').replace(/\.mdx$/, '').replace(/\/index$/, '');
      if (slug === 'index') continue;
      expect(plain.includes(slug), `llms.txt missing ${slug}`).toBe(true);
    }
  });

  it('has no broken internal links', () => {
    const targets = new Set(
      htmlFiles().map((f) =>
        f.replace(new RegExp(`^${OUT}`), '').replace(/\/index\.html$/, '/').replace(/\.html$/, ''),
      ),
    );
    const broken: string[] = [];
    for (const file of htmlFiles()) {
      const html = readFileSync(file, 'utf8');
      for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
        const href = m[1];
        if (href.startsWith('/_next') || /\.[a-z0-9]+$/i.test(href)) continue;
        const norm = href.endsWith('/') ? href : `${href}/`;
        if (!targets.has(norm) && !targets.has(href)) broken.push(`${file} -> ${href}`);
      }
    }
    expect(broken, `broken links:\n${broken.join('\n')}`).toEqual([]);
  });

  it('ships no react-grab / dev-tooling script in the exported site', () => {
    // react-grab is loaded in src/app/layout.tsx behind
    // `process.env.NODE_ENV === 'development'`, so the production build should
    // eliminate the branch entirely. This asserts the elimination actually
    // happened rather than trusting it: a future edit that drops the guard, or
    // a Next change to how the branch is compiled, would silently start
    // serving unreviewed third-party JS to every docs reader. Failing here is
    // the point.
    //
    // Every emitted file is swept, not just HTML — an un-eliminated <Script>
    // can surface as a URL string inside a JS chunk under out/_next as well as
    // in prerendered markup.
    const allFiles = readdirSync(OUT, { withFileTypes: true, recursive: true })
      .filter((e) => e.isFile())
      .map((e) => join(e.parentPath, e.name));
    expect(allFiles.length).toBeGreaterThan(0);

    const forbidden = [/react-grab/i, /unpkg\.com/i];
    const offenders: string[] = [];
    for (const file of allFiles) {
      const content = readFileSync(file, 'utf8');
      for (const pattern of forbidden) {
        if (pattern.test(content)) offenders.push(`${file} matches ${pattern}`);
      }
    }
    expect(offenders, `dev-only tooling leaked into ${OUT}:\n${offenders.join('\n')}`).toEqual([]);
  });

  it('contains no forbidden benchmark claims', () => {
    const forbidden = [/\b20[–-]50%\s*smaller/i, /near[- ]zero memory/i];
    for (const file of htmlFiles()) {
      const html = readFileSync(file, 'utf8');
      for (const pattern of forbidden) {
        expect(pattern.test(html), `${file} contains forbidden claim ${pattern}`).toBe(false);
      }
    }
  });
});
