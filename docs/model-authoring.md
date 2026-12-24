# Authoring a model for the Datum stage

The property stage plays one GLB per listing (`PropertyModel`). The pipeline
(`scripts/model-process.ts`) validates every upload before it can reach the public stage; a
listing's model row stays `PROCESSING` or `FAILED` until the checks pass. This page is the
contract an agency (or the sample fixture generator) must meet.

## File

- Binary glTF 2.0 (`.glb`), Draco-compressed on the way out by the pipeline (the upload
  itself may be uncompressed; `KHR_draco_mesh_compression` files are also read back fine).
- No textures in v1. The pipeline accepts untextured GLBs only because KTX2 transcoding
  needs KTX-Software (`toktx`), which is not installed here (see the deviation in
  `docs/specs/phase-4-model.md`). Textured files fail with a message telling the author to
  bake colours into material factors or vertex colours and export again. The viewer still
  wires `KTX2Loader` with self-hosted transcoder files so KTX2 models load once the pipeline
  gains `toktx`.
- Units are metres, Y up, north at **−Z**, origin on the ground plane at the building
  entrance (the entrance sits on the z = 0 face). The site plane is at y = 0.

## Hard limits (enforced by `evaluateModelCheck` in `@datum/core`)

| Check | Limit | Failure message shape |
|---|---|---|
| Triangles | ≤ 120,000 | "Triangles N exceed the 120,000 limit. Decimate …" |
| File size (after Draco) | ≤ 8 MB | "File size … exceed the 8 MB limit …" |
| Storey nodes | at least one node named `L01_…` | asks for `L01_*`, `L02_*`… node names |
| Footprint | model bounds contain the origin, square footprint ≥ 4 m, no deeper than 24 m | origin / footprint messages |
| Origin | lowest geometry within 0.5 m of y = 0 | "Origin is … m above the ground …" |
| Textures | v1: none (see above); KTX2 limit recorded in the spec is 2,048 px per edge | texture message |

## Node naming — the storey contract

The section cut and the HUD read their levels from node **names**, never from guessed
heights:

- One node per storey named `L01_`, `L02_`, … (two digits, underscore). Its name prefix is
  the storey index; the node's own bounding box gives that storey's wall top.
- Inside each storey node: the slab at the storey base (about 0.3 m thick) and the walls
  rising the full storey height to the node top (3.0 m in the samples). The viewer cuts
  the clipping plane 0.22 m **below** the storey node's top, so walls stay open and the
  rooms are visible; a storey whose walls stop lower than its node top will look clipped.
- Partitions, glazing strips, balconies and other furniture can sit in the storey node (or
  in un‑prefixed child nodes under it).
- Roof and parapet: a node **without** an `Lnn_` prefix (sample: `Roof_Parapet`), so they
  disappear under a storey cut and stay visible in the all-levels view.
- Site/context nodes must start with `Site_` (`Site_Ground` in the samples). The viewer
  ignores `Site_*` nodes when computing framing bounds — put the street and apron there so
  the camera frames the building, not the road. Site meshes still receive the building's
  shadow.
- Materials: factors only (`baseColorFactor`, `roughnessFactor`, `metallicFactor`).

## What the pipeline produces

For each accepted upload (`scripts/model-process.ts`):

1. `PROCESSING` row → parse (`@gltf-transform/core`) → measure triangles, textures, node
   names, bounds → `evaluateModelCheck` (all checks except size) → texture gate → Draco
   compression (`@gltf-transform/functions` `draco()`, edgebreaker) → final check with the
   compressed byte length.
2. Four 1280 × 720 JPEGs rendered in headless Chrome via `renderStill`
   (`@datum/viewer/render`) — same lights, camera poses and cut math as the live viewer:
   `poster.jpg` (= exterior), `still-exterior.jpg`, `still-street.jpg`, `still-plan.jpg`
   (plan is cut at level 3, or the top storey for shorter models).
3. Files stored through the `FileStorage` port under
   `models/<ref>/r<rev>/` (`model.glb`, `source/<fileName>`, images). Client reads go
   through `/api/files/<key>?exp=…&sig=…` (HMAC of key + expiry, `AUTH_SECRET`).
4. `model_levels` replaced by the detected storey nodes (`LEVEL NN` labels; existing
   `unitsCount` / `areaM2` rows are kept by level index when present).
5. Row → `READY` with storage keys, `triangles`, `levelsCount`, `fileSizeBytes`,
   `processedAt`, `version + 1`, `defaultView` (exterior pose from the building bounds).
   Checks that fail instead write `FAILED` with `failureReason` (≤ 300 chars) and any
   measured triangles/levels.

## Commands

```bash
bun run model:fixture                       # author all sample fixtures into fixtures/
bun scripts/make-fixture.ts --levels 4 --out fixtures/models/custom.glb
bun run model:process fixtures/models/sarvgharbi-v3.glb --ref D-1042
bun run model:process --all                 # process every READY row that has a fixture
```

`--all` is the way to restore the seeded demo state after `bun run db:seed`: the seed rows
carry placeholder storage keys, the CLI regenerates the real GLB, poster, stills and
levels. The broken fixture `fixtures/broken-over-budget.glb` intentionally exceeds the
triangle budget; run it against any listing to see the `FAILED` path.

## Blender checklist

1. One object per storey, named `L01_…`, `L02_…`; include slab and walls; keep walls at the
   full storey height. Name roof objects without an `L` prefix, site objects `Site_…`.
   Apply transforms; put the ground plane at z = 0 (Blender) with the entrance at the
   origin, −Y forward maps to −Z north.
2. Materials: Principled BSDF base colour + roughness + metallic only; no image textures.
3. Triangulate/decimate to ≤ 120k triangles; export **glTF Binary (.glb)**.
4. Run the pipeline with `--ref` and check the returned JSON and the model record on the
   listing page.
