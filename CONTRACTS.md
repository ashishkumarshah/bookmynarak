# CONTRACTS.md — frozen data + engine + QR payload contract (A2)

> **Frozen.** UI (D1/D2) and engine (C1/C2) implement exactly this. Any breaking
> change requires a `v` bump + migration note (see §6). `ordered_sin_ids` is
> append-only — never reorder, never rename shipped ids.

Source of truth: `GarudaPurana/ch03.md` (hell list 61-64, torments 34-58),
`ch04.md` (sin buckets), `ch05.md` (signs/rebirths — deferred, see §1.3).

## 1. Data schemas

### 1.1 Hell (`data/hells.json`, one entry per hell, 21 total incl Vaitarani)

```jsonc
{
  "id": "tamisra",                    // stable kebab, frozen once shipped
  "name_sa": "Tāmisra",               // Sanskrit display name
  "punishment_en": "Beaten on the silk-cotton tree, sawn like firewood", // 1 line, from ch03:34-58
  "duration": "until the end of the age", // scriptural vague ONLY (ch03:65 / ch04:59) or "unknown"
  "verses": ["ch03:61"],              // every entry ≥1 resolvable ref
  "mapping_confidence": "direct",     // "direct" (named in verse) | "inferred" (torment assigned editorially)
  "isRiver": false                    // true ONLY for vaitarani
}
```

Frozen hell ids (B1), in canon order (`canon-order` = this array order):

```
tamisra, lohashanku, maharaurava-shalmali, raurava, kudmala, kalasutraka,
putimrittika, sanghata, lohitoda, savisha, sampratapana, mahanirava, kaka,
ulu, sanjivana, mahapathin, avichi, andhatamisra, kumbhipaka, tapana, vaitarani
```

Note: ch03:61-64 lists `Sampratapana` twice (#11, #20). Locked Option 2: merged
into single `sampratapana` + footnote in `data/hells.json`. Vaitarani is hell #21
(`isRiver:true`, ch04:26 "foremost among hells").

### 1.2 Sin (`data/sins.json`, 70-90 entries when B2a+B2b complete)

```jsonc
{
  "id": "steal-grain",                // stable kebab, frozen once shipped
  "canon": "steals grain",            // plain-English canon (scripture-near)
  "playful_en": "Stole grain?",       // quiz question; "" for red scholarly (inline, no jokes)
  "playful_hinglish": "Anaaj churaya?", // ≤60ch Hinglish; "" for red scholarly
  "verses": ["ch04:11"],              // ≥1 resolvable ref
  "hells": ["tamisra"],               // ≥1, many-to-many, must exist in hells.json
  "tags": ["paisa"],                  // ≥1 light nav tag (§1.4)
  "severity": "green",                // green | yellow | red — display gating ONLY
  "why": "Grain theft → locust rebirth note; hell torment why (≤140ch)",
  "scholar_note": "ch05:12 steals grain → locust (optional, ch05 only; ticket ignores it)"
}
```

Rules:

- `severity: red` ⇒ `playful_en` + `playful_hinglish` MUST be `""` (scholarly,
  quoting the book as-is — no jokes) and `examples[1..2]` MUST be plain, no
  jokes. Validator enforces. Red renders in the same card layout as the rest
  (question line + e.g. examples), never joked.
- `severity: yellow` ⇒ renders with ⚠️ gate. Joke targets *your petty act*,
  never victim/disabled/god (see `COPY.md` B4).
- `scholar_note` (ch05 rebirth animal/disease) is **never ticket output** in MVP
  (V2 easter egg). Engine ignores it.
- `why` ≤ 140 chars, carries verse ref + modern paraphrase, no scripture-dump.

### 1.3 Deferred (explicitly NOT in ticket)

ch05 rebirth signs/animals (`scholar_note`), WhatsApp prefill, PNG export, PWA,
Hindi toggle — all V2. Ticket shows **hells + why only**.

### 1.4 Tags (light nav only, B3 audits)

`paisa` (money), `khana` (food), `dost` (friends/family), `kaam` (work/cheating),
`bakwaas` (gossip/laziness), `gambhir` (grave/scholarly — red only, 1:1 with red).

Tags are data-only grouping (B3 audits). Nothing hidden: all sins listed.

## 2. Core API (`src/core/`, pure — no DOM, A1 `check:core` enforces)

```ts
getHellsForSins(sinIds: string[]): Hell[]   // deduped, sorted count-desc then canon-order, deterministic
getSinsForHell(hellId: string): Sin[]       // sins mapping to hell, canon sin order
buildTicket(sinIds: string[]): Ticket       // { pnr, sins, hells, vaitaraniFlag } | { result: 'moksha' }
encodeTicket(sinIds: string[]): string      // → "v1.<base64url>"
decodeTicket(param: string): DecodedTicket  // { version, sinIds, unknownBits } | { error: 'invalid' }
```

`Ticket.hells` sorted **count-desc then canon-order** (no hidden weighting).
`vaitaraniFlag` = true when `vaitarani` ∈ hells (renders 🌊 badge, still a hell).
Empty input ⇒ `{ result: 'moksha', message: 'Swarga Waiting List' }`.
Unknown ids ⇒ ignored + collected into `unknownBits`, `console.warn`, never throw.

### PNR (deterministic)

```
pnr = 'YAMA-V1-' + base32hex(fnv1a(sortedSinIds.join('|'))).slice(0, 4)
```

Same sins (any order) ⇒ same PNR ⇒ same QR. `fnv1a` 32-bit, base32hex uppercase
without padding, 4 chars.

## 3. Ticket codec (`src/core/codec.ts`)

### 3.1 Format

```
param = "v1." + base64url( ver_byte(0x01) || bitmask_LE || crc16_CCITT(ver_byte || bitmask_LE) )
```

- `bitmask_LE`: `ceil(N/8)` bytes, bit `i` = `ordered_sin_ids[i]` selected
  (bit 0 of byte 0 = first sin). `N` = shipped sin count at encode time.
- `crc16-CCITT` (poly 0x1021, init 0xFFFF), big-endian, covers ver+bitmask.
- `base64url` unpadded. Hells recomputed on load, never encoded.

### 3.2 Decode

1. Reject if `param.length > 4096` pre-decode.
2. Must match `^v(\d+)\.([A-Za-z0-9_-]+)$` else `{ error: 'invalid' }`.
3. Unknown `v` (≠1) ⇒ `{ error: 'invalid-version' }` (UI shows friendly error + CTA).
4. base64url decode → bytes; need ≥ 1 + 1 + 2; split ver/bitmask/crc; CRC mismatch
   ⇒ `{ error: 'invalid-crc' }`.
5. Bits beyond `ordered_sin_ids.length` ⇒ `unknownBits: number[]` (forward-compat:
   future sins appended don't break old links). Bits beyond 4×N guard ⇒ invalid.
6. Returns `{ version: 1, sinIds, unknownBits }` — never throws uncaught.

### 3.3 Size budget (measured, C2 fuzz enforces)

| sins selected | bitmask | total bytes (ver+mask+crc) | `?d=` chars | full URL ≈ | QR EC-M version |
|---|---|---|---|---|---|
| 5 of 90 | 12 B | 15 B | ~23 | ~85 | v2 |
| 30 of 90 | 12 B | 15 B | ~23 | ~85 | v2 |
| 90 of 90 | 12 B | 15 B | ~23 | ~85 | v2–v3 |

Bitmask size depends on **N (deck size)**, not selection count — worst case 90 sins
≈ 23 payload chars, **<900ch guard with 40× headroom**. URLs >2000ch ⇒ link-only
fallback, refuse QR ("too many sins, share link" — should never fire).

## 4. QR wrapper (`src/qr/`, swappable in one file)

```ts
render(el: HTMLElement, text: string, opts?: { ecLevel?: 'L' | 'M' | 'Q' | 'H' }): void
```

- Takes final URL string only. Knows nothing about sins/hells. Codec knows nothing
  about DOM. Default `ecLevel: 'M'`, fallback `'L'` near limit.
- Library: `qrcode-generator` (tiny, no deps, vendored via npm, offline).
  Lazy `dynamic import()` — never in initial bundle (A1 perf guard).
- Swapping libs = edit `src/qr/render.ts` only (+ ADR note in README).

## 5. Routing

`?d=<payload>` primary, `#d=<payload>` fallback, `404.html` JS passthrough
preserving `search+hash` → `BASE_URL` (A1). Ticket renders from URL alone
(fresh-phone scan, empty storage). `?demo=1` fixed demo set (D3).

## 6. Breaking-change policy

- Appending sins/hells: allowed **without** `v` bump (append to `ordered_sin_ids` end only).
- Reorder/rename/remove id, codec byte change, PNR algorithm change ⇒ **`v` bump**
  (`v2.`) + migration note in this file + `decodeTicket` keeps `invalid-version`
  path for old links.
- `severity`/copy/tags changes never break the contract (display only).

## 7. Example payloads

```jsonc
// encodeTicket(["steal-grain", "false-witness"]) with ordered_sin_ids=["steal-grain","false-witness", ...]
// → "v1.AYIBxx" (illustrative; exact bytes per §3.1, byte length = 1 + ceil(N/8) + 2)
```

```jsonc
// buildTicket(["steal-grain"]) →
{
  "pnr": "YAMA-V1-7KQ2",
  "sins": [{ "id": "steal-grain", "...": "…" }],
  "hells": [{ "id": "tamisra", "...": "…" }],
  "vaitaraniFlag": false
}
```

```jsonc
// decodeTicket("v1.AYIBxx") → { "version": 1, "sinIds": ["steal-grain"], "unknownBits": [] }
// decodeTicket("v9.xxx")    → { "error": "invalid-version" }
// decodeTicket("garbage")   → { "error": "invalid" }
```
