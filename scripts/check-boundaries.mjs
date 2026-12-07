import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * check:boundaries — redesign-kit guardrail (E1). Stubbed in A1 so CI exists early;
 * full rule set enforced once src/ui/* exists.
 * - src/core/** must not import from src/ui, src/qr, or DOM libs
 * - src/qr/** must not import src/core business logic (takes URL string only)
 */
function readIf(p) {
  const full = join(root, p);
  return existsSync(full) ? readFileSync(full, 'utf8') : '';
}

let failed = false;
const coreSrc = readIf('src/core/engine.ts') + readIf('src/core/codec.ts') + readIf('src/core/types.ts');
if (/from\s+['"]\.\.\/(ui|qr)\//.test(coreSrc) || /from\s+['"]\.\.\/qr\//.test(coreSrc)) {
  console.error('check:boundaries FAIL — src/core imports from ui/qr');
  failed = true;
}
const qrSrc = readIf('src/qr/render.ts');
if (/from\s+['"]\.\.\/core\/(engine|codec)/.test(qrSrc)) {
  console.error('check:boundaries FAIL — src/qr imports core business logic');
  failed = true;
}
if (failed) process.exit(1);
console.log('check:boundaries OK.');
