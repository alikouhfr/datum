# Phase 4 — Model (spec)

Source of scope: `docs/proposal/02-phases.md` Phase 4; proposal §8 (models: authoring, pipeline, viewer), §5 (three.js 0.188 + R3F/drei), §12 (viewer layout). Constitution rules apply (feature folders, single-component files with `*.types.ts`, explicit return types, server actions/route handlers only where they belong, atomic execution).

## Outcome

A real GLB plays on the property page with the section cut, and the CLI turns a GLB into a READY model row with a poster, three stills and levels. The stage replaces the placeholder slot with no layout shift.

## Asset contract

- GLB 2.0, metres, Y-up, north at −Z, origin at the entrance on the ground. One node per storey named `L01_*`, `L02_*`, … (two digits, `index ≥ 1`, no duplicates).
- Limits (single source `MODEL_LIMITS` in `@datum/contracts`): 120,000 triangles · 8 MB after compression · texture edge ≤ 2048 px · ≤ 6 texture atlases · origin inside the bounding box within 0.5 m horizontally and |minY| ≤ 0.5 m.
- Fixture: `scripts/make-fixture.ts` authors `fixtures/models/<fileName>.glb` for every seeded READY model (storey count from the seed; footprint 16 × 11 m, PLINTH 0.44, LEVEL_H 3.0; slab 0.3 m at storey base, walls to base + 3.0, partitions, glazing strips, balconies, parapet, site plinth and street) plus `fixtures/broken-over-budget.glb` (dense extra mesh → > 120k triangles) with an authoring guide `docs/model-authoring.md`.

## Pipeline — `bun run model:process`

`bun scripts/model-process.ts <glb> --ref D-1042 [--all]`. Steps:

1. Resolve the property by ref; the existing model row is set PROCESSING (created if absent).
2. Parse with `@gltf-transform/core`; measure triangles, file size, texture count/max edge (image headers via `sharp`), storey nodes, scene bounds and origin distance.
3. `evaluateModelCheck(metrics, MODEL_LIMITS)` from `@datum/core` → `{ ok } | { ok: false, failures }`; every failure message carries the reason and a recovery hint; row → FAILED with `failureReason`, `processedAt`, exit code 1.
4. Success: Draco compression via `@gltf-transform/functions` `draco()` (KHR_draco_mesh_compression, edgebreaker) → final size check → KTX2 step for textured models (requires `toktx`; see deviation) → store processed GLB, source copy, poster and three stills in `FileStorage` → replace `model_levels` with the detected storey nodes (label `LEVEL NN`; units/area kept from the previous row by level index when present) → row READY with real `storageKey`, `triangles`, `textureAtlases`, `textureMaxEdge`, `levelsCount`, `posterKey`, `captureKeys` (array of 3 keys), `fileSizeBytes`, `processedAt`, `version + 1`.
5. Posters/stills: 1280 × 720 JPEG rendered in headless Chrome (installed Chrome, `--enable-unsafe-swiftshader`) through the same plain-three scene module the viewer uses for lighting/camera (`@datum/viewer/render`): presets exterior (all levels), street (all levels), plan (cut at level 3 or the top storey). Poster = exterior.

## Storage and serving

- `FileStorage` port in `@datum/core`; local disk adapter under `.storage/` (root configurable; `.storage/` gitignored). Keys: `models/<ref>/r<rev>/model.glb`, `…/poster.jpg`, `…/still-exterior.jpg`, `…/still-street.jpg`, `…/still-plan.jpg`, source copy `models/<ref>/r<rev>/source/<fileName>`.
- Signed reads: `signRead(key, ttl)` → `/api/files/<key>?exp=<unix>&sig=<hmac-sha256(key + ":" + exp) base64url>`; `verifyRead` checks exp and constant-time signature. `AUTH_SECRET` is the HMAC secret.
- `app/api/files/[...key]/route.ts` (client app): verifies, reads from disk, returns bytes with content-type by extension, `Cache-Control: private, max-age=300`, `X-Content-Type-Options: nosniff`.
- `JobQueue` port with an inline adapter (`enqueue` records a job, `drain` runs handlers in order); used by the pipeline CLI and later the dashboard upload step.

## Viewer — `@datum/viewer`

- Deps: `three@0.188.0`, `@react-three/fiber@9.8.2`, `@react-three/drei@10.7.9`. Exports `.` (React components) and `./render` (plain-three render module for the CLI, no React).
- `StagePoster` (server-safe): the 16/10 dark stage frame with the poster `<img>` (width/height 1280×720), ref chip and file facts. Always in the SSR HTML → LCP is the poster.
- `StageActivate` (route-private client leaf): IntersectionObserver (rootMargin 200px) + `next/dynamic(..., { ssr: false })` loads `PropertyViewer` only when the slot approaches the viewport.
- `PropertyViewer` (client): WebGL check → R3F `Canvas` (`gl={{ localClippingEnabled: true, antialias: true }}`, `PreserveDrawingBuffer` off) with the model loaded through `GLTFLoader` + self-hosted `DRACOLoader` (`/viewer-assets/draco/`) + `KTX2Loader` (`/viewer-assets/basis/`, support detection on the renderer). One WebGL context per page.
- Scene: `sceneConfig.ts` (stage colour `#0F120F`, ACES tone mapping, three lights with a fitted shadow frustum, shadow map 2048, bias −0.0006, normalBias 0.03) shared by the viewer and the render module. GLB materials get `clippingPlanes = [plane]` (one plane, `Vector3(0, -1, 0)`).
- Section cut: storey nodes sorted by index; `cutHeight(n) = storeyTop(n) − 0.22` (top of walls, not slab top); `All` parks the plane at `modelTop + 10`; `plane.constant` moves live. Plan preset forces a cut at level 3 (or the top storey when fewer) if the cut is All.
- Presets (camera math derived from the model `Box3`, never hardcoded): Exterior (fov 30, 3/4 elevated, distance ≈ 1.6 × diagonal), Street (fov 46, low near eye level, distance ≈ 0.9 × diagonal), Plan (top-down, fov 35, cut forced), Reset (Exterior + All). `minPolarAngle 0.02`, `maxPolarAngle π/2 − 0.02`, damping on (snaps under reduced motion — no animated transitions).
- Compass: DOM marker rotated by camera azimuth in `useFrame` (ref-driven, no React state per frame) so north stays true.
- HUD: file chip (name · GLB 2.0 · Draco · size · tris), preset buttons, level bar (`All` + `1..n`), readout in `aria-live` derived from `model.levels`: `ALL LEVELS · 6 STOREYS · 12 UNITS · 1,110 m²` / `LEVEL 03 · 2 UNITS · 92 + 93 m²`; keyboard-operable buttons; canvas has role/label + description. `interactive: false` ⇒ read-only (no orbit, no HUD controls) for the dashboard.
- Fallback ladder: poster (SSR) → canvas (viewer) → stills gallery (WebGL missing, load error, or model fetch fails) → words (`No model on file` in the server slot; `Model files are not on the stage yet` when a READY row has no assets).
- Debug handle `window.__datumStage` after ready: `{ ready, levelsCount, storeyTops, setCut(n|null), planeConstant(), preset(name), polarAngle(), reset() }` — e2e asserts geometry, not pixels.

## Route changes

- `StageSlot` stays for PROCESSING / FAILED / no model. `PropertyStage` (server) renders `StagePoster` + `StageActivate` for READY models with storage keys, otherwise `StageSlot`; the box is always 16/10.
- `ModelRecord` reads the real row values (status, file, size, revision, triangles, levels, author credit, processed date); `PropertyHeader` keeps the model tag.
- `PropertyData` loads `getModelStage` (core) + signed URLs via the app's storage instance.

## Testing

- core units: `evaluateModelCheck` boundaries, storey detection, `cutHeight`/preset math (`@datum/viewer` unit), readout strings, signed-token verify/expiry/tamper, local storage round-trip.
- e2e: fixture processed → READY with 6 levels and four image keys (verified in QA by running the CLI); broken fixture → FAILED with its reason; property page stage: cut by level (plane constant 9.22 for level 3 on the fixture), plan preset polar angle < 0.1 and cut forced, level readout updates, WebGL-blocked context shows the stills gallery, poster present in SSR HTML and the stage box keeps its height before/after activation (no layout shift); viewer JS chunks ≤ 320 kB gzipped (measured from the build).
- Screenshots: property 1440/390 with the stage in Exterior and Plan cut, plus a WebGL-disabled stills capture.

## Out of scope

Dashboard upload UI, level-label editing, revision history (Phase 6); floor plan PDF fallback content (slot keeps the ladder step); textured fixture KTX2 demo (see deviation).

## Deviation recorded

`toktx` (KTX-Software) is not installed on this machine. The pipeline therefore: rejects textured models with a clear failure message + install hint, and leaves untextured models (all fixtures) unaffected; the viewer still wires `KTX2Loader` with self-hosted transcoder assets so KTX2-bearing GLBs load once `toktx` is provisioned for the pipeline.
