import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * validate:data — B1 ships the real validator; A1 stub passes when data/ absent.
 * Real rules (B1+): verse refs resolvable, sin hells[] exist, no dupe ids,
 * ordered_sin_ids exported, red playful empty.
 */
const hellsPath = join(root, 'data/hells.json');
const sinsPath = join(root, 'data/sins.json');
if (!existsSync(hellsPath)) {
  console.log('validate:data OK (stub) — data/hells.json not yet present (lands in B1).');
  process.exit(0);
}
// Minimal pass-through until B1 replaces with full validation.
JSON.parse(readFileSync(hellsPath, 'utf8'));
if (existsSync(sinsPath)) JSON.parse(readFileSync(sinsPath, 'utf8'));
console.log('validate:data OK (stub).');
