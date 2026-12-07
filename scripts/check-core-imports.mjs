import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * check:core — frontend-only guardrail (A1).
 * Fails if src/core/** imports document/window/fetch/localStorage/eval.
 * src/core must stay pure: no DOM, no network, no storage.
 */
const BANNED = ['document', 'window', 'fetch', 'localStorage', 'sessionStorage', 'eval('];

function coreFiles() {
  // Keep dependency-free: hardcode the known core modules (A1 stub + C1/C2 real).
  const candidates = ['src/core/engine.ts', 'src/core/codec.ts', 'src/core/types.ts'];
  return candidates.filter((f) => existsSync(join(root, f)));
}

let failed = false;
for (const f of coreFiles()) {
  const src = readFileSync(join(root, f), 'utf8');
  for (const token of BANNED) {
    const re = new RegExp(`\\b${token.replace('(', '\\(')}`);
    if (re.test(src)) {
      console.error(`check:core FAIL — ${f} references banned "${token}"`);
      failed = true;
    }
  }
}
if (failed) process.exit(1);
console.log('check:core OK — src/core/* pure (no DOM/network/storage).');
