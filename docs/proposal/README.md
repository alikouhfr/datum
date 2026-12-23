# Datum — proposal package

A real-estate product proposal for Tehran: a public client app and an agency dashboard, with measured listings, a 3D model section-cut viewer and a map pin per property.

## Files

| Path | What it is |
|---|---|
| `00-proposal.md` | The written proposal: brand, features, stack, data model, Java seam, 3D pipeline, map, design system, components, folder structure, roadmap, risks, questions Q1–Q10 |
| `01-schema.prisma` | Prisma 7 draft schema (validated with `prisma validate` on 7.10.1) |
| `02-phases.md` | Implementation phases 0–9: outcome, build list, exit gate and estimate for each |
| `QA.md` | What was verified before handover: layout probe, 49 interaction checks, contrast, limits |
| `prototype/index.html` | Screen board; opens the eight prototype pages |
| `prototype/screens/*.html` | Client app (home, search, property), dashboard (overview, inventory, listing editor), design system |
| `prototype/assets/*` | Token CSS, fonts (inlined woff2), Tabler icon paths, seed data, three.js stage, MapLibre wrapper |
| `exports/1440/*.png`, `exports/390/*.png` | PNG captures at the two breakpoints (fold at 2×, full page at 1×) |

## Open the prototype

```bash
cd proposal/prototype
python3 -m http.server 4173
# http://localhost:4173/
```

Serve over HTTP: the pages use ES modules, an import map (three 0.188) and MapLibre 5.24.2 from unpkg, and the basemap comes from CARTO Positron, so the first load needs a network connection.

Useful deep links:

- `screens/client-property.html?preset=plan&cut=3` — plan preset with the section cut at level 3
- `screens/client-explore.html?deal=Rent` — results filtered to rentals
- `screens/dash-inventory.html?status=Model%20queue` — inventory filtered to the model queue
- `screens/client-explore.html?district=Gisha&model=1` — district and model filters

## Decisions from 23 Dec 2026

Recorded in `00-proposal.md` section 14, and folded into the sections above and into `01-schema.prisma`:

- multi-country with Iran first: a country row drives currency, locale, direction, enabled deal types and map provider; routes live under `/{country}` and `/` resolves and redirects
- deal types: sale, rent (رهن کامل supported), pre-sale, exchange (معاوضه)
- agent-entered metro and walk minutes; keyless CARTO style with manual pin drops behind a geocoding provider port
- agency-uploaded GLBs with an optional studio credit; exact pin with an approximate option for tenanted rentals
- anonymous browsing; phone OTP account for saved listings, saved searches and inquiry history
- Vercel for both apps for now; third-party libraries and fonts self-hosted
- a multi-agency marketplace from day one: agency status, platform admin, agency attribution

Q10 (brand) was left blank; Datum stays the working name and Benchmark the fallback. The prototype screens predate these answers: no market picker, agency attribution or exchange listing yet. The design-system sheet carries specimens for them.

## What is live, what is seeded

Live: search and filters, map/list sync, sort, orbiting, camera presets, section cut 1–6, renders captured from the model, mobile menu, editor toggles, design-system controls.

Seeded: twelve listings, prices, views, inquiry count, queue progress, dates (fixed to 23 Dec 2025). Dashboard figures are computed from the seed set inside the page.

Stood in: the building is procedural three.js massing, not a GLB. The viewer API (`setCut`, `setPreset`, `captures`) is the API the real GLB loader will expose.
