# Hell canon notes (B1)

- **21 entries.** ch03:61-64 lists 21 names but `Sampratapana` appears twice
  (#11 and #20). Locked Option 2: merged into a single `sampratapana` entry
  (`verses: ch03:62 + ch03:64`) — see CONTRACTS.md §1.1.
- **Vaitarani = hell #21** (`isRiver:true`). The river on the Way of Yama
  (ch02:15-17, ch04:4,13-14) is called "the foremost among hells" (ch04:26),
  so it is canon here as a hell with the river torment: "a flow of pus and
  blood … overspread with flames and smoke" (ch02:15-20).
- **Durations are scriptural-vague only** (locked): "until the end of the age"
  (ch03:65) or "until the coming of the deluge" (ch04:59), else "unknown".
  Nothing invented, nothing comic.
- **Punishments** come from ch03:34-58 (silk-cotton tree, saws, sugarcane press,
  boiling oil, elephants, worms, crows, pincers). The source gives general
  torments, not a 1:1 hell→torment table — `mapping_confidence: inferred`
  marks editorial assignment; `direct` marks name + torment both in the verse.

## Dropped (B2a, see COPY.md §4)

ch04 file-lines 45-49 (within vv18-24) are omitted from `sins.json`: the
liquor-selling Brahmin + low-caste consort entry, the put-aside-duties /
flesh-and-liquor entry, and the Shudra-studies-Vedas / wears-thread entry.
Historical varna norms — not endorsed; full text stays in `GarudaPurana/ch04.md`.
Kept from the same passage: coveting/abducting others' wives + slandering
virtuous women (`covet-king-wife`, `abduct-wife`, `slander-virtuous`, v24).

## Deck completion (B2b — 90 sins total with B2a)

- ch04 v37-38 kept as one careful entry (`unfaithful-bed`, act-focused, Yellow gate).
- ch05 rebirth-only verses (v35-36, v38-40, v41-43 destinations for already-covered
  acts) carry no new selectable sin; the acts are covered, destinations live in
  `scholar_note`.
- Folded without losing verse coverage: ch05:8 meal-row → `feast-without-sharing`;
  ch05:12-14 petty thefts → single `steal-food-line`; ch05:31 unnatural-vice
  verse → `lust-unrestrained`; ch05:19-20/32 rite-botching verses → `skip-prayers`;
  ch05:44 neglect verse → `turn-away-guest`; ch04:40 coercion → merged into
  `exploit-vulnerable` (one warning-gated entry instead of two joke surfaces).
- Dropped: ch05:23 "speaks ill of caste and order" (caste-meta) and ch05:31
  Shudra-consort clause (caste-framed) — same principle as ch04 file-lines 45-49;
  full text stays in `GarudaPurana/ch05.md`.
- `exploit-minor` (ch05:29, adult with immature girl) is **red scholarly** (same
  layout, plain examples, no jokes) — extending the ch04:5 grave principle to
  child sexual abuse per the victim-rule in COPY.md.
- Every hell has ≥1 sin (`npm run validate:data` enforces at deck ≥60 sins).
