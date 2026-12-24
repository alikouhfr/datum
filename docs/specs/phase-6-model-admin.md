# Phase 6 — Dashboard model + admin

Source of scope: `docs/proposal/02-phases.md` Phase 6. Constitution rules apply.

## Outcome

The editor's **3D model** step turns the prototype model workflow into the real one: upload a GLB,
see the pipeline's checks, failure reason, poster + three stills preview, editable storey labels,
a default view and fallback rule, revision history (replace archives the old revision), and remove
that clears the row, levels, revisions and stored files. A **platform admin** signs in to a
separate shell: `/agencies` verifies/suspends agencies (the verified mark follows the agency
status on the client) and `/markets` edits the market row that drives the client (turning
EXCHANGE off removes the chip and hides exchange listings from search/counts).

## Schema (additive migration `20261224140000_model_revisions_fallback`)

- `enum ModelFallback { STILLS_PDF PDF_ONLY HIDE }`; `property_models.fallbackRule` default
  `STILLS_PDF`.
- `model_revisions` table (`ModelRevision`): snapshot of replaced revisions (propertyId FK cascade,
  modelId FK set null, revision, fileName, storageKey, sourceKey, posterKey, captureKeys Json,
  fileSizeBytes, triangles, levelsCount, status, failureReason, processedAt, archivedAt,
  createdAt; index (propertyId, revision)).
- Applied as SQL through psql + `bun run db:generate` (`prisma migrate dev` still drifts against
  the Phase 2 history; skill already documents it).

## Pipeline (`scripts/model-process.ts`)

- `--replace`: archives the current model row as a `model_revisions` snapshot and bumps
  `revision` (new keys under `models/<ref>/r<new>/`), then runs the same validate → Draco →
  render → READY/FAILED path. Plain runs (`--all`) keep the same revision and overwrite in place,
  so the Phase 4 fixture keys (`r3` for D-1042) stay stable.
- On failure the model row is FAILED with `failureReason` (and processedAt) — the upload action
  re-reads the status to tell a normal FAILED outcome from a crash.
- `uploadedById` comes from the property's agent seed as before.

## Core (`@datum/core`)

- Workspace port/adapter/service: `editor()` now returns `modelDetail` (id, status, file, format,
  revision, size, triangles, atlases, maxEdge, levelsCount, failureReason, storage/source/poster
  keys, captureKeys, fallbackPlanKey, fallbackRule, defaultView, authorName, uploadedByName,
  processedAt, levels[], revisions[]). New methods `saveModelLabels`, `saveModelSettings`
  (merges `preset` into existing defaultView JSON + sets fallbackRule), `removeModel` (collects
  every key from current row + archived revisions, deletes revisions + model row in a transaction,
  service then removes the files through `FileStorage`).
- `evaluateModelReport` (pure, 3 unit tests): the five checks reported from stored facts —
  geometry vs 120k triangles, Draco size vs 8 MB, texture atlases / max edge, levels detected,
  poster + three stills recorded. Nothing is claimed without a recorded measurement.
- Platform port/adapter/service: `agencies()` (status, market city/country, users/listings counts,
  verifiedAt), `setAgencyStatus` (VERIFIED sets verifiedAt now; PENDING/SUSPENDED clear it; bumps
  version), `markets()` (every Country field + non-deleted listings count, ordered by position),
  `updateMarket` (validated patch).
- **Market-driven hiding at the source:** `countByCountry` (published), `listPublished` and
  `searchPublished` now intersect with the country's `enabledDealTypes` (an explicit `?deal=`
  filter on a disabled deal returns empty). That makes chips, result cards, map pins, match
  counts, featured listings and agency pages follow the market row together.

## Contracts

- `model-editor.ts`: `MODEL_FALLBACK_RULES`, `MODEL_VIEW_PRESETS`, `modelSettingsInputSchema`,
  `modelLevelLabelSchema` (trimmed 1–80), `modelLabelsInputSchema` (array min 1).
- `platform.ts`: `marketAdminInputSchema` (3-letter upper currency, label, minor units 0–4,
  locale, direction RTL/LTR, enabled deals min 1, blank map provider → null, isActive, position),
  `agencyStatusInputSchema`, `currencyCodeSchema` (4 new tests in `phase6.test.ts`).

## Seed

- `platform@datum.example` — Darya Tehrani, `PLATFORM_ADMIN`, no agency, password
  `datum-demo-2025` (same hash flow). 8 users total (4 + 3 agency + 1 platform).

## Dashboard

- **Auth routing for platform admins:** workspace layout `requireWorkspace()` redirects a signed-in
  PLATFORM_ADMIN without an agency to `/agencies` (no `/` ↔ `/login` loop).
- `(platform)` route group: `layout.tsx` guards (`requirePlatformUser`: no session → `/login`,
  non-platform → `/`), top `PlatformNav` (Brand + Platform label, Agencies / Markets links with
  `usePathname`, user · role, sign out server action), `instant = false` on pages.
- `/agencies`: header, role note ("Verify an agency… Suspending clears the mark until you verify
  it again"), invite-only rate-limited registration callout, desktop ledger table (hidden below
  961 px) + mobile cards: agency + slug, market, people, listings, Status Tag (Verified/Pending/
  Suspended), verified date, Verify/Suspend server-action forms. 390 has no horizontal scroll.
- `/markets`: per-market `MarketForm` client card (`useActionState(saveMarketAction, EMPTY_PLATFORM_STATE)`),
  fields: currency code, label, minor units, picker order, default locale, direction select, map
  provider, active checkbox, four enabled deal-type checkboxes, Save market, success/error line.
  `saveMarketAction` validates, updates through `core.platform`, revalidates `/markets`.
- **Editor 3D model step** (`?step=model`, StepsNav between Media and Publish; done state only
  when READY, never blocks publishing):
  - `ModelStep` server component: no-model state (explanation + upload); status header (Tag,
    file, rN, size, uploader, Refresh status link when PROCESSING); PROCESSING callout; FAILED
    alert with failureReason; Checks list from `evaluateModelReport` with Done/Blocked Tags and
    warn-tinted blocked rows; read-only Preview (signed poster `<img>` + three signed stills with
    captions; hidden while PROCESSING); Stage settings (Default view select exterior/street/plan;
    Fallback rule select STILLS_PDF/PDF_ONLY/HIDE; keyed by current values so uncontrolled
    selects remount after save); Level mapping table (floor, node, editable `label-n` inputs,
    units, area) with Save labels; Revision history (current rN row + archived rows with status
    Tag, replaced date, tris/levels/reason); Replace the model upload; Remove the model form.
  - Client leaves: `ModelUploadForm` (file input `#model-file` `.glb`, 16 MB client check,
    "Processing…" pending label), `ModelLabelsForm` (`#label-<levelIndex>` inputs, Save labels),
    `ModelSettingsForm` (`#model-defaultPreset`, `#model-fallbackRule`, Save model settings).
  - Server actions: `uploadModelAction` validates extension/size (≤ 16 MB), stores the upload
    under `uploads/<ref>/<uuid>-<name>` via `FileStorage`, spawns
    `bun scripts/model-process.ts <abs upload path> --ref <REF> [--replace]` (async execFile, cwd
    repo root, 150 s timeout) through `_lib/modelProcess.ts`, removes the temp upload, re-reads
    the editor and treats READY or a changed FAILED row as success → `?step=model&saved=model`;
    otherwise returns the pipeline detail as an action error. `replace` is true whenever a model
    row already exists (READY, FAILED or PROCESSING).
    `saveModelLabelsAction` (schema), `saveModelSettingsAction` (schema; not-found / no-model
    errors), `removeModelAction` (redirect `?removed=1`; revalidates `/`).
  - `?saved=model` banner reads "Model updated."; `?removed=1` reads "Model removed from this
    listing.". Editor page passes `modelUrls` (signed read URLs, 1800 s) from `loadEditorView`.
- `next.config.ts`: `experimental.serverActions.bodySizeLimit = "32mb"` — Next's 1 MB default
  rejected the 3 MB over-budget fixture with HTTP 413 (server logged "Body exceeded 1 MB limit").
- `@datum/viewer/poster` `formatFileSize` reused in the model header; `@datum/maps` untouched.

## Client

- Verified mark already followed `agencyStatus`; `AgencyBlock` and `AgencyHeader` now render
  "Agency suspended" (danger Tag) for SUSPENDED instead of the misleading "Pending review".
- Search/counts/listings hide disabled deal types through the core change above; the client search
  HTML goes from 12 of 12 published + Vanak Circle + Exchange option to 11 of 11 with none when IR
  EXCHANGE is unchecked.

## Records / deviations

- **Fallback rule and default view persist on the model row** (`fallbackRule`, `defaultView.preset`
  merged into the pipeline camera JSON). The public stage still opens on its fixed Exterior
  preset and falls back to the stills gallery; honouring HIDE / PDF-only and the chosen default
  preset in `@datum/viewer` is carried with the Phase 7 viewer/contact pass. The editor workflow,
  validation and storage are complete.
- **Model upload runs the Phase 4 CLI as a child process** from the dashboard server action (it
  needs Chromium for the poster/stills and bun for TS); `bun` and Chrome must be on the host — true
  locally and on a Node host, and the Java seam replaces this call in Phase 9. A crash leaves the
  row in its previous state; a validation failure is FAILED with its reason, never an exception.
- **Checks list is derived from stored measurements** (`evaluateModelReport`); the origin/bounds
  check from the CLI cannot be re-proved from the row alone and is not claimed.
- **Agency suspension clears the mark only** (listings stay live as unverified; signing in as a
  suspended agency's staff is not blocked yet — accounts/password recovery are Phase 7).
- **`verifiedAt` is set to now on every Verify and cleared otherwise**, so re-verifying an agency
  moves its date; the core integration test toggling status also moves it until `db:seed` is
  re-run (the final state after the gate is reseeded + `model:process --all`).
- **`@datum/dashboard#e2e` platform spec starts the client production server** on :3100 for
  cross-app checks when it is not already running and kills it in `afterAll`. The platform spec is
  `mode: "serial"` in one worker — parallel workers were starting and killing each other's :3100
  server (ECONNREFUSED mid-test). Agency listing counts are not asserted on `/agencies` because
  workspace specs create and clean up drafts in parallel.
- **Next RSC serialization escapes quotes** in the client search HTML (`\"label\":\"Exchange\"`),
  so platform assertions use human-visible markers + occurrence counts instead of escaped JSON.
- **e2e cleanup**: the model spec's `cleanupListing` also removes `.storage/models/<ref>` and
  `.storage/uploads/<ref>`; platform specs restore agency status and IR enabled deals in `finally`
  and in `afterAll`.
- **Uncontrolled `<select defaultValue>` does not update on RSC re-render**; `ModelSettingsForm`
  is keyed by its persisted values so a save remounts it. The model e2e waits for the server
  action's POST response and reloads before asserting persisted values (the success banner alone
  is not a settle signal).

## Acceptance

- `bun run verify`: 24 tasks successful, 0 failed; unit/integration 117 tests (contracts 42,
  core 56, ui 4, viewer 15); e2e 35 specs (client 19, dashboard 16: smoke 3, auth 3, workspace 6,
  platform 4).
- Platform e2e: anonymous /agencies → `/login?callbackUrl=%2Fagencies`, `/api/session` 401; staff
  → `/agencies` and `/markets` bounce to `/`; platform admin signs in → `/agencies` (heading,
  callout, Daneshvar/Sarv rows), nav to `/markets` (Iran heading), `/` bounces back to `/agencies`.
  Suspend Daneshvar → client `/ir/property/D-1042` loses "Verified agency", agency page reads
  "Agency suspended"; Verify → mark returns. Uncheck Exchange on Iran → client `/ir/search` shows
  11 of 11, hides "No. 14, Vanak Circle", zero "Exchange" text; check + save → 12 of 12, listing
  and Exchange option return.
- Model e2e: create draft → 3D model step (no-model state) → upload `broken-over-budget.glb` →
  "Model updated.", FAILED alert "Triangles 125,226 exceed the 120,000 limit…", Failed tag,
  blocked geometry check, "No poster" preview note → replace with `tehranpars-4-v1.glb` →
  READY, alert gone, all checks Done, poster loads (`naturalWidth > 0`) + 3 stills →
  `label-1` = "Ground · lobby" persists after reload → default preset `plan` + fallback `HIDE`
  persist after reload → Revision history shows archived r1 "replaced"/"Failed" plus current →
  Remove model → "Model removed from this listing.", no-model state returns. Seed processing row
  D-1046 shows Processing + "The pipeline is still running for this file." + Refresh status link.
  Cleanup restores 14 properties and removes the model/upload folders.
- Screenshots (production build, full page, problems: [], overflow: false):
  `docs/screens/phase-6/agencies-1440.png`, `agencies-390.png`, `markets-1440.png`,
  `markets-390.png`, `model-1440.png`, `model-390.png`. Vision review: agencies table escaped the
  page sideways at 390 (min-width table in overflow-x-auto → 1024 scrollWidth) → stacked cards
  below 961 px, verified 0 overflow; agencies copy switched "office/offices" → "agency/agencies"
  after review; model step preview, level table, settings, history and remove sections verified
  clean at 1440 and 390.
