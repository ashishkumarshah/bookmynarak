# Launch checklist (E2)

## Automated (verified in this PR)

- [x] `npm run build` green; `dist/` contains `index.html`, `404.html`, `og.png`, hashed assets.
- [x] Prod-build smoke (`vite preview`): `/` → 200, `/og.png` → 200, `/404.html` → 200.
- [x] Initial JS 3.3KB (<100KB budget).
- [x] Max-selection ticket: 90 sins → 23ch payload → 72ch URL → decodes to 21 hells, PNR `YAMA-V1-87JM`.
- [x] Invalid `?d=xxx` → `{error:'invalid'}` (friendly error UI, D2-tested).
- [x] Zero-sins `?d=` → `{sinIds:[]}` → Swarga Waiting List (D2-tested).
- [x] `?demo=1` renders without storage (D2-tested).
- [x] Analytics-free: bundle grep for GA/Segment/Mixpanel/Amplitude/FB/Hotjar/FullStory = zero hits; only external string is the SVG XML namespace (not a network call). CSP `default-src 'self'` blocks the rest.
- [x] `npm test` 40 passed; `check:core`, `check:boundaries`, `validate:data` green.

## Manual (repo owner, post-merge)

- [ ] **Enable Pages**: Settings → Pages → Source: GitHub Actions (workflow `.github/workflows/pages.yml` deploys on push to `main`). Then smoke:
  - [ ] fresh `/` loads <60s on 360px mobile
  - [ ] `?demo=1` cold load works
  - [ ] max-selection ticket link (90 sins) opens 21-hell ticket
  - [ ] invalid `?d=xxx` shows error + CTA
  - [ ] zero-sins ticket shows Swarga Waiting List
- [ ] **QR scan video**: iOS camera + Android lens + WhatsApp in-app scan of a real ticket → attach to this PR / release.
- [ ] **Lighthouse mobile >85** (no Chrome in CI env — run locally: `npx lighthouse <prod-url> --view`).
- [ ] Paste prod URLs + Lighthouse score as a PR comment to close E2.

## V2 (explicitly out of MVP)

Milestone **V2**: WhatsApp prefill, PNG export, PWA + offline, Hindi toggle, rebirth easter egg (`scholar_note` → UI), illustrations, Plausible stats (privacy-friendly), user-submitted sins via PR.
