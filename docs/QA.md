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
