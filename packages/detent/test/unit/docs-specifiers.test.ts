import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The packages are published under the `@arshad-shah` scope, but the library's
 * own vocabulary — the `detent-` class prefix, the `@layer detent` cascade
 * layer, the `<detent-sortable>` custom elements — is deliberately unscoped.
 *
 * That overlap is why scoping the packages left the documentation telling people
 * to install `@arshad-shah/detent` and then import from `'detent'`: a global
 * rename would have broken the class names, so it was done by hand and missed
 * things. It also broke the playground's esbuild `globalName` in the same way.
 *
 * This walks the documentation and fails on any *module specifier* that is not
 * scoped, while leaving the unscoped vocabulary alone.
 */

// vitest serves test files over a /@fs/ URL, so import.meta.url is not a usable
// filesystem path here. The unit project runs with packages/detent as its cwd.
const ROOT = resolve(process.cwd(), '../..');

const SEARCH = ['README.md', 'SECURITY.md', 'CONTRIBUTING.md', 'packages'];

/**
 * Records of the past, which have to be free to quote it.
 *
 * `docs/superpowers` holds dated plans written before the packages were scoped.
 * A CHANGELOG entry describing this very fix has to be able to show the broken
 * import it replaced — and Changesets copies the changeset text into one
 * CHANGELOG per package, so the guard would otherwise fail on its own release.
 *
 * Two patterns rather than one alternation: `CHANGELOG.md$` is anchored and the
 * directory parts are not, and mixing them reads as though the anchor applies to
 * all of them.
 */
const SKIP_PATH = /node_modules|[/\\]dist[/\\]|[/\\]\.astro[/\\]|docs[/\\]superpowers/;
const SKIP_FILE = /CHANGELOG\.md$/;

function walk(path: string, out: string[] = []): string[] {
  if (SKIP_PATH.test(path) || SKIP_FILE.test(path)) return out;
  const stats = statSync(path, { throwIfNoEntry: false });
  if (!stats) return out;
  if (stats.isDirectory()) {
    for (const entry of readdirSync(path)) walk(join(path, entry), out);
  } else if (/\.(md|mdx)$/.test(path)) {
    out.push(path);
  }
  return out;
}

/**
 * A reference to the package rather than to the vocabulary.
 *
 * Each alternative is a place a bare name can only mean the npm package: an
 * import specifier, an install command, a subpath like `detent/styles.css`, a
 * registry URL, or a path under node_modules.
 */
const BAD = [
  /\bfrom\s+['"]detent(-react|-svelte|-elements)?(\/[^'"]*)?['"]/,
  /\brequire\(\s*['"]detent(-react|-svelte|-elements)?(\/[^'"]*)?['"]/,
  /\bimport\s+['"]detent(-react|-svelte|-elements)?(\/[^'"]*)?['"]/,
  /\b(?:npm|pnpm|yarn|bun)\s+(?:install|add|i|view|uninstall)\s+(?:[^\n]*\s)?detent(?:-react|-svelte|-elements)?\b/,
  /`detent(-react|-svelte|-elements)?\/[a-z][\w.-]*`/,
];

/**
 * The URL and path cases, as plain substrings rather than patterns.
 *
 * A regex over a URL that is not anchored to the start of the string is a real
 * defect when the result authorises anything — CodeQL flags it, correctly — and
 * anchoring with `^` cannot work here, because these appear mid-sentence. There
 * is no pattern to express anyway: the scoped form puts `@arshad-shah/` exactly
 * where these stop matching, so a substring test is both safer and more precise.
 */
const BAD_SUBSTRINGS = [
  'npmjs.com/package/detent',
  'node_modules/detent',
];

describe('documentation names the published packages', () => {
  const files = SEARCH.flatMap((entry) => walk(join(ROOT, entry)));

  it('finds documentation to check', () => {
    // The three root files plus one README per package. The documentation
    // site's pages moved to the arshad-shah/docs repository.
    expect(files.length).toBeGreaterThanOrEqual(7);
  });

  it('never refers to a package by its pre-scope name', () => {
    const offences: string[] = [];
    for (const file of files) {
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, i) => {
        const hit =
          BAD.some((pattern) => pattern.test(line)) ||
          BAD_SUBSTRINGS.some((needle) => line.includes(needle));
        if (hit) {
          offences.push(`${relative(ROOT, file)}:${i + 1}  ${line.trim()}`);
        }
      });
    }
    expect(offences).toEqual([]);
  });

  it('still leaves the unscoped vocabulary alone', () => {
    // These must never be scoped: they are class names, a cascade layer and
    // custom element names, none of which follow the npm package name.
    const readme = readFileSync(join(ROOT, 'packages/detent/README.md'), 'utf8');
    expect(readme).toContain('`detent-`');
    expect(readme).toContain('@layer detent');
    const elements = readFileSync(join(ROOT, 'packages/detent-elements/README.md'), 'utf8');
    expect(elements).toContain('<detent-sortable');
  });
});
