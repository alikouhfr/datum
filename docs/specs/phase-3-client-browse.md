# Phase 3 — Client browse (spec)

Source of scope: `docs/proposal/02-phases.md` Phase 3, plus proposal sections 2–4, 6, 9, 14. This spec fixes the names, rules and acceptance checks the implementation must match.

## Outcome

The client app works end to end without the 3D viewer: a market home with search entry and featured listing, a search page with filters in the URL and a map kept in sync with the results, a property page with the stage slot and an inquiry form that persists, and an agency page.

## Routes

| Route | Notes |
|---|---|
| `/[country]` | search entry (GET form → search), featured listing (first published listing with a READY model, 16/10 stage placeholder box), latest published ledger with rows linking to property pages, market record |
| `/[country]/search` | query params `deal, district, minArea, maxArea, minPrice, maxPrice, bedrooms, model=1, q, sort`; deep-linkable; ledger + map in sync; empty state; clear filters |
| `/[country]/property/[ref]` | published only and inside the market, otherwise a segment `not-found`; header, stage slot, spec plate, model record, location map, agency block, inquiry panel |
| `/[country]/agency/[slug]` | agency header with verified mark and its published listings in this market; not-found for unknown or other-market agencies |

## Filter and sort rules

- Deal chips: All, Buy, Rent, Pre-sale; **Exchange only when the market enables it**.
- `district` is the district slug (`district-2`); options come from the country's districts ordered by number, then name.
- Price range compares the **primary amount**: `priceAmount` for SALE / PRE_SALE / EXCHANGE (cash difference), `depositAmount` for RENT. The UI accepts major units and converts with the market's minor unit (`× 10^minorUnits`).
- `model=1` keeps listings whose model status is `READY`.
- Sort options: `newest` (publishedAt desc, ref desc); `ppsqm-asc` (price per m² asc, nulls last — exchange and rent sit after priced rows); `area-desc`; `model-first` (READY first, then newest).
- Public search returns only PUBLISHED, non-deleted listings inside the market.

## Inquiry

- Fields: name (2–120), phone (`+?\d[\d\s-]{8,18}`), optional email, message (10–2000) validated by `inquiryInputSchema` from `@datum/contracts`.
- Server action inserts one `Inquiry` row with `source = "property page"` and the listing's property id; the panel swaps to a confirmation on success; validation errors render under fields.

## Acceptance

- `bun run verify` green (typecheck, lint, unit/integration, build, Playwright).
- Core integration: search filters (deal, district, q, area, bedrooms, model), all four sorts, getByRef (published, draft null, other market null), agency lookup, inquiry create.
- E2E: filter click → URL → results; deep link with `deal=EXCHANGE`; rent filter shows "No monthly payment"; row ↔ pin sync on the search map; row link opens the property page; inquiry submit shows the confirmation; agency page lists the agency's listings; draft ref shows the listing not-found; 390 px no horizontal scroll on search, property, agency.

## Architecture (constitution)

- Feature folders with strict barrels: `src/features/market` (MarketPicker), `src/features/listings` (ListingLedger, listing summary/format helpers). Shared: `src/shared/lib` (core access, market context) with zero feature awareness.
- Route-private files under each route segment: `_components` (one component per file, PascalCase, props types in `*.types.ts`) and `_lib` (camelCase queries and the server action).
- `@datum/maps`: MapView client component (MapLibre 6 named imports, explicit worker URL, CARTO Positron style with a local fallback style, square pins, selected state, metro marker, zoom buttons, fit, offline plate, `map.css` with kebab-case classes).
- `@datum/ui`: LedgerRow accepts `rowId` and `onHover`; children-accepting components use `PropsWithChildren`; add Textarea.
- Exported functions, server actions and hooks declare explicit return types; no `any`; naming per constitution.

## Out of scope

GLB loading and the 3D stage (Phase 4); accounts, saved listings, compare (Phase 7); rate limiting (Phase 8); Persian copy (Phase 7); dashboard work (Phase 5).
