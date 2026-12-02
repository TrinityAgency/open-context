import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SAMPLE_URL } from './legal-guard';
import { FORBIDDEN, siteUrl } from './site';

const root = join(__dirname, '..', '..');
const self = join(__dirname, 'site.ts');

function files(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

// A phrase reads as the page shows it: a paragraph wrapped across source lines, a non-breaking space
// (U+00A0, U+202F, &nbsp;, &#160;) or JSX's {' '} still renders as one space between the words.
function normalise(source: string): string {
  return source
    .replace(/&nbsp;|&#160;|&#xa0;|\{\s*(['"])\s\1\s*\}/gi, ' ')
    .replace(/\s+/g, ' ');
}

// site.ts names the forbidden phrases in its FORBIDDEN list; that list is the one place they may appear.
// It is cut out first; the rest of site.ts (the facts) is checked like every other file.
function text(file: string): string {
  const body = readFileSync(file, 'utf8');
  return normalise(file === self ? body.replace(/export const FORBIDDEN[\s\S]*?\n\];/, '') : body);
}

// The legal pages' placeholder marker, as their placeholders.ts reads it: `[[`, one or more characters that are not
// `[`, `]` or a line break, `]]`.
const PLACEHOLDER = /\[\[[^[\]\r\n]+\]\]/;

// Comments explain the marker (they show it as an example); only code counts.
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

/**
 * Every legal text the site renders whose code still holds a placeholder, relative to root: src/content/legal.ts (the
 * owner's text in every language) and the legal parts' code (src/app/_page-legal-*). A part's own content.ts is its
 * sample, which this site never reads (its text lives in legal.ts, in every language), so it is not counted.
 */
function placeholderOffenders(root: string): string[] {
  const app = join(root, 'src', 'app');
  const parts = existsSync(app)
    ? readdirSync(app)
        .filter((name) => name.startsWith('_page-legal-'))
        .flatMap((name) => files(join(app, name)))
        .filter((f) => !f.endsWith(`${join('/', 'content.ts')}`))
    : [];
  const own = join(root, 'src', 'content', 'legal.ts');
  return [...parts, ...(existsSync(own) ? [own] : [])]
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.[^/]+$/.test(f))
    .filter((f) => PLACEHOLDER.test(withoutComments(readFileSync(f, 'utf8'))))
    .map((f) => relative(root, f));
}

describe('claims', () => {
  it('no source file or static page states a forbidden claim', () => {
    const source = files(join(root, 'src')).filter((f) => /\.(tsx?|css|json)$/.test(f) && !/\.test\.[^/]+$/.test(f));
    const pages = files(join(root, 'public')).filter((f) => f.endsWith('.html'));
    expect(source.length).toBeGreaterThan(0);
    const offenders = [...source, ...pages].flatMap((f) => {
      const body = text(f);
      return FORBIDDEN.filter((p) => p.test(body)).map((p) => `${relative(root, f)}: ${p.source}`);
    });
    expect(offenders).toEqual([]);
  });

  it('finds a phrase however the source wraps it', () => {
    const example = /ohne Risiko/i;
    const samples = [
      'Ohne Risiko',
      'ganz ohne\n          Risiko',
      'ohne&nbsp;Risiko',
      'ohne Risiko',
      'ohne&#160;Risiko',
      "ohne{' '}\n          Risiko",
    ].map(normalise);
    expect(samples.filter((s) => !example.test(s))).toEqual([]);
  });

  it('cuts only the FORBIDDEN list out of site.ts', () => {
    const rest = text(self);
    expect(rest).not.toContain('export const FORBIDDEN');
    expect(rest).toContain('export const CONTACT');
  });
});

/** The legal files that must not ship yet: none while the site's URL (siteUrl(): SITE_URL, else SITE.url) is the sample. */
function legalGate(root: string): string[] {
  return siteUrl() === SAMPLE_URL ? [] : placeholderOffenders(root);
}

describe('legal placeholders', () => {
  // The legal pages ship structure and [[…]] placeholders; their text must come from the site's owner or counsel.
  // While the site's URL is the sample domain this stays quiet; once it is your domain (hotel.website in the context,
  // or SITE_URL as the build reads it), every placeholder must be gone, in every language.
  it(`legal pages hold no [[…]] placeholder once the site's URL is not ${SAMPLE_URL}`, () => {
    expect(legalGate(root)).toEqual([]);
  });

  it('follows the URL the build uses: SITE_URL counts as well as SITE.url', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'claims-'));
    const before = process.env.SITE_URL;
    try {
      mkdirSync(join(tmp, 'src', 'content'), { recursive: true });
      writeFileSync(join(tmp, 'src', 'content', 'legal.ts'), "export const A = 'Owner: [[Company name]]';\n");
      process.env.SITE_URL = SAMPLE_URL;
      expect(legalGate(tmp)).toEqual([]);
      process.env.SITE_URL = 'https://samplebay.test';
      expect(legalGate(tmp)).toEqual([join('src', 'content', 'legal.ts')]);
    } finally {
      if (before === undefined) delete process.env.SITE_URL;
      else process.env.SITE_URL = before;
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('finds a placeholder in the legal text and the legal parts’ code, not in a comment and not in a part’s unread sample', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'claims-'));
    try {
      const dir = join(tmp, 'src', 'app', '_page-legal-accessibility');
      mkdirSync(dir, { recursive: true });
      mkdirSync(join(tmp, 'src', 'content'), { recursive: true });
      writeFileSync(join(dir, 'content.ts'), "export const SAMPLE = 'Owner: [[Company name]]';\n");
      writeFileSync(join(dir, 'legal-document.tsx'), "export const B = 'Contact: [[Email address]]';\n");
      writeFileSync(join(dir, 'labels.ts'), "/** `[[…]]` marks a placeholder. */\nexport const C = 'Placeholder';\n");
      writeFileSync(join(tmp, 'src', 'content', 'legal.ts'), "// Every `[[…]]` is a placeholder.\nexport const D = 'Owner: [[Company name]]';\n");
      expect(placeholderOffenders(tmp)).toEqual([
        join('src', 'app', '_page-legal-accessibility', 'legal-document.tsx'),
        join('src', 'content', 'legal.ts'),
      ]);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
