# Datum — proposal for a Tehran real-estate platform

This document is the decision record for a two-app real-estate product: a multi-country marketplace with a public client app and an agency dashboard. It covers the brand, the feature set, the stack, the data model, the 3D and map pipeline, the design system, the component list, the folder structure, the road to a Java backend later, and the answers you gave on 23 Dec 2025.

Three files ship with it:

- `prototype/index.html` — the screen board. Start here.
- `prototype/screens/client-property.html` — the flagship page: 3D model, section cut by level, map pin.
- `01-schema.prisma` — the Prisma draft, commented where it matters for the Java handoff.

Section 14 records the answers you gave on 23 Dec 2026 and what each one changes in the build. Where an answer changed a section above, the section itself has been rewritten.

---

## 1. Brand

**Name: Datum.** A datum is the fixed surface a surveyor measures everything against. It fits a product whose claim is that every listing carries a measured area, a price per m², a pin and a model. It is short, it reads the same in Persian and English, and it does not sound like a portal.

Alternatives I rejected:

| Name | Why not |
|---|---|
| Parcel | Common in logistics and land-record products; no relation to the 3D/measurement idea. |
| Masahat (مساحت, area) | Too literal. It says "area" but the product also sells rent and pre-sale. |
| Naghsheh (نقشه, plan/map) | Spelling and pronunciation split for English speakers; narrows the product to maps. |

**Mark.** A triangle resting on a baseline inside a square frame. It is the survey benchmark sign, drawn with the same 1.7 stroke as the type weight. No gradient, no swoosh, one colour. The wordmark is `DATUM` set in Archivo, width 114, weight 640.

**Voice.** Short declaratives. Numbers before adjectives. A missing fact is stated as missing, not smoothed over.

- Listing subtitle: "185 m² · 3rd of 6 · built 2019", never "spacious sunlit home".
- A listing without a model carries the label "No model". That is a feature, not an embarrassment.
- Upload error: "Model failed: textures stayed above 80 MB after transcode. Re-export with a 2K atlas." It names the problem and the recovery.
- Banned from product copy: "dream", "nestled", "vibrant", "discover", "your perfect", "in the heart of".

**Markets and locale.** Iran is the first market and Persian is the default locale, not a translation layer. A country row drives everything a market changes: currency and its minor unit, default locale and text direction, the deal types it supports, and its map provider. The client app carries a market picker in the header, fed by the active countries in order; choosing one reloads the app under that country's prefix (`/ir/...`, later `/ae/...`) with its currency and locale. The prototype stays English and Iran-only to keep review readable; the token system uses logical properties and the design-system sheet carries the Persian specimen and the market picker.

**Domain and trademark.** Check `datum.ir` and the Iranian trademark register before we print the name anywhere. If `Datum` is taken, `Benchmark` carries the same meaning with the same mark.

---

## 2. Product shape and users

Two Next.js apps and one shared core.

| App | Who uses it | Job |
|---|---|---|
| Client app | Buyers and tenants in the active markets, mostly on phones | Compare listings across agencies on hard facts, inspect the model, check the location, contact the agency that listed the property |
| Agency dashboard | Agents and office managers, plus the platform team, on desktop | Each agency manages its own listings, models, inquiries and coverage; the platform team verifies agencies and configures markets |

The client app is a marketplace from day one: many agencies list into it, every result and property page names the agency that listed the property, and an inquiry reaches that agency only. Browsing is public and anonymous. The dashboard is behind Auth.js with `PLATFORM_ADMIN`, `AGENCY_ADMIN` and `AGENT` roles, the last two scoped by `agency_id`, plus a `CLIENT` role for saved listings and inquiry history. Agencies start `PENDING`; the platform team flips them to `VERIFIED`, which is what puts the mark beside their name.

Both apps share `packages/contracts` (zod schemas and DTOs), `packages/core` (services and repository ports), `packages/ui` (tokens and primitives), `packages/viewer`, and `packages/maps`.

---

## 3. Features

### Client app

**P0**

- Market picker in the header: the list of active countries in order; choosing one reloads the app under that country's prefix with its own currency, locale and deal types.
- Search with filters: deal type (sale, rent, pre-sale, and exchange where the market enables it), district, area range, price range, bedrooms, model available. Results list and map stay in sync.
- Property page: 3D model with section cut by level and three camera presets, entrance pin and metro walk time, spec plate, price breakdown, model renders, model record, and the agency that listed it (name, agent, verification mark).
- Persian and English, RTL by default for `fa`; currency formatted from the country row: Toman has no minor unit, dirham or dollar has two.
- Exchange listings show what the owner will accept and the cash difference when there is one, with no price-per-m² figure.
- Save listings to a shortlist (local until sign-in, account after).
- Inquiry form that creates a lead on the agency's dashboard.
- Floor plan and stills fallback when WebGL is unavailable.

**P1**

- Compare up to four listings on the same fields.
- Saved searches with a weekly digest.
- Share card with an Open Graph image rendered from the model's poster.
- Account with phone + OTP.
- Agency profile page (`/{country}/agency/[slug]`) listing everything that agency has published.

### Agency dashboard

**P0**

- Email + password sign-in; every query is scoped by `agency_id`.
- Platform admin view: agency verification queue (`PENDING` to `VERIFIED`) and market settings (currency, minor unit, locale, direction, enabled deal types, map provider).
- Inventory table with status, model state, views and filters.
- Listing editor: basics, location (map pin), specs, media, 3D model, pricing, publish.
- Model workflow: upload checks, preview, level mapping, default view, fallback rule, revision history.
- Overview: live listings, views, model coverage, needs-attention list, model queue.
- Inquiries inbox with status (new, opened, replied, closed).

**P1**

- Team roles and per-agent listing ownership.
- Views per listing per day (rollup table exists from day one).
- Bulk actions: republish, re-run model checks.
- Audit log.

### Out of scope for v1

Payments and escrow, mortgage or rent-increase calculators (they need bank rate feeds), automated valuation, in-app chat, native mobile apps, CRM integrations. Each of these adds a dependency we cannot verify in a first release.

Multi-country is not on this list: the Country row and the route prefix are in from day one, and a second market ships by adding its countries, districts and config, not by branching the code.

---

## 4. Information architecture and routes

**Client app** (`www`)

Every client route sits under a country prefix. `/` resolves the market from the remember-cookie, then the `Accept-Language`/edge country header, then the default (`ir`), and redirects.

| Route | Type | Notes |
|---|---|---|
| `/` | Redirect | 307 to the resolved market home |
| `/[country]` | Static shell + RSC data | Market home: search entry, featured model, latest listings |
| `/[country]/search` | RSC, dynamic | Filters live in the URL (`deal`, `district`, `area`, `price`, `model`, `q`, `sort`) |
| `/[country]/property/[ref]` | RSC, dynamic | One listing; ISR with revalidate on publish |
| `/[country]/agency/[slug]` | RSC, dynamic | Everything an agency has published (P1) |
| `/[country]/compare` | Client, reads URL | Up to four refs |
| `/[country]/saved` | Client, behind sign-in | Shortlist |
| `/sign-in`, `/account` | RSC + action | Outside the market prefix; phone OTP later, email magic link first |
| `/[country]/rent`, `/presale`, `/exchange` | Redirect to `/[country]/search?deal=` | Keeps printed links alive; exchange only where the market enables it |

**Dashboard** (`office`)

| Route | Type | Notes |
|---|---|---|
| `/login` | Static | Auth.js credentials |
| `/overview` | RSC, dynamic | Every dashboard route sets `export const instant = false` under Next 16 Cache Components |
| `/inventory` | RSC + client filters | Table of listings |
| `/inventory/[id]` | RSC + actions | Editor; tabs are sections of one form |
| `/inventory/new` | RSC + action | Creates a draft, then redirects to the editor |
| `/models` | RSC | Queue, failures and processing states |
| `/inquiries` | RSC | Inbox |
| `/team`, `/settings` | RSC | P1 |
| `/agencies` | RSC | Platform admin: verification queue and agency status (P1) |
| `/markets` | RSC | Platform admin: country rows, currency, locale, enabled deal types, map provider (P1) |

Deployment: two Vercel projects for now (Q8), `datum.ir` and `office.datum.ir`. Production builds self-host three.js, MapLibre, fonts and icons instead of calling CDNs, so the client app stays portable to an Iranian Node host if Vercel access becomes a problem.

---

## 5. Stack

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript strict | RSC covers reads, server actions cover writes; no separate data layer needed yet |
| Styling | Tailwind 4 with CSS-first tokens, shadcn 4 on Radix with `--rtl` | shadcn 4 emits logical utilities, which is the only sane way to ship RTL; vendored primitives get codemodded to the repo's arrow-function rule |
| Database | Postgres 18, Prisma 7.10.1 with `@prisma/adapter-pg` | Pin CLI and client to the same version; Prisma 8 is still a release candidate |
| Auth | Auth.js 5 (`5.0.0-beta.x`), three-file Edge split (`auth.config.ts`, `auth.ts`, `proxy.ts`) | The only stable App Router option today |
| Contracts | zod 4 schemas in `packages/contracts` | Shared by forms, server actions, and the future HTTP adapter; OpenAPI is generated from them |
| Markets & money | Country row drives currency, minor unit, locale, direction and deal types; `Intl.NumberFormat` formats every amount | One formatter, no per-country branches; adding a market is a row plus its cities |
| 3D | three.js 0.188 via `@react-three/fiber` and `@react-three/drei` | Declarative scene graph for the viewer; plain three in the offline render script |
| Map | MapLibre GL JS 6 (no token style: CARTO Positron) | Keyless start; provider can swap behind the wrapper |
| Icons | `@tabler/icons-react` 3, 16px, stroke 1.75 | Matches the house convention; 54 icons extracted for the prototype |
| Fonts | Archivo (variable width + weight), Azeret Mono, Vazirmatn | Loaded with `next/font/local` from `packages/ui/assets/fonts` |
| Tests | Vitest (unit, contracts), Playwright (flows, RTL screenshots, geometry probes) | The gate chain is `tsc`, lint, unit, build, Playwright |

I am not proposing tRPC, React Query or a state library. RSC and server actions cover reads and writes; the few client interactions (filters, compare, viewer) keep state in the URL or one reducer. A client cache library would add a second source of truth before we have a backend to make it necessary.

**Repo conventions** (applies to every package): arrow functions only, including components; `type`, never `interface`, except the Auth.js session augmentation file; a component file holds component logic and UI only, with types in `src/types`, hooks in `src/hooks`, constants in `src/constants`, helpers in `src/utils`; comments only where a decision is non-obvious.

**Hosting (Q8).** Both apps deploy to Vercel for now. That keeps the deploy simple and means the code uses stock Next and Node APIs only, with three.js, MapLibre, fonts and icons self-hosted rather than pulled from CDNs. If Vercel access from Iran becomes a problem, the same builds move to an Iranian Node host without a code change; the risk table tracks this.

---

## 6. Data model

`01-schema.prisma` is the draft. The shape:

| Table | Holds |
|---|---|
| `countries` | Market config: the ISO code used in the URL, name, currency and minor unit, default locale, direction, enabled deal types, map provider, active flag, picker order |
| `cities`, `districts` | Cities belong to a country; Tehran and its 22 districts are seeded; filters and slugs |
| `agencies`, `users` | Marketplace tenancy and roles; an agency has a status (PENDING, VERIFIED, SUSPENDED); listings carry `agency_id` |
| `properties` | The listing record: country, deal, amounts in minor units plus ISO currency, exchange note, area, specs, coordinates, status, stats |
| `property_models` | One current model per listing: file key, status, budgets, default view, captures, revision |
| `model_levels` | Level node, index, storey label, units, area; read from GLB node names |
| `media` | Photos, floor plans, renders, model source files |
| `inquiries` | Leads with status and reply timestamp |
| `favorites`, `saved_searches` | Client-side lists |
| `listing_daily_stats` | Views per listing per day |

Decisions that matter later:

1. **IDs are UUIDs generated by the database** (`gen_random_uuid()`), not auto-increment. Hibernate can persist them without a sequence round trip, and old ids never collide when we move data.
2. **Tables and columns are snake_case** via `@@map`/`@map`. Java and SQL see the same names Prisma uses.
3. **Money is `BigInt` in minor units**, never float, with the ISO currency copied onto the listing from its country. Columns are currency-neutral: `price_amount`, `deposit_amount`, `rent_amount`, `price_per_m2_amount`, `service_charge_amount`. Toman stores whole amounts (minor unit 0); dirham, dollar or lira store two decimals' worth of units. A formatter reads the country row and never guesses. Rent with no monthly payment (رهن کامل) is `deposit_amount` set and `rent_amount` null or zero; the rule is enforced in the service. Exchange uses `exchange_note` for what the owner accepts and `price_amount` for the cash difference expected (null or 0 means a straight swap); `price_per_m2_amount` stays null.
4. **Area is `Decimal(10,2)`** in square metres. Price per m² is stored as a derived column so sorting and range filters hit an index; the service recomputes it on any price or area change.
5. **`version Int @default(0)`** on every mutable table. Prisma uses it for optimistic checks now; Hibernate maps it to `@Version` later.
6. **Soft delete** (`deleted_at`) on properties and users. Listings are business records; we never hard-delete.
7. **Timestamps are `timestamptz(3)`.** No naive dates.
8. **Enums are Postgres enums** (`deal_type`, `listing_status`, `model_status`, `agency_status`, `user_role`). Java maps them as strings. `deal_type` gains `EXCHANGE`; which values a market actually offers is data (`countries.enabled_deal_types`), not code.
9. **Coordinates are doubles** on `properties` now. PostGIS can add a `geography(Point)` column later without changing the API.
10. **Event data is rolled up** into `listing_daily_stats`; we do not keep a row per view.
11. **Market scope is data.** Nothing branches on a country code. Queries take a `country_id`; currency formatting, enabled deal types, locale and map provider all read from the country row. A second market is rows in `countries`, `cities` and `districts`.

---

## 7. The backend seam (Java later)

The goal is that swapping the data layer for a Java service touches server code only. No component, route or contract changes.

**Layer map**

```
app/ (RSC, actions, route handlers)
  → packages/core/services       PropertyService, ModelService, InquiryService, StatsService, CountryService
      → packages/core/ports      PropertyRepository, ModelRepository, CountryRepository, GeocodingProvider, FileStorage, JobQueue, Clock
          → adapters/prisma      current implementation
          → adapters/http        Java implementation (fetch to API_BASE_URL)
```

**Selection** happens once, at module load:

```ts
export const propertyRepository: PropertyRepository =
  env.BACKEND_MODE === "java" ? httpPropertyRepository : prismaPropertyRepository;
```

**Every call is scoped.** Public repository methods take a `countryId`; dashboard methods take an `agencyId`; neither is optional, so a marketplace query cannot leak another agency's drafts or another market's listings. The HTTP adapter sends both as query parameters or headers, and the Java service enforces them the same way.

**The port is the contract.** `packages/contracts` defines zod schemas for every DTO; `zod-to-openapi` emits `openapi.json`, which is what the Java team implements. Two things make the seam real rather than hopeful:

- **Port conformance tests.** One Vitest suite runs the same fixtures against `prismaPropertyRepository` and, when `API_BASE_URL` is set, against `httpPropertyRepository`. Both must return identical shapes and error codes. This suite is the acceptance gate for the Java cutover.
- **One error envelope.** `{ code, message, fieldErrors? }` with a closed list of codes (`NOT_FOUND`, `VALIDATION_FAILED`, `CONFLICT`, `FORBIDDEN`, `MODEL_NOT_READY`, `UPLOAD_REJECTED`, `RATE_LIMITED`). The HTTP adapter maps Spring's `ProblemDetail` into it; nothing downstream knows the difference.

**What stays in Next after the cutover.** Sessions and cookies (Auth.js), rendering, caching, the BFF route handlers, signed-URL issuance for uploads. **What moves to Java.** Listing CRUD and search queries, model pipeline orchestration, stats aggregation, inquiry handling. Next forwards a short-lived service JWT plus the acting user id; Auth.js keeps owning the browser session. This is the smallest migration and keeps auth out of Java until it needs to be there.

**Storage.** Models and images live in S3-compatible object storage; the database stores keys only. Local development uses MinIO. Today the upload URL is signed by a Next route; later Java signs it. File access is never through `public/`.

**Java assumptions, stated up front:** Spring Boot 3.x, JPA/Hibernate, Flyway. The initial Flyway baseline is the current Prisma migration set; from cutover day, Flyway owns the schema and Prisma is removed from the runtime (the schema file stays as documentation). Naming already matches (UUID, snake_case, timestamptz, version column).

**Model processing without a backend.** The pipeline (validate, compress, transcode, render stills) runs as a CLI script in v1: `bun run model:process <glb>`. The app only ever sees a `PropertyModel` row and its status. When Java arrives, the same steps move behind `JobQueue` and the CLI becomes a thin client.

---

## 8. 3D models: authoring, pipeline, viewer

**Source format: GLB 2.0 only.** Authored in Blender (or exported from CAD/max). Metres, Y-up, origin at the building entrance, north at −Z. One node per storey named `L01_*`, `L02_*` and so on. This is the file the agency uploads and the only file the platform trusts.

**Budgets, checked on upload:**

| Check | Limit |
|---|---|
| Triangles | 120,000 (target 60–90k) |
| File size after Draco + KTX2 | 8 MB (target under 5) |
| Texture edge | 2048 px, KTX2, at most 6 atlases |
| Levels | One root node per storey, `Lnn_` prefix |
| Origin | Within 0.5 m of the entrance and on the ground plane |
| Materials | One per facade type; no baked lighting needed in the model |

**Pipeline:** type/size check → geometry validation (closed solids, triangle count) → Draco compression → KTX2 transcode → level detection and naming → headless render of the poster and three stills (1280×720, same three.js scene as the viewer) → row status `READY` or `FAILED` with a reason and a recovery hint. Progress is stored on `property_models` so the dashboard can show it.

**Studio credit (Q5).** `property_models.author_name` holds an optional credit, the in-house studio or an external modeller, shown beside the uploading agency. `uploaded_by_id` stays the accountable person.

**Viewer (`packages/viewer`).** Client-only, lazy-loaded, one WebGL context per page. Built with R3F and drei:

- `OrbitControls` with damping, polar limits and a distance clamp so the camera cannot go under the ground.
- **Section cut** by a horizontal clipping plane with a 1px accent rectangle drawn at the cut height. Levels come from `model_levels`, not from guesswork. This is the signature interaction.
- **Presets**: Exterior (30° fov), Street (46°), Plan (top-down, forces a cut at the selected floor), Reset.
- Compass driven by camera azimuth so north stays true while orbiting.
- Readout per level ("Level 03 · 2 units · 92 + 93 m²") announced through `aria-live`.
- Keyboard: level buttons and presets are real buttons; the canvas has an accessible label and a short description.
- Reduced motion: presets snap, auto-rotate stops, the cut still changes.
- **Fallback ladder**: model → poster and three stills → floor plan PDF → the words "No model". WebGL failure swaps in the stills without an error state.

**Accessibility and performance rules.** The poster image is what LCP loads; the viewer mounts after the headline and specs are readable. Target: model chunk under 320 kB gzipped, first render under 1.5 s on a mid-range Android phone. The dashboard preview uses the same component in a read-only mode (`interactive: false`).

**Why R3F rather than plain three in the app.** The scene is a component tree, glTF loading integrates with Suspense, and drei gives us the controls and helpers without a bespoke wrapper. The offline render script stays plain three because it runs in Node with no React.

---

## 9. Map

- **Engine:** MapLibre GL JS 6, wrapped in `packages/maps`. Named imports only (`Map`, `Marker`, `LngLatBounds`); the worker URL is set explicitly with `?url` under the bundler. The prototype loads MapLibre 5.24.2 UMD because it runs without a bundler; the API used by our wrapper is the same.
- **Style:** CARTO Positron (keyless), desaturated in CSS to sit inside the paper palette. It already carries Persian street labels for Tehran. Attribution stays visible on every map.
- **Per market:** `Country.mapProvider` picks the style and geocoder for a market; an empty value uses the keyless CARTO default. The wrapper reads the country row, never a build-time country check.
- **Pins:** 22px square markers (paper fill, ink border, 8px accent centre) instead of the default teardrop; selected pins invert to accent. Metro stations are 10px lozenges with a walk-time label. Pins are DOM markers, so they are focusable and announced.
- **Data entry:** the agent drops the pin on the entrance, then the address is stored. Address-to-point geocoding sits behind a `GeocodingProvider` port whose only implementation right now is the manual pin drop; a provider per market (Neshan or Mapir for Iran) becomes a config value on the country row later, without changing the wrapper (Q4).
- **Clustering:** on the city view, listings cluster by distance; below zoom 12 clusters are off and the individual pins carry their ref.
- **Failure path:** if the style fails to load, the map area becomes a paper plate with the address and "Basemap unavailable", not a blank canvas.
- **Privacy:** exact pin at the entrance by default. For tenanted or occupied listings the agent can switch to an approximate pin (Q6); the flag lives on the listing (`pin_accuracy`), so the client never decides it.

---

## 10. Design system

The thesis in one line: **the listing is a measured record, so the interface reads like a drawing plate, not a brochure.** Ground is a cool gray-green paper, structure comes from ink rules, numbers are mono, and the only dark surface is the stage where the model lives. It refuses the category default of white air, blue accent, rounded photo cards and a centered hero.

**Palette** (measured; full table in the design-system sheet):

| Token | Hex | Role | Contrast |
|---|---|---|---|
| `paper` | `#E4E6E1` | page ground | — |
| `sheet` | `#F2F3EE` | panels, hover rows | — |
| `raise` | `#FBFBF7` | inputs, selects | — |
| `ink` | `#12160F` | primary text | 14.6:1 on paper |
| `ink-2` | `#3A413B` | body copy | 8.4:1 |
| `ink-3` | `#5C635D` | labels, metadata | 4.9:1 |
| `line` | `#C3C7BE` | hairlines | decorative |
| `line-strong` | `#767D74` | control borders | 3.4:1 |
| `accent` | `#DE5120` | fill, selection, markers | 3.2:1 on paper; ink on accent 4.6:1 |
| `accent-text` | `#A0360F` | links and small accent text | 5.5:1 |
| `ok` / `warn` / `danger` | `#28603D` / `#855600` / `#9B2419` | status | 5.9 / 5.0 / 6.3:1 |
| `stage` | `#0F120F` | 3D surface | — |
| `stage-text` / `stage-muted` / `stage-accent` | `#E6E8E0` / `#9AA096` / `#F0703F` | HUD | 15.3 / 7.0 / 6.4:1 on stage |

`accent` is a fill token and never a text colour; `accent-text` is its text-safe sibling. White never sits on `accent` (4.27:1); ink does (4.6:1).

**Type.** Archivo variable carries display and UI through width, not extra families: display at width 112 weight 600 tracking −0.022em, headings at 106–110, body at 100. Azeret Mono carries every measured value (area, price per m², coordinates, triangles, file size, timestamps), tabular, Latin digits. Vazirmatn covers Persian copy. Two families plus one script companion, and no more.

**Form.** 4px spacing base; radii 0 for media and panels, 2 for controls, tags and map chrome, 4 for dialogs only. No shadows; depth comes from ground shifts and the dark stage. Hairlines separate rows; 1px ink rules open sections.

**Icons.** Tabler outline, 16px, stroke 1.75, only where an icon replaces a label or marks a control. No icon toppers, no decorative icon tiles.

**Motion.** One authored moment: the section cut change (180 ms crossfade on the cut plane and readout). Camera presets tween 560 ms cubic ease-out. Everything else is 120–140 ms colour changes. Reduced motion snaps presets and stops the auto-rotate.

**Imagery.** Renders come from the listing's own model. No stock photography of skylines or smiling agents. Where a picture is missing we say so.

**RTL.** Tailwind logical utilities only, no physical left/right anywhere; Vazirmatn for Persian; maps keep their orientation; only directional icons mirror; Persian digits in UI copy, Latin digits for refs, coordinates and model metadata.

**Market and agency chrome.** The market picker is a text button in the header showing the country code and currency (`IR · Toman`), opening a ruled list; no flag rows. Marketplace attribution is one line in the address block (`Listed by Daneshvar Properties`, with the verified mark only when the agency is `VERIFIED`). Exchange listings replace the price line with `Exchange · 2.4 B difference` or `Exchange · straight swap`. Every amount formats from the country row: Toman whole, two-decimal currencies with the market's separators.

The sheet at `prototype/screens/design-system.html` is the working token source, and its swatch table is generated from the same values the CSS uses.

---

## 11. Components

| Group | Components |
|---|---|
| Primitives | `Button` (default, primary, quiet, sm, block), `Segmented`, `Field`, `Input`, `Select`, `Checkbox`, `Tag` (ok, accent, warn, danger, muted, solid), `Rule`, `Link` |
| Data | `LedgerTable` + `LedgerRow`, `DataTable`, `KV` (spec plate), `Figures`, `BarList`, `ProgressLine`, `RecordList`, `Money` (formats minor units in the market currency, mono), `Area`, `DealPrice` (sale / rent / exchange line) |
| Surfaces | `Stage3D` (canvas, HUD, compass, readout, loading, fallback), `StageControls` (presets, level bar), `MapView`, `MapPin`, `MapChrome`, `ModelCard` |
| Feedback | `Skeleton` (matches block heights), `EmptyState`, `InlineError`, `Banner`, `Toast`, `TagState` |
| Navigation | `SiteHeader`, `MobileMenu`, `MarketPicker`, `DashShell`, `SideNav`, `StepsNav`, `RailIndex`, `Breadcrumb`, `AgencyLine` (name + verified mark) |
| Overlays | `Dialog` (confirm destructive), `Sheet` (filters on mobile), `Tooltip` (rare, map labels) |

Every component has a documented state set: default, hover, focus, active, disabled, loading, error, empty where relevant. The prototype's component board shows the live controls; the review checklist is in the design-system sheet.

---

## 12. Folder structure

```
datum/
  apps/
    client/                       Next 16 — public site
      src/app/                    /[country] routes: home, search, property/[ref], agency/[slug], saved, compare
        (site)/                   shared header with the market picker, footer, shell
      src/components/             layout/, market/, property/, search/, account/  (component logic + UI only)
      src/hooks/  src/types/  src/constants/  src/utils/
      src/lib/                    server-only helpers (session, signed URLs, seo)
    dashboard/                    Next 16 — agency app
      src/app/                    /login, /overview, /inventory, /inventory/[id], /models, /inquiries
      src/components/  hooks/  types/  constants/  utils/  lib/
  packages/
    contracts/                    zod schemas, DTOs, error codes, OpenAPI generation
      src/property.ts  src/model.ts  src/inquiry.ts  src/country.ts  src/errors.ts  src/index.ts
    core/                         services and ports (server-only)
      src/ports/                  property-repository.ts, model-repository.ts, country-repository.ts, geocoding-provider.ts, file-storage.ts, job-queue.ts
      src/services/               property-service.ts, model-service.ts, inquiry-service.ts, stats-service.ts, country-service.ts
      src/adapters/prisma/        current implementations
      src/adapters/http/          Java implementations + envelope mapping
      src/env.ts                  BACKEND_MODE, API_BASE_URL, feature flags
    db/                           prisma schema, migrations, seed, generated client (gitignored)
      prisma/schema.prisma  prisma/seed.ts  prisma/migrations/
    ui/                           design system
      src/styles/tokens.css       the single token source (Tailwind 4 @theme maps to it)
      src/components/             primitives, data, feedback, navigation, overlays
      src/icons/                  Tabler re-exports, 16px default
      assets/fonts/               Archivo, Azeret Mono, Vazirmatn (woff2)
    viewer/                       three.js property viewer (R3F), loading, clipping, presets, captures
      src/PropertyViewer.tsx  src/levels.ts  src/cameras.ts  src/clip.ts
    maps/                         MapLibre wrapper, pins, metro markers, fallback plate
    config/                       eslint, tsconfig base, tailwind preset, vitest base
  scripts/
    model-process.ts              validate → draco → ktx2 → levels → poster + stills
    seed-demo.ts                  countries (IR active), 2 agencies, 12 listings, model rows, stats
  docs/
    proposal/                     this proposal, prototype, exports
  turbo.json  package.json  bun.lock
```

Rules that keep this layout honest:

- `packages/core` imports `server-only`; no client component can reach a repository by accident.
- `packages/contracts` has no dependency on Prisma, React or Next. It is the language both the app and the Java team speak.
- Both apps read `tokens.css`; neither defines its own colours.
- The generated Prisma client is gitignored and regenerated on build (`prisma generate && next build`).
- Shadcn primitives, if we vendor any, are codemodded to arrow consts before commit so the lint rule has no carve-out.

---

## 13. The prototype

Open `prototype/index.html` (over HTTP: `cd proposal/prototype && python3 -m http.server 4173`). Eight screens:

1. `client-home.html` — search entry, rotating model plate, latest ledger.
2. `client-explore.html` — ten listings beside a live map; filters, search, sort and row-to-pin selection work.
3. `client-property.html` — the flagship: orbit, three camera presets, section cut 1–6, compass, readout, map with entrance pin and metro, renders generated from the model, model record.
4. `dash-overview.html` — figures computed from the seed set, district bars, attention list, queue.
5. `dash-inventory.html` — twelve-row table with working filters.
6. `dash-property.html` — model workflow: checks, preview, level mapping, publish settings.
7. `design-system.html` — tokens with contrast, type, components, icons, stage and map surfaces, RTL, motion.
8. `index.html` — the board that links them.

What is live: filters, search, map and pin sync, orbit, presets, section cut, stills capture, mobile menu, editor toggles. What is seeded: the twelve listings, prices, views, dates, inquiry count. What is stood in: the building is procedural massing, not a GLB; the viewer API is the one the real loader will use. Notes on versions and CDN dependencies are on the board page.

**After the 23 Dec answers.** The screens were drawn before the market and marketplace decisions: they show one market (Iran) and one agency, and there is no exchange listing yet. The market picker, the exchange price line and agency attribution are recorded decisions that land in M1 and M3; the design-system sheet already carries the picker and the agency line as specimens. The rest of the eight screens still holds.

---

## 14. Decisions (answered 23 Dec 2026)

Your answers are kept below in your words, each followed by what it changes in the build. Sections 1–13 already reflect them.

**Q1. Market and locale.** Iran-first (Toman, Persian RTL, deposit + monthly rent) with English as the secondary locale, or an international product in USD and LTR?
Rec: Iran-first. It changes the data model, the type stack and the copy, so it has to be settled before implementation.
Answer: Iran first but we can witch between countries. i think it would be a good idea to have a list of countries and then selecting the country, will take the app to that country.
Decision: multi-country from day one, Iran the first active market. Change: a `countries` row drives currency, minor unit, locale, direction, enabled deal types and map provider; the client app gets a market picker and a `/{country}` route prefix, with `/` resolving and redirecting; listings carry `country_id` and `currency` (sections 1, 4, 6, 12).

**Q2. Deal types.** Sale, rent, pre-sale — and do we need exchange (معاوضه)? For rent, does رهن کامل (deposit only, no monthly) ship in v1?
Rec (at the time): `SALE`, `RENT` with optional `rentAmount` (covers رهن کامل), `PRE_SALE`; exchange was my suggestion to defer.
Answer: yes, yes, yes
Read as: keep sale, rent and pre-sale; include exchange (معاوضه); ship رهن کامل (deposit only) in v1. Change: `DealType` gains `EXCHANGE`; an exchange listing carries `exchange_note` plus an optional cash difference in `price_amount`, never a price per m²; `rent_amount` stays nullable for full-deposit rentals. Say so if exchange was not part of that yes.

**Q3. Metro and POI distances.** Agent-entered nearest metro and walk minutes, or a provider API?
Rec: agent-entered for v1. Iranian agencies already advertise walk times; an API adds a key and a cost before we can verify coverage.
Answer: for v1 let's go with agen-entered data.
Decision: agent-entered metro and walk minutes. Change: no POI or geocoding API in the first build; the fields live on the listing (`metro_name`, `metro_walk_min`, `metro_distance_m`).

**Q4. Geocoding and basemap provider.** Keyless CARTO plus manual pin drops now, or an Iranian provider (Neshan, Mapir, Balad) for address search and Persian labels from day one?
Rec: manual pins + CARTO for the first build; wire a provider behind `packages/maps` when address search matters.
Answer: let's keep it simple for now but let the app grow in the future.
Decision: keyless CARTO style plus manual pin drops now, provider-ready later. Change: `GeocodingProvider` port with a manual implementation; `Country.mapProvider` becomes the switch when Neshan, Mapir or another provider is added (section 9).

**Q5. Model provenance.** Does the agency upload GLBs, or do we run an in-house studio that authors them and publish an "author" field?
Rec: agency uploads with our validation gate; store `uploadedById` and an optional studio credit. Sell studio work later as a service.
Answer: go as is recommended.
Decision (Q5): agencies upload GLBs through our validation gate. Change: `uploaded_by_id` on the model row plus optional `author_name` for a studio credit (section 8).

**Q6. Pin privacy.** Exact pin at the entrance, or approximate pins for tenanted listings?
Rec: exact for vacant and sale; an approximate option (150 m offset) for occupied rentals.
Answer: go as is recommended.
Decision (Q6): exact pin at the entrance, approximate (150 m) option for tenanted rentals. Change: `pin_accuracy` on the listing, `EXACT` by default (section 9).

**Q7. Client accounts.** Anonymous browsing forever, or accounts for saved listings and inquiry history?
Rec: anonymous browse; account with phone OTP only for saved listings, saved searches and inquiry history.
Answer: go as is recommended.
Decision (Q7): anonymous browsing, phone OTP account for saved listings, saved searches and inquiry history. Change: `CLIENT` role and `phone_verified_at`; no account wall on search or the property page.

**Q8. Hosting.** Vercel for both apps, or an Iranian host (ArvanCloud, Liara) for the client app and object storage? This decides map tile reachability, OTP providers and latency for buyers in Tehran.
Rec: decide before M1. My default would be an Iranian host and S3-compatible storage for the client app, Vercel acceptable for the dashboard if the team is outside Iran.
Answer: Vercel for now
Decision: Vercel for both apps for now. Change: stock Next and Node APIs only; three.js, MapLibre, fonts and icons self-hosted rather than CDN-loaded (section 5); an Iranian host stays the documented fallback and is tracked in the risks (section 16).

**Q9. Dashboard tenancy.** One agency per deployment, or a multi-agency marketplace from day one?
Rec: one agency in the UI, multi-agency in the schema (`agency_id` everywhere). The seed agency, Daneshvar Properties, is a placeholder.
Answer: it should be a multi-agency marketplace.
Decision: multi-agency marketplace from day one. Change: every listing keeps `agency_id`; results and the property page name the listing agency; agencies move `PENDING` to `VERIFIED`; `PLATFORM_ADMIN` gets a verification queue and market settings; an inquiry routes to the listing agency only.

**Q10. Brand.** Accept `Datum`, with `Benchmark` as fallback if the trademark or domain is taken?
Answer: not answered (line left blank).
Status: `Datum` stays the working name and `Benchmark` the fallback. Nothing blocks on it; tell me if you want a different name or a trademark and domain check before M0.

---

## 15. Roadmap

The working breakdown is `02-phases.md`: ten phases with build lists, exit gates and estimates. The table below is the same path at milestone level.

| Milestone | Scope | Gate |
|---|---|---|
| M0 · System | `packages/ui` tokens, primitives, fonts, icons; `Money` formatter and country config shape; both app shells | Component page renders; contrast script; `tsc` + lint |
| M1 · Markets & browse | Country routing and market picker, search, filters including exchange, listing page shell, map wrapper, seed data through Prisma | Playwright: market switch changes route, currency and locale; filters change results and URL; mobile 390; a11y pass on forms |
| M2 · Model | GLB loader in `packages/viewer`, section cut, presets, fallback ladder, `model:process` CLI, poster/stills | One real GLB passes the budget gate end to end; viewer chunk under 320 kB gz |
| M3 · Dashboard & marketplace | Auth, agency scoping, agency verification queue, inventory, editor, upload to object storage, publish rules, overview, queue | Auth matrix (307 for pages, 401 for APIs); agency scoping tests (agency A's draft is 404 for agency B); status transitions |
| M4 · Contact loop | Inquiries, saved, compare, RTL/fa pass, Open Graph cards | RTL Playwright snapshots; inquiry reaches dashboard; OG tags verified on served HTML |
| M5 · Java seam | Ports + HTTP adapter, conformance suite, Flyway baseline, cutover behind `BACKEND_MODE` | Same fixture set passes on both adapters; canary on one route before full switch |
| M6 · Hardening | Performance budgets, error states, empty states, rate limits, staging seed, Tehran-network smoke test on Vercel | Lighthouse budgets on the property page; no page width > viewport at 320; model failure path; app usable from a Tehran connection |

Each milestone ends with a commit only after `tsc`, lint, unit tests, build and the named Playwright check are green.

---

## 16. Risks

| Risk | Mitigation |
|---|---|
| Model files are heavy and slow on mobile | Hard upload gate (120k tris, 8 MB), poster-first loading, lazy viewer, one context per page, measured LCP |
| Quality varies between uploaded models | Authoring guide with a sample GLB, the check list on upload, stills as the review artifact |
| Enum and schema drift after Java cutover | Contract conformance tests; Flyway owns migrations after cutover; Prisma removed from runtime (not kept as a second writer) |
| Map provider blocked or repriced in Iran | Wrapper isolates the provider; manual pin drop works without geocoding; CARTO keyless fallback |
| RTL regressions as screens grow | Logical properties enforced by lint; RTL Playwright screenshots per milestone |
| "No backend yet" makes dashboard writes look real | Server actions write to local Postgres; anything non-persistent is labelled on the seed and in the prototype notes |
| Vercel reachability and billing from Iran | Vercel is the chosen host (Q8); mitigate with stock Next APIs, self-hosted three.js, MapLibre and fonts, a Tehran-network smoke test each release, and a documented host swap to ArvanCloud or Liara that touches no app code |
| Multi-country adds schema and formatting surface | The country row drives currency, minor unit, locale, direction, deal types and map provider; one `Money` formatter; no per-country branches; a market switch is part of the M1 Playwright set |
| Marketplace trust and spam agencies | `PENDING` before `VERIFIED`; the mark shows only on verified agencies; inquiries route to the listing agency only; registration is rate-limited |
| Exchange listings break price sorting | Exchange carries `exchange_note` plus an optional cash difference, never a price per m²; excluded from price-per-m² sorts; its own filter chip |
| Cross-agency data leaks | `agency_id` required on every dashboard query, `country_id` on every public query; conformance tests cover agency A's draft returning 404 for agency B |
| Auth.js beta churn | Pinned version; auth logic isolated in `src/lib/auth*` and the Edge split |

---

## 17. Next step

Answers are in (section 14). Two small items remain flagged there: the Q2 reading that includes exchange in v1, and Q10, where the brand line is still blank and `Datum` holds as the working name.

With those answers, the first build is M0: the token package, the country config, the `Money` formatter, the market picker primitive and both app shells. M1 then adds country routing and the exchange filter on top of the browse flow the prototype already shows.

Everything in this proposal is still a proposal. The prototype is the part I would ask you to open first: the property page at 1440 and at 390 will tell you faster than this text whether the direction is right.
