import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * check:boundaries — redesign-kit guardrail (E1).
 * The site can be reskinned without touching engine/QR. Enforced:
 *  1. src/core/** must not import src/ui, src/qr, or DOM/storage/network globals.
 *  2. src/qr/** must not import src/core business logic (takes URL string only).
 *  3. src/ui/** must not shadow core APIs (no local buildTicket/encodeTicket/…).
 *     UI calls core; it never re-implements ranking/PNR/CRC.
 */

function walk(dir) {
  const out = [];
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const e of entries) {
    const full = join(dir, e);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx|js|mjs)$/.test(e) && !/\.test\./.test(e)) out.push(full);
  }
  return out;
}

const coreFiles = walk(join(root, 'src', 'core'));
const qrFiles = walk(join(root, 'src', 'qr'));
const uiFiles = walk(join(root, 'src', 'ui'));
const rel = (f) => f.split(sep).slice(-3).join('/');

let failed = false;
const fail = (msg) => {
  console.error(`check:boundaries FAIL — ${msg}`);
  failed = true;
};

// 1. core purity (imports + globals)
const BANNED_TOKENS = ['document', 'window', 'fetch', 'localStorage', 'sessionStorage', 'XMLHttpRequest', 'eval('];
for (const f of coreFiles) {
  const src = readFileSync(f, 'utf8');
  if (/\.\.\/(ui|qr)\//.test(src)) fail(`${rel(f)} imports from ui/qr`);
  for (const t of BANNED_TOKENS) {
    if (new RegExp(`\\b${t.replace('(', '\\(')}`).test(src)) fail(`${rel(f)} references banned "${t}"`);
  }
}

// 2. qr takes URL string only
for (const f of qrFiles) {
  const src = readFileSync(f, 'utf8');
  if (/\.\.\/core\/(engine|codec|types)/.test(src)) fail(`${rel(f)} imports core business logic`);
}

// 3. ui calls core, never shadows it
const SHADOWS = ['buildTicket', 'getHellsForSins', 'getSinsForHell', 'encodeTicket', 'decodeTicket', 'fnv1a', 'crc16ccitt'];
for (const f of uiFiles) {
  const src = readFileSync(f, 'utf8');
  for (const name of SHADOWS) {
    if (new RegExp(`function\\s+${name}|const\\s+${name}\\s*=`).test(src)) {
      fail(`${rel(f)} re-implements core API "${name}" — import from ../core instead`);
    }
  }
}

if (failed) process.exit(1);
console.log(
  `check:boundaries OK — core(${coreFiles.length}) qr(${qrFiles.length}) ui(${uiFiles.length}) files respect layers.`,
);
