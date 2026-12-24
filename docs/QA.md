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
