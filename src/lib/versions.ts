/**
 * The only place that knows which Pipewave versions the documentation shows.
 *
 * Content writes the tokens on the left; they resolve to the values on the right
 * everywhere a page is emitted: HTML, search index, raw Markdown and llms files.
 * To document a release, replace the placeholder values here and rebuild.
 *
 * Keep this file free of path aliases and runtime imports. `source.config.ts`
 * bundles it at build time, outside of the Next.js module graph.
 */
export const VERSION_TOKENS = {
  /** Go module version, used as `go get github.com/pipewave-dev/go-pkg@<value>`. */
  '%GO_VERSION%': 'vX.Y.Z',
  /** Version shared by every `@pipewave/*` npm package. */
  '%SDK_VERSION%': 'X.Y.Z',
  /** Image reference of the standalone server. */
  '%SERVER_IMAGE%': 'pipewave-server:X.Y.Z',
} as const;

const TOKEN_PATTERN = new RegExp(Object.keys(VERSION_TOKENS).join('|'), 'g');

export function resolveVersions(text: string): string {
  return text.replace(
    TOKEN_PATTERN,
    (token) => VERSION_TOKENS[token as keyof typeof VERSION_TOKENS],
  );
}

/**
 * Resolves tokens in every string of a JSON-like value, in place.
 *
 * Walking the whole value, rather than a list of known node types, is what makes
 * this work for prose, code blocks, link targets and JSX attributes alike.
 */
export function resolveVersionsDeep(value: unknown): void {
  const seen = new Set<object>();
  const visit = (node: unknown) => {
    if (typeof node !== 'object' || node === null || seen.has(node)) return;
    seen.add(node);
    const record = node as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      const child = record[key];
      if (typeof child === 'string') {
        if (child.includes('%')) record[key] = resolveVersions(child);
      } else visit(child);
    }
  };
  visit(value);
}

/** Remark plugin. Must run before any plugin that reads text (TOC, search, Shiki). */
export function remarkVersions() {
  return (tree: unknown) => resolveVersionsDeep(tree);
}
