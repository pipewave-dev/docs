import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import mermaid from 'mermaid';
import { parse } from 'yaml';
import { VERSION_TOKENS, resolveVersions } from '../src/lib/versions';

const OUT = 'out';
const CONTENT = 'content/docs';
const OPENAPI = 'openapi/pipewave-server.yaml';
const API_DIR = 'server/api';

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
const read = (path: string) => readFileSync(path, 'utf8');

/** Path under /docs/ of an MDX file: `server/api` for server/api/index.mdx, `` for the home page. */
const slugOf = (mdx: string) =>
  mdx
    .replace(`${CONTENT}/`, '')
    .replace(/\.mdx$/, '')
    .replace(/(^|\/)index$/, '');

interface Operation {
  slug: string;
  method: string;
  path: string;
  title: string;
  statuses: string[];
}

const operations: Operation[] = Object.entries(
  parse(read(OPENAPI)).paths as Record<string, Record<string, Record<string, unknown>>>,
).flatMap(([path, item]) =>
  Object.entries(item)
    .filter(([method]) => /^(get|put|post|delete|patch)$/.test(method))
    .map(([method, operation]) => ({
      slug: `${API_DIR}/${operation.operationId as string}`,
      method: method.toUpperCase(),
      path,
      title: operation.summary as string,
      statuses: Object.keys(operation.responses as object),
    })),
);

/** Every docs page, whether it comes from an MDX file or from the OpenAPI file. */
const pageSlugs = () => [...mdxFiles().map(slugOf), ...operations.map(({ slug }) => slug)];
const pageHtml = (slug: string) => join(OUT, 'docs', slug, 'index.html');
const pageMarkdown = (slug: string) => join(OUT, 'llms-mdx', `${slug || 'index'}.md`);

const decode = (html: string) =>
  html
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&');

/** What a reader without JavaScript sees. */
const textOf = (html: string) =>
  decode(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ''));

/** MDX source without fenced code blocks, where a component name is only an example. */
const withoutFences = (mdx: string) => mdx.replace(/^\s*```[\s\S]*?^\s*```/gm, '');

const allFiles = () =>
  readdirSync(OUT, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
const textFiles = () => allFiles().filter((file) => !/\.(png|ico|woff2?|jpg)$/.test(file));

describe('static export', () => {
  beforeAll(() => {
    if (!existsSync(OUT)) throw new Error('out/ missing — run `pnpm build` first');
  });

  it('emits one HTML file per page', () => {
    for (const slug of pageSlugs())
      expect(existsSync(pageHtml(slug)), `no HTML emitted for ${slug || 'index'}`).toBe(true);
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
      if (notFoundArtifacts.has(file)) continue;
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
    for (const slug of pageSlugs())
      expect(raw.includes(`"/docs${slug && `/${slug}`}"`), `search index missing ${slug}`).toBe(true);
  });

  it('lists every page in the sitemap', () => {
    const sitemapPath = join(OUT, 'sitemap.xml');
    expect(existsSync(sitemapPath), `sitemap not emitted at ${sitemapPath}`).toBe(true);
    const sitemap = readFileSync(sitemapPath, 'utf8');
    for (const slug of pageSlugs())
      expect(
        sitemap.includes(`/docs/${slug && `${slug}/`}</loc>`),
        `sitemap missing ${slug || 'index'}`,
      ).toBe(true);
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
    const full = read(join(OUT, 'llms-full.txt'));
    for (const slug of pageSlugs()) {
      const path = `/docs/${slug && `${slug}/`}`;
      expect(plain.includes(`${path}): `), `llms.txt missing ${path}`).toBe(true);
      expect(full.includes(`${path}\n`), `llms-full.txt missing ${path}`).toBe(true);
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

  it('has no broken anchors', () => {
    const ids = new Map<string, Set<string>>();
    const idsOf = (file: string) => {
      let found = ids.get(file);
      if (!found) {
        found = new Set([...read(file).matchAll(/ id="([^"]+)"/g)].map((m) => decode(m[1]!)));
        ids.set(file, found);
      }
      return found;
    };
    const broken: string[] = [];
    for (const file of htmlFiles()) {
      for (const [, path, hash] of read(file).matchAll(/href="(\/[^"#?]*)?#([^"]+)"/g)) {
        const target = path ? join(OUT, path, 'index.html') : file;
        // A missing page is reported by the previous test.
        if (!existsSync(target)) continue;
        if (!idsOf(target).has(decodeURIComponent(decode(hash!))))
          broken.push(`${file} -> ${path ?? ''}#${hash}`);
      }
    }
    expect(broken, `broken anchors:\n${broken.join('\n')}`).toEqual([]);
  });

  it('resolves version tokens everywhere', () => {
    const unresolved = textFiles().filter((file) => {
      const content = read(file);
      return Object.keys(VERSION_TOKENS).some((token) => content.includes(token));
    });
    expect(unresolved).toEqual([]);

    const search = read(join(OUT, 'api', 'search'));
    const full = read(join(OUT, 'llms-full.txt'));
    for (const mdx of mdxFiles()) {
      const slug = slugOf(mdx);
      for (const [token, version] of Object.entries(VERSION_TOKENS)) {
        const source = read(mdx);
        if (!source.includes(token)) continue;
        expect(textOf(read(pageHtml(slug))), `${slug} HTML: ${token}`).toContain(version);
        expect(read(pageMarkdown(slug)), `${slug} Markdown: ${token}`).toContain(version);
        expect(full).toContain(version);
        // Code blocks are not part of the search index.
        if (withoutFences(source).includes(token)) expect(search).toContain(version);
      }
    }
  });

  it('resolves every token in a string', () => {
    for (const [token, version] of Object.entries(VERSION_TOKENS))
      expect(resolveVersions(`a ${token} b ${token}`)).toBe(`a ${version} b ${version}`);
  });

  it('mentions no internal hostname', () => {
    const offenders = textFiles().filter((file) => /localsvc|ponos-tech|verdaccio/i.test(read(file)));
    expect(offenders).toEqual([]);
  });

  it('offers every page as Markdown', () => {
    for (const slug of pageSlugs()) {
      const file = pageMarkdown(slug);
      expect(existsSync(file), `${file} not emitted`).toBe(true);
      const markdown = read(file);
      expect(markdown, file).toMatch(/^# .+\n\nURL: https:/);
      expect(markdown, `${file} leaks frontmatter`).not.toMatch(/^description: /m);
      const html = read(pageHtml(slug));
      expect(html, `${slug} has no copy button`).toContain('Copy page as Markdown');
      expect(html, `${slug} does not link its Markdown`).toContain(`href="${file.slice(OUT.length)}"`);
    }
  });

  it('has a social image for every page', () => {
    for (const file of [join(OUT, 'index.html'), ...pageSlugs().map(pageHtml)]) {
      const html = read(file);
      const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
      expect(image, `${file} has no og:image`).toBeDefined();
      expect(html).toContain(`name="twitter:image" content="${image}"`);
      const png = readFileSync(join(OUT, new URL(image!).pathname));
      expect(png.subarray(1, 4).toString(), `${image} is not a PNG`).toBe('PNG');
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    }
  });

  it('documents every API operation', () => {
    expect(operations.length).toBeGreaterThan(0);
    const nav = JSON.parse(read(join(CONTENT, API_DIR, 'meta.json'))).pages as string[];
    const index = read(pageHtml(API_DIR));
    const search = read(join(OUT, 'api', 'search'));
    for (const { slug, method, path, title, statuses } of operations) {
      expect(nav, `${slug} is not in meta.json`).toContain(slug.replace(`${API_DIR}/`, ''));
      expect(index, `${slug} is not on the index page`).toContain(`href="/docs/${slug}/"`);
      expect(textOf(index)).toContain(`${method} ${path}`);
      expect(search, `${slug} is not searchable by path`).toContain(`${method} ${path}`);
      const html = read(pageHtml(slug));
      expect(textOf(html)).toContain(title);
      expect(textOf(html)).toContain(`${method}${path}`);
      for (const status of statuses) expect(html).toContain(`id="response-${status}"`);
    }
  });

  it('keeps diagrams, tabs and accordions readable without JavaScript', async () => {
    for (const mdx of mdxFiles()) {
      const source = withoutFences(read(mdx));
      const html = read(pageHtml(slugOf(mdx)));
      const count = (pattern: RegExp, text: string) => (text.match(pattern) ?? []).length;

      const charts = [...html.matchAll(/<pre data-mermaid-source=""[^>]*><code>([\s\S]*?)<\/code>/g)];
      expect(charts.length, `${mdx}: diagrams`).toBe(count(/<Mermaid\b/g, source));
      for (const [, chart] of charts)
        await expect(mermaid.parse(decode(chart!)), `${mdx}: invalid chart\n${chart}`).resolves.toBeTruthy();

      expect(count(/<details\b/g, html), `${mdx}: accordions`).toBe(count(/<Accordion\b/g, source));
      const panels = html.match(/<div [^>]*role="tabpanel"[^>]*>(<\/div>)?/g) ?? [];
      expect(panels.length, `${mdx}: tabs`).toBe(count(/<Tab\b/g, source));
      expect(panels.filter((panel) => panel.endsWith('</div>')), `${mdx}: empty tab`).toEqual([]);
    }
  });

  it('helps readers who land on a missing page', () => {
    const html = read(join(OUT, '404.html'));
    expect(html).toContain('href="/docs/getting-started/quickstart-embedded/"');
    expect(html).toContain('href="/docs/getting-started/quickstart-server/"');
    expect(html).toContain('Search the docs');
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
    const files = allFiles();
    expect(files.length).toBeGreaterThan(0);

    const forbidden = [/react-grab/i, /unpkg\.com/i];
    const offenders: string[] = [];
    for (const file of files) {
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
