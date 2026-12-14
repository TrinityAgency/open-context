#!/usr/bin/env node
// Puts the admin's modules together. Run it in your project:
//
//   node components/admin/kit/conduct.mjs init           the files a project needs, where they are missing
//   node components/admin/kit/conduct.mjs list           the modules in the folder, and which are in the list
//   node components/admin/kit/conduct.mjs add <id>       put an installed module into the list
//   node components/admin/kit/conduct.mjs remove <id>    take it out; its folder stays
//   node components/admin/kit/conduct.mjs new <id> [--title "Invoices"] [--one invoice] [--many invoices] [--icon receipt] [--group Sales]
//   node components/admin/kit/conduct.mjs check          say what does not fit together
//
// It only ever writes whole lines at the two marks in components/admin/modules.ts, and files that are not there yet. A
// list you changed by hand is left as it is when a line of it cannot be told apart. Every command can run twice. Needs
// Node 18, nothing else.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = dirname(fileURLToPath(import.meta.url));
const ADMIN = dirname(KIT);
const MODULES = join(ADMIN, 'modules');
const LIST = join(ADMIN, 'modules.ts');
const SRC = resolve(ADMIN, '../..');
const ROOT = basename(SRC) === 'src' ? dirname(SRC) : SRC;

const posix = (path) => path.split('\\').join('/');
/** A path as the person sees it, from the project's folder. */
const shown = (path) => posix(relative(ROOT, path));
/** How one file imports another. */
const importPath = (from, to) => {
  const path = posix(relative(dirname(from), to));
  return path.startsWith('.') ? path : `./${path}`;
};
const COMMAND = `node ${shown(join(KIT, 'conduct.mjs'))}`;
const read = (path) => readFileSync(path, 'utf8');
const say = (text) => console.log(text);

/** A reason why a command cannot act: printed as it is, exit 1, nothing written. */
class Stop extends Error {}

/* ── Names ──────────────────────────────────────────────────────────────────────────────────────────────────────── */

const camel = (id) => id.replace(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase());
const capital = (word) => word.charAt(0).toUpperCase() + word.slice(1);

function needId(id, usage) {
  if (!id || id.startsWith('-')) throw new Stop(`Which module? Write: ${COMMAND} ${usage}`);
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id)) throw new Stop(`"${id}" cannot be the id of a module: use small letters, digits and dashes, because it stands in the address.`);
  return id;
}

/** The module folders that are there. */
const installed = () => (existsSync(MODULES) ? readdirSync(MODULES).filter((name) => statSync(join(MODULES, name)).isDirectory()).sort() : []);

/* ── modules.ts, read and changed as text ───────────────────────────────────────────────────────────────────────── */

// People change this file by hand, so nothing is taken for granted: what cannot be read as a plain line of the list is
// left alone, and no change is written before it was looked at once more (`writeList`).

const PIECES = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g;
const spaces = (part) => part.replace(/[^\n]/g, ' ');
/** The same text with comments and strings blanked out, so a bracket or a name inside one counts for nothing. */
const blanked = (text) => text.replace(PIECES, spaces);
/** Only the comments: a line somebody commented out is not there. */
const uncommented = (text) => text.replace(PIECES, (part) => (part.startsWith('/') ? spaces(part) : part));

const eolOf = (text) => (text.includes('\r\n') ? '\r\n' : '\n');
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
/** "components/admin/modules.ts:12  const shop = orders(…)" */
const place = (text, index) => `${shown(LIST)}:${lineOf(text, index)}  ${text.split('\n')[lineOf(text, index) - 1].trim()}`;

/** The import statements that count: where they stand, from where they take, and each name as it is called here. */
function importsIn(text) {
  return [...uncommented(text).matchAll(/^[ \t]*import\s([^;'"]*?)\sfrom\s+(['"])([^'"\n]+)\2[ \t]*;?[ \t]*(?:\r?\n|$)/gm)].map((hit) => {
    const parts = hit[1].split(/[{},]/).map((part) => part.trim().replace(/^type\s+/, '')).filter((part) => part && part !== 'type');
    const names = parts.map((part) => part.split(/\s+as\s+/)).map((pair) => ({ name: pair[0], local: pair.at(-1) }));
    return { start: hit.index, end: hit.index + hit[0].length, from: hit[3], names };
  });
}
const importsOf = (text, id) => importsIn(text).filter((one) => one.from.startsWith(`./modules/${id}/`));
const localName = (text, id) => importsOf(text, id).flatMap((one) => one.names).find(({ name }) => name === camel(id))?.local ?? null;
const namedInList = (text) => [...new Set(importsIn(text).map((one) => one.from.match(/^\.\/modules\/([a-z0-9-]+)\//)?.[1]).filter(Boolean))];

/** Every place where code uses a name by itself: `orders` and `...orders`, never `shop.orders`. */
const usesOf = (code, name) => [...code.matchAll(new RegExp(`(?<![\\w$])(?<!(?<!\\.\\.)\\.)${name}(?![\\w$])`, 'g'))].map((hit) => hit.index);
const callsOf = (code, name) => usesOf(code, name).filter((at) => /^\s*\(/.test(code.slice(at + name.length)));
const isListed = (text, id) => {
  const name = localName(text, id);
  return name !== null && callsOf(blanked(text), name).length > 0;
};

/** A call that is a whole entry of `modules: [ … ]`: from its first letter to its comma. Null for a call anywhere else. */
function entryAt(code, start) {
  let depth = 0;
  let open = start - 1;
  for (; open >= 0; open -= 1) {
    if (')]}'.includes(code[open])) depth += 1;
    else if ('([{'.includes(code[open])) {
      if (depth === 0) break;
      depth -= 1;
    }
  }
  if (code[open] !== '[' || !/\bmodules\b[^,;(){}]*[:=]\s*$/.test(code.slice(0, open))) return null;
  if (!/[,[]$/.test(code.slice(0, start).trimEnd())) return null;
  for (let at = code.indexOf('(', start); at < code.length; at += 1) {
    if (code[at] === '(') depth += 1;
    if (code[at] === ')') depth -= 1;
    if (depth === 0) {
      const next = code.slice(at + 1).match(/^\s*([,\]])/);
      return next && { start, end: at + 1 + (next[1] === ',' ? next[0].length : 0) };
    }
  }
  return null;
}

/** What to cut so that an entry leaves no hole: its whole line when nothing else stands there. */
function cutOf(code, { start, end }) {
  const lineStart = code.lastIndexOf('\n', start) + 1;
  const after = code.slice(end).match(/^[ \t]*(\r?\n)?/);
  const alone = code.slice(lineStart, start).trim() === '' && after[1] !== undefined;
  return { start: alone ? lineStart : start, end: end + after[0].length - (alone ? 0 : (after[1]?.length ?? 0)) };
}

const without = (text, cuts) => cuts.reduceRight((rest, { start, end }) => rest.slice(0, start) + rest.slice(end), text);

/** What keeps this text from being read, or null. With the project's own TypeScript; without it the brackets are counted. */
function brokenAt(text) {
  let ts = null;
  try {
    ts = createRequire(join(ROOT, 'package.json'))('typescript');
  } catch {
    // Not installed here, or of a kind that cannot be asked.
  }
  if (typeof ts?.transpileModule === 'function') {
    const [first] = ts.transpileModule(text, { reportDiagnostics: true }).diagnostics ?? [];
    return first ? { index: first.start ?? 0, why: ts.flattenDiagnosticMessageText(first.messageText, ' ') } : null;
  }
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const open = [];
  const code = blanked(text);
  for (let i = 0; i < code.length; i += 1) {
    if ('([{'.includes(code[i])) open.push(i);
    else if (pairs[code[i]] && code[open.pop()] !== pairs[code[i]]) return { index: i, why: `this "${code[i]}" closes nothing` };
  }
  return open.length > 0 ? { index: open.at(-1), why: `this "${code[open.at(-1)]}" is never closed` } : null;
}

function readList() {
  if (!existsSync(LIST)) throw new Stop(`There is no ${shown(LIST)} yet. Run: ${COMMAND} init`);
  const text = read(LIST);
  const broken = brokenAt(text);
  if (broken) throw new Stop(`${shown(LIST)} cannot be read as it is, so nothing was changed. Put this right first (${broken.why}):\n  ${place(text, broken.index)}`);
  return text;
}

/** The last look before anything is written: what comes out must still be a whole file. */
function writeList(text) {
  const broken = brokenAt(text);
  if (broken) throw new Stop(`That would have broken ${shown(LIST)} (line ${lineOf(text, broken.index)}: ${broken.why}), so nothing was changed. Please make the change by hand.`);
  writeFileSync(LIST, text);
}

const markAt = (text, mark) => text.match(new RegExp(`^([ \\t]*)// conduct: ${mark}\\b`, 'm'));

/** Puts lines in front of a mark, as far in as the mark stands. */
function before(text, mark, lines) {
  const found = markAt(text, mark);
  return text.slice(0, found.index) + lines.map((line) => `${found[1]}${line}${eolOf(text)}`).join('') + text.slice(found.index);
}

/** Where the list gives a name of its own to something, or takes it from elsewhere; null when it is free. */
function takenAt(text, id, name) {
  const code = blanked(text);
  const other = importsIn(text).find((one) => !one.from.startsWith(`./modules/${id}/`) && one.names.some(({ local }) => local === name));
  const declared = code.search(new RegExp(`\\b(?:const|let|var|function|class|type|interface|enum|namespace)\\s+${name}(?![\\w$])|\\b(?:const|let|var)\\s*[{[][^=;]*(?<![\\w$])${name}(?![\\w$])[^=;]*=`));
  return other ? other.start : declared < 0 ? null : declared;
}

/** The list with a module in it. Adds what is missing and nothing twice: an import may still be there without its entry. */
function withModule(text, id, { names, entry }) {
  const lines = names.map(({ name, file }) => `import { ${name} } from './modules/${id}/${file}';`);
  const lost = ['imports', 'modules'].filter((mark) => !markAt(text, mark)).map((mark) => `"// conduct: ${mark}"`);
  if (lost.length > 0) {
    throw new Stop(`${shown(LIST)} has lost its line ${lost.join(' and ')}, so I do not know where to write. Put "// conduct: imports" under the imports and "// conduct: modules" last inside modules: [ ], or write these lines yourself:\n\n${lines.join('\n')}\n\n  modules: [\n    ${entry}\n  ]`);
  }
  const bound = new Set(importsOf(text, id).flatMap((one) => one.names.map(({ local }) => local)));
  for (const { name } of names) {
    const taken = bound.has(name) ? null : takenAt(text, id, name);
    if (taken !== null) throw new Stop(`The name "${name}" already means something else in ${shown(LIST)}, so ${id} cannot be added. Rename that first:\n  ${place(text, taken)}`);
  }

  const called = callsOf(blanked(text), names[0].name).length > 0;
  const missing = lines.filter((_, i) => !bound.has(names[i].name) && (!called || usesOf(blanked(text), names[i].name).length > 0));
  let next = missing.length > 0 ? before(text, 'imports', missing) : text;
  if (called) return next;
  // The entry above may have lost its comma, or never had one.
  const above = blanked(next.slice(0, markAt(next, 'modules').index)).trimEnd();
  if (!/[,[]$/.test(above)) next = `${next.slice(0, above.length)},${next.slice(above.length)}`;
  const mark = markAt(next, 'modules').index;
  next = before(next, 'modules', [entry]);
  const code = blanked(next);
  if (!callsOf(code, names[0].name).every((at) => entryAt(code, at))) {
    throw new Stop(`The line "// conduct: modules" no longer stands inside modules: [ ], so nothing was changed. Put it back there as the last line, or write "${entry}" into the list yourself:\n  ${place(text, Math.min(mark, text.length))}`);
  }
  return next;
}

/** The lines an installed module needs, found out from its files. */
function linesFor(id) {
  const file = join(MODULES, id, 'module.ts');
  if (!existsSync(file)) {
    const there = installed();
    throw new Stop(`There is no ${shown(file)}. ${there.length > 0 ? `Installed are: ${there.join(', ')}.` : 'No module is installed yet.'} Get one with: npx @trinity369/use admin-${id}`);
  }
  const name = camel(id);
  const code = read(file);
  const exports = (text, what) => new RegExp(`export\\s+(?:function|const)\\s+${what}\\b|export\\s*\\{[^}]*\\b${what}\\b[^}]*\\}`).test(text);
  if (!exports(code, name)) throw new Stop(`${shown(file)} exports no "${name}". A module's folder exports one function with its own name.`);

  const sampleFile = join(MODULES, id, 'sample.ts');
  const sample = `sample${capital(name)}`;
  const source = code.match(/\bsource(\?)?\s*:\s*Source\b/);
  const hasSample = existsSync(sampleFile) && exports(read(sampleFile), sample);
  const names = [{ name, file: 'module' }];
  if (!source || !hasSample) {
    return { names, entry: `${name}(),`, note: source && !source[1] ? `${name}() needs a source: write yours between its brackets in ${shown(LIST)}.` : null };
  }
  return { names: [...names, { name: sample, file: 'sample' }], entry: `${name}({ source: ${sample}() }),`, note: `It shows sample rows. Put your own source in place of ${sample}() when you are ready.` };
}

/* ── init ───────────────────────────────────────────────────────────────────────────────────────────────────────── */

const LIST_TEXT = `import { conduct } from './kit/conductor/conduct';
// conduct: imports (the command writes its lines above this one)

/**
 * The one list. Navigation, commands, overview, search, permissions and audit trail follow from it.
 * This file belongs to the server as soon as a source reaches your database: never import it in a client component.
 */
export const admin = conduct({
  title: 'Admin',
  locale: 'en',
  currency: 'EUR',
  timeZone: 'UTC',
  modules: [
    // conduct: modules (the command writes its lines above this one)
  ],
  // Who may do what: permission ids, "orders.*" for a whole module, "*" for everything. What is not granted is denied.
  roles: [
    { id: 'owner', label: 'Owner', grants: ['*'] },
  ],
});
`;

function projectFiles(app) {
  const files = { page: join(app, 'admin/[[...path]]/page.tsx'), actions: join(app, 'admin/actions.ts'), client: join(app, 'admin/admin-client.tsx'), user: join(app, 'admin/user.ts') };
  const kit = (from, path) => importPath(from, join(KIT, path));
  return [
    [LIST, LIST_TEXT],
    [files.user, `import type { AdminUser } from '${kit(files.user, 'admin-types')}';

/**
 * Who is asking? Connect your sign-in here: read the session on the server, look the person up, and return their id,
 * name, email and role (the id of a role in modules.ts). Until this returns someone, the admin shows nothing.
 *
 * It is asked for every page and every action. Take the role from your own records, never from the address, a form or a
 * cookie that is not signed. To send people to your sign-in page, call redirect('/sign-in') here instead of returning null.
 */
export async function getUser(): Promise<AdminUser | null> {
  return null;
}
`],
    [files.actions, `'use server';

import type { ActionCall } from '${kit(files.actions, 'conductor/conduct')}';
import { adminActions } from '${kit(files.actions, 'hosts/next/actions')}';
import { admin } from '${importPath(files.actions, join(ADMIN, 'modules'))}';
import { getUser } from './user';

// Whatever this file exports can be called by anyone on the internet. adminActions() asks getUser() on every call and
// refuses when nobody is signed in; keep it between the call and the admin.
const server = adminActions(admin, getUser);

export async function run(call: ActionCall) {
  return server.run(call);
}

export async function search(words: string) {
  return server.search(words);
}
`],
    [files.client, `'use client';

import { NextAdmin, type NextAdminClientProps } from '${kit(files.client, 'hosts/next/client')}';
import { run, search } from './actions';

// The admin in the browser. layout is "sidebar", "rail" or "top"; signOut={…} adds the sign-out to the user's menu.
export function AdminClient(props: NextAdminClientProps) {
  return <NextAdmin {...props} run={run} search={search} layout="sidebar" />;
}
`],
    [files.page, `import type { Metadata } from 'next';

import { NextAdminPage, type AdminRouteProps } from '${kit(files.page, 'hosts/next/page')}';
import { admin } from '${importPath(files.page, join(ADMIN, 'modules'))}';
import { AdminClient } from '../admin-client';
import { getUser } from '../user';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

// Every page of the admin: the address decides which one.
export default async function Page({ params, searchParams }: AdminRouteProps) {
  return <NextAdminPage admin={admin} user={await getUser()} params={params} searchParams={searchParams} client={AdminClient} />;
}
`],
  ];
}

const cssIn = (dir, deep = 3) =>
  !existsSync(dir) ? [] : readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return deep > 0 && entry.name !== 'node_modules' ? cssIn(path, deep - 1) : [];
    return entry.name.endsWith('.css') ? [path] : [];
  });

/** Adds the kit's stylesheet after Tailwind's import. Returns what is left to do by hand, or null. */
function connectStyles(app) {
  const sheets = [...new Set([app, join(SRC, 'styles'), join(ROOT, 'styles')].flatMap((dir) => cssIn(dir)))];
  const there = sheets.find((path) => /^[ \t]*@import\s[^;\n]*kit\/admin\.css/m.test(read(path)));
  if (there) {
    say(`  kept     ${shown(there)} (it imports admin.css already)`);
    return null;
  }
  const tailwind = /^[ \t]*@import\s+(["'])tailwindcss(?:\/[^"'\n]*)?\1[^;\n]*;/gm;
  const sheet = sheets.find((path) => read(path).match(tailwind));
  const css = join(KIT, 'admin.css');
  if (!sheet) return `Put this line after the Tailwind import of your global stylesheet (seen from ${shown(app)}/): @import '${importPath(join(app, 'globals.css'), css)}';`;
  const text = read(sheet);
  const last = [...text.matchAll(tailwind)].at(-1);
  const end = last.index + last[0].length;
  const line = `@import ${last[1]}${importPath(sheet, css)}${last[1]};`;
  writeFileSync(sheet, `${text.slice(0, end)}${text.includes('\r\n') ? '\r\n' : '\n'}${line}${text.slice(end)}`);
  say(`  changed  ${shown(sheet)} (one line: ${line})`);
  return null;
}

function init() {
  const app = [join(SRC, 'app'), join(ROOT, 'app')].find((dir) => existsSync(dir));
  if (!app) throw new Stop(`I found no app folder beside ${shown(join(SRC, 'components')) || 'components'}. The admin needs the Next.js App Router.`);
  const taken = ['tsx', 'ts', 'jsx', 'js'].map((ending) => join(app, `admin/page.${ending}`)).find((path) => existsSync(path));
  if (taken) throw new Stop(`${shown(taken)} is there already, and two pages cannot share the address /admin. Move it, then run init again.`);

  for (const [path, text] of projectFiles(app)) {
    if (existsSync(path)) say(`  kept     ${shown(path)}`);
    else {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
      say(`  written  ${shown(path)}`);
    }
  }
  const left = [connectStyles(app)];
  const user = join(app, 'admin/user.ts');
  if (existsSync(user) && /\{\s*return null;\s*\}/.test(read(user))) left.push(`Connect your sign-in in ${shown(user)}. Until getUser() returns someone, /admin answers "not found".`);
  const text = read(LIST);
  for (const id of installed().filter((one) => !isListed(text, one))) left.push(`Put ${id} into the list: ${COMMAND} add ${id}`);
  if (installed().length === 0) left.push(`Get a module (npx @trinity369/use admin-orders), or write one: ${COMMAND} new notes`);
  const todo = left.filter(Boolean);
  say(todo.length > 0 ? `\nLeft to do:\n${todo.map((line) => `- ${line}`).join('\n')}` : '\nAll in place.');
}

/* ── list, add, remove, check ───────────────────────────────────────────────────────────────────────────────────── */

function list() {
  const text = existsSync(LIST) ? read(LIST) : '';
  const there = installed();
  const gone = namedInList(text).filter((id) => !there.includes(id));
  if (there.length + gone.length === 0) return say('No module is installed yet. Get one with: npx @trinity369/use admin-orders');
  const wide = Math.max(...[...there, ...gone].map((id) => id.length)) + 2;
  for (const id of there) say(`${id.padEnd(wide)}${isListed(text, id) ? 'in the list' : `installed, not in the list (${COMMAND} add ${id})`}`);
  for (const id of gone) say(`${id.padEnd(wide)}in the list, but its folder is gone`);
}

function add(args) {
  const id = needId(args[0], 'add <id>');
  const lines = linesFor(id);
  const text = readList();
  if (isListed(text, id)) return say(`${id} is already in ${shown(LIST)}. Nothing to do.`);
  writeList(withModule(text, id, lines));
  say(`Added ${id} to ${shown(LIST)}.`);
  if (lines.note) say(lines.note);
}

function remove(args) {
  const id = needId(args[0], 'remove <id>');
  const text = readList();
  const imports = importsOf(text, id);
  if (imports.length === 0) {
    if (!installed().includes(id)) throw new Stop(`There is no module "${id}". In the list are: ${namedInList(text).join(', ') || 'none'}.`);
    return say(`${id} is not in ${shown(LIST)}. Nothing to do.`);
  }

  const code = blanked(text);
  const name = localName(text, id);
  const calls = name === null ? [] : callsOf(code, name);
  const odd = calls.find((at) => !entryAt(code, at));
  if (odd !== undefined) throw new Stop(`${id} stands in ${shown(LIST)} in another way than as a plain line of the list, so nothing was changed. Take it out by hand:\n  ${place(text, odd)}`);
  const cuts = [...imports, ...calls.map((at) => cutOf(code, entryAt(code, at)))].sort((one, two) => one.start - two.start);
  // What came from the module's folder must not be used anywhere else, or that place would lose it.
  const left = imports.flatMap((one) => one.names).flatMap(({ local }) => usesOf(code, local)).find((at) => !cuts.some(({ start, end }) => at >= start && at < end));
  if (left !== undefined) throw new Stop(`${shown(LIST)} uses something of ${id} in another place too, which would lose it, so nothing was changed. Change that first:\n  ${place(text, left)}`);

  const next = without(text, cuts);
  writeList(next);
  say(`Took ${id} out of ${shown(LIST)}. Its folder ${shown(join(MODULES, id))} stays.`);
  const grants = [...new Set([...uncommented(next).matchAll(new RegExp(`['"](${id}\\.[\\w.-]+)['"]`, 'g'))].map((hit) => hit[1]))];
  if (grants.length > 0) say(`A role there still names ${grants.join(', ')}. That grants nothing now and may stay, if the module is to come back.`);
}

function check() {
  const text = readList();
  const there = installed();
  const problems = [];
  for (const id of there) {
    if (!existsSync(join(MODULES, id, 'module.ts'))) problems.push(`${shown(join(MODULES, id))} has no module.ts.`);
    else if (!isListed(text, id)) problems.push(`${id} is installed, but not in ${shown(LIST)}. Run: ${COMMAND} add ${id}`);
  }
  for (const id of namedInList(text)) if (!there.includes(id)) problems.push(`${id} is in ${shown(LIST)}, but there is no folder ${shown(join(MODULES, id))}. Run: ${COMMAND} remove ${id}`);
  const plain = (path) => read(path).replace(/\r\n/g, '\n');
  const vocabulary = join(KIT, 'admin-types.ts');
  const version = (path) => read(path).match(/ADMIN_VOCAB_VERSION = (\d+)/)?.[1] ?? 'unknown';
  for (const id of there) {
    const copy = join(MODULES, id, 'admin-types.ts');
    if (existsSync(copy) && plain(copy) !== plain(vocabulary)) {
      problems.push(`${shown(copy)} is not the same as ${shown(vocabulary)} (version ${version(copy)} and ${version(vocabulary)}). Update the older one: npx @trinity369/use admin-kit admin-${id}`);
    }
  }
  if (problems.length > 0) throw new Stop(problems.map((line) => `- ${line}`).join('\n'));
  say(`Everything fits: ${there.length} ${there.length === 1 ? 'module' : 'modules'} in the list.`);
}

/* ── new ────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const OPTIONS = ['title', 'one', 'many', 'icon', 'group'];

function optionsOf(args) {
  const options = {};
  for (let i = 0; i < args.length; i += 1) {
    const [, name, inline] = args[i].match(/^--([a-z]+)(?:=(.*))?$/s) ?? [];
    if (!OPTIONS.includes(name)) throw new Stop(`I do not know ${args[i]}. Possible are: ${OPTIONS.map((one) => `--${one}`).join(', ')}.`);
    const value = inline ?? args[(i += 1)];
    if (!value?.trim() || (inline === undefined && value.startsWith('--'))) throw new Stop(`--${name} needs a value, such as --${name} "…".`);
    options[name] = value.trim().replace(/\s+/g, ' ');
  }
  return options;
}

/** A word typed on the command line, as a string or inside a template literal of the code that is written. */
const quoted = (text) => `'${text.replace(/[\\']/g, '\\$&')}'`;
const inTicks = (text) => text.replace(/[\\`]|\$(?=\{)/g, '\\$&');

function moduleText({ id, name, title, one, many, icon, group }) {
  return `import { defineModule, type AdminModule, type Source } from '../../kit/admin-types';

export type ${capital(name)}Options = {
  /** Where the rows live. sample.ts keeps some in memory; put your own list, get, create, update and remove here. */
  source: Source;
};

export function ${name}({ source }: ${capital(name)}Options): AdminModule {
  return defineModule({
    id: '${id}',
    title: ${quoted(title)},
    icon: '${icon}',
${group ? `    group: ${quoted(group)},\n` : ''}    text: ${quoted(`All ${many} in one place.`)},
    access: {
      read: '${id}.read',
      permissions: [
        { id: '${id}.read', label: ${quoted(`See ${many}`)} },
        { id: '${id}.write', label: ${quoted(`Create and edit ${many}`)} },
        { id: '${id}.remove', label: ${quoted(`Delete ${many}`)} },
      ],
    },
    resource: {
      one: ${quoted(one)},
      many: ${quoted(many)},
      titleKey: 'name',
      searchKeys: ['name', 'note'],
      source,
      fields: [
        { key: 'name', label: 'Name', kind: 'text', sortable: true, edit: { required: true, maxLength: 120 } },
        {
          key: 'status', label: 'Status', kind: 'status', filterable: true, edit: { required: true },
          options: [{ value: 'open', label: 'Open', tone: 'info' }, { value: 'done', label: 'Done', tone: 'good' }],
        },
        { key: 'due', label: 'Due', kind: 'date', sortable: true, edit: {} },
        { key: 'note', label: 'Note', kind: 'longtext', edit: { maxLength: 1000 } },
      ],
    },
    pages: [
      {
        view: 'list', path: '', title: ${quoted(title)}, columns: ['name', 'status', 'due'], sort: { key: 'due', dir: 'asc' },
        tabs: [
          { id: 'all', label: 'All' },
          { id: 'open', label: 'Open', where: { status: ['open'] } },
          { id: 'done', label: 'Done', where: { status: ['done'] } },
        ],
        empty: { title: ${quoted(`No ${many} yet`)}, text: ${quoted(`Create the first ${one} and it appears here.`)} },
      },
      { view: 'record', path: '/:id', title: ${quoted(capital(one))}, statusKey: 'status', sections: [{ title: 'Details', fields: ['due', 'note'] }] },
    ],
    actions: [
      {
        id: 'create', label: ${quoted(`New ${one}`)}, icon: 'plus', tone: 'primary', on: 'module', access: '${id}.write', input: ['name', 'status', 'due', 'note'],
        // Where the source cannot do this, the action is not offered; so run() may count on it.
        needs: ['create'],
        async run({ input }) {
          const row = await source.create!(input);
          return { ok: true, summary: \`Created the ${inTicks(one)} "\${String(input.name)}"\`, href: \`/\${encodeURIComponent(row.id)}\` };
        },
      },
      {
        id: 'edit', label: ${quoted(`Edit ${one}`)}, icon: 'edit', on: 'row', access: '${id}.write', input: ['name', 'status', 'due', 'note'], prefill: true, needs: ['update'],
        // input holds only what was changed. row goes along, so a change somebody else made meanwhile is not lost.
        async run({ rows, input }) {
          const row = rows[0]!;
          await source.update!(row.id, input, row);
          return { ok: true, summary: \`Changed the ${inTicks(one)} "\${String(input.name ?? row.name)}"\` };
        },
      },
      {
        id: 'remove', label: ${quoted(`Delete ${one}`)}, icon: 'trash', tone: 'danger', on: 'row', access: '${id}.remove', needs: ['remove'],
        confirm: { title: ${quoted(`Delete this ${one}?`)}, text: 'It cannot be brought back.' },
        async run({ rows }) {
          const row = rows[0]!;
          await source.remove!(row.id);
          return { ok: true, summary: \`Deleted the ${inTicks(one)} "\${String(row.name)}"\`, href: '' };
        },
      },
    ],
    widgets: [
      {
        id: 'open', title: ${quoted(`Open ${many}`)}, size: 's', href: '?tab=open',
        load: async () => ({ kind: 'stat', value: (await source.list({ where: { status: ['open'] }, page: 1, size: 1 })).total, format: 'number' }),
      },
    ],
  });
}
`;
}

function sampleText({ id, name, one }) {
  // Dates around today, so the new module does not look old on its first day.
  const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const rows = [['First', 'done', -9], ['Second', 'done', -4], ['Third', 'open', 1], ['Fourth', 'open', 3], ['Fifth', 'open', 8], ['Sixth', 'open', 15]];
  return `import type { Row, Source } from '../../kit/admin-types';
import { sampleSource } from '../../kit/sample-source';

const ROWS: readonly Row[] = [
${rows.map(([nth, status, offset], i) => `  { id: '${id}-${i + 1}', name: ${quoted(`${nth} ${one}`)}, status: '${status}', due: '${day(offset)}', note: '' },`).join('\n')}
];

/** A few rows in memory, to see the module at work. A restart brings them back as they are here. */
export function sample${capital(name)}(): Source {
  return sampleSource(ROWS, { searchKeys: ['name', 'note'], idPrefix: '${id}-' });
}
`;
}

function isWordOfTheLanguage(name) {
  if (name === 'await') return true; // only inside a module, which the next line is not
  try {
    new Function(`'use strict'; var ${name};`);
    return false;
  } catch {
    return true;
  }
}

function create(args) {
  const id = needId(args[0], 'new <id> --title "Invoices"');
  const name = camel(id);
  if (['overview', 'admin', 'conduct'].includes(id)) throw new Stop(`The kit itself uses the name "${id}". Choose another.`);
  if (isWordOfTheLanguage(name)) throw new Stop(`"${name}" is a word of the programming language, so no function can have that name. Choose another, such as "${id}-list".`);
  const given = optionsOf(args.slice(1));
  const icons = [...(read(join(KIT, 'admin-types.ts')).match(/export type IconName =([^;]*);/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((hit) => hit[1]);
  const { icon = 'file' } = given;
  if (!icons.includes(icon)) throw new Stop(`The kit has no icon "${icon}". It has: ${icons.join(', ')}.`);

  const title = given.title ?? capital(id.replace(/-/g, ' '));
  const many = given.many ?? title.charAt(0).toLowerCase() + title.slice(1);
  const one = given.one ?? many.replace(/ies$/, 'y').replace(/s$/, '');
  const words = { id, name, title, one, many, icon, group: given.group };

  const dir = join(MODULES, id);
  if (existsSync(dir)) throw new Stop(`${shown(dir)} is there already. Nothing was written.`);
  const text = readList();
  if (namedInList(text).includes(id)) throw new Stop(`${shown(LIST)} names ${id} already. Run: ${COMMAND} remove ${id}`);
  const sample = `sample${capital(name)}`;
  for (const one of [name, sample]) {
    const [at] = usesOf(blanked(text), one);
    if (at !== undefined) throw new Stop(`The name "${one}" is in use in ${shown(LIST)}. Choose another id, such as "${id}-list":\n  ${place(text, at)}`);
  }
  // All is worked out before the first file is written, so a list that cannot be changed leaves nothing half done.
  const listed = withModule(text, id, { names: [{ name, file: 'module' }, { name: sample, file: 'sample' }], entry: `${name}({ source: ${sample}() }),` });
  const files = [[join(dir, 'module.ts'), moduleText(words)], [join(dir, 'sample.ts'), sampleText(words)]];
  for (const [path, code] of files) if (brokenAt(code)) throw new Stop(`These words cannot be written into ${shown(path)}: ${brokenAt(code).why}. Nothing was written; try plainer ones.`);
  writeList(listed);
  mkdirSync(dir, { recursive: true });
  for (const [path, code] of files) writeFileSync(path, code);
  say(`  written  ${shown(join(dir, 'module.ts'))}\n  written  ${shown(join(dir, 'sample.ts'))}\n  changed  ${shown(LIST)}`);
  say(`\nOpen /admin/${id}. Then make it yours: its fields, pages and actions are in module.ts, its data in sample.ts.`);
}

/* ── The command ────────────────────────────────────────────────────────────────────────────────────────────────── */

const COMMANDS = { init, list, add, remove, new: create, check };
const USAGE = `Usage: ${COMMAND} <command>

  init                  write the files a project needs, where they are missing
  list                  the modules in the folder, and which are in the list
  add <id>              put an installed module into the list
  remove <id>           take it out; its folder stays
  new <id> [options]    write a small complete module and add it
                        --title "Invoices" --one invoice --many invoices --icon receipt --group Sales
  check                 say what does not fit together`;

const [command, ...args] = process.argv.slice(2);
try {
  if (!command || ['help', '--help', '-h'].includes(command)) say(USAGE);
  else if (!Object.hasOwn(COMMANDS, command)) throw new Stop(`I do not know "${command}".\n\n${USAGE}`);
  else COMMANDS[command](args);
} catch (error) {
  if (!(error instanceof Stop)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
