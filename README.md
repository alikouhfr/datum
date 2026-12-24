# Datum

A real-estate marketplace that starts in Tehran: a public client app, an agency dashboard and a platform admin layer. Two Next.js 16 apps on one Postgres, with a Java-service seam planned behind repository ports.

Status: **Phase 7 — Contact loop, saved, compare, locales** in progress (inquiry inbox, client phone-OTP account with saved listings/searches + compare, SEO/OG/sitemap/robots done; Persian/RTL pass remains). Phase 6 — Dashboard model + admin complete: the editor's **3D model** step uploads a GLB through the pipeline (derived checks, failure reason, signed poster + three stills preview, editable storey labels, default view + fallback rule, revision history, replace, remove); a platform admin signs in to a separate shell where `/agencies` verifies or suspends agencies (the verified mark follows status on the client) and `/markets` edits the country row (currency, locale, direction, deal types, map provider, active, picker order) — disabling a deal type removes its chip and hides those listings from search and counts. Phase 5 dashboard core, Phase 4 stage (`@datum/viewer`, model pipeline, 7 fixtures) and Phase 3 browse (`/ir`, `/ir/search`, `/ir/property/[ref]`, `/ir/agency/[slug]`) stay. Client `:3100/` · dashboard `:3101/` · system sheet `:3100/style`. Seeded accounts sign in with `datum-demo-2025` (`DATUM_SEED_PASSWORD` overrides): agency staff plus the platform admin `platform@datum.example`. The ten-phase plan is in `docs/proposal/02-phases.md`; the phase log is `docs/QA.md`; per-phase specs are in `docs/specs/` and `docs/model-authoring.md` holds the GLB authoring contract.

## Layout

```
apps/client             public marketplace (Next 16, port 3100)
apps/dashboard          agency dashboard (Next 16, port 3101): Auth.js 5 sign-in, overview, inventory, listing editor (Basics → Publish incl. 3D model step), platform admin shell (/agencies, /markets)
packages/config         tsconfig base, ESLint rules, Vitest base
packages/contracts      zod schemas, error codes (Phase 2)
packages/core           ports + services, the Java seam lives here (Phase 2)
packages/db             Prisma 7 schema, migrations, seed (Phase 2)
packages/ui             tokens, fonts, icons, components (Phase 1)
packages/viewer         three.js property stage (Phase 4)
packages/maps           MapLibre wrapper (Phase 3)
scripts                 shot.mjs (screenshots), sync-maplibre-worker.mjs (both apps), sync-viewer-assets.mjs, make-fixture.ts, model-process.ts, measure-viewer-budget.mjs
fixtures                sample GLBs (7 READY models + broken-over-budget.glb) authored by make-fixture.ts
docs/model-authoring.md the GLB contract: node names, limits, pipeline output, Blender checklist
docs/proposal           the proposal, schema draft, phases, prototype, exports
docs/specs              per-phase specs (phase-3-client-browse.md, phase-4-model.md, phase-5-dashboard.md, phase-6-model-admin.md)
docs/QA.md              what was verified, phase by phase
```

## Requirements

- bun 1.3 (workspaces + scripts; the only package manager used here)
- Node 24 (Next and Playwright run on it)
- Postgres 18 on `localhost:5432`, role `admin`, database `datum`
- Google Chrome installed — Playwright drives the system Chrome through `channel: "chrome"`, no browser download

## First run

```bash
createdb -h localhost -p 5432 -U admin datum     # once
cp .env.example .env                              # then set AUTH_SECRET
bun install
bun run db:generate                               # Prisma client into packages/db/src/generated
bun run db:migrate                                # apply prisma/migrations (init)
bun run db:seed                                   # IR + TR markets, 14 listings, 2 agencies, 7 agency users + platform admin (password: datum-demo-2025)
bun run model:fixture                             # author the sample GLBs into fixtures/ (committed; only needed after editing the script)
bun run model:process --all                      # validate → Draco → poster + 3 stills → READY rows for the 7 seeded fixtures
bun run db:ping
bun run dev                                       # client :3100 · dashboard :3101
```

`bun run db:seed` is idempotent: it wipes and reinserts the seed set. The seed clock is 23 Dec 2025, matching the prototype.

## Dashboard sign-in (seed)

All seeded agency accounts use the password `datum-demo-2025`:

- Daneshvar Properties (`/ir` inventory owner): `nima@daneshvar.example` (Agency admin), `mina@daneshvar.example`, `sara@daneshvar.example`, `pouya@daneshvar.example`
- Sarv Estates: `roya@sarvestates.example` (Agency admin), `kaveh@sarvestates.example`, `neda@sarvestates.example`
- Platform admin: `platform@datum.example` (Darya Tehrani) — signs in to `/agencies` and `/markets`

Set `DATUM_SEED_PASSWORD` before `bun run db:seed` to hash a different password.


The prototype is static and separate: `cd docs/proposal/prototype && python3 -m http.server 4173` then open `http://localhost:4173/`.

## Gates

`bun run verify` runs typecheck, lint, unit tests, production builds and the Playwright smoke set through turbo. A phase is done when this is green.

| Command | What it does |
|---|---|
| `bun run build` | production builds of both apps |
| `bun run typecheck` | `tsc --noEmit` in every package and app |
| `bun run lint` | ESLint flat config, repo rules included |
| `bun run test` | Vitest units |
| `bun run e2e` | Playwright smoke set (needs a prior build) |
| `bun run db:validate` | `prisma validate` with the pinned CLI |
| `bun run db:generate` | `prisma generate` (build owns this step from Phase 2) |
| `bun run model:fixture` | author the sample GLBs into `fixtures/` (`scripts/make-fixture.ts`) |
| `bun run model:process` | run the GLB pipeline for one file (`<glb> --ref D-1042`) or `--all` READY fixtures |
| `bun scripts/measure-viewer-budget.mjs` | measure the viewer JS chain in gzipped bytes against the 320 kB budget (needs `next start` on :3100) |

## Environment

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection; loaded from the repo root `.env` by the apps, Prisma and scripts |
| `AUTH_SECRET` | Auth.js signing secret; also keys HMAC-signed `/api/files` and `/api/media` links |
| `DATUM_SEED_PASSWORD` | optional: password hashed into the seeded agency accounts (default `datum-demo-2025`) |
| `NEXT_PUBLIC_CLIENT_URL` | optional: base URL the dashboard links to for live listings in the editor (default `http://localhost:3100`) |
| `DATUM_STORAGE_DIR` | optional root for processed models/poster/stills (default `.storage/`) |
| `AUTH_TRUST_HOST` | `true` in production builds behind a host header |
| `BACKEND_MODE` | `prisma` now, `java` once the HTTP adapter exists |

## Code rules

The full rulebook is `~/.hermes/CONSTITUTION.md` (read before phase work). Lint enforces the syntax rules; the rest is architecture:

- Arrow functions everywhere, components included (`func-style`); `type`, never `interface` (the Auth.js session augmentation file is the one exemption).
- Component files contain the component only — no helper functions, constants, API logic or inline type definitions. New components put props types in a co-located `*.types.ts` (camelCase).
- Feature folders with strict barrels (`src/features/<name>/index.ts`; components in `components/PascalCase.tsx`, logic in `lib/camelCase.ts`, types in `types.ts`); shared code in `src/shared/` with zero feature awareness; route-private code inside the route segment's `_components/` and `_lib/`.
- Explicit return types on exported utility functions, hooks, server actions and service calls; server actions live next to the route that calls them (`_lib/*Action.ts` with `"use server"`).
- Components that accept children use `PropsWithChildren`.
- Spec-first: each phase writes `docs/specs/phase-N-*.md` before code.
- Comments only where a decision is not obvious.
- One token source (`packages/ui/src/styles/tokens.css` from Phase 1); components never carry raw hex values.
