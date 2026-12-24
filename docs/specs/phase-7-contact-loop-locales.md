# Phase 7 — Contact loop, saved, compare, locales (in progress)

Source of scope: `docs/proposal/02-phases.md` Phase 7. Constitution rules apply.

## Built so far

### Inquiry inbox
- Core: `InquiryRepository`/`InquiryService` extended with agency-scoped `listByAgency`, `countsByAgency`, `findForAgency`, `updateStatus`, `reply` (reply sets `replyNote`, `repliedAt`, status REPLIED). Every query scopes by `property.agencyId`; foreign ids behave like unknown.
- Contracts: `INQUIRY_STATUSES`, `inquiryStatusSchema`, `inquiryReplySchema` (trim 2–2000) + tests.
- Dashboard `(workspace)/inquiries` list (status tabs with counts, rows with Tag/ref/contact/message preview/source/date, Open link) and `[id]` detail (message, contact sidebar, reply note form + saved banner, Mark opened/closed/spam actions, notFound on foreign ids). WorkspaceNav Inquiries link enabled with live open count.
- Rate limit: `createRateLimiter` in core (2 tests); client inquiry server action allows 4 attempts per IP+phone per sliding 10 minutes (in-process; Phase 8 replaces with shared edge store).
- e2e: inbox scope/filter/reply/status flow with psql restore; Sarv sees its own and gets not-found on a Daneshvar inquiry id.

### Client account, saved, compare
- Migration `20261224160000_phone_otps` + `PhoneOtp` model. Phone OTP behind `SmsProvider`; `createDevSmsProvider` logs to console and a log file (`.storage/sms-dev.log`). OTP is 6 digits, HMAC-SHA256 keyed by AUTH_SECRET, 5-minute TTL, max 5 attempts, timing-safe compare, consumed once. Client accounts are CLIENT users with synthetic email `<phone>@phone.datum.local`, phoneVerifiedAt and lastLoginAt.
- Core `ClientAccountRepository`/`ClientAccountService`: OTP create/latest/increment/consume, findOrCreateClient, favorites (`favoriteRefs`, `mergeFavorites` with skipDuplicates, `removeFavorite`), saved searches (`query` stored as `{ qs }`), inquiry history by phone (2 OTP unit tests).
- Client session: HMAC-signed httpOnly cookie `datum_client_session` (30 days, AUTH_SECRET, SameSite Lax, Secure in production), read via cached `getClientSession()`.
- `/[country]/account`: anonymous OTP request → verify (dev note points at .storage/sms-dev.log), local "Saved on this device" panel (localStorage `datum:saved`/`datum:compare`); signed-in view with `MergeSaved` (merges localStorage refs once then clears them and refreshes), saved listings (cards + Remove), saved searches (link back to /search?qs + Remove), inquiry history by phone, sign out.
- Property page `ListingActions`: Save listing / Saved and Add to compare / In compare (max 4) backed by localStorage, Compare (n) link and Account link.
- `/[country]/compare?refs=…`: URL-driven, shareable without session/local state; up to four refs (`compareRefsSchema`), cards with ref/deal tag/address/price/area/layout/floor/built/model/agency; >4 refs refused with explanatory line; empty state with Browse link.
- Search page signed-in `SaveSearchForm` stores label + current query string.
- e2e account.spec: OTP sign-in merges local saves, survives sign-out + second sign-in, saved search listed; compare URL-driven, shareable from fresh context, 4-ref cap. Existing browse inquiry locator scoped to `div[role=status]` (stage loader `<p role=status>` races it).

### SEO and sharing
- Root layout metadataBase + title template; `[country]` layout generateMetadata; page-level generateMetadata for home, search, property/[ref] (title/description/canonical/OG/Twitter, og:image `/api/og?country&ref`, noindex fallback for non-published refs), agency/[slug] (agency OG image), compare, account (noindex), not-found (metadata + noindex).
- `app/api/og/route.tsx`: next/og ImageResponse 1200×630 cards for market, listing and agency; palette mirrored as literals; 404 for unknown market/ref/agency; route `runtime` export removed (Cache Components rejects it).
- `app/robots.ts` (allow /, disallow /api/ and /…/account, sitemap URL) and `app/sitemap.ts` (base, markets, search, published property URLs with lastModified, unique agency pages).
- `app/error.tsx` 500 page with reset button + home link; 404 page carries noindex metadata.
- e2e seo.spec: per-route titles/descriptions/canonical/OG/Twitter, PNG magic + content-type for all three OG card kinds, 404 OG, sitemap includes D-1042 and excludes draft D-1048, robots rules, unknown-market 404 heading/title/noindex, account noindex.
- Dashboard Playwright `expect.timeout = 10_000` after one flaky 5 s editor assertion under full-verify load.

## Remaining for Phase 7 close

- Persian pass: all client routes in `fa` (copy, Vazirmatn typography, logical-properties/RTL audit, Persian digits in copy while refs/coordinates/model metadata stay Latin), Playwright RTL snapshots.
- Phase 7 close-out: full QA entry, README status line, skill notes, `docs/screens/phase-7/` reviewed captures (account empty form, compare with three cards, OG cards captured already).

## Phase 7 gate so far

- `bun run verify`: 24 tasks successful, 0 failed; unit 124 (contracts 44, core 61, ui 4, viewer 15); e2e 40 (client 22 incl. account.spec + seo.spec, dashboard 18).
- Final state: `db:seed` + `model:process --all` → 14 properties, 5 inquiries, 8 users, 0 phone_otps, 0 favorites.
