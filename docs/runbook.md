# Datum runbook

Everything needed to operate the two production apps, the managed Postgres database and the S3 bucket. Written 25 Dec 2026 for Phase 8.

## Production inventory

| What | Where |
|---|---|
| Client app | https://datum-client.vercel.app (`/ir`, `/ir/search`, `/ir/property/[ref]`, `/ir/agency/[slug]`, `/ir/compare`, `/ir/account`) |
| Dashboard app | https://datum-dashboard-six.vercel.app (`/login`, `/` workspace, `/inventory`, `/inquiries`, `/agencies` and `/markets` for platform admins) |
| GitHub repo | https://github.com/alikouhfr/datum (production branch `main`) |
| Vercel team | `ali-kouhfar-works-projects` (`team_w2PQYJtMDU8FiPRKYuTjpdYy`) |
| Vercel client project | `datum-client` (`prj_RAUhQoC1V7v5azgHlschzQGDdqsD`), Root Directory `apps/client`, Node 24.x |
| Vercel dashboard project | `datum-dashboard` (`prj_uEzbfwmLcxhA2tj1Hvw9iD1gwMb4`), Root Directory `apps/dashboard`, Node 24.x |
| Managed Postgres | Vercel Marketplace **Prisma Postgres** free plan, resource `datum-db` (`store_HfMJiEntVXfOU3e7`), database `postgres` on `db.prisma.io:5432` (`sslmode=require`). Connected to both projects. |
| Object storage | Vercel Marketplace **Amazon S3 Object storage**, resource `datum-assets` (`store_ZE2fp5fCMenkQqYc`), bucket `datum-assets-75be398f405a`, `us-east-1`. Connected to both projects. |
| Storage auth | Vercel OIDC federation: env `AWS_ROLE_ARN`, `AWS_REGION`, `S3_BUCKET_NAME` injected by the integration; `@vercel/functions/oidc` `awsCredentialsProvider` exchanges `VERCEL_OIDC_TOKEN` at runtime. No long-lived AWS keys exist anywhere. |
| Build settings (both) | `installCommand`: `cd ../.. && bun install --frozen-lockfile`; `buildCommand`: `cd ../.. && bun run db:generate && bun run --cwd apps/<app> build` |
| Git integration | Both projects connected to `github.com/alikouhfr/datum`; a push to `main` creates production deployments; other branches create previews. |

### Environment variables (Vercel, production + preview + development)

Injected by the integrations automatically (do not hand-edit): `DATABASE_URL`, `DATABASE_URL_POOLED`, `POSTGRES_URL`, `PRISMA_DATABASE_URL`, `AWS_ROLE_ARN`, `AWS_ROLE_DRAIN_ARN`, `AWS_RESOURCE_ARN`, `AWS_ACCOUNT_ID`, `AWS_REGION`, `S3_BUCKET_NAME`.

Added by hand (encrypted, both projects unless noted):

| Name | Value / notes |
|---|---|
| `AUTH_SECRET` | Same 48-byte random secret on both projects. Auth.js sessions, client HMAC session cookie, OTP HMAC and signed storage URLs. Rotating it signs everyone out and invalidates outstanding OTPs/links. |
| `AUTH_TRUST_HOST` | `true` (Auth.js trusts Vercel host). |
| `BACKEND_MODE` | `prisma` (Phase 9 flips this to `java`). |
| `NEXT_PUBLIC_SITE_URL` | `https://datum-client.vercel.app` (client project only; canonical URLs, sitemap, OG). |
| `DATUM_SMS_LOG` | `/tmp/datum-sms-dev.log` (client project only; the dev SMS provider writes there on Vercel). See gaps below. |

Local `.env` keeps the local Postgres/disk setup; never commit it. `vercel env pull /tmp/datum-prod.env --environment=production --yes` (inside `apps/client` or `apps/dashboard`) writes the production values to a temp file; `set -a && . /tmp/datum-prod.env && set +a` exposes them for one-off commands. Treat that file as a secret and delete it when done (it also contains a short-lived `VERCEL_OIDC_TOKEN`).

## Deploying

- Normal path: commit to `main` and push. Vercel builds both projects from GitHub. No manual build step.
- Emergency CLI deploy is not recommended (the build depends on Root Directory + monorepo install).
- After a deploy that changes schema, run migrations (below) before/with the rollout.
- Rollback: Vercel dashboard → project → Deployments → the previous Ready production deployment → "Promote to Production" (or `vercel rollback`), then restore the DB if the bad release migrated data.

## Database: migrations, seed, backup, restore

Cloud DB was bootstrapped on 25 Dec 2026 with all four Prisma migrations (`init`, `metro_coords`, `model_revisions_fallback`, `phone_otps`) and the demo seed.

```bash
cd /Users/alikouhfar/Desktop/Projects/Personal/estate
set -a && . /tmp/datum-prod.env && set +a

# migrations only (safe, idempotent)
bun run db:deploy

# demo/staging data (additive; use only for staging or a fresh database)
bun run db:seed

# bring model rows to the processed READY fixtures that the local files describe
# (see "Model pipeline" for why this is run from a workstation today)
bun scripts/model-process.ts --all

# upload local .storage model/media files to the S3 bucket (skips files with same size)
bun scripts/sync-storage.mjs
```

- Seeded accounts: agency admins `nima@daneshvar.example` (Daneshvar Properties) and the Sarv Estates admin; platform admin `platform@datum.example`; client demo phone `+98 912 000 0000` (OTP is logged by the dev SMS provider, not sent — see gaps). Passwords come from the seed script (`DATUM_SEED_PASSWORD`, default in `packages/db/src/seed.ts`); treat them as demo credentials, not production secrets.
- Applying schema changes: additive SQL migration folders in `packages/db/prisma/migrations/<timestamp>_<name>/migration.sql`; deploy with `bun run db:deploy`. Never use `prisma migrate dev` against production. Phase 9 replaces this with Flyway.
- **Backup:** Prisma Postgres console (`vercel.com/ali-kouhfar-works-projects/~/stores/integration/store_HfMJiEntVXfOU3e7`) → Backups; take a manual backup before any risky operation. On a workstation, `pg_dump "$DATABASE_URL" --format=custom --file=datum-$(date +%F).dump` works against the direct (non-pooled) URL. S3 bucket versioning/backups are managed from the AWS resource dashboard linked from the Vercel integration.
- **Restore:** `pg_restore --clean --if-exists --no-owner --dbname "$DATABASE_URL" datum-YYYY-MM-DD.dump` against a maintenance window, or restore/point-in-time from the Prisma Postgres console. Restore S3 objects from the bucket backups if storage was lost; the DB stores keys only.
- The cloud DB currently holds the demo seed (14 properties, 5 inquiries, 8 users). For a clean staging environment: `bun run db:deploy`, `bun run db:seed`, then the model-process + sync-storage steps.

## Storage and signed URLs

- Keys: `models/<ref>/r<n>/{model.glb,poster.jpg,still-exterior.jpg,still-street.jpg,still-plan.jpg,source/<name>}`, `media/<ref>/...`, temporary `uploads/<ref>/...`.
- The browser never sees bucket URLs. The app signs `key:exp` with HMAC-SHA256 using `AUTH_SECRET` and serves through `/api/files/[...key]` (client) and `/api/media/[...key]` (dashboard). Both verify the signature before calling S3.
- `packages/core/src/adapters/s3-file-storage.ts` uses S3 when `S3_BUCKET_NAME` + `AWS_REGION` are present; local dev/tests/CLI still use the disk adapter under `.storage/`.
- `bun scripts/sync-storage.mjs` walks `.storage/{models,media}` and uploads missing/changed files with OIDC credentials. Run it after local processing, or when restoring assets.

## Model pipeline (known deployment gap)

`scripts/model-process.ts` needs Bun, three.js, gltf-transform and headless Chromium. That does not fit in a Vercel function, so the dashboard's "upload model" server action (`uploadModelAction`) still spawns the CLI, which **cannot complete on Vercel**. Listing CRUD, media upload, search, publish and everything else works in production; only the 3D model upload/replace step is workstation-only until the model work moves to a proper worker (Phase 9's `JobQueue` behind Java or a small container worker). Workaround today: run `bun scripts/model-process.ts <glb> --ref D-XXXX [--replace]` locally with the production `DATABASE_URL`, then `bun scripts/sync-storage.mjs`. Never upload a model through the deployed dashboard and assume it processed.

## Client OTP / SMS (known deployment gap)

No SMS provider is contracted yet. Production uses the dev SMS provider, which logs the six-digit code to `/tmp/datum-sms-dev.log` inside the serverless function — invisible to the buyer. The account page, OTP storage and rate limits work, but real users cannot receive a code until a provider (`SmsProvider` port) is configured. For smoke tests in staging, request a code and read it from Vercel function logs (`vercel logs <deployment-url> --since 10m`).

## Security posture (Phase 8)

- Headers on both apps (all routes): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/microphone/geolocation/browsing-topics off), `Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'`, `Strict-Transport-Security` (Vercel also adds its own HSTS in production).
- Rate limits (in-process sliding windows, keyed by IP/identity; per-instance only — shared counters are a Phase 9/edge follow-up):
  - login: 5 attempts / 10 min per `${ip}:${email}`; password capped at 200 chars, email at 320.
  - client inquiry: 4 / 10 min per IP + normalized phone.
  - dashboard media upload: 20 / 10 min per agency; model upload: 5 / 10 min per agency.
  - client account OTP: 5 verification attempts per code, 5-minute TTL, single use.
- Input caps: media ≤ 6 MB, model upload ≤ 16 MB (`.glb` only), inquiry/reply/message lengths via contracts, server action body limit 32 MB (dashboard).
- Cookies: Auth.js dashboard cookies `useSecureCookies` in production; client session cookie httpOnly, SameSite=Lax, Secure in production, 30-day signed token.
- Secrets live only in Vercel env and local `.env`; no credentials in git. Storage access is OIDC-federated, not static keys.

## Logging and monitoring

- Vercel project → Logs (or `vercel logs <deployment-url> --since 1h`) shows function requests and errors for each app. There is no separate log drain or APM yet.
- Error surfaces: client `app/error.tsx` 500 page and `not-found.tsx`; dashboard `app/error.tsx` and auth-gated not-found pages; `/api/og` returns 404 for unknown refs; signed storage links return 403/404 as JSON/text.
- Health checks: `curl -I https://datum-client.vercel.app/ir` (expect 200 + security headers), `curl -I https://datum-dashboard-six.vercel.app/login` (expect 200), `curl https://datum-client.vercel.app/robots.txt`, `curl https://datum-client.vercel.app/sitemap.xml`.
- Database/storage status: Vercel → Storage (resources `datum-db`, `datum-assets`); Prisma Postgres dashboard shows connections/backups; AWS resource dashboard shows bucket metrics.
- Lighthouse budgets run in GitHub Actions (`.github/workflows/ci.yml`, job `lighthouse`, config `.lighthouserc.json`; reports upload as the `lighthouse-reports` artifact). Local runs write under `docs/lighthouse/` (gitignored). Local run: `bunx lhci autorun`.

## Smoke test record (25 Dec 2026, from this workstation)

| Check | Result |
|---|---|
| `https://datum-client.vercel.app/ir` | 200, title `Property in Iran · Datum`, security headers present |
| Client home featured listing + search /ir/search?deal=SALE | listings render from managed Postgres |
| Property `/ir/property/D-1042` | 200, title/OG metadata, poster served from S3 via signed URL (1280×720 sits in browser) |
| Compare `/ir/compare?refs=D-1042,D-1044` | two cards render URL-driven |
| `/api/og?country=ir&ref=D-1042`, `/robots.txt`, `/sitemap.xml` | 200 PNG / 200 robots / 200 sitemap with listing URLs |
| Dashboard `https://datum-dashboard-six.vercel.app/` | anonymous redirect to `/login?callbackUrl=%2F`; sign-in as `nima@daneshvar.example` reaches Overview and Inventory (11 Daneshvar listings) and Inquiries |
| Client console errors during smoke | none; dashboard console errors none |
| Lighthouse (desktop, production): home / search / property | performance 97 / 96 / 91; accessibility 100 / 100 / 100; best-practices 100; SEO 100; LCP 444 ms / 852 ms / 1379 ms; CLS 0 / 0 / 0.02; total bytes 413 KB / 1.4 MB / 1.9 MB (second run 25 Dec, after the Tag contrast fix) |

Not yet verified from inside Iran (Tehran network): run the same checks from a Tehran connection or remote probe (home, search, property, map tiles, model load) and record the result in `docs/QA.md`. The production URLs are public and use no geo-blocking.

## Known gaps to handle before a real launch

1. **SMS provider** for client OTP (business/ops gap — account page works but codes only hit a serverless `/tmp` file).
2. **Model processing on Vercel** (spawn Chromium/Bun): keep workstation pipeline or deploy a worker; Phase 9's JobQueue is the intended home.
3. **Persian/RTL localization pass** (Phase 7 remainder): `/ir` currently renders English UI with Persian market data; Lighthouse both-locale Playwright pass and RTL screenshots are still open.
4. **Shared rate-limit store** (Redis/Postgres) once traffic spans multiple instances; current link is per-process only.
5. Demo credentials and seeded demo content/agencies are live on the public dashboard — change the seed passwords or gate the dashboard before inviting real agencies.
6. Domain: default Vercel domains only; custom domains not bound yet.
