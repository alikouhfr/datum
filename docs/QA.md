# QA log

Phase-by-phase record of what shipped and what the gate printed. The proposal's own QA (prototype layout, interaction checks, static design detector) stays in `proposal/QA.md`.

## Phase 0 — Ground (23 Dec 2026)

**Shipped**

- git repository at the project root (`main`), proposal moved to `docs/proposal/`
- bun workspaces + Turborepo over `apps/client`, `apps/dashboard` and `packages/{config,contracts,core,db,ui,viewer,maps}`; `scripts/` placeholder
- Next 16.5.3 apps scaffolded in a temp path and copied in (no `.git`, no example pages), TypeScript strict, Tailwind 4.3.3 via `@tailwindcss/turbopack`, ESLint 10 flat config carrying the repo rules
- `@datum/db`: `prisma`, `@prisma/client` and `@prisma/adapter-pg` pinned to 7.10.1; `prisma.config.ts` loads the repo-root `.env`; placeholder schema validates and generates; `src/ping.ts` connects to `datum` on localhost:5432
- `@datum/contracts`: error-code list plus the repo's first Vitest unit
- Playwright 1.66.1 driving the installed Chrome (`channel: "chrome"`), smoke specs per app: 200 + exactly one visible h1 + Datum title, and a 390 px no-horizontal-scroll check
- root scripts: `dev`, `build`, `typecheck`, `lint`, `test`, `e2e`, `verify`; `.env.example` documents the four variables

**Fixes made during the phase**

- `LayoutProps<"/">` is a generated global type, so a clean tree fails `tsc --noEmit` before Next has run; app typecheck scripts now run `next typegen && tsc --noEmit`
- the `eslint` binary was not visible to packages under bun's workspace layout (only `@datum/config` and the apps declared it); added `eslint` to the root devDependencies
- `next dev` writes `AGENTS.md` into each app on start and rewrites it every run; left in the tree, as the framework intends

**Gate — `bun run verify`**

- turbo: 21 tasks successful, 0 failed (typecheck 8, lint 8, test 1, build 2, e2e 2)
- `bun run db:ping` → `connected: datum · PostgreSQL 18.6 (Homebrew)`
- `bun run db:validate` → schema valid; `bun run db:generate` → client generated into `packages/db/src/generated/prisma`
- dev servers: client :3100 → 200, dashboard :3101 → 200
- e2e specs: 2 per app, 4 passed
- screenshots from production builds: `docs/screens/phase-0/client-1440.png`, `client-390.png`, `dashboard-1440.png`

**Not built yet**

- no tables or seed (Phase 2), no tokens or fonts (Phase 1); the placeholder pages use plain Tailwind neutral colours

## Phase 1 — System (23 Dec 2026)

**Shipped**

- `@datum/ui` token source: `src/styles/tokens.css` — the 22 colour tokens, three type stacks, radius and container scale, plus the `d1/d2/d3/lead/label/small/data/data-lg/data-xl/page/page-narrow` utilities. Consumed by both apps with `@import "@datum/ui/tokens.css"`; `@source "../"` teaches Tailwind to scan the package's own classes
- fonts: `packages/ui/assets/fonts/{archivo-latin,azeret-mono-latin,vazirmatn-arabic}.woff2` loaded by `packages/ui/src/fonts.ts` with `next/font/local` (literal `src` arrays, Archivo declared with the 62–125% stretch range), exposing `--font-archivo`, `--font-azeret`, `--font-vazirmatn`
- formatters: `formatMoney` (minor units → locale grouping, compact B/M, label) and `dealPriceLines` (sale, pre-sale, rent with or without monthly, full deposit, exchange difference or swap); `Money` and `DealPrice` components on top
- 24 components: Brand, Button (+`buttonClass`), Segmented, Field, Input, Select, Checkbox, Tag, Rule, Link (+`linkClass`), Skeleton, EmptyState, KV, Figures, BarList, RecordList, LedgerTable/LedgerHead/LedgerRow, StepsNav, SideNav, SiteHeader (+ mobile panel), SiteFooter, Breadcrumb
- client app: home rebuilt as the Phase 1 shell (header, hero, specimen ledger + deal price + KV plate, footer); `/style` is the full system sheet on live components — palette with measured contrast, typography, form and spacing, components, data blocks, 32 Tabler icons, markets and agencies, RTL specimen, motion, rules
- dashboard app: shell on SideNav + breadcrumb bar + Figures + empty state; the Phase 0 dark placeholder is gone

**Deviations, recorded on purpose**

- **shadcn init deferred.** No Radix primitive was needed in this phase: the sheet's checkbox and select are native controls restyled to spec. The first primitive that needs Radix behaviour (the market picker listbox in Phase 3, or a dialog in Phase 5) starts with `shadcn init --rtl --base radix` and follows the restyle + codemod rules. Nothing was vendored and left unused
- shared components use `next/link` for internal hrefs (Brand, SiteHeader, SiteFooter, Breadcrumb, Segmented, LedgerRow, app pages); `@tabler/icons-react` is declared in both apps as well as in `@datum/ui`, because bun's workspace layout does not expose a dependency the app does not declare

**Gate — `bun run verify`**

- turbo: 22 tasks successful, 0 failed (typecheck 8, lint 8, test 2, build 2, e2e 2)
- unit tests: 15 in `@datum/ui` (4 contrast groups over tokens.css: text pairs ≥ 4.5:1, stage pairs ≥ 4.5:1, borders ≥ 3:1, accent confirmed not a text colour; `formatMoney` 5; `dealPriceLines` 6) + 1 in `@datum/contracts`
- e2e: 7 specs passed — client 4 (home header/title; ground is `rgb(228, 230, 225)` and `Archivo` is loaded; `/style` h1 + six sections; 390 px no scroll on `/` and `/style`), dashboard 3 (sidebar + breadcrumb; ground token; 390 px no scroll)
- screenshots (production builds, full page, no console errors): `docs/screens/phase-1/home-1440.png`, `home-390.png`, `style-1440.png`, `style-390.png`, `dashboard-1440.png`, `dashboard-390.png`
- visual review at 1440 and 390 (home, sheet, dashboard) found polish only, fixed before the last export: two ledger rows marked selected on home, a price-per-m² specimen with mixed decimals, an orphaned sidebar footer line, `text-wrap: pretty` on ledger rows and footer note, `text-balance` on the DealPrice primary line

**Not built yet**

- the `/style` market picker is a static specimen; it becomes a live listbox in Phase 2–3
- stage and map surfaces, property/search routes (Phases 3–4); dashboard auth, inventory and queries (Phase 5)

## Phase 2 — Market & data (24 Dec 2026)

**Shipped**

- `@datum/contracts` on zod 4.6: `countrySchema` (code, currency + label + minor units, locale, direction, enabled deal types, map provider, position), `propertyDtoSchema` (amounts as decimal strings), `propertyFiltersSchema` + `parsePropertyFilters` (drops malformed query values instead of throwing), enum schemas, `errorEnvelopeSchema`. `formatMoney`, `dealPriceLines` and the new `compactDealPriceLines` moved here from `@datum/ui` so server code (and later Java) share one set of rules; `@datum/ui` re-exports them. `bun run openapi` (inside the package) writes `openapi.json` with the five schemas the Java team will read (committed on purpose)
- `@datum/db`: schema copied from `docs/proposal/01-schema.prisma` plus two corrections made while seeding — `Country.currencyLabel` (IRT is not a legal Intl code, so the formatter appends "Toman"/"TRY") and `Property.neighborhood` (so a card reads "Saadat Abad, D2" without overloading the district row); both added back into the doc schema. Migration `20261224061815_init` applied (19 tables, 9 enums)
- `@datum/db` seed (idempotent wipe + insert): 2 countries (IR active with SALE/RENT/PRE_SALE/EXCHANGE, IRT 0 decimals, fa-IR RTL; TR fixture with SALE/RENT, TRY 2 decimals, tr-TR LTR), 2 cities, 23 districts (Tehran 1–22 + Beşiktaş), 2 VERIFIED agencies, 7 users, 14 listings (12 published, 2 drafts; D-1050 exchange with cash difference and note; D-1051 rent with no monthly; three listings under Sarv Estates), 9 model rows (7 READY, 1 PROCESSING, 1 FAILED), 67 model levels, 5 inquiries, 168 daily stat rows. Printed counts: `countries 2, cities 2, districts 23, agencies 2, users 7, properties 14, published 12, models 9, levels 67, inquiries 5, statRows 168`
- `@datum/core`: ports (`CountryRepository`, `PropertyRepository`), Prisma adapters, `CountryService` (`resolveMarketCode`: cookie → edge country header → Accept-Language matched on default locale → position order; inactive markets never returned), `PropertyService`, `createCore(db)` factory
- client app: `/` resolves and redirects; `/[country]` layout returns the not-found page for unknown/inactive codes; market home reads Postgres (counts, five newest published listings, real deal-price lines, market record with currency, format example and enabled deal types); `MarketPicker` listbox client component (keyboard arrows/Enter/Escape, outside click, remember cookie `datum_market`, also rendered in the mobile menu through a new `SiteHeader.mobileExtra` prop); branded `not-found.tsx`
- `scripts/shot.mjs` lives in the repo now (Playwright + installed Chrome; prints status, overflow and console errors); the scratch harness is no longer needed

**Decisions and deviations, recorded on purpose**

- **Text direction follows the UI language, not the market.** UI copy is English until the Persian pass in Phase 7, so `/ir` renders LTR even though `Country.direction` is RTL and `defaultLocale` is fa-IR; both are seeded, validated and shown in the market record. The `[country]` layout wraps children in a `lang`/`dir` element, which is where `fa` flips in Phase 7 (the `<html>` lives in the root layout and cannot vary by route)
- **Money grouping stays en-US with Latin digits.** The country row drives the currency code, label and minor units; separators follow the display locale (English now). The design rule keeps all figures in Azeret Mono with Latin digits, so `1,250,000.00 TRY` is right for the English UI even though the market default locale is tr-TR. The "Currency" row drops the duplicate when code and label match (`TRY`, not `TRY · TRY`)
- **Unknown market codes are soft 404s with `noindex`.** With Cache Components the shell streams (status fixed at 200) before the request-time market lookup, so `notFound()` renders the branded not-found page with a `robots noindex` meta but HTTP 200 — documented Next 16 behaviour (`loading.md#status-codes`). A hard 404 would need a Proxy slug check; tracked for Phase 8 if SEO requires it
- seed additions beyond the prototype: D-1050 (exchange, Vanak) and D-1051 (full-deposit rent, Aghdasieh) as agreed; Sarv Estates owns D-1044, D-1022 and D-1014
- `openapi.json` is generated and committed as the Phase 9 Java artifact; nothing in the runtime reads it yet

**Gate — `bun run verify`**

- turbo: 23 tasks successful, 0 failed (typecheck 8, lint 8, test 3, build 2, e2e 2)
- unit / integration: 38 tests — contracts 22 (money 5, deal price 10, schemas + OpenAPI 7), core 12 (6 pure market-resolution cases + 6 repository integration cases against the seeded database), ui 4 (tokens contrast)
- e2e: 11 specs — client 8 (redirect `/` → `/ir` with seeded rows, tokens + Archivo, picker switches to `/tr` with `1,250,000.00 TRY`, empty state and remember cookie holding on the next `/`, keyboard operation, picker inside the mobile menu at 390, unknown code shows not-found with noindex, `/style` sections, 390 px no scroll), dashboard 3 (unchanged)
- screenshots (production build, full page, no console errors, no overflow): `docs/screens/phase-2/ir-1440.png`, `ir-390.png`, `tr-1440.png`, `tr-390.png`, `not-found-1440.png`
- visual review at 1440 and 390 fixed: dev jargon in hero/footer copy ("read from Postgres", "market-switch fixture"), the duplicate `TRY · TRY` currency row, and 404 copy that referred to a picker not present on that page

**Not built yet**

- `/[country]/search` with live filters and the map (Phase 3); property page and agency page (Phase 3); models and the 3D stage (Phase 4); dashboard auth, inventory, editor (Phase 5)

## Phase 3 — Client browse (24 Dec 2026)

Spec written first: `docs/specs/phase-3-client-browse.md`.

**Shipped**

- `@datum/contracts`: `inquiryInputSchema` + `inquiryStatusSchema` (name 2–120, phone regex, optional email, message 10–2000, trimmed), `majorToMinorText`/`minorToMajorText` price-input helpers, sort enum aligned to the prototype (`newest`, `ppsqm-asc`, `area-desc`, `model-first`), `InquiryInput` added to the OpenAPI document
- `@datum/core`: `PropertyRepository.searchPublished` (filters: deal, district slug, free text over address/neighbourhood/ref/district/metro, area range, bedrooms ≥, price range on the primary amount, model READY), `findPublishedByRef` (model + agency + agent + metro coords), `listDistricts`, `listPublished({ agencyId })`; new `AgencyRepository` and `InquiryRepository` ports + Prisma adapters; `AgencyService`, `InquiryService`; pure `sortPropertyCards` (nulls last for rows without a per-m² price, model-first, area, newest); `createCore` wires eight collaborators
- `@datum/db`: `Property.metroLat`/`metroLng` added to the app schema and to `docs/proposal/01-schema.prisma`; migration `20261224070207_metro_coords`; seed derives the metro marker position by offsetting the entrance pin by the walk distance (235° bearing, 550 m for D-1042 → 35.764366, 51.368511) so no station registry is invented; D-1050 exchange note rewritten so it no longer contradicts the 2.4 B cash difference
- `@datum/maps`: `MapView` — MapLibre 6.23.1, CARTO Positron style with a local fallback style (after 6 s or a style/fetch error) and an offline plate, square pins with `data-pin`, selected state via `aria-current` + tag, diamond metro marker, zoom buttons, fit-to-pins padded with `maxZoom 13.4`, single-pin `jumpTo`, ResizeObserver + marker re-projection, attribution plate. `MapCanvas` is a client-only `next/dynamic(..., { ssr: false })` chunk; the server renders `MapLoading` with the same box
- `@datum/ui`: `PropsWithChildren` applied to Button, Link, Field, Tag, Checkbox, EmptyState, LedgerTable; `LedgerRow` accepts `rowId` and `onHover`; new `Textarea` (+ `textarea.types.ts`); `DealPrice` wraps long lines (`overflow-wrap: anywhere`); ledger row grid fixed for 390/961 (index cell no longer clips)
- client app restructured to the constitution: `src/features/market` (MarketPicker + types + `toMarketOptions` + barrel), `src/features/listings` (ListingLedger, `toListingSummary`, `listingSub`/`floorLabel`, barrel), `src/shared/lib` (core, markets with request-scoped `cache()`, DEAL_LABELS/DEAL_ORDER), route-private `_components`/`_lib` under `[country]` (MarketHeader, MarketFooter, HomeHero, FeaturedListing, MarketRecordPanel, SearchControls, SearchExplorer, searchData, searchUrl, PropertyHeader, StageSlot, PropertySpecs, ModelRecord, LocationPanel, AgencyBlock, InquiryPanel, inquiryAction, propertyData, AgencyHeader, agencyData); `app/style` moved helpers to `_components` and `iconSet`/`toman` to `_lib`; old `src/components`, `src/lib`, `src/types` removed; dashboard overview split into `_components/OverviewShell.tsx` + `_lib/overviewModel.ts`
- routes: home (GET search form → search, featured READY-model listing with the 16/10 stage placeholder, latest ledger linking to property pages, how-to-read list + market record), `/search` (deal chips with Exchange only when the market enables it, district select from DB, bedrooms, area range, price inputs in major units converted to minor digits, free text, model checkbox, sort; canonical URL omits defaults; empty states; map/list sync — row hover/focus selects the pin, pin click selects the row and scrolls it into view), `/property/[ref]` (breadcrumb, DealPrice, model/agency tags, stage slot for READY/PROCESSING/FAILED/none, "The record" KV plate, model record, location map with entrance pin + metro marker + pin accuracy/coordinates/metro/district records, agency block, inquiry form), `/agency/[slug]` (header + verified tag + published ledger + empty state); segment `not-found.tsx` for property and agency; root not-found reworded generic; sibling routes preserved
- inquiry server action (`_lib/inquiryAction.ts`): hidden country + ref, listing resolved server-side, zod validation, insert through `core.inquiry.submit` with `source = "property page"`, returns field errors or a success state that swaps the form for a `role="status"` confirmation
- worker pipeline: `scripts/sync-maplibre-worker.mjs` copies the worker from the installed maplibre-gl package into `apps/client/public/maplibre/maplibre-gl-worker.mjs`; wired into the client `dev` and `build` scripts; `apps/client/public/maplibre/` is gitignored
- `scripts/shot.mjs` launches Chrome with `--enable-unsafe-swiftshader`, waits for a map on the page to leave `loading` and settles 1.6 s before the frame

**Decisions and deviations, recorded on purpose**

- **MapLibre under Next 16 / Turbopack.** Turbopack has no built-in `?url` (docs: `turbopack.md`): importing the worker with `?url` bundled the worker module itself, so `setWorkerUrl` received a class and the map threw `c.endsWith is not a function`. MapLibre 6's own default worker resolution computes an empty URL under Turbopack (`import.meta.url` is app-relative), so `Worker("")` failed. Final setup: worker copied to `public/maplibre/` before dev/build and passed to `setWorkerUrl`; the canvas is loaded with `next/dynamic` `ssr: false` because maplibre touches `self` at module evaluation and would otherwise be evaluated in the SSR chunk (`ReferenceError: self is not defined`). Recorded in the `web-map-rendering` skill
- **Sort options follow the prototype.** `price-asc`/`price-desc` were dropped from the contract enum before any UI used them; `ppsqm-asc` leaves exchange and rent rows (null per-m² price) after the priced sale rows; `model-first` is READY first then newest
- **Text fields commit on Apply; selects, chips, checkbox and sort commit immediately.** Every change rebuilds one canonical href; price inputs are typed in major units and written to the URL as minor-unit digits (`majorToMinorText`), invalid text drops the price filter rather than throwing
- **Map pins do not declutter.** At the city-wide fit some pins sit close together; zoom buttons separate them. Selected pin tag shows ref + compact price. Listed as a UX follow-up if it bites in Phase 7/8
- **Metro marker position is derived, not surveyed.** The seed places it at the walk distance from the entrance pin; a real station registry/geocoding import replaces the derivation later without schema change
- **Constitution compliance, scope.** New and moved code follows the constitution: feature folders/barrels, route-private colocation, PascalCase component files, camelCase logic, props types in co-located `*.types.ts`, explicit return types on exported utilities/actions/services, `PropsWithChildren`, spec-first. The Phase 1 `packages/ui` components that were not touched keep their co-located props types and variant class maps; a mechanical retrofit is deferred (atomic execution) and noted as cleanup
- seed additions kept: 12 published / 14 total, 5 seeded inquiries; e2e creates one inquiry per run — `bun run db:seed` returns the database to the documented state

**Gate — `bun run verify`**

- turbo: 23 tasks successful, 0 failed (typecheck 8, lint 8, test 3, build 2, e2e 2)
- unit / integration: 55 tests — contracts 29 (money 5, deal price 10, schemas + OpenAPI 7, inquiry 4, price input 3), core 22 (market resolution 6, repository integration 12, sorting 4), ui 4 (tokens contrast)
- e2e: 18 specs — client 15 (Phase 2 smoke set updated for the new not-found copy and home featured/search entry; browse: filters write URL + narrow + clear, canonical URL from text/area/sort with per-m² ordering proof, deep-linked exchange, list ↔ pin sync both directions, row → property page with stage/model record/map/metro marker, inquiry validation round trip + confirmation, agency page + draft/unknown/other-market addresses, 390 overflow across eight routes including `/ir/property/D-1050`), dashboard 3
- inquiry persistence checked in Postgres after an e2e run: newest row `Sahar M. · …0101 · NEW · property page · "Is the model cut by floor available for the th…"`; database reseeded to 5 inquiries afterwards
- screenshots (production build, full page, `problems: []`, `overflow: false`): `docs/screens/phase-3/home-1440.png`, `home-390.png`, `search-1440.png`, `search-390.png`, `property-1440.png`, `property-390.png`, `property-exchange-1440.png`, `agency-1440.png`, `dashboard-1440.png`
- automated DOM probe at 1440 and 390 over nine routes (clipped text, elements outside the viewport, map state/pins, stage box height) → clean after fixes
- visual review (1440 + 390) found and fixed: `/ir/property/D-1050` overflowed 390 by 410 px (exchange price line in `shrink-0` container) → `DealPrice` wraps, header allows shrink; ledger index cell clipped at 390 and 961 → responsive padding + wider first column; footer read "12 of 14 published" → "12 published · 14 total"; "Floor / floor 3 of 6" duplication → "3 of 6"; compact "96.2 M" price-per-m² in the record → full amount + "/ m²"; "Measured facts" heading → "The record", "Service charge" → "Monthly service charge" (matches the prototype); raw "READY" stage badge → "Model ready"/"Model processing"/"Model failed"/"Not uploaded" and duplicate stage metadata line removed; duplicate Exchange tag removed from the header; no-model copy trimmed; exchange note contradiction in the seed fixed; mobile metadata line now wraps between items without a leading separator

**Not built yet**

- GLB validation pipeline and the three.js stage inside the slot (Phase 4); dashboard auth, inventory, editor (Phase 5); model upload + admin (Phase 6); Persian copy, accounts, saved listings (Phase 7); hardening/SEO hard 404 + rate limiting (Phase 8); Java adapter (Phase 9)

## Phase 4 — Model (24 Dec 2026)

Spec written first: `docs/specs/phase-4-model.md`. Authoring contract for agencies: `docs/model-authoring.md`.

**Shipped**

- `packages/viewer` (@datum/viewer): exports `.` (`PropertyViewer` + stage types), `./poster` (server-safe `StagePoster`, readout + file-size formatters), `./render` (`renderStill`, plain three, no React). R3F 9.8.2 + drei 10.7.9 + three 0.188.0. Pure math modules with unit tests: `cameraPoses` (exterior 1.6 × diagonal, street at eye level, plan straight above; per-preset FOV 30/46/35), cut math (`WALL_CUT_EPSILON` 0.22, `planeConstantFor`, `defaultPlanCut`), readouts (all-levels/level strings from the same rows the geometry uses, file chip, `formatFileSize`), `collectStoreys` (node names `^L(\d{2})_` → storey Box3 tops), `boundsOf` (ignores `Site_*` context so framing hugs the building). Viewer: `StageCanvas` → `StageContent` (GLTFLoader + DRACOLoader + KTX2Loader from self-hosted `/viewer-assets/{draco,basis}/`, `attachStageScene` sharing lights/background/shadows with the still renderer, clipping plane `(0,-1,0)`, OrbitControls with damping off under reduced-motion, camera presets, compass rotation in `useFrame`), `StageHud` (file chip, Exterior/Street/Plan/Reset, compass plate, Section bar All + levels, aria-live readout, hint), `StillsGallery` (poster + three stills, or words), `StagePoster` (SSR poster + chip), `PropertyViewer` orchestrator (WebGL check, loading badge, error fallback, `window.__datumStage` debug handle)
- `@datum/core`: `FileStorage` port + local-disk adapter (`put/get/size/signRead/verifyRead`, HMAC-SHA256 `key:exp`, root from `DATUM_STORAGE_DIR` or `.storage/`) and `JobQueue` port + inline adapter; `services/modelChecks.ts` (`evaluateModelCheck` — triangles ≤ 120k, size ≤ 8 MB, storeys, footprint ≥ 4 m / ≤ 24 m deep / contains origin, origin within 0.5 m of y = 0, textures, KTX2 edge ≤ 2,048 — each failure carries the recovery hint; `detectStoreys`); `PropertyRepository`/service gain `ModelStageRecord` (now includes `format`) and `getModelStage(marketId, ref)`
- pipeline CLIs: `scripts/make-fixture.ts` (`bun run model:fixture`) authors 7 sample GLBs (storey counts from the seed: 4–18 storeys, 912–3,096 triangles) + `fixtures/broken-over-budget.glb` (3.1 MB, 124k-triangle indexed grid); `scripts/model-process.ts` (`bun run model:process <glb> --ref D-1042` or `--all`) runs validate → Draco edgebreaker → final size check → four 1280×720 renders in headless Chrome through `@datum/viewer/render` (Bun.build bundle + in-process HTTP server) → stores model, source copy, poster and three stills → replaces `model_levels` (keeps units/area by level index) → row READY with `storageKey/sourceKey/posterKey/captureKeys/triangles/levelsCount/fileSizeBytes/processedAt/defaultView/version+1`; failures write `FAILED` + `failureReason` (≤300 chars); jobs flow through the inline JobQueue. `scripts/sync-viewer-assets.mjs` copies Draco/Basis files from the installed three package into `apps/client/public/viewer-assets/` (gitignored, wired into client `dev`/`build`)
- client app: `src/shared/lib/storage.ts` (one FileStorage per process), route handler `app/api/files/[...key]/route.ts` (verifies exp + signature, 403 otherwise, streams bytes with content type, `private, max-age=300`, nosniff); `propertyData` loads `getModelStage` and resolves signed URLs (poster, model, three stills, 1 h TTL) into a serialisable `StageModel`; `PropertyStage` (server) renders `StagePoster` + `StageActivate` for READY models with assets and keeps `StageSlot` for PROCESSING/FAILED/none; `StageActivate` mounts the dynamic viewer only when the stage nears the viewport (`rootMargin 200px`, `ssr: false`); `ModelRecord` gains Credit (author) and Processed (UTC date) rows and uses `formatFileSize`; StageSlot/FeaturedListing copy no longer mentions Phase 4; e2e whitespace ignores generated `public/maplibre/**` and `public/viewer-assets/**`
- e2e `stage.spec.ts` (4 tests): SSR poster + RSC-signed model URL in HTML, no canvas/WebGLRenderer in SSR, signed file route 200/403 (missing, tampered, expired), stage activates with zero layout shift (CLS observer < 0.02), box stays 16/10 with canvas matching to 1 px, 6 storey tops, readout; HUD storey cut (03 → plane 9.22, 05 via debug handle → 15.22, null → 29.04), Plan preset polar < 0.1 + forced level-03 cut, Street polar > 1.4, Reset clears cut and returns exterior (~1.15 rad); WebGL-blocked context → stills gallery with Plan still switchable and no page errors; PROCESSING (D-1046) / FAILED (D-1022) keep the placeholder slot
- browser spec updated: listing row → property page now asserts the stage poster img + model file name

**Decisions and deviations, recorded on purpose**

- **KTX2 is gated, not implemented.** `toktx` (KTX-Software) is not installed on this machine. The pipeline rejects any textured model with an explicit failure message and install hint; all sample fixtures are untextured. The viewer still wires `KTX2Loader` against self-hosted Basis transcoder files, so KTX2-bearing GLBs will load once the pipeline gains `toktx` (Phase 6 upload work)
- **The cut plane is `Plane(new Vector3(0, -1, 0), constant)` explicitly.** `new Plane()` defaults to a +Z normal; the first plan still came out as a roof because the "cut" clipped nothing vertically. Same constructor in the viewer and `renderStill`; math tested in `cutMath.test.ts`
- **Framing ignores `Site_*` nodes.** First renders pulled the camera back until the building was a dot in a 90 m street; `boundsOf(root, /^Site_/)` (viewer) and `subjectBounds` (pipeline `defaultView`) frame the building while site meshes still receive shadows. The key light moved to the front-left so the cast shadow is visible from the exterior camera, and the fixture apron widened to 64 × 32 m to catch it
- **Poster-first SSR, viewer on idle-visible.** READY listings serialise `StagePoster` (signed poster img, file chip) into the server HTML and the dynamic R3F chunk mounts over it when the stage approaches the viewport; measured zero layout shift. Fallback ladder: poster (SSR) → live canvas → stills gallery (no WebGL / parse error) → words
- **`StageActivate` always starts `active = false`, even on the server.** An initial value of `true` on the server rendered the `dynamic(ssr:false)` suspense placeholder (`<!--$!--><template data-dgst=""></template><!--/$-->`) inside the hydrate root, tripping React hydration error #418 on every READY listing page; activation is now purely an effect (IntersectionObserver, or a timeout when the API is missing)
- **Sample fixtures are committed** (`fixtures/models/*.glb` ≈ 20–90 KB, `fixtures/broken-over-budget.glb` 3.1 MB) so the pipeline and upload paths are reproducible without Blender; `.storage/` and the generated `public/viewer-assets/` are gitignored
- **Integration tests tolerate both seeded and processed model rows.** `storageKey`, `triangles`, `captureKeys` and level node names change when `model:process --all` runs; tests assert stable facts (ref, status, fileName, format, levelsCount, six levels, positive triangle count) so `bun run verify` passes on a fresh seed and on the processed demo database
- **Model chip shows KB under a megabyte** (`formatFileSize`): compressed fixtures are ~25 KB and read "0.0 MB" at one decimal; the same formatter feeds the Model record Size row

**Gate — `bun run verify`**

- turbo: 24 tasks successful, 0 failed (typecheck 8, lint 8, test 4, build 2, e2e 2)
- unit / integration: 87 tests — contracts 29, core 39 (market 6, repository integration 12 incl. stage record, sorting 4, model checks 10, file storage 5, job queue 2), ui 4, viewer 15 (camera 4, cut 4, readout 5, storey names 1, bounds 1)
- pipeline verified end-to-end against Postgres: `model:process --all` → 7 READY (D-1014 912 tris/4 levels · D-1027 912/4 · D-1035 1,044/5 · D-1039 1,044/5 · D-1042 1,224/6 · D-1044 3,096/18 · D-1048 1,224/6; compressed 19–66 KB each, 4 images each); `fixtures/broken-over-budget.glb` → `FAILED` with "Triangles 125,226 exceed the 120,000 limit. Decimate to 120,000 triangles or fewer and export again."; D-1022 stays FAILED, D-1046 PROCESSING
- e2e: 22 specs — client 19 (previous 15 + `stage.spec.ts` 4), dashboard 3
- viewer JS budget measured from the build (`scripts/measure-viewer-budget.mjs`, JS diff between D-1022 and D-1042): 2 chunks, 1,110.8 kB raw → **308.4 kB gzipped** (299.3 + 9.1), within the 320 kB gzip budget
- screenshots (production build, full page, `problems: []`, `overflow: false`): `docs/screens/phase-4/property-1440.png` (live viewer, Exterior, All levels, 2059 px), `property-plan-1440.png` (Plan preset, cut 03, readout LEVEL 03, 2059 px), `property-390.png` (3355 px), `property-stills-1440.png` (WebGL blocked, stills gallery on the Plan still, 2059 px)
- visual review (downscaled crops, vision): plan still originally blank roof → plane-normal fix; poster tiny building → bounds fix; cast shadow hidden behind the building → key light + wider apron; HUD preset group wrapped "Reset" onto its own row → chip shrinks / presets nowrap; "SECTION" + hint low contrast over the apron → 12 px label, dark hint pill; stills fallback note looked like a caption → 13 px bar with accent end; mobile stacks chip/compass → presets row → section bar + readout with the hint hidden and no overlaps at 390
- after the gate: `bun run db:seed` then `model:process --all` leave 14 properties, 5 seeded inquiries, 7 READY models with processed storage keys/poster stills; no `next start` processes running

**Not built yet**

- dashboard model upload UI, level-label editing, revision history, KTX2/toktx pipeline step (Phase 6); floor-plan PDF fallback step in the ladder (slot keeps the words); Persian copy, saved searches, phone OTP (Phase 7); SEO hard 404/rate limiting/observability (Phase 8); Java adapter behind the FileStorage/JobQueue seams (Phase 9)

## Phase 5 — Dashboard core (24 Dec 2026)

Spec: `docs/specs/phase-5-dashboard.md`.

**Shipped**

- Auth.js 5 (`next-auth@5.0.0-beta.32`) with the Edge split: `src/auth.config.ts` (Edge-safe: trustHost from `AUTH_TRUST_HOST`, jwt sessions, sign-in page `/login`, jwt/session callbacks carrying `userId`, `agencyId`, `role`, `agencyName`), `src/auth.ts` (Credentials provider → `core.account.verifyCredentials`, bcryptjs), `src/proxy.ts` (`export const proxy`; pages 307 → `/login?callbackUrl=…`, non-auth `/api/*` 401 JSON, `/api/auth/*` passthrough, `/login` bounces signed-in users to `/`). `src/types/next-auth.d.ts` augments `Session`/`User` with the interface exemption scoped in the dashboard eslint config; JWT claims are typed by a local `SessionClaims` cast (JWT interface lives behind `next-auth/jwt`'s `@auth/core/jwt` re-export and cannot be merged from app code)
- `@datum/core`: `AccountRepository`/`AccountService` (bcrypt compare, rejects deleted/CLIENT/hash-less users, `touchLogin`), `WorkspaceRepository` + Prisma adapter + `WorkspaceService` (identity with country money + enabled deal types, nav counts, overview figures — live/draft listings, views 7d anchored at the latest `listing_daily_stats.day`, model ready / ready-on-live / processing / failed, open/new inquiries, district counts, needs-attention reasons, model queue; inventory with agency scope + filters + per-listing views; editor record; createDraft with per-market ref prefix (`D-` Iran, first letter elsewhere); per-step updates; pricing normalisation by stored deal type + derived `pricePerM2Amount` for SALE/PRE_SALE; media bytes through `FileStorage` at `media/<ref>/<uuid>.<ext>`; publish gated by `evaluatePublishReadiness`); `FileStorage` gains `remove`; `createCore(db, { storage? })` wires `account` + `workspace`
- `@datum/contracts/listing-editor.ts`: basics / location / specs (floor ≤ floorsTotal) / pricing (sale price, rent deposit with optional monthly, exchange note required + optional difference, service charge) / inventory filter schemas + `parseInventoryFilters`; optional form fields coerce "" → undefined with `.optional()` last; 9 new tests
- Seed: every seeded agency account gets a bcrypt hash of `datum-demo-2025` (`DATUM_SEED_PASSWORD` overrides); document columns unchanged
- Dashboard app: login page + client `LoginForm` (server error message, `safeTarget` blocks absolute `callbackUrl`, honours `callbackUrl` and legacy `from`); `(workspace)` route group layout (`requireWorkspace` via React `cache`, SideNav `WorkspaceNav` with live counts, top bar + sign-out server action); Overview (four Figures, district BarList, Needs attention, Model queue); Inventory (GET filters Search/Status/Deal/District, counts, table at ≥961 px with tags + deal price lines where exchange reads "Straight swap" or "<amount> difference", stacked cards at 390); `/listings/new` create-draft form; `/listings/[ref]?step=…` editor with StepsNav (Basics, Location, Specs, Pricing, Media, Publish; done/current/todo states), per-step client forms on `useActionState`, Location map pin drop (`@datum/maps` `onPick` added to `MapView`/`MapCanvas`), Media upload (JPEG/PNG/WebP ≤ 6 MB) + signed thumbnail list + remove, Publish checklist with Tag Done/Blocked + warning row + disabled publish button + jump link to the blocked step; `app/not-found.tsx` branded refusal; `/api/session` (401 unauth); `/api/media/[...key]` signed route; shared `listing.ts` vocabulary; `@datum/maps` worker now synced to both apps (`scripts/sync-maplibre-worker.mjs`, dashboard `dev`/`build`, gitignored, eslint-ignored)
- e2e dashboard rewritten: smoke (anonymous → `/login?callbackUrl=%2F`, tokens, 390 login no overflow), `auth.spec.ts` (HTTP matrix, real form wrong→right→sign out, open-redirect guard + signed-in `/login` bounce), `workspace.spec.ts` (overview figures/attention/queue, inventory filters + counts + clear, Sarv scope + foreign draft refusal, full create → exchange validation → rent full deposit → photo → publish flow with psql cleanup). `@datum/dashboard#e2e` depends on `@datum/client#e2e` in turbo.json so the temporary listing cannot race the client's fixed counts

**Decisions and deviations, recorded on purpose**

- **Cross-agency refusal is a soft 404 (200) with `robots noindex`.** Under Cache Components the shell streams before the request-time lookup; `/listings/D-1048` as a Sarv user returns HTTP 200 with the branded "not in your agency" page (verified with curl). Same deviation already recorded for unknown markets/listings in Phase 2/3; hard 404s need a proxy-level check, tracked for Phase 8
- **Seeded agency password is `datum-demo-2025` for all seven staff accounts.** Seed hashes it with bcryptjs (cost 10); `DATUM_SEED_PASSWORD` changes it at seed time. No password-recovery screen yet (Phase 7 accounts)
- **Step links are plain anchors (StepsNav/SideNav from Phase 1)**, so each step is a fresh server render — no stale client state between steps; client-side prefetching is not needed for six steps
- **The editor creates its draft from `/listings/new`** (address, neighbourhood, district, deal type, area, bedrooms, bathrooms) rather than inserting a placeholder row: the schema's `districtId`/`areaM2`/`currency` stay valid from the first write and the ref is generated inside the agency's market
- **Exchange price line in Inventory drops the repeated "Exchange" word** because the Deal column already names the deal; cash difference shows as "<amount> difference", absent amount as "Straight swap"
- **Side navigation & secondary actions stay text/outline; primary actions use the accent button** (new listing, sign in, save each step, upload, publish). Publish blocked state: warning-tinted row + warn Tag + default-variant disabled button + jump link to the first blocked step
- **Media files are stored raw** (no resizing/EXIF strip yet); the upload gate is MIME whitelist + 6 MB; the Phase 6 media pipeline can re-process from the stored originals
- **`psql` cleanup in e2e strips surrounding quotes from `.env` values** (dotenv strips them, a raw `psql "$DATABASE_URL"` sees quotes as part of the URL); the test removes the property row (cascades media/model) and the `media/<ref>` folder
- **Mobile inventory renders stacked cards** instead of the desktop table: a `min-w-[1040px]` table inside `overflow-x-auto` still widened `document.scrollWidth` under Chromium (measured), and cards are easier to scan at 390

**Gate — `bun run verify`**

- turbo: 24 tasks successful, 0 failed (typecheck 8, lint 8, test 4, build 2, e2e 2)
- unit / integration: 108 tests — contracts 38 (listing-editor 9 new), core 51 (market resolution 6, repository integration 16 incl. workspace scope/create→publish/media + account credentials, sorting 4, model checks 10, file storage 5, job queue 2, publish checks 5, account service 3), ui 4, viewer 15
- pipeline/model state unchanged since Phase 4 (7 READY fixtures processed, D-1046 PROCESSING, D-1022 FAILED); seed re-run before the phase left 14 listings, 5 inquiries, 7 users with password hashes
- e2e: 29 specs — client 19, dashboard 10 (smoke 3, auth 3, workspace 4)
- HTTP auth matrix verified against `next start`: `GET /` 307 → `/login?callbackUrl=%2F`; `GET /inventory` 307 → `/login?callbackUrl=%2Finventory`; `GET /api/session` 401 `{"error":"unauthenticated"}`; wrong password POST credentials 302 → `/login?error=CredentialsSignin&code=credentials`; right password 302 → `/`; `/api/auth/session` then returns `{"user":{"name":"Nima Daneshvar","email":"nima@daneshvar.example","role":"AGENCY_ADMIN","agencyName":"Daneshvar Properties","agencyId":"…"}}`
- scope checks: Daneshvar sees 11 listings (9 live, 2 draft), 4/9 live model coverage (44%), views 7d 1,127 through 23 Dec 2025, model queue D-1046 Processing, attention list flags "No photos uploaded" on published listings; Sarv sees 3 listings; `/listings/D-1048` as Sarv → 200 soft-404 with `robots noindex` + "not in your agency"
- create→publish e2e: draft `D-105x` (RENT, District 2), exchange pricing blocked without terms with "Describe what the owner will accept in exchange.", exchange saves with terms + cash difference, rent full deposit saves (monthly empty), photo uploads through `/api/media` signed link and loads in the thumbnail, Publish checklist all Done, publish flips status to Live, public link appears; cleanup restores 14 properties and removes `media/<ref>`
- screenshots (production build, full page, `problems: []`, `overflow: false`): `docs/screens/phase-5/login-1440.png`, `login-390.png`, `overview-1440.png`, `overview-390.png`, `inventory-1440.png`, `inventory-390.png`, `editor-390.png`, `editor-location-1440.png`, `editor-pricing-1440.png`, `editor-publish-1440.png`
- visual review (downscaled crops, vision): sign-in button switched to the accent primary variant (was default outline) and copy tightened; map height raised 280 → 320 px; dashboard map worker was missing in `apps/dashboard/public/maplibre/` (console "Worker failed to load") → sync script now targets both apps and dashboard dev/build run it; Inventory exchange cell repeated "Exchange" next to the Deal column → `inventoryPriceLines` formats "Straight swap"/"<amount> difference"; mobile inventory 390 widened the page to 1024 px via the min-width table → stacked card list at <961 px (verified 0 overflow); publish blocked row low salience → warn-tinted row + Blocked Tag + jump link to the blocked step + default-variant disabled button; editor step nav, map pin drop, pricing form and publish banner checked visually after fixes

**Not built yet**

- Model upload UI / 3D queue screen (Phase 6); level-label editing and revision history (Phase 6); listing archive/delete, inquiry inbox (Phase 7); Persian copy + RTL, saved searches, phone OTP for clients (Phase 7); SEO hard 404s and abuse rate limits (Phase 8); Java adapter behind the new Account/Workspace ports (Phase 9)

## Phase 6 — Dashboard model + admin (24 Dec 2026)

Spec: `docs/specs/phase-6-model-admin.md`.

**Shipped**

- Additive migration `20261224140000_model_revisions_fallback` (SQL via psql + `db:generate`): `ModelFallback` enum + `property_models.fallbackRule`, `model_revisions` table (property cascade, model set null, keys/metrics snapshot per replaced revision). Pipeline `--replace` archives the previous row and bumps revision (new `r<n>` folder); plain `--all` keeps revision/keys (`r3` for D-1042) stable
- `@datum/core`: editor `modelDetail` (metrics, keys, fallbackRule, defaultView, author/uploader, levels, revisions); `saveModelLabels`, `saveModelSettings` (merges `preset` into defaultView JSON), `removeModel` (transaction + storage cleanup of current and archived keys); `evaluateModelReport` (5 derived checks, 3 tests); Platform port/adapter/service (`agencies`, `setAgencyStatus`, `markets`, `updateMarket`); market-driven filtering inside `countByCountry`/`listPublished`/`searchPublished` so disabled deal types vanish from chips, cards, pins, match counts, featured and agency pages; 2 integration tests (editor model detail/labels/settings/remove on temp storage; platform agencies/status/markets + EXCHANGE toggle restores in finally)
- `@datum/contracts`: `model-editor.ts` (presets, fallback rules, label/settings schemas) + `platform.ts` (market admin + agency status schemas) + `phase6.test.ts` (4)
- Seed: platform admin `platform@datum.example` (Darya Tehrani, PLATFORM_ADMIN, no agency) — 8 users
- Dashboard: platform admin redirected from workspace layout to `/agencies`; `(platform)` route group (guarded layout, PlatformNav with Brand + Agencies/Markets + sign out, instant=false); `/agencies` (ledger table ≥961 px + cards at 390, Verified/Pending/Suspended Tags, verified date, Verify/Suspend server actions, invite-only/rate-limited registration callout); `/markets` (per-market client form with all Country fields + enabled deal-type checkboxes, Save market action, status/error line); Editor **3D model step** between Media and Publish (no-model upload, status header with Refresh link while PROCESSING, FAILED reason alert, derived checks list Done/Blocked, read-only signed poster + three stills preview, default view + fallback rule settings, editable storey labels table, revision history with archived rows, replace upload, remove with file cleanup); upload server action stores temp upload, runs `bun scripts/model-process.ts … --ref REF [--replace]` (async execFile, cwd repo root), removes temp, treats READY or changed FAILED as success, returns pipeline output otherwise; `next.config.ts` server action body limit 32 MB (default 1 MB 413'd the 3 MB broken fixture); editor banner "Model updated." / "Model removed from this listing."
- Client: `AgencyBlock`/`AgencyHeader` show "Agency suspended" (danger) for SUSPENDED instead of "Pending review"; verified mark on listing header already followed status; search/counts/hiding wired through core
- e2e: dashboard 16 specs — added `platform.spec.ts` (4 serial tests: closed routes + staff bounce; platform admin agencies/markets; suspend→client mark cleared + "Agency suspended"→verify restores; EXCHANGE off→11 of 11/no Vanak/no "Exchange"→on restores 12 of 12) with client prod server started once per file on :3100 and killed in afterAll; workspace.spec added 2 (full 3D model broken→replace→labels→settings→history→remove flow; seed processing D-1046 state). `cleanupListing` removes `.storage/models/<ref>` + `.storage/uploads/<ref>`

**Decisions and deviations, recorded on purpose**

- **The 3D model step persists default view and fallback rule on the model row, while the public stage still opens on its fixed Exterior preset and falls back to the stills gallery.** Honouring HIDE / PDF-only and the chosen default preset inside `@datum/viewer` is carried with the Phase 7 viewer/contact pass; the editor workflow and storage are complete
- **Upload processing runs the Phase 4 CLI as a child process from the dashboard server action** (it needs bun + Chromium for the poster/stills). Local-first: the host must have both; Phase 9's Java adapter replaces this call behind the same service seam. A validation failure lands as FAILED with its reason; a transport crash returns the pipeline detail as an inline error and leaves the row untouched (the action checks processedAt/fileName/status change)
- **Checks list is derived from stored measurements** (`evaluateModelReport`): geometry vs 120,000 triangles, Draco size vs 8 MB, atlases/max edge, levels detected, poster + three stills recorded. The CLI's origin/bounds check is not re-proved from the row and is not claimed; FAILED rows show the recorded failureReason
- **Revision history snapshots replaced rows into `model_revisions`; files of old revisions stay under their `r<n>` folder** so the history is real; `removeModel` deletes current + archived rows and every stored file (model, source, poster, captures, fallback plan)
- **Agency suspension clears the verified mark only.** Listings remain visible as unverified (agency page reads "Agency suspended"); suspended staff can still sign in — account suspension/recovery is Phase 7. `verifiedAt` becomes now on each Verify and is cleared otherwise (seed dates restored by the final reseed)
- **The platform admin gets its own `(platform)` shell** instead of a workspace nav section; staff visiting `/agencies`/`/markets` bounce to `/`; the workspace layout sends a platform admin (no agencyId) to `/agencies` so `/` never loops into `/login`
- **Market edits hide disabled deal types at the repository level** (count/list/search intersect `Country.enabledDealTypes`); an explicit `?deal=DISABLED` returns empty; counts and match copy move together (12→11)
- **Platform e2e is serial in one worker and owns the client server on :3100** for cross-app checks; parallel workers were killing each other's server (ECONNREFUSED). `/agencies` counts are not asserted (workspace specs create/cleanup drafts concurrently)
- **Next RSC escaping**: raw search HTML encodes quotes as `\"`, so assertions use visible text markers + occurrence counts. Uncontrolled `<select defaultValue>` does not update on RSC re-render → `ModelSettingsForm` keyed by its persisted values; model e2e waits on the server action POST response + reload before asserting persisted settings
- **`next.config.ts` server action body limit raised to 32 MB** (Next default 1 MB rejected the 3 MB over-budget fixture with HTTP 413); the upload action still caps GLBs at 16 MB
- **Agencies mobile uses stacked cards below 961 px** — the min-width table in `overflow-x-auto` again widened the document to 1024 px under Chromium (measured); fixed before the final screenshots. Copy switched "office(s)" → "agency/agencies" after vision review; registration stays invite-only with the rate-limited note

**Gate — `bun run verify`**

- turbo: 24 tasks successful, 0 failed (typecheck 8, lint 8, test 4, build 2, e2e 2)
- unit / integration: 117 tests — contracts 42 (phase6 4 new), core 56 (market resolution 6, repository integration 18 incl. 2 Phase 6 tests, sorting 4, model checks 10, file storage 5, job queue 2, publish checks 5, account service 3, model report 3), ui 4, viewer 15
- e2e: 35 specs — client 19, dashboard 16 (smoke 3, auth 3, workspace 6, platform 4)
- model e2e verified the full loop: broken GLB → FAILED + reason + blocked geometry check + no poster → replace with valid fixture → READY + 5 Done + loaded poster/3 stills + r2 current + r1 archived (Failed, replaced) → label `Ground · lobby` persists after reload → preset `plan` / fallback `HIDE` persist after reload → remove clears model + files; seed D-1046 shows Processing + Refresh link; cleanup leaves 14 listings
- platform e2e verified: closed routes (anon 307/login, API 401; staff bounced), platform sign-in → `/agencies` + `/markets`, Daneshvar rows + note; Suspend → client listing loses "Verified agency", agency page shows "Agency suspended" → Verify restores; EXCHANGE off → client `/ir/search` 11 of 11, no Vanak Circle, zero "Exchange"; on → 12 of 12 with listing + Exchange option
- screenshots: `docs/screens/phase-6/{agencies-1440,agencies-390,markets-1440,markets-390,model-1440,model-390}.png` — all 200, overflow false, problems []
- final state after the gate: `bun run db:seed` + `model:process --all` → 14 properties, 5 inquiries, 8 users incl. platform admin, 7 READY models with processed keys/stills; verifiedAt back to seed dates; no servers running

**Not built yet**

- viewer honouring fallback rule HIDE / PDF-only and stored default preset (carried to Phase 7 viewer pass); agency public registration form (invite-only note now) and account suspension enforcement (Phase 7); inquiry inbox + contact loop, Persian/RTL, saved searches, phone OTP (Phase 7); SEO hard 404s, rate limits, observability (Phase 8); Java adapters behind the new Platform/Account/Workspace ports (Phase 9)

## Phase 7 — Contact loop, saved, compare, locales (in progress, 24 Dec 2026)

Spec: `docs/specs/phase-7-contact-loop-locales.md`.

**Shipped so far**

- Inquiry inbox (core agency-scoped queries + reply notes + status actions, dashboard /inquiries list + detail, live nav count) and 4-per-IP+phone/10-minute client inquiry rate limit (core createRateLimiter, 2 tests).
- Client account core (PhoneOtp migration + model, SmsProvider port + dev file/console provider, OTP HMAC/TTL/attempts, findOrCreateClient, favorites merge/list/remove, saved searches, inquiry history) and client surface (signed HMAC session cookie, /[country]/account with OTP request/verify, MergeSaved localStorage merge, saved listings/searches/inquiry history, sign out; ListingActions save + compare controls; /[country]/compare URL-driven 4-ref comparison; signed-in SaveSearchForm).
- SEO/sharing: metadataBase + per-route generateMetadata (home, search, property, agency, compare, account noindex, not-found), OG cards via /api/og ImageResponse (market/listing/agency, palette literals), sitemap.ts, robots.ts, error.tsx 500 page, not-found metadata.
- e2e: client account.spec (2: OTP save merge/sign-out/sign-in/save search; compare shareable + cap), seo.spec (1: metadata/OG PNG/sitemap/robots/404/account noindex); dashboard workspace inbox tests (2); platform EXCHANGE test made independent of parallel temporary listings; dashboard Playwright expect timeout 10 s; browse inquiry confirmation locator scoped to div[role=status].

**Verification**

- `bun run verify`: 24 tasks successful, 0 failed. Unit 124 (contracts 44, core 61, ui 4, viewer 15). E2E 40 (client 22, dashboard 18).
- Screenshots: `docs/screens/phase-7/{account-1440,account-390,compare-1440,compare-390,og-D-1042,og-daneshvar-properties}.png` — all 200, no overflow, no console errors; vision review of OG listing card, compare row and account phone form clean.
- Final state after gate: db:seed + model:process --all → 14 properties, 5 inquiries, 8 users, 0 phone_otps, 0 favorites; no servers running.

**Still open**

- Persian pass (`fa` copy across client routes, Vazirmatn/RTL audit incl. Persian digits for copy vs Latin refs/coords/model metadata, RTL Playwright snapshots) and Phase 7 close-out once that lands.


## Phase 8 — Hardening & deploy (25 Dec 2026)

Spec: `docs/specs/phase-8-hardening-deploy.md`; operations: `docs/runbook.md`.

**Shipped**

- Vercel projects `datum-client` and `datum-dashboard` (Root Directory apps/client, apps/dashboard; build `db:generate` + app build; Node 24.x) connected to GitHub `alikouhfr/datum` main. Live: https://datum-client.vercel.app and https://datum-dashboard-six.vercel.app (note: `datum-dashboard.vercel.app` is an unrelated Framer site, Vercel's assigned production alias is `-six`).
- Prisma Postgres managed DB (`datum-db`) migrated via `db:deploy` and seeded (14 properties / 5 inquiries / 8 users); model rows reprocessed so keys match S3.
- Amazon S3 (`datum-assets`, bucket `datum-assets-75be398f405a`) through Vercel OIDC, new core `S3FileStorage` adapter behind the FileStorage port + `scripts/sync-storage.mjs` (45 objects synced), env-driven fallback to local disk.
- Security headers on both apps, Auth.js secure cookies in production, failure-only login throttle (5/10 min per IP+email) with password/email caps, media/model upload throttles per agency, inquiry limiter already present.
- Client `Tag` stage tone fixes dark-stage ref tag contrast; client and dashboard 500 error pages; Lighthouse budgets `.lighthouserc.json` wired in GitHub Actions `.github/workflows/ci.yml`; runbook, `.env.example`, README updated; GitHub repo description + topics + full history pushed.

**Verification**

- Local `bun run verify`: 24 successful, 0 failed; unit 124; e2e 40 (client 22, dashboard 18).
- Production smoke 16/16 (client home/search/property/compare render, poster/GLB from S3 via signed URL, OG PNG, robots, sitemap, dashboard login → overview/inventory/inquiries, zero console errors, headers present).
- Lighthouse desktop, production: home 97/100/100/100, search 96/100/100/100, property 91/100/100/100 (performance/accessibility/best-practices/SEO); LCP 444/852/1379 ms; CLS 0/0/0.02; all budgets pass.

**Deferred (recorded in runbook gaps)**

- Tehran-network smoke probe (must be run from Iran/user side; production URLs are public, no geo-block).
- Persian/RTL copy pass + both-locale Playwright run (Phase 7 remainder); real SMS provider (OTP codes only go to serverless `/tmp` log); dashboard model upload cannot spawn Chromium/Bun on Vercel (workstation pipeline + sync-storage workaround); shared rate-limit store; custom domains; demo credentials live on public dashboard.
