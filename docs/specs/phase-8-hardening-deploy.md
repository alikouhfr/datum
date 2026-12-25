# Phase 8 — Hardening & deploy

Outcome: both Next apps deployed on Vercel (production URLs live), managed Postgres and S3 object storage connected, operational hardening and Lighthouse budgets wired, runbook committed.

## Delivered

- **Production hosting**: Vercel team `ali-kouhfar-works-projects`; projects `datum-client` (`apps/client`) and `datum-dashboard` (`apps/dashboard`), both connected to `github.com/alikouhfr/datum` main (push = production build). Node 24.x, install `cd ../.. && bun install --frozen-lockfile`, build `cd ../.. && bun run db:generate && bun run --cwd apps/<app> build`.
- **Production URLs**: https://datum-client.vercel.app and https://datum-dashboard-six.vercel.app (dashboard default `datum-dashboard.vercel.app` belongs to an unrelated Framer site, so Vercel assigned the `-six` production alias).
- **Managed Postgres**: Prisma Postgres (Vercel Marketplace, free plan, resource `datum-db`); four Prisma migrations applied with `bun run db:deploy`; seeded with `bun run db:seed` (14 properties, 5 inquiries, 8 users, 2 markets); model rows reprocessed with `scripts/model-process.ts --all` so keys match S3 objects. Env injected by integration (`DATABASE_URL`, pooled/Postgres/Prisma aliases).
- **Object storage**: Amazon S3 (Vercel Marketplace, `datum-assets`, bucket `datum-assets-75be398f405a`, us-east-1) using Vercel OIDC federation (`awsCredentialsProvider` from `@vercel/functions/oidc`), no static AWS keys. New core adapter `s3-file-storage.ts` (`put/get/size/remove/signRead/verifyRead`) behind the existing `FileStorage` port; `createEnvFileStorage()` picks S3 when `S3_BUCKET_NAME` + `AWS_REGION` exist, else local disk. Signed reads still go through `/api/files/...` and `/api/media/...`. `scripts/sync-storage.mjs` uploads `.storage/{models,media}` to the bucket (45 objects; skips same-size files).
- **Env vars added**: `AUTH_SECRET` (same on both), `AUTH_TRUST_HOST=true`, `BACKEND_MODE=prisma`, `NEXT_PUBLIC_SITE_URL=https://datum-client.vercel.app` (client), `DATUM_SMS_LOG=/tmp/datum-sms-dev.log` (client); production/preview/development targets.
- **Security headers** on all routes of both apps via `next.config.ts` `headers()`: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` (camera/microphone/geolocation/browsing-topics off), minimal CSP (`frame-ancestors 'none'; base-uri 'self'; object-src 'none'`), HSTS, `X-DNS-Prefetch-Control: off`. Verified on production responses.
- **Rate limits**: login 5 failed attempts / 10 min per IP+email (success resets the key; passwords capped 200 chars, email 320; failure-only so parallel Playwright logins still work), client inquiry 4 / 10 min per IP+phone, dashboard media upload 20 / 10 min per agency, model upload 5 / 10 min per agency. `createRateLimiter` gained `blocked`/`reset` beside `take`.
- **Cookie/session hardening**: Auth.js `useSecureCookies` in production; client cookie already httpOnly/SameSite=Lax/Secure in production.
- **500 pages**: client `app/error.tsx` already existed; added dashboard `app/error.tsx` with reset + overview link.
- **Performance/a11y**: fixed featured-listing ref tag contrast on the dark stage (`Tag` tone `stage` using `--stage-accent`) — Lighthouse accessibility 100/100/100. `Lighthouse` desktop budgets in `.lighthouserc.json` and CI (`performance >= 0.80`, `accessibility >= 0.90`, `seo >= 0.90`, `LCP <= 3000 ms`, `CLS <= 0.15`, total bytes warn) assert green on all three public URLs. Viewer chunk measurement remains `scripts/measure-viewer-budget.mjs` (budget 320 KB gz); prefetching (`partialPrefetching`) already on.
- **CI**: `.github/workflows/ci.yml` — verify job (Postgres 17 service, migrations, seed, typecheck/lint/test/build) and Lighthouse job (runs `lhci autorun` against the three production URLs, uploads reports artifact).
- **Operations**: `docs/runbook.md` covers production inventory, env vars, deploy/rollback, migrations/seed/backup/restore, storage keys + sync, security posture, logs/health checks, smoke record, known gaps. `.env.example` updated.
- **Repository**: GitHub `alikouhfr/datum` created with description and topics (`real-estate`, `marketplace`, `nextjs`, `typescript`, `prisma`, `postgresql`, `threejs`, `maplibre`, `turborepo`, `bun`, `rtl`, `persian`, `3d-models`); main pushed with full phase history.

## Verification (25 Dec 2026)

- Local `bun run verify`: 24 tasks successful, 0 failed (unit 124; e2e 40: client 22, dashboard 18).
- Production smoke (Playwright + curl from workstation): 16/16 checks pass — client home/search/property/compare render from managed Postgres; property poster + GLB load from S3 via signed URL; `/api/og`, `robots.txt`, `sitemap.xml` 200; dashboard anonymous redirect to login, sign-in as `nima@daneshvar.example`, Overview, Inventory (11 Daneshvar listings), Inquiries; zero console errors on both apps; security headers present.
- Lighthouse desktop against production URLs: home 97 perf / 100 a11y / 100 best-practices / 100 SEO, LCP 444 ms; search 96 / 100 / 100 / 100, LCP 852 ms; property 91 / 100 / 100 / 100, LCP 1379 ms; all assertions pass.
- Production deployments Ready: client `datum-client-lrvigawoc-...vercel.app` → `datum-client.vercel.app`; dashboard `datum-dashboard-4xwvlvstx-...vercel.app` → `datum-dashboard-six.vercel.app`.

## Deferred / known gaps (recorded in runbook)

- Tehran-network smoke probe (home, search, property, map tiles, model load from Iran) — cannot be run from this workstation; recorded as pending in QA/runbook.
- Persian/RTL pass (Phase 7 remainder) and "Playwright full suite in both locales" — `/ir` renders English UI with Persian market data; only the default locale is tested.
- Real SMS provider for client OTP; model upload via dashboard cannot run Chromium/Bun on Vercel (workstation pipeline + S3 sync for now).
- Per-process rate limiter (shared store deferred); custom domains not bound; demo credentials are live on the public dashboard.
