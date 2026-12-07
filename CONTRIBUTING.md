# Contributing to BookMyNarak 🔥

## Reskin in 2 hours (without touching `src/core` or `src/qr`)

The engine (`src/core`: sin→hell ranking, PNR, bitmask codec) and the QR wrapper
(`src/qr`) are frozen behind `CONTRACTS.md`. A redesign touches only:

1. **`src/ui/tokens.css`** — every color, font, radius, spacing, and slot value.
2. **Components in `src/ui/`** — `landing.ts` (Header), `quiz.ts` (Questionnaire),
   `ticket.ts` (Ticket), plus `styles.css` (global).

Recipe:

```bash
npm run dev
# 1. Edit 5+ token values in src/ui/tokens.css (bg, accent, radius, font, maxw).
# 2. Restyle .card rows / buttons in src/styles.css using ONLY the tokens.
# 3. Never add innerHTML for data fields (textContent only — CSP has no unsafe-inline for scripts).
# 4. npm test && npm run check:boundaries && npm run build
```

`npm run check:boundaries` fails the build if `src/core` imports UI/DOM, if
`src/qr` imports core logic, or if `src/ui` re-implements core APIs. A reskin
that only edits `src/ui/**` + `*.css` passes by construction — zero diffs in
`src/core/` or `src/qr/`, all 40+ tests still green (verified for the default
theme in E1: 5 token values changed → build + tests green → reverted).

Slots (`tokens.css`): `Header`, `Questionnaire`, `Ticket`, `QRBox` — override the
`--slot-*` variables to restyle surfaces without touching components.

## Content rules (COPY.md is law)

- Green fun allowed / Yellow ⚠️-gated / Red solemn Explorer-only. Red entries
  must keep `playful_*` empty (validator enforces).
- Joke target = *your petty act*, never victim/disabled/god.
- `why` ≤ 140ch, `playful_hinglish` ≤ 60ch, every entry needs `verses[]`.
- Dropped verses (ch04 file-lines 45-49, ch05 caste-meta) stay dropped — see
  `data/README.md`. Full scripture in `GarudaPurana/`.

## Data rules (CONTRACTS.md is frozen)

- `ordered_sin_ids` is **append-only**: append new sins, never reorder/rename.
  Run `npm run validate:data` after any `data/` edit.
- Breaking the codec/PNR ⇒ `v` bump + migration note (CONTRACTS.md §6).

## No-backend / no-tracking rules

- `src/core` stays pure (CI `check:core` fails on DOM/network/storage imports).
- No analytics, no CDN calls at runtime. QR lib vendored via npm.
