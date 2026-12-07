import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const GP = join(root, 'GarudaPurana');
const KNOWN_TAGS = new Set(['paisa', 'khana', 'dost', 'kaam', 'bakwaas', 'gambhir']);

let errors = 0;
const fail = (msg) => {
  console.error(`validate:data FAIL — ${msg}`);
  errors += 1;
};
const ok = (msg) => console.log(`validate:data ok — ${msg}`);

/** verse coverage per chapter: expand "61-64." / "5-12." / "26." markers. */
function chapterCoverage(ch) {
  const file = join(GP, `${ch}.md`);
  if (!existsSync(file)) return null;
  const text = readFileSync(file, 'utf8');
  const covered = new Set();
  const re = /(?:^|\s)(\d{1,3})(?:-(\d{1,3}))?[.:]/gm;
  let m;
  while ((m = re.exec(text))) {
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let i = Math.min(a, b); i <= Math.max(a, b); i += 1) covered.add(i);
  }
  return covered;
}

const coverageCache = new Map();
function checkVerse(ref, where) {
  const m = /^ch(\d{2}):(\d{1,3})(?:-\d{1,3})?$/.exec(ref);
  if (!m) {
    fail(`${where}: bad verse ref "${ref}" (want chNN:V or chNN:A-B)`);
    return;
  }
  const ch = `ch${m[1]}`;
  const v = Number(m[2]);
  if (!coverageCache.has(ch)) coverageCache.set(ch, chapterCoverage(ch));
  const cov = coverageCache.get(ch);
  if (cov === null) {
    fail(`${where}: missing source file GarudaPurana/${ch}.md for ref "${ref}"`);
    return;
  }
  if (!cov.has(v)) fail(`${where}: verse "${ref}" not found in GarudaPurana/${ch}.md`);
}

function checkHells(hells, where) {
  const ids = new Set();
  for (const [i, h] of hells.entries()) {
    const w = `${where}[${i}]`;
    for (const f of ['id', 'name_sa', 'punishment_en', 'duration', 'verses', 'mapping_confidence', 'isRiver']) {
      if (!(f in h)) fail(`${w}: missing field "${f}"`);
    }
    if (ids.has(h.id)) fail(`${where}: duplicate hell id "${h.id}"`);
    ids.add(h.id);
    if (!/^[a-z0-9-]+$/.test(h.id || '')) fail(`${w}: bad id "${h.id}"`);
    if (!Array.isArray(h.verses) || h.verses.length === 0) fail(`${w} (${h.id}): verses[] empty`);
    else for (const v of h.verses) checkVerse(v, `${w} (${h.id})`);
    if (!['direct', 'inferred'].includes(h.mapping_confidence)) fail(`${w}: bad mapping_confidence`);
    if (typeof h.isRiver !== 'boolean') fail(`${w}: isRiver must be boolean`);
  }
  return ids;
}

function checkSins(sins, hellIds, where) {
  const ids = new Set();
  for (const [i, s] of sins.entries()) {
    const w = `${where}[${i}]`;
    for (const f of ['id', 'canon', 'playful_en', 'playful_hinglish', 'verses', 'hells', 'tags', 'severity', 'why']) {
      if (!(f in s)) fail(`${w}: missing field "${f}"`);
    }
    if (ids.has(s.id)) fail(`${where}: duplicate sin id "${s.id}"`);
    ids.add(s.id);
    if (!Array.isArray(s.verses) || s.verses.length === 0) fail(`${w} (${s.id}): verses[] empty`);
    else for (const v of s.verses) checkVerse(v, `${w} (${s.id})`);
    if (!Array.isArray(s.hells) || s.hells.length === 0) fail(`${w} (${s.id}): hells[] empty`);
    else for (const h of s.hells) if (!hellIds.has(h)) fail(`${w} (${s.id}): unknown hell "${h}"`);
    if (!Array.isArray(s.tags) || s.tags.length === 0) fail(`${w} (${s.id}): tags[] empty`);
    else for (const t of s.tags) if (!KNOWN_TAGS.has(t)) fail(`${w} (${s.id}): unknown tag "${t}"`);
    if (!['green', 'yellow', 'red'].includes(s.severity)) fail(`${w}: bad severity`);
    if (typeof s.why !== 'string' || s.why.length === 0 || s.why.length > 140)
      fail(`${w} (${s.id}): why must be 1..140 chars (got ${(s.why || '').length})`);
    // Everyday examples replace scholarly why in quiz + ticket UI (user ask).
    // Non-red must carry 1–2 short examples; red scholarly stays as-is (no examples, no jokes).
    if (s.severity === 'red') {
      if (s.examples !== undefined) fail(`${w} (${s.id}): red scholarly must not have examples`);
    } else {
      if (!Array.isArray(s.examples) || s.examples.length < 1 || s.examples.length > 2)
        fail(`${w} (${s.id}): non-red needs examples[1..2] (got ${JSON.stringify(s.examples)?.slice(0, 60)})`);
      else
        for (const ex of s.examples) {
          if (typeof ex !== 'string' || ex.length === 0 || ex.length > 80)
            fail(`${w} (${s.id}): example must be 1..80 chars (got "${String(ex).slice(0, 60)}")`);
        }
    }
    if (typeof s.playful_hinglish !== 'string' || s.playful_hinglish.length > 60)
      fail(`${w} (${s.id}): playful_hinglish must be ≤60ch`);
    if (s.severity === 'red' && (s.playful_en !== '' || s.playful_hinglish !== ''))
      fail(`${w} (${s.id}): red scholarly must have empty playful_*`);
    if (s.severity === 'red' && !s.tags.includes('gambhir'))
      fail(`${w} (${s.id}): red must carry gambhir tag`);
    if (s.severity !== 'red' && s.tags.includes('gambhir'))
      fail(`${w} (${s.id}): gambhir is red-only (B3 audit)`);
  }
  return ids;
}

// --- data/hells.json (required from B1) ---
const hellsPath = join(root, 'data/hells.json');
if (!existsSync(hellsPath)) {
  fail('data/hells.json missing');
} else {
  const hells = JSON.parse(readFileSync(hellsPath, 'utf8'));
  if (!Array.isArray(hells) || hells.length !== 21) fail(`data/hells.json must have 21 entries (got ${hells?.length})`);
  const hellIds = checkHells(hells, 'data/hells.json');
  ok(`data/hells.json — ${hells.length} hells, verses resolve`);

  // --- data/sins.json (lands in B2; validate when present) ---
  const sinsPath = join(root, 'data/sins.json');
  if (existsSync(sinsPath)) {
    const sins = JSON.parse(readFileSync(sinsPath, 'utf8'));
    checkSins(sins, hellIds, 'data/sins.json');
    ok(`data/sins.json — ${sins.length} sins`);
    // ordered_sin_ids export: file order IS canon order.
    const ordered = sins.map((s) => s.id);
    const orderedPath = join(root, 'data/ordered_sin_ids.json');
    const want = `${JSON.stringify(ordered, null, 2)}\n`;
    if (!existsSync(orderedPath)) {
      writeFileSync(orderedPath, want);
      ok('data/ordered_sin_ids.json generated (append-only, never reorder)');
    } else if (readFileSync(orderedPath, 'utf8') !== want) {
      fail('data/ordered_sin_ids.json out of sync — regenerate from sins.json order (append-only!)');
    } else {
      ok('data/ordered_sin_ids.json in sync (append-only)');
    }
    // coverage: every hell has ≥1 sin (enforced once the deck is complete;
    // skipped mid-stack while B2a/B2b land sequentially — deck complete ≈ 60+ sins)
    if (sins.length >= 60) {
      const covered = new Set(sins.flatMap((s) => s.hells));
      for (const id of hellIds) if (!covered.has(id)) fail(`hell "${id}" has zero sins`);
      if ([...hellIds].every((id) => covered.has(id))) ok('every hell has ≥1 sin');
    } else {
      ok(`deck in progress (${sins.length} sins) — full hell coverage checked at ≥60`);
    }
  } else {
    ok('data/sins.json not yet present (lands in B2) — fixtures validated instead');
  }
}

// --- fixtures (unblock C/D) ---
for (const [hp, sp, label] of [
  ['fixtures/hells.sample.json', 'fixtures/sins.sample.json', 'fixtures'],
]) {
  if (!existsSync(join(root, hp)) || !existsSync(join(root, sp))) {
    fail(`${label} missing (need hells.sample.json + sins.sample.json)`);
    continue;
  }
  const hh = JSON.parse(readFileSync(join(root, hp), 'utf8'));
  const ss = JSON.parse(readFileSync(join(root, sp), 'utf8'));
  const ids = checkHells(hh, hp);
  checkSins(ss, ids, sp);
  if (!ss.some((s) => s.severity === 'red')) fail(`${sp}: needs ≥1 red sample`);
  if (!hh.some((h) => h.isRiver)) fail(`${hp}: needs vaitarani (isRiver) sample`);
  ok(`${label} — ${hh.length} hells + ${ss.length} sins, verses resolve`);
}

if (errors > 0) {
  console.error(`validate:data — ${errors} error(s)`);
  process.exit(1);
}
console.log('validate:data OK.');
