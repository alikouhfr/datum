# Datum

A real-estate marketplace that starts in Tehran: a public client app, an agency dashboard and a platform admin layer. Two Next.js 16 apps on one Postgres, with a Java-service seam planned behind repository ports.

Status: **Phase 3 — Client browse** complete: `/ir` home, `/ir/search` with URL filters and a MapLibre map kept in sync with the ledger, `/ir/property/[ref]` with the stage slot, model record, entrance pin + metro marker and an inquiry form that writes to Postgres, and `/ir/agency/[slug]`. Client `:3100/` · system sheet `:3100/style`. The ten-phase plan is in `docs/proposal/02-phases.md`; the phase log is `docs/QA.md`; per-phase specs are in `docs/specs/`.

## Layout

```
apps/client             public marketplace (Next 16, port 3100)
apps/dashboard          agency + platform admin (Next 16, port 3101)
packages/config         tsconfig base, ESLint rules, Vitest base
packages/contracts      zod schemas, error codes (Phase 2)
packages/core           ports + services, the Java seam lives here (Phase 2)
packages/db             Prisma 7 schema, migrations, seed (Phase 2)
packages/ui             tokens, fonts, icons, components (Phase 1)
packages/viewer         three.js property stage (Phase 4)
packages/maps           MapLibre wrapper (Phase 3)
scripts                 shot.mjs (screenshots), sync-maplibre-worker.mjs, future pipeline tools
docs/proposal           the proposal, schema draft, phases, prototype, exports
docs/specs              per-phase specs written before code (phase-3-client-browse.md)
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
bun run db:seed                                   # IR + TR markets, 14 listings, 2 agencies
bun run db:ping
bun run dev                                       # client :3100 · dashboard :3101
```

`bun run db:seed` is idempotent: it wipes and reinserts the seed set. The seed clock is 23 Dec 2025, matching the prototype.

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

## Environment

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection; loaded from the repo root `.env` by the apps, Prisma and scripts |
| `AUTH_SECRET` | Auth.js signing secret |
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
