# Datum — implementation phases

Ten phases from an empty folder to a live marketplace. Each phase ends with something you can open and use, and with one command that proves it still works. Estimates are focused working days for one developer working with Hermes, five days a week; they are not calendar promises.

## Phase map

| Phase | Outcome you can open | Days | Proposal milestone |
|---|---|---|---|
| 0 · Ground | A monorepo that builds, a database that answers, one gate command | 2 | M0 prep |
| 1 · System | `packages/ui` carries the design language; both app shells render from it; `/style` matches the sheet | 4 | M0 |
| 2 · Market & data | Postgres holds the seed; `/` lands on `/ir`; the market picker switches currency and locale | 5 | M1 |
| 3 · Client browse | Search, filters including exchange, map sync, property page, agency page, inquiry insert | 6 | M1 |
| 4 · Model | A real GLB on the property page with section cut; the CLI turns an upload into a READY model | 7 | M2 |
| 5 · Dashboard core | Sign-in, inventory, listing editor, pricing rules, publish flow, overview | 7 | M3 |
| 6 · Dashboard model & platform admin | Upload to READY through the UI; agency verification; market settings | 5 | M3 |
| 7 · Contact loop & locales | Inquiry inbox, saved, compare, phone OTP, full Persian/RTL pass, OG cards | 6 | M4 |
| 8 · Hardening & deploy | Production on Vercel, budgets, a11y, Tehran-network smoke test | 5 | M6 |
| 9 · Java seam | Same fixtures pass on the Prisma and HTTP adapters; cutover behind a flag | 6–8 | M5 (post-launch) |

Phases 0–8 come to 47 working days, about nine and a half weeks. Phase 9 runs when the Java team is ready and does not block launch; it can start any time after phase 4 because the contracts stop moving there.

**Order.** 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8. Phase 4 goes before phase 5 on purpose: the GLB budgets, the headless stills and the viewer weight are the biggest unknowns, and the dashboard editor is cheaper to build once the model workflow is proven. Phases 4 and 5 have no dependency on each other beyond phase 2.

## How each phase closes

- One phase in flight. No half-finished phase is left on `main`; every phase ends with both apps runnable.
- The gate is one command: `bun run verify` = typecheck, lint, unit tests, build, and the Playwright set for that phase. A phase is done only when it is green.
- UI work adds screenshots at 1440 and 390 under `docs/screens/phase-N/`, taken from the running app.
- Each phase appends a short entry to `docs/QA.md`: what shipped, the gate output, anything known to be missing.
- Design reference is the prototype: `docs/proposal/prototype/` and the design-system sheet stay the visual source until `packages/ui` replaces them. Tokens have one source (`packages/ui/src/styles/tokens.css`); a component never carries a raw hex.
- Commits wait for your word. When you say commit, the whole tree goes in with `git add -A`, your own edits included.
- If a phase wants to grow beyond its scope, I stop and ask before widening it.

## Phase 0 — Ground (2 days)

**Outcome.** A monorepo that builds, a Postgres database that answers, and the gate command every later phase inherits.

**Build**

- `git init` at the project root, root `README.md`, `.gitignore` (`.next`, `node_modules`, generated Prisma client, `.env*`, `.storage`), `.env.example`.
- Move `proposal/` to `docs/proposal/`. The links inside it are relative, so nothing breaks; the folder tree in the proposal already expects `docs/proposal/`.
- Bun workspaces (bun 1.3 is installed) with Turborepo: `apps/client`, `apps/dashboard`, `packages/{contracts,core,db,ui,viewer,maps,config}`, `scripts/`. Empty package stubs with exports so the graph resolves.
- Both Next 16.5.x apps: TypeScript strict, Tailwind 4, `src/` directory, `@/*` alias, ESLint flat config encoding the repo rules (arrow functions only, `type` over `interface`, component files hold UI and logic only). Scaffold each app in a temp directory with `create-next-app` and copy it in, so no stray `.git` or example files land in the tree.
- `packages/db`: Prisma 7.10.1 and `@prisma/client` 7.10.1 pinned exactly, `@prisma/adapter-pg`, `prisma.config.ts` (the URL lives there, not in the schema), `DATABASE_URL` pointing at a new `datum` database on the local Postgres 18 cluster (`localhost:5432`, role `admin`). Connection smoke script.
- `packages/config`: tsconfig base, ESLint config, Vitest base, Playwright base.
- Root scripts: `typecheck`, `lint`, `test`, `build`, `verify`; a Playwright smoke test per app.
- `docs/QA.md` starts as the phase log and gains its first entry.

**Exit check.** `bun run verify` green; `psql -h localhost -p 5432 -U admin datum -c 'select 1'` returns; both dev servers return 200; both placeholder pages have no horizontal scroll at 390 px.

**Inputs.** Go-ahead on the `proposal/` → `docs/proposal/` move (recommended; say if you'd rather leave it at the root).

## Phase 1 — System (4 days)

**Outcome.** `packages/ui` carries the whole visual language, both apps render their shell from it, and a `/style` route reproduces the design-system sheet from real code.

**Build**

- `tokens.css`: the full variable set from the prototype, mapped into Tailwind 4 with `@theme inline`; logical utilities only.
- Fonts: Archivo (variable width and weight), Azeret Mono, Vazirmatn; woff2 files under `packages/ui/assets/fonts`, loaded with `next/font/local`.
- Icons: Tabler wrapper, 16 px, stroke 1.75, only where an icon replaces a label.
- `shadcn` 4 init with `--rtl --base radix`; keep only the primitives we actually use (select, checkbox, dialog, tabs, popover/listbox), restyle them to our tokens, codemod to arrow consts, delete the rest.
- Custom primitives and data components: Button, Segmented, Field, Input, Select, Checkbox, Tag, Rule, Link, Skeleton, EmptyState, KV, Figures, BarList, RecordList, LedgerRow/Table, StepsNav, SideNav, SiteHeader (static), Breadcrumb, DealPrice (price line for sale, rent, exchange), Money.
- `/style` route in the client app: the component board with live states (the prototype's design-system sheet is the reference), plus a Vitest check that the token table's contrast ratios still measure what the sheet claims.
- Both shells: client header/footer, dashboard sidebar and top bar, placeholder pages.

**Exit check.** `bun run verify`; `/style` screenshots at 1440 and 390 line up with `docs/proposal/prototype/screens/design-system.html`; contrast test green.

## Phase 2 — Market & data (5 days)

**Outcome.** Postgres holds the seed; `/` lands on `/ir`; the market picker switches to a second fixture market, and the currency format changes with it.

**Build**

- `packages/contracts`: Country, Property, filters, deal types, error codes as zod schemas; `openapi.json` generation script.
- `packages/db`: the schema from `docs/proposal/01-schema.prisma` (plus any correction the migration reveals), first migration `init`, seed script.
- Seed: markets `IR` (`fa-IR`, RTL, `IRT` with 0 decimals, deal types SALE, RENT, PRE_SALE, EXCHANGE) and `TR` (fixture market, `tr-TR`, LTR, `TRY` with 2 decimals, SALE and RENT, one district, no listings); Tehran and its 22 districts; agencies Daneshvar Properties and Sarv Estates, both `VERIFIED`; seven users across both agencies; the twelve prototype listings with three owned by Sarv Estates, plus D-1050 (EXCHANGE, Vanak) and D-1051 (rent, full deposit) — fourteen listings, twelve published; model rows in the same states as the prototype; daily stats for fourteen days.
- `packages/core`: `CountryRepository` and `PropertyRepository` (Prisma), `PropertyService`, `CountryService`. Rules enforced and tested: `pricePerM2` for SALE and PRE_SALE, and for RENT only when a monthly payment exists; EXCHANGE never has one; a null or zero rent is a full deposit; money formats from the country row (minor units, locale separators); market resolves from remember-cookie, then `Accept-Language`/country header, then `ir`.
- Client: `/[country]` layout (dir, lang, font), `/` resolver with the remember cookie, `MarketPicker` listbox in header order, empty-state page for a market with no listings.

**Exit check.** `bun run verify`; `/` redirects to `/ir`; the picker lists IR and TR; choosing TR loads `/tr` in LTR with TRY formatting and the empty state; `/ir/search` reads fourteen listings with twelve published; unit tests for money, rent, exchange and price per m² pass.

## Phase 3 — Client browse (6 days)

**Outcome.** The client app works end to end, without the 3D viewer: home, search, results and map, property page, agency page, inquiry in the database.

**Build**

- `/[country]` home: search entry, a featured listing (poster placeholder from the model row), the latest ledger.
- `/[country]/search`: filters in the URL; deal chips with Exchange only where the market enables it; district, area, price, bedrooms, model availability, free-text; sort that leaves exchange out of price-per-m²; `LedgerTable`; empty state with a reset.
- `packages/maps`: MapLibre wrapper, Positron style, square pins, selected state, metro marker, zoom and fit, the basemap-unavailable plate. Results page keeps rows and pins in sync.
- `/[country]/property/[ref]`: header with `DealPrice` (sale, rent, exchange difference or straight swap), spec plate, location map with entrance pin and metro, agency line with the verified mark, model record from the database, the stage slot (poster placeholder until phase 4), inquiry form posting through a server action.
- `/[country]/agency/[slug]`: an agency's published listings.
- Drafts and other markets return 404 on public routes.

**Exit check.** `bun run verify`; Playwright covers filter → URL → results, deep links, exchange and full-deposit price lines, row-to-pin sync, inquiry insert, and the 390 layouts have no overflow.

## Phase 4 — Model (7 days)

**Outcome.** A real GLB plays on the property page with the section cut; the CLI turns an upload into a READY model row with poster, stills and levels.

**Build**

- `packages/viewer`: `PropertyViewer` in R3F. GLTF loader with Draco and KTX2 decoders self-hosted; clipping-plane section cut driven by `model_levels` (cut at the top of the walls, not the slab); Exterior, Street and Plan presets; compass; level readout; keyboard on all controls; reduced motion; loading, failed and stills fallback ladder; poster-first mount. A read-only variant for the dashboard.
- `packages/core`: `FileStorage` port with a local disk adapter under `.storage/` and signed read tokens; `JobQueue` port with an inline adapter.
- `scripts/model-process.ts`: the checks (triangles ≤ 120k, size ≤ 8 MB, textures ≤ 2048 px and at most 6 atlases, `Lnn_` storey nodes, origin near the entrance), Draco + KTX2 via gltf-transform, levels written to the database, poster and three stills rendered in headless Chromium through the same three scene, and `READY`/`FAILED` with a reason and a recovery hint.
- Fixture: `scripts/make-fixture.ts` builds a six-storey GLB from the prototype massing and writes `fixtures/sarvgharbi-v3.glb`; a deliberately over-budget file sits beside it for the failure path.
- Property page: replace the slot with the real stage (dynamic import, poster shows first; the poster and canvas share the same box so there is no layout shift); model record reads real values.

**Exit check.** `bun run verify`; processing the fixture yields READY, six levels, four image keys; the broken file yields FAILED with its reason; Playwright checks section cut by level, plan preset, the fallback when WebGL is blocked, and no layout shift; viewer chunk measured against the 320 kB gzipped budget.

**Input.** An agency GLB if you have one; otherwise the fixture plus the authoring guide that ships with this phase.

## Phase 5 — Dashboard core (7 days)

**Outcome.** An agency can sign in, create a listing, edit it, publish it, and see its inventory and overview, all inside its own agency.

**Build**

- Auth.js 5 with the Edge split (`auth.config.ts`, `auth.ts`, `proxy.ts`): credentials, bcrypt, session carrying `{ userId, agencyId, role }`, login page, page protection (307 redirect) and API protection (401), `trustHost` handled.
- Dashboard shell from the prototype: SideNav with counts, top bar, breadcrumb, workspace from the agency.
- Overview: figures from queries (live listings, views over seven days, model coverage, inquiries), needs-attention list, model queue (seed statuses until phase 6).
- Inventory: server-rendered table with status chips, district, deal and text filters; every query scoped by `agency_id`.
- Listing editor steps: Basics, Location (map with manual pin drop), Specs, Pricing (deal-type form aware of the country currency and minor unit: sale, rent with optional monthly, pre-sale, exchange with note and difference), Media (photos and floor plans through the storage adapter), Publish (validation rules: required facts, price rules per deal type, at least one photo, district; DRAFT → PUBLISHED).
- `instant = false` on every auth-gated route.

**Exit check.** `bun run verify`; auth matrix passes (307 pages, 401 APIs, 302 wrong password, session with agency claim on success); agency A's draft returns 404 for agency B; create → publish works end to end; rent with no monthly and exchange pricing validate correctly; 1440 and 390 screenshots.

## Phase 6 — Dashboard model & platform admin (5 days)

**Outcome.** The model workflow from the prototype works against the real pipeline, and the platform team can verify agencies and edit markets.

**Build**

- Editor "3D model" step: upload a GLB, a PROCESSING row is created, the CLI runs through the inline job queue, then the checks list, a failure reason when it fails, a read-only preview, editable storey labels on the level mapping, default view, fallback rule, revision history, replace and remove.
- Platform admin: `/agencies` (PENDING → VERIFIED or SUSPENDED, rate-limited registration note) and `/markets` (currency, minor unit, default locale, direction, enabled deal types, map provider, active flag, picker order); guarded by `PLATFORM_ADMIN`.
- Client side effects: the verified mark follows agency status; disabling EXCHANGE in a market removes the chip and hides exchange listings from that market.

**Exit check.** `bun run verify`; uploading the fixture through the UI ends READY and the listing page plays it; the broken file ends FAILED with its reason; verifying an agency puts the mark on its listings; toggling EXCHANGE off removes the chip on the client.

## Phase 7 — Contact loop, saved, compare, locales (6 days)

**Outcome.** The buyer side is complete and Persian is a real locale, not a translation file.

**Build**

- Inquiry inbox: filters, statuses NEW / OPENED / REPLIED / CLOSED / SPAM, reply note, agency-scoped; inquiry rate limit at the route.
- Client: saved listings (localStorage while anonymous, merged into the account on sign-in), saved searches, compare up to four refs driven by the URL.
- Account: phone OTP behind an `SmsProvider` port with a dev provider that logs the code; CLIENT session; account page listing saved items and inquiry history.
- Persian pass: all client routes in `fa`, Vazirmatn, logical properties audit, Persian digits in copy and Latin digits for refs, coordinates and model metadata; Playwright snapshots in RTL.
- SEO and sharing: per-route metadata, Open Graph images from the poster or a generated card (palette mirrored as literals), sitemap, robots, 404 and 500 pages.

**Exit check.** `bun run verify`; RTL snapshots reviewed; an inquiry reaches only the listing agency's inbox; saved items survive sign-in; compare is shareable by URL; OTP works with the dev provider.

## Phase 8 — Hardening & deploy (5 days)

**Outcome.** Production URLs on Vercel with the operational edges closed.

**Build**

- Two Vercel projects (client and dashboard), environment variables, build running `prisma generate`, migrations applied to a managed Postgres (Neon or Supabase — pick at the start of the phase), S3-compatible object storage behind `FileStorage` with signed uploads (Cloudflare R2 or Arvan or Supabase storage), domains bound when ready.
- Security: headers, rate limits per route (login by identity, inquiry, upload), input caps, cookie settings.
- Performance: poster sizes, viewer chunk budget, prefetching; Lighthouse budgets wired into CI; LCP checked on the property page.
- Accessibility: focus order, labels, shipped contrast, keyboard through viewer and forms.
- Operations: error pages, logging, backup and restore note, staging seed, runbook in `docs/runbook.md`.
- Tehran-network smoke test (your side or a remote probe): home, search, property, map tiles, model load.

**Exit check.** Production URLs green; Lighthouse budgets pass; Playwright full suite in both locales; smoke test from Iran recorded in `docs/QA.md`; runbook committed.

**Inputs at the start of this phase.** Vercel team access, and the vendor choice for managed Postgres and object storage.

## Phase 9 — Java seam (6–8 days, when the Java team starts)

**Outcome.** The same app talks to a Java service with no component change.

**Build**

- Port conformance suite: one Vitest set of fixtures run against both `prismaPropertyRepository` and `httpPropertyRepository`.
- HTTP adapters with the shared error envelope and the country/agency scoping headers; `openapi.json` exported for the Java team.
- Service token forwarding next to the Auth.js session; `BACKEND_MODE` per environment; a canary route switched first.
- Flyway baseline from the Prisma migration history; Prisma removed from the runtime at cutover, schema kept as documentation.

**Exit check.** Fixture suite passes on both adapters; one route on Java for a week under canary; the Prisma write path is off.

## Before Phase 0

Nothing on this list blocks starting except the first two lines.

| Item | Default if you say nothing |
|---|---|
| Q2 reading (exchange included in v1) | Included; if that read is wrong it is a small removal from schema, seed and UI |
| Q10 brand | `Datum` stays the working name, `Benchmark` the fallback |
| `proposal/` → `docs/proposal/` | Move it in Phase 0 |
| Git | `git init` at the project root; no commit until you say so |
| Local database | `createdb datum` on the running Postgres 18 cluster at `localhost:5432`, role `admin` |
| Sample GLB | Phase 4 generates the six-storey fixture and an authoring guide; you hand over an agency model if you have one |
| Phase 8 vendors | Asked for at the start of Phase 8 |

Phase 0 is two days. Say go and the next message is the gate output, not a plan.
