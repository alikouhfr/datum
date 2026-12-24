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
