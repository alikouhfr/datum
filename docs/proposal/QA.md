# QA record

What was checked before handover, with the tools that ran it. Dates are 23 Dec 2026, the day the checks ran; the prototype's seed data is fixed to 23 Dec 2025.

## Layout probe

Eight pages at five widths: 320, 390, 768, 1024, 1440 (40 combinations), rendered in the installed Google Chrome via puppeteer-core with an 800 px tall viewport.

- `documentElement.scrollWidth === clientWidth` on all 40. No horizontal page scroll anywhere.
- No element with a rendered box crosses the right viewport edge outside a scroll container, except the intentional horizontal rails (map, sidebar nav strip on mobile, stage HUD chips).
- No clipped text found in headings, labels, cells, buttons or links, apart from the `.sr-only` header label on the inventory table.
- `document.fonts.check('15px Archivo')` true on all 40; the inlined woff2 files (Archivo, Azeret Mono, Vazirmatn) all load.

The probe caught and we fixed: a crushed address column in the search ledger, a blank MapLibre canvas caused by container class collision, a 615 px document scroll from the table wrapper, a top-bar overflow on the listing editor at 320, and an unclickable mobile menu button.

## Interaction checks

49 assertions in a headless Chrome session covering the flows that matter:

| Area | Checks |
|---|---|
| Search results | 10 rows and 10 map markers on load; Rent filter leaves 4; search "gisha" leaves 1; clear button restores; "Has 3D model" leaves 6; heading and map footer counts follow; area sort; empty state; clear filters returns 10; deep link `?deal=Rent&district=Gisha` |
| Property page | `?preset=plan&cut=3` → plan pressed, readout LEVEL 03, clipping plane at 9.38, 3 model captures rendered as JPEG, loading state hidden, entrance pin and metro marker; Reset returns to All/plane 300; Plan from All cuts level 3; level 5 sets plane 15.38 |
| Home | 6 latest rows; 4 quick links; mini stage canvas has size; search form submits to `/search?deal=Rent` with 4 results; mobile menu opens |
| Inventory | 12 rows; Model queue filter leaves 2; search + queue leaves 1; clear filters returns 12; district Vanak leaves 1; deep link `?status=Model queue` |
| Listing editor | Stage renders, plane at 12.38 (cut level 4), loading hidden; default view saved state; save changes state; remove note; plan preset |
| Overview | 4 figures, 6 district bars, 5 attention rows, 3 queue rows; coverage computes 60%; retry button queued state |
| Design system | 32 icons; segmented control toggles aria-pressed; map marker present |
| Board | screen cards link to the pages |

Result after the last CSS pass: 49 of 49 pass. The only corrected assertion was the board card count, updated from 8 to 9 after the review-notes card was added.

## Static design check

`impeccable detect --json` ran on all eight pages. Final state: clean on every page. The first pass flagged real issues that were fixed:

- skipped heading levels (board h2→h4, home h1→h3, property h2→h4, design-system swatches)
- placeholder contrast 4.0:1 (placeholder inherited the old 0.82 opacity; set to 1 → 5.9:1)
- pressed segment buttons turning ink-on-ink on hover (selector specificity)
- three `<img data-capture>` tags with no `src` before JS ran (now carry a transparent 1px placeholder)
- sub-12px labels on map chrome, icon names and board numbers (raised to 12px)
- a chip that reported zero vertical padding (now 5px padding with a 28px min-height)


## 3D and map

- Section cut verified against the clipping plane value: level 1 = 3.38, level 3 = 9.38, level 5 = 15.38, level 6 = 18.38; "All" = plane 300 (no clip). Cut height is the top of the walls on that level, not the slab top, so the next slab is clipped away and the plan view stays readable.
- Plan preset renders the level as a cut-away with partitions visible (checked at level 3).
- Captures strip: three JPEG data URLs generated from the live renderer.
- MapLibre: 10 DOM markers on the results page, 1 entrance pin + 1 metro marker on the property page; tiles from CARTO Positron load over HTTPS; style failures swap in the offline plate.
- Contrast: ratios were computed from the token hexes and are published in the design-system sheet; the accent/text split is measured (ink on accent 4.6:1, white on accent fails at 4.27:1 and is not used).

## Prisma schema

`01-schema.prisma` validated with `prisma@7.10.1 validate` in its first form, then revised and re-validated after the 23 Dec answers (see the decisions pass below):

```
The schema at schema.prisma is valid 🚀
```

No database was created for the proposal; the schema is a draft and no migrations were generated.

## Decisions pass (23 Dec 2026)

After Q1–Q10 were answered in the proposal, the record was updated in place.

- `00-proposal.md`: sections 1–13 rewritten wherever an answer changed them (markets, marketplace, routes, schema summary, stack, map, design system, components, folder tree, prototype note); section 14 keeps each answer with a Decision and Change line; roadmap and risk table updated for Vercel from Iran, multi-country, marketplace trust, exchange pricing and cross-agency leaks.
- `01-schema.prisma`: revised and re-validated (valid, prisma 7.10.1). Added `Country` (code, currency, currency_minor_units, default_locale, direction, enabled_deal_types, map_provider, is_active, position), currency-neutral amount columns in minor units with a listing-level ISO currency, `EXCHANGE`, `Agency.status` and `verified_at`, `PLATFORM_ADMIN`, `phone_verified_at`, `PropertyModel.author_name`, and country-scoped indexes.
- `prototype/screens/design-system.html`: new "Markets and agencies" section with the market picker closed and open, the agency line with a verified mark, exchange price lines and currency format examples; deal-type segmented control gains Exchange.
- `prototype/index.html`: decision record and intro copy updated; an "after the answers" note added.
- QA re-run after the changes: interaction checks 49/49, layout probe 0 overflow pages, detector clean on all eight pages, exports regenerated.

Flagged rather than assumed: Q2 was answered "yes, yes, yes" and is read as including exchange in v1; Q10 was left blank, so Datum stays the working name.

## Exports

`exports/1440/` and `exports/390/` hold PNG captures: fold at 2× (2880×1800 / 780×1688) and full page at 1× for the eight pages, plus two extra 2× states (`03-client-property-plan.png` at plan view cut 3, `02-client-explore-rent.png`).

## Known limits

- WebGL was exercised on Chrome's software rasteriser (SwiftShader). Real GPU behaviour, iOS Safari and Firefox were not tested.
- Model geometry is procedural massing, not a client-supplied GLB; the GLB budgets and pipeline are proposed, not executed.
- The prototype loads MapLibre 5.24.2 UMD from unpkg; the app target is MapLibre 6 with named imports and an explicit worker URL.
- No Lighthouse run, no screen-reader pass, no real-device touch audit beyond the coarse-pointer sizing rules.
- Persian is represented by a specimen in the design-system sheet; no full RTL build was done.
