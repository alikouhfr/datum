# Phase 5 — Dashboard core

Source of scope: `docs/proposal/02-phases.md` Phase 5. Constitution rules apply (route-private
`_components/` + `_lib/`, `*.types.ts` beside components, arrow functions, `type` over
`interface`, explicit return types, server actions in `"use server"` files, auth-gated routes
`export const instant = false`).

## Outcome

An agency signs in, sees its overview, filters its inventory, creates a listing, edits it across
six steps (Basics, Location, Specs, Pricing, Media, Publish), publishes it, and never sees
another agency's data — every query is scoped by `agencyId` from the session.

## Auth (Auth.js 5 beta.32, credentials)

- Edge split: `src/auth.config.ts` (trustHost from `AUTH_TRUST_HOST`, jwt sessions, pages signIn
  `/login`, jwt/session callbacks carrying `{ userId, agencyId, role, agencyName }`, no providers)
  is the only auth module imported by `src/proxy.ts`.
- `src/auth.ts`: `NextAuth({ ...authConfig, providers: [Credentials(...)] })`; `authorize`
  calls `core.account.verifyCredentials(email, password)` — `@datum/core` AccountService
  (bcryptjs compare against `User.passwordHash`, rejects deleted / CLIENT / hash-less rows,
  records `lastLoginAt`). Credentials provider runs on Node.
- `src/types/next-auth.d.ts`: `interface` augmentation of `Session.user` + `User` (the repo's
  type-alias rule is switched off for this file only). The `JWT` interface comes from
  `@auth/core/jwt` behind `next-auth/jwt`'s re-export, so the callbacks type token claims with a
  local `SessionClaims` cast instead of augmenting JWT.
- `src/proxy.ts`: `export const proxy = auth((request) => ...)`. `/api/auth/*` passes; other
  `/api/*` return 401 JSON without a session; `/login` passes unless signed in (then `/`);
  every other page redirects 307 to `/login?callbackUrl=<path+query>` without a session.
  Matcher excludes `_next/static`, `_next/image`, favicon.
- Login page: server page reads `callbackUrl` (or legacy `from`) and hands it to `LoginForm`
  (client); `safeTarget` in `shared/lib/safeTarget.ts` only allows same-origin relative paths.
  `signIn("credentials", { redirect: false })` then `window.location.assign(target)`; wrong
  credentials show "That email and password do not match an agency account."
- Seed: all seven agency accounts get a bcrypt hash of `datum-demo-2025`
  (`DATUM_SEED_PASSWORD` overrides).
- `/api/session` returns the session user or 401 (protected API sample for the auth matrix).

## Workspace shell

- Route group `src/app/(workspace)/`: `layout.tsx` calls `requireWorkspace()` (session → agency
  identity + nav counts, React `cache` per request; redirects to `/login` if absent), renders the
  SideNav (`WorkspaceNav` client leaf uses `usePathname`; Overview, Inventory count, 3D queue
  count, Inquiries count, Agents disabled), top bar (agency · country, user name, initials,
  sign-out form posting a `signOut` server action) and `main`.
- `login` lives outside the group so it has no shell; `app/not-found.tsx` is the branded refusal
  for missing/foreign listings.

## Core additions (`@datum/core`)

- Ports: `AccountRepository` (`findByEmail`, `touchLogin`), `WorkspaceRepository`
  (`identity`, `navCounts`, `overview`, `inventory`, `districts`, `findEditor`, `createDraft`,
  `updateBasics`, `updateLocation`, `updateSpecs`, `updatePricing`, `addMedia`, `removeMedia`,
  `setPublished`), Prisma adapters for both.
- `AccountService.verifyCredentials`; `WorkspaceService` (normalises pricing per stored deal
  type, derives `pricePerM2Amount` for SALE / PRE_SALE, clears it for the other types, routes
  media bytes through the `FileStorage` port at `media/<ref>/<uuid>.<ext>`, publishes only when
  `evaluatePublishReadiness` passes).
- `services/publishChecks.ts`: pure checklist (`basics`, `location`, `specs`, `pricing`, `media`)
  shared by the Publish step and `publish`.
- `createCore(db, { storage? })` gains `account` + `workspace`; `FileStorage` gains `remove`.
- Overview figures: live/total/draft listings, views 7d (7 days ending at the latest
  `listing_daily_stats.day` present for the agency), model ready / ready-on-live / processing
  / failed, open (NEW+OPENED) and new inquiries; district counts; needs attention (pin missing,
  no photos, pricing incomplete for the deal type, failed model; drafts with no blockers read
  "Draft ready to publish"); model queue (PROCESSING / FAILED / MISSING models).

## Contracts (`@datum/contracts/listing-editor.ts`)

- `listingBasicsInputSchema`, `listingLocationInputSchema`, `listingSpecsInputSchema` (floor ≤
  floorsTotal), `listingPricingInputSchema` (deal-type pricing rules), `inventoryFilterSchema`
  + `parseInventoryFilters`. Optional fields normalise `""`/spaces to `undefined` with
  `.optional()` at the END of each chain; pricing amounts are minor-unit digit strings produced
  by `majorToMinorText`.

## Routes

| Route | Content |
|---|---|
| `/login` | Sign-in form |
| `/` | Overview: Figures (Live listings, Model coverage, Views 7 days, Open inquiries), Inventory by district (BarList), Needs attention, Model queue |
| `/inventory` | GET-filtered table (Search, Status, Deal, District) with counts, tags, compact deal price lines (exchange shows "Straight swap" or "<amount> difference"), mobile card list below 961 px |
| `/listings/new` | Create draft form (address, neighbourhood, district, deal type, area, bedrooms, bathrooms) → redirect to editor |
| `/listings/[ref]?step=basics|location|specs|pricing|media|publish` | StepsNav + active step form; saved banner via `?saved=1`; Publish step checklist + publish bannered by `?published=1` |

- Server actions in `(workspace)/listings/_lib/listingActions.ts`: `createListingAction`,
  `saveBasicsAction`, `saveLocationAction`, `saveSpecsAction`, `savePricingAction`,
  `uploadMediaAction`, `removeMediaAction`, `publishListingAction`; state shape
  `ListingActionState` in `listingAction.types.ts`; `useActionState` in each client form.
- Location step embeds `@datum/maps` `MapView` with a new optional `onPick(point)` prop
  (`MapCanvas` `map.on("click")`) to drop the entrance pin; coordinates remain editable inputs.
- Media step uploads JPEG/PNG/WebP via the storage adapter (`/api/media/...` signed route,
  HMAC keyed by `AUTH_SECRET`, same `.storage` root), lists signed thumbnails, removes files.
- `@datum/maps` MapLibre worker is now synced into both apps' `public/maplibre/` by
  `scripts/sync-maplibre-worker.mjs` (dashboard `dev`/`build` run it too); `apps/dashboard/public/maplibre/`
  is gitignored and eslint-ignored.

## Acceptance

- Auth matrix: 307 pages, 401 APIs, 302 wrong and right password, session carries agency claim.
- Agency isolation: Sarv account sees 3 listings; `/listings/D-1048` (Daneshvar draft) refuses
  with the branded not-found body + `robots noindex` (soft 404 status 200 under Cache Components,
  same deviation as the client not-found routes — tracked for Phase 8 hard 404s).
- Create → edit every step → exchange pricing validation fails without terms → rent full
  deposit → photo upload → publish works end to end; the e2e removes the created listing and its
  storage folder afterwards; `@datum/dashboard#e2e` depends on `@datum/client#e2e` so the
  client's fixed 12-listing assertions never race the extra listing.
- 1440 and 390 screenshots for login, overview, inventory, editor steps; no overflow / errors.
