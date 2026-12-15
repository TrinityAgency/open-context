#!/usr/bin/env node
// Prints a line for ADMIN_USERS. The password is read from stdin, never from an argument, which would stay in the shell's
// history and show in the process list.
//
//   pnpm hash-password you@example.com owner          asks for the password without showing it; prints email:role:hash
//   pnpm hash-password                                prints the hash alone
//   printf '%s' "$PASSWORD" | pnpm hash-password you@example.com owner      from a pipe (one trailing line break dropped)
//
// Put the line in .env.local as ADMIN_USERS=<line>. Several people: lines separated by commas. The hash is the one
// password.ts beside it checks: scrypt:131072:8:1:<salt>:<key>.
import { randomBytes, scryptSync } from 'node:crypto';

const COST = { N: 131072, r: 8, p: 1 };
const MAX_LENGTH = 1024;

function refuse(message) {
  process.stderr.write(`hash-password: ${message}\n`);
  process.exit(2);
}

const [email, role, ...extra] = process.argv.slice(2);
if (extra.length > 0 || (email !== undefined && role === undefined)) refuse('give the email and the role, or neither: pnpm hash-password you@example.com owner');
if (email !== undefined && !/^[^\s@,:]+@[^\s@,:]+$/.test(email)) refuse('the first argument is not an email');
if (role !== undefined && !/^[a-z][a-z0-9-]*$/.test(role)) refuse('the role is the id of a role in src/components/admin/modules.ts: small letters, digits and dashes');

async function readPiped() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

// A terminal: raw mode, so nothing typed is echoed; Enter ends, Backspace deletes, Ctrl-C leaves.
function readHidden() {
  return new Promise((resolve) => {
    const { stdin, stderr } = process;
    let typed = '';
    const done = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stderr.write('\n');
      resolve(typed);
    };
    stderr.write('Password: ');
    stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    stdin.resume();
    stdin.on('data', (text) => {
      for (const ch of text) {
        if (ch === '\r' || ch === '\n' || ch === '\u0004') return done();
        if (ch === '\u0003') {
          stdin.setRawMode(false);
          stderr.write('\n');
          process.exit(130);
        }
        if (ch === '\u007f' || ch === '\b') typed = [...typed].slice(0, -1).join('');
        else typed += ch;
      }
    });
  });
}

const raw = process.stdin.isTTY ? await readHidden() : await readPiped();
const password = raw.replace(/\r?\n$/, '').normalize('NFC');
if (!password) refuse('the password is empty');
if (password.length > MAX_LENGTH) refuse(`a password is at most ${MAX_LENGTH} characters`);

const salt = randomBytes(16);
const key = scryptSync(password, salt, 32, { ...COST, maxmem: 256 * COST.N * COST.r });
const hash = `scrypt:${COST.N}:${COST.r}:${COST.p}:${salt.toString('base64')}:${key.toString('base64')}`;
process.stdout.write(`${email === undefined ? '' : `${email.toLowerCase()}:${role}:`}${hash}\n`);
