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
