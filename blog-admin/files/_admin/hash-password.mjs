#!/usr/bin/env node
// Prints the hash of an editor's password for BLOG_ADMIN_USERS: `scrypt:131072:8:1:<salt>:<key>` (the hashes
// password.ts makes and checks). The password is read from stdin, never from an argument, which would stay in the
// shell's history and show in the process list.
//
//   node app/admin/blog/_admin/hash-password.mjs                         asks, without showing what you type
//   printf '%s' "$PASSWORD" | node app/admin/blog/_admin/hash-password.mjs   from a pipe (one trailing line break dropped)
//
// Then set BLOG_ADMIN_USERS=<email>:<the printed hash> on the server (several editors: pairs separated by commas).
import { randomBytes, scryptSync } from 'node:crypto';

const COST = { N: 131072, r: 8, p: 1 };
const MAX_LENGTH = 1024;

function refuse(message) {
  process.stderr.write(`hash-password: ${message}\n`);
  process.exit(2);
}

if (process.argv.length > 2) {
  refuse('the password is read from stdin, never from an argument (it would stay in the shell history)');
}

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
process.stdout.write(`scrypt:${COST.N}:${COST.r}:${COST.p}:${salt.toString('base64')}:${key.toString('base64')}\n`);
