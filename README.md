# BookMyNarak 🔥

> We are all going to hell — find yours. Tick your everyday paaps, get your Narak PNR with QR ticket. Satire inspired by the Garuda Purana.

## No-backend rule (locked)

This is a **frontend-only** site. There is no server, no database, no API.

- `src/core/` is pure TypeScript: **no** `document` / `window` / `fetch` / `localStorage`. CI (`npm run check:core`) fails on violation.
- UI may import core. Core and QR never import UI. QR takes a final URL string only.
- All state lives in the URL (`?d=` ticket payload) + `localStorage` (quiz progress). A scanned QR opens a working ticket on a fresh phone with empty storage.

## No-tracking rule (locked)

No Google Analytics, no Segment, no fingerprinting, no CDN calls at runtime (QR lib vendored via npm). Verified by CSP (`default-src 'self'`) + manual bundle inspection at launch (E2).

## Dev

```bash
npm install
npm run dev        # local dev
npm test           # vitest
npm run validate:data
npm run check:core
npm run check:boundaries
npm run build      # tsc + vite build → dist/
```

## Deploy

GitHub Pages via `.github/workflows/pages.yml` (build → upload artifact → deploy).
Works on `https://<user>.github.io/bookmynarak/` and custom domains (`base: './'` + `404.html` passthrough preserving `search+hash`).

## Source

Sin/hell content derives from `GarudaPurana/` (1911 Wood/Subrahmanyam translation, sacred-texts.com scan) — verbatim Markdown conversion, no text changes. See `CONTRACTS.md` (A2) for data schemas, `COPY.md` (B4) for tone/safety rules.

## Project map

- `src/core/` — pure sin→hell engine + ticket codec (no DOM)
- `src/qr/` — QR render wrapper (swappable, offline, lazy-loaded)
- `src/ui/` — landing, questionnaire, ticket views + `tokens.css` reskin kit
- `data/` — `hells.json` (21 incl Vaitarani), `sins.json` (70-90, full deck)
- `fixtures/` — 10-sin + 3-hell samples so C/D build without full copy
- `GarudaPurana/` — scripture source (untouched)

### ADR: QR library (`qrcode-generator`)

Tiny, no deps, EC-level control, ships TS types, vendored via npm (offline,
no CDN). Rejected: `qrcodejs` forks (no EC control, bad HiDPI). Swapping libs
= edit `src/qr/render.ts` only — it takes a final URL string and knows nothing
about sins/hells. Always lazy-`import()` it (ticket route only) to hold initial
JS <100KB.
