# Converting the Datum backend to Java — step-by-step note

Written 25 Dec 2026, while Phases 0–7 are built in TypeScript/Prisma and Phases 8–9 are not started.

## First, the stop point

**Stop before Phase 9, not before Phase 8.**

- **Phase 8 — Hardening & deploy (5 days) has no Java in it.** It is Vercel projects for the two Next apps, managed Postgres (Neon or Supabase), S3-compatible storage behind `FileStorage`, security headers, rate limits, Lighthouse budgets, accessibility fixes, error pages, backups, runbook, and a smoke test from Iran. It makes the product actually live. It also prepares everything a Java service would need later: real managed Postgres, object storage, migrations at deploy, observability, rate limits.
- **Phase 9 — Java seam (6–8 days, "when the Java team starts") is the only Java phase.** The plan already says it starts when the Java team exists. It is a seam, not a rewrite: Next.js keeps rendering, Auth.js sessions and cookies; Java takes listing CRUD/search, inquiries, model orchestration and stats behind the same `PropertyRepository` ports.
- **You do not need to convert anything to launch Datum.** The TypeScript backend (`apps/client`, `apps/dashboard`, `packages/core`, `packages/db`) is the production backend. A Java service is an optional future replacement for the data/rules layer. If you never learn Java and never hire a Java team, the product still ships; the Prisma backend stays.
- If you stop before Phase 8, that is fine too — state is committed at `a525c8c` — but the reason is budget/time, not Java. Phase 8 is the safer next step even if Java is postponed indefinitely.

The rest of this note assumes you do want to move the backend to Java at some point, and you are starting with little Java knowledge.

---

## What the "backend" actually is today

Prisma is only the database access layer. The backend is three cooperating layers in this monorepo:

```
apps/client (Next.js 16, :3100)      apps/dashboard (Next.js 16, :3101)
   server components / actions          workspace + platform pages / actions
        \                                   /
         → packages/core  (services + ports + adapters)
             services/  createCore(): property, workspace, agency, country, inquiry,
                        platform, account, clientAccount, publishChecks, modelChecks,
                        modelReport, propertySort, rateLimit
             ports/     PropertyRepository, WorkspaceRepository, AccountRepository,
                        AgencyRepository, CountryRepository, InquiryRepository,
                        PlatformRepository, ClientAccountRepository,
                        FileStorage, JobQueue, SmsProvider
             repositories/  prisma-*.ts adapters (one file per port)
             adapters/      local-file-storage.ts, inline-job-queue.ts, dev-sms-provider.ts
         → packages/db   Prisma 7 + Postgres (`DATABASE_URL`), 15 models:
                         Country, City, District, Agency, User, PhoneOtp, Property,
                         ModelRevision, PropertyModel, ModelLevel, Media, Inquiry,
                         Favorite, SavedSearch, ListingDailyStat
         → packages/contracts  zod schemas/DTOs shared by client, dashboard and tests
```

Other pieces that are easy to mistake for "the backend":

| Piece | Where | Java plan |
|---|---|---|
| Dashboard auth | Auth.js v5 in `apps/dashboard` (`auth.config.ts`, `auth.ts`, `proxy.ts`) | **Stays in Next** for the seam. Only later (optional) move to Spring Security. |
| Client phone login | Custom HMAC cookie (`datum_client_session`) + `phone_otps` via `ClientAccountService` | **Stays in Next** initially; Java only owns the `phone_otps` tables if account routes move. |
| 3D model pipeline | `scripts/model-process.ts` (Bun + three.js + gltf-transform + Chromium) | **Stays a Node CLI/worker** at first. Java queues the job; porting validation/GLB work to Java is optional and lower priority. |
| Maps/viewer | `packages/viewer`, `packages/maps`, client RSC | Stays in Next/browser. Never Java. |
| Storage | `FileStorage` port; local disk `.storage/` now, S3/R2/MinIO in Phase 8 | Java uses the same S3 bucket through its own `StorageService`; keys unchanged. |
| SMS OTP | `SmsProvider` port; dev file `.storage/sms-dev.log` now | Replace `DevSmsProvider` with a real provider in Java or keep sending in Next during the seam. |

The proposal (`docs/proposal/00-proposal.md` §7) already fixes the migration shape:

- **Layer seam:** services → ports → `adapters/prisma` now, `adapters/http` (Java service) later. `BACKEND_MODE` selects the adapter per environment; one canary route switches first.
- **Contract:** `packages/contracts` zod schemas, exported as `openapi.json`, are what Java implements. A single Vitest conformance suite runs the same fixtures against both the Prisma and HTTP adapters.
- **Error envelope:** `{ code, message, fieldErrors? }` with codes `NOT_FOUND`, `VALIDATION_FAILED`, `CONFLICT`, `FORBIDDEN`, `MODEL_NOT_READY`, `UPLOAD_REJECTED`, `RATE_LIMITED`. Spring `ProblemDetail` maps into this.
- **Scoping:** every repository call takes `countryId` (public) or `agencyId` (dashboard); never optional. The HTTP adapter sends them; Java enforces them.
- **Storage:** keys in DB, bytes in S3-compatible storage; never `public/`.
- **Database:** same Postgres schema, UUIDs, snake_case, `timestamptz`, `version` columns. Flyway baseline is the current Prisma migration set; from cutover day Flyway owns schema and Prisma is removed from the runtime (schema.prisma stays as documentation only — **never two writers**).
- **Java stack assumption:** Spring Boot 3.x, Java 21, Gradle (Maven works too), JPA/Hibernate or jOOQ, Flyway, JUnit 5 + Testcontainers.

---

## Before you start: the honest prerequisites

You do not need to master Java first, but you cannot drive this alone from zero in a weekend. Treat the note as a map and either (a) learn in this order while building small slices, or (b) pair with/hire one Java developer for the Spring portions — Phase 9's estimate (6–8 days) assumes a Java developer.

Learning order, shortest useful path (roughly 4–6 weeks part-time):

1. **Java 21 basics** — types, records, sealed classes, `Optional`, streams, `List`/`Map`, exceptions, packages, Gradle `build.gradle.kts`. Build a CLI that reads JSON and writes a file.
2. **Spring Boot 3** — start.spring.io project (Web, Validation, Data JPA, Security, Flyway, PostgreSQL, Testcontainers); `@RestController`, `@Service`, `@Repository`, dependency injection, `application.yml`, profiles.
3. **Database** — JPA entities mapped to the existing snake_case tables, `@ManyToOne`/`@OneToMany`, pessimistic/optimistic locking, transactions, Flyway SQL migrations. Test on a clone of the local Postgres `datum` database first.
4. **HTTP contract and errors** — JSON field names, validation annotations, `@RestControllerAdvice`, pagination, idempotency for POST, HTTP status mapping.
5. **Security** — Spring Security resource server validating a JWT, request headers (`X-Agency-Id`, `X-Country-Id`), CORS only between Next and Java, never exposing Java directly to browsers.
6. **Testing** — JUnit 5, MockMvc, `@SpringBootTest` + Testcontainers Postgres, fixture-based conformance tests.
7. **Docker & deploy** — build a container, run locally next to Postgres, then Flyway/Spring on the hosting platform; health endpoint.

Keep the Node app running the whole time. Never park Datum waiting for Java.

---

## Step-by-step conversion

### Step 0 — Freeze and record the current backend (half a day)

- Tag/commit the current state (`git tag backend-ts-baseline`). Do not mix Java work with product work.
- Dump the database for reference: `pg_dump "$DATABASE_URL" > backup-before-java.sql` (keep credentials out of git).
- Generate the contract. `packages/contracts` exists; the zod→OpenAPI script and the HTTP adapters are **not built yet** — they are Phase 9 tasks. Add `scripts/export-openapi.ts` using `zod-to-openapi` (or `@asteasolutions/zod-to-openapi`) and output `docs/openapi.json`. Review the paths and shapes by hand against the actual server actions/pages:
  - public: `GET /countries`, `GET /countries/{code}`, `GET /countries/{code}/properties`, `GET /countries/{code}/properties/{ref}`, `POST /countries/{code}/inquiries`
  - dashboard workspace: login/session helpers, overview, inventory, draft create, listing editor read/update per step, media list/add/remove, model detail/labels/settings/remove, publish
  - dashboard inquiries: list, counts, detail, status update, reply
  - platform: agencies list, agency status set, markets list, market update
  - client account: OTP request/verify (may stay in Next), favorites list/merge/remove, saved searches list/add/remove, inquiry history
- Write down every error code and exact JSON fixture the existing e2e/unit tests assert.
- Record current gates: `bun run verify` is green (24 tasks, 124 unit, 40 e2e as of this commit).

**Exit:** `openapi.json`, baseline tag, DB backup, a one-page list of every endpoint and status code.

### Step 1 — Create the Java project as a separate service (1 day)

- New directory `services/datum-api/` (new Gradle project, its own repo or same monorepo — same monorepo is simpler for contracts and fixtures).
- Generate with start.spring.io: **Spring Boot 3.5+ (or current 3.x), Java 21, Gradle Kotlin DSL**; dependencies: Web, Validation, Data JPA, PostgreSQL, Flyway, Security, OAuth2 Resource Server, Actuator, Testcontainers, Lombok optional (prefer Java records for DTOs).
- Package `dev.datum.api` with slices: `catalog` (countries/agencies), `property`, `inquiry`, `workspace`, `platform`, `clientaccount`, `shared` (errors, security, storage, clock).
- `application-local.yml` points to a **clone** database (e.g. `datum_java`) and local S3 MinIO; never write to the shared dev DB during bring-up.
- Add `GET /actuator/health` and a trivial `GET /api/v1/ping` returning the Datum envelope; run it in Docker Compose with Postgres 18 and MinIO.
- Add a `docker-compose.yml` at repo root or in the service: Postgres 18, MinIO, Java service.

**Exit:** containerized Spring Boot starts, `/actuator/health` is `UP`, connects to a cloned Postgres and MinIO.

### Step 2 — Put the schema under Flyway (1 day)

- Create `services/datum-api/src/main/resources/db/migration/`.
- Baseline: copy the SQL from the four current Prisma migrations in order into `V1__baseline.sql` (you can use `prisma migrate diff --from-empty --to-schema-datamodel packages/db/prisma/schema.prisma --script` to double-check the full DDL). Verify by comparing `\d+` on every table with the Prisma database.
- Keep the exact table and column names (snake_case via `@@map`/`@map`), Postgres enums (`deal_type`, `listing_status`, `model_status`, `fallback_rule`, `agency_status`, `user_role`), UUID defaults, indexes and unique constraints. Java entities must map to the existing names with `@Table(name = "...")`, `@Column(name = "...")`, `@Enumerated(EnumType.STRING)` or string columns.
- Put `spring.jpa.hibernate.ddl-auto: validate` in every profile. Flyway runs migrations on startup (`spring.flyway.enabled: true`), or as a deploy step; never let Hibernate create/alter schema.
- Run Flyway against the clone. `flyway_schema_history` is now the owner of schema changes. **Stop using `prisma migrate` from this moment.** Keep `packages/db/prisma/schema.prisma` read-only as documentation until the Prisma runtime is deleted.
- Test: start the existing Node app against a database migrated only by Flyway; run `bun run db:seed` (Prisma seed only inserts data, no DDL) and the existing unit/integration tests that touch the DB. This proves the baseline is exact.

**Exit:** Flyway-migrated clone works with the seed script and the Node core integration tests; `ddl-auto=validate` passes.

### Step 3 — Port the shared primitives first (1–2 days)

Do the small pure pieces before repositories; they are where subtle bugs hide:

- **Money:** prices are integer minor units (long / `Long` in Java) plus ISO currency from `Country`. Never `double`/`float`. Formatting stays in the Next UI.
- **Time:** `Instant`/`OffsetDateTime` with `timestamptz`; `Clock` injectable for tests.
- **IDs:** UUIDs; refs are public `D-1042`-style strings, uppercase on lookup as the TS code does.
- **Errors:** one `ApiException` hierarchy + `@RestControllerAdvice` returning `{ code, message, fieldErrors? }` and status mapping:
  - `NOT_FOUND` → 404, `VALIDATION_FAILED` → 400 (with `fieldErrors`), `CONFLICT` → 409, `FORBIDDEN` → 403, `MODEL_NOT_READY` → 409/422 per existing tests, `UPLOAD_REJECTED` → 413/422, `RATE_LIMITED` → 429.
- **Rules to port as pure `@Service` classes (unit-testable, no DB):**
  - `publishChecks.ts` → publish readiness checks (title, deal type, price, media, location pin, model never blocks publishing)
  - `modelChecks.ts` / `modelReport.ts` → model limits (120,000 triangles, 16 MB etc.), storey detection (`Site_*` nodes), derived checks
  - `propertySort.ts` → card sorting rules
  - `country-service.ts` → market resolution/fallback (`FALLBACK_MARKET_CODE = "ir"`, enabled deal types, currency label, locale, direction)
  - `rateLimit.ts` → sliding window limiter (in-process is not enough across Java replicas — use Redis or a Postgres table from day one in Java)
- Copy the existing unit test cases from Vitest to JUnit for these classes; keep the TypeScript tests running until cutover.

**Exit:** Java unit tests for the pure rules match the existing TS fixtures (same inputs → same outputs/errors).

### Step 4 — Implement repositories and services slice by slice (5–10 days)

Port in order of risk and traffic. One slice = repository + service + controller + fixture tests.

1. **Country/catalog** (`CountryRepository`, `AgencyRepository`, `CountryService`, `AgencyService`) — read-only, simplest warm-up. Verify markets: Iran default with fa-IR/RTL, enabled deal types, currency; Turkey; agency verified/suspended flags.
2. **Public property** (`PropertyRepository`, `PropertyService`) — list/search/counts/featured/by-ref with filters (country, deal type, district, price, area, beds, model presence, sort), **deal-type filtering must honour `countries.enabled_deal_types`**, draft/unpublished excluded from public queries, pin accuracy, card DTO exact shape (camelCase fields, minor-unit price + currency). This is the canary surface.
3. **Inquiry** (`InquiryRepository`, `InquiryService`) — create (country-scoped, summaries, status NEW), rate limit keyed IP+phone, agency-scoped inbox list/counts/detail, status transitions, reply note (2–2000 chars → REPLIED + repliedAt). Foreign agency id must behave as not found, not forbidden. Port the existing scope tests.
4. **Workspace** (`WorkspaceRepository`, `WorkspaceService`) — auth user lookup, overview counts/tiles, inventory search/pagination/status tabs, create draft, editor read, per-step saves (basics/location/pricing/details? match the actual steps in `apps/dashboard` code), media add/remove, model labels/settings/remove, publish + readiness checks, model queue rows. Every query filters by `agencyId`; every publish/validation rule must match `publishChecks.ts`.
5. **Platform admin** (`PlatformRepository`, `PlatformService`) — agencies list/status (VERIFIED/SUSPENDED with verified date), markets read/update including `enabledDealTypes`.
6. **Client account** (`ClientAccountRepository`, `ClientAccountService`) — OTP create/verify (HMAC-SHA256 secret, 6 digits, 5-minute TTL, five attempts, consume once — keep the exact algorithm or keep OTP in Next during the seam), `findOrCreateClient`, favorites list/merge (skip duplicates)/remove, saved searches (`query` JSON `{ "qs": "..." }`), inquiry history by phone.
7. **Stats** — `ListingDailyStat` aggregation (daily counts per listing). If the dashboard currently computes live counts, port the live queries first and keep stats for later.

Data-access guidance:

- Prefer **jOOQ** or Spring `JdbcClient` for complex search/count queries (exact SQL control, Postgres enums/JSON easy), JPA for straightforward CRUD — or JPA everywhere if you are learning; just never let Hibernate generate DDL.
- Match Prisma's optional fields/nullability exactly; JSON responses must be byte-shape compatible with the zod contracts (camelCase in JSON, snake_case in DB).
- Writes use transactions; preserve optimistic version columns and unique constraints (`favorites` unique user+ref, saved searches, phone OTP).
- Every repository method must take a scope parameter (`countryId` or `agencyId`) with no default; service layer never accepts an unscoped query.
- Integration tests: JUnit + Testcontainers Postgres + Flyway + seed-equivalent fixtures. For each port, run the **same fixtures** as `packages/core/src/repositories.integration.test.ts` and mirror the exact expected shapes/errors.

**Exit per slice:** MockMvc tests against a Testcontainers DB pass with the recorded fixture payloads; error codes match; scoping negative tests pass (agency A cannot read agency B's draft/inquiry; Iran cannot see Turkey data; disabled EXCHANGE hides exchange listings/counts/chips).

### Step 5 — Security and scoping at the boundary (1 day)

- Keep Auth.js owning the browser session in `apps/dashboard`. Next route handlers/server actions that talk to Java obtain/sign a **short-lived service JWT** (5 min, audience `datum-api`, issuer `datum-next`, secret/JWK shared via env) containing `userId`, `agencyId` (nullable for platform admin), `role`, and request id; forward `countryId`/`agencyId` per repository contract.
- In Spring Security: stateless resource server, validate signature/issuer/audience/expiry, map role; reject missing scope on agency routes. Never accept client-supplied `agencyId` for agency data — derive it from the token, and treat mismatches as not found where the existing backend does.
- CORS: only the Next servers' server-side calls in production; Java is not a public browser API in the seam architecture.
- Rate limits: client inquiry limit (4 per IP+phone per 10 min) and login/upload limits; store counters in Redis/Postgres so multiple Java instances share them.
- Secrets: `DATABASE_URL`, `SERVICE_JWT_PUBLIC_KEY`/secret, `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `SMS_API_KEY`; never in git; different values per environment.
- If you later want Java to own browser sessions too (full conversion, not the seam), add Spring Security session + phone OTP + CSRF and move the client cookie/session code — treat it as a separate project after the seam works.

**Exit:** Next BFF can call Java with a service token; requests without/with wrong scope get 401/403; negative tests pass.

### Step 6 — Storage, media and model pipeline (2–3 days)

- Implement `StorageService` in Java over S3 (AWS SDK v2 or MinIO client). Same key layout as now: `.storage/models/<ref>/r<n>/{model.glb,poster.jpg,still-*.jpg,source/...}`, `.storage/media/<ref>/...`, uploads temp prefix. Bytes never in DB; DB stores keys.
- Signed upload/read URLs: for the seam, keep issuing them in Next if Java is not ready, or move signing to Java with the same expiry/size rules; media validation caps (image MIME/size, upload limit) mirror `workspace-service.ts`.
- Model pipeline: keep `scripts/model-process.ts` as a Node CLI/worker for v1. Java creates a model job row/queue message and tracks statuses PROCESSING/READY/FAILED, applying `evaluateModelReport`-equivalent checks; Node worker calls back `/internal/model-jobs/{id}/result` with metrics/error/revision or writes the same `property_models`/`model_revisions` rows atomically. Preserve `--replace` revision semantics (`r<n>`, archive previous into `model_revisions`, bump revision; plain reprocess keeps revision) and the FAILED reason strings the UI shows. Porting the GLB processing itself to Java is optional and should wait until after cutover.
- Model labels/levels (`ModelLevel` storeys) and fallback rule (`ModelFallback`), `defaultView` persist exactly as stored; the viewer currently still uses fixed exterior preset — do not silently change that in migration.

**Exit:** upload → job → READY/FAILED row visible in dashboard; poster/stills signed URLs resolve through the Next/Java boundary; remove model deletes rows and stored keys.

### Step 7 — Next HTTP adapters behind the existing ports (3–5 days)

This is the actual Phase 9 seam work in the Next repo:

- Add `packages/core/src/adapters/http/` (`http-property-repository.ts`, `http-workspace-repository.ts`, `http-inquiry-repository.ts`, `http-agency-repository.ts`, `http-country-repository.ts`, `http-platform-repository.ts`, `http-account-repository.ts`, `http-client-account-repository.ts`) plus a small `http-client.ts` that:
  - builds `API_BASE_URL + /api/v1/...`
  - attaches service JWT + `X-Request-Id` + country/agency scope headers
  - parses error envelope and throws typed errors (`NotFoundError`, `ValidationError`, etc.) exactly like Prisma adapters
  - handles timeouts/retries idempotently for GET; no automatic retry for writes unless idempotency key exists.
- Add `API_BASE_URL`, `BACKEND_MODE` (`prisma` | `java`), service JWT envs through `packages/config` so client/dashboard/core all see them; selection happens once at module load/core creation, per env. Do not scatter conditionals in components/actions.
- Build the **port conformance suite**: one Vitest fixture set that runs against `prismaXRepository` and `httpXRepository` (skipped if `API_BASE_URL` unset) and compares deep-equal shapes/errors. Start with read-only PropertyRepository; extend slice by slice.
- Switch a canary route first with `BACKEND_MODE=java` in one environment (e.g. search or property read). Observe logs, error rates, response parity, latency. For writes, enable per capability with a feature flag/route allowlist inside the HTTP adapter.
- Keep server actions/route handlers unchanged — they call `getCore()` as today; only core wiring changes.
- Mobile/dashboard/client BFF authentication continues to run in Next; Java receives trusted service tokens.

**Exit:** conformance suite passes on both adapters for all ported slices; canary route green for a week; no Prisma write happens on ported paths.

### Step 8 — Cut over and remove the second writer (1–2 days)

Order matters to avoid data divergence: Java and Prisma can share the same Postgres **during the seam** only if every table has exactly one writer at a time per capability. Never let both write the same table.

1. Choose one writer per capability:
   - Reads: can switch back and forth safely.
   - Writes: move one capability at a time (inquiries → workspace drafts/edits → media/models → platform → client account). While Java owns a capability, disable/prisma-disable the Prisma adapter for it in that environment (route allowlist + env flag). Document the ownership matrix in `docs/java-cutover.md`.
2. Run migrations through Flyway only. Remove `prisma migrate` from deployment scripts; keep `prisma generate` only if seeded data scripts still need it or replace `db:seed` with a Java/SQL seed. Best: move the seed SQL/data into Flyway or a SQL fixture and drop Prisma completely.
3. Remove Prisma from runtime: delete Prisma clients from `createCore` wiring, remove `@datum/db` from production dependencies when no longer used, keep the schema file as documentation in `docs/` only. Mark the TS adapter deletion PR separately; keep HTTP adapters.
4. Deploy: Java service on a host that can reach Postgres and S3 (Flyway on deploy, health checks, rolling restarts, logging with request ids, metrics). Next Vercel projects get `API_BASE_URL` + service JWT envs. Ports: Next :3000/:3101 public; Java internal/private.
5. Rollback plan: before each capability switch, take a DB snapshot; rollback is `BACKEND_MODE=prisma` + restore/verify the tables Java wrote since the snapshot, or a dual-run observation period for reads. Practice rollback once in staging.

**Exit (proposal Phase 9):** fixture suite passes on both adapters; one route on Java for a week under canary; Prisma write path is off.

### Step 9 — Optional full conversion (only if you truly want everything in Java)

The seam leaves Auth.js, phone OTP UI, signed-URL issuance in Next. A **full** backend conversion additionally moves:
- Browser sessions/auth: Spring Security login, OAuth/password hashing, CSRF/CORS, session cookie; Auth.js removed from Next (or Next becomes a pure BFF proxy).
- Client phone OTP issuance/verification and SMS provider.
- Dashboard BFF route handlers (`/api/session`, `/api/media/[...key]`) and signed URL signing.
- Server actions become thin HTTP calls into Java; Next keeps only rendering/UI.
- Deployment becomes 3 services: client, dashboard, Java API, plus worker.

This doubles the work and risk compared with the seam and is not required by the roadmap. Do the seam first, run it in production for a while, and only then decide if full conversion is worth it.

---

## Concrete file/port mapping

| TypeScript today | Java target (suggested) |
|---|---|
| `packages/core/src/ports/property-repository.ts` | `dev.datum.api.property.PropertyRepository` (Spring `@Repository`) + `PropertyController` `/api/v1/countries/{code}/properties` |
| `ports/workspace-repository.ts` | `workspace.WorkspaceRepository`, `WorkspaceController` `/api/v1/workspace/...` (agency from JWT) |
| `ports/inquiry-repository.ts` | `inquiry.InquiryRepository`, public POST `/api/v1/countries/{code}/inquiries`, dashboard `/api/v1/workspace/inquiries` |
| `ports/agency-repository.ts`, `country-repository.ts` | `catalog.AgencyRepository`, `CountryRepository`, `CatalogController` |
| `ports/platform-repository.ts` | `platform.PlatformRepository`, `PlatformController` `/api/v1/platform/...` (role PLATFORM_ADMIN) |
| `ports/account-repository.ts`, `client-account-repository.ts` | `account.*` (or keep Auth.js/OTP in Next during seam) |
| `ports/file-storage.ts` | `shared.storage.S3StorageService` |
| `ports/job-queue.ts` | `shared.jobs.JobQueue` (Postgres `SELECT … FOR UPDATE SKIP LOCKED` or Redis/BullMQ-compatible) |
| `ports/sms-provider.ts` | `account.SmsGateway` (real provider) or stay in Next |
| `services/*.ts` | `@Service` classes per slice; pure rules as unit-tested classes |
| `repositories/prisma-*.ts` | `adapters/jpa`/`adapters/jooq` repositories (Flyway owns schema) |
| `packages/db/prisma/schema.prisma` | `docs/schema-reference.sql` after cutover; live DDL in Flyway |
| `packages/contracts` | `docs/openapi.json` + generated/validated Java DTOs |
| Next `apps/client` / `apps/dashboard` | unchanged, plus `packages/core/src/adapters/http/*` and `BACKEND_MODE` wiring |

## Definition of done checklist

- [ ] `docs/openapi.json` exported from contracts and reviewed against every existing action/page.
- [ ] Java service starts in Docker with Postgres 18 + MinIO; `/actuator/health` up.
- [ ] Flyway baseline creates a schema identical to the Prisma clone (diff every table, enum, index, default); `bun run db:seed` works against it.
- [ ] Pure rule tests (publish checks, model checks/report, sort, market resolution, rate limiter) green in JUnit with same fixtures as Vitest.
- [ ] Repository/service tests green per slice with Testcontainers Postgres; scope negative tests green (cross-agency, cross-market, draft leakage, disabled deal types).
- [ ] Error envelope matches; every status/body asserted by existing e2e has a MockMvc equivalent.
- [ ] Service JWT auth + scope headers verified; browser cannot call Java directly; secrets only in env.
- [ ] S3 storage keys compatible; signed URLs work; model pipeline produces READY/FAILED rows with same reason strings and revision behavior.
- [ ] HTTP adapters implemented behind ports; `BACKEND_MODE=java` selects at module load; conformance suite passes for both adapters.
- [ ] Canary route runs a week in production with no divergence; owner matrix says one writer per table; Prisma runtime removed from production.
- [ ] Rollback rehearsed; runbook has Java deploy, migration, restore, and incident steps.
- [ ] Phase 8 smoke/lighthouse/accessibility gates still pass after each switch.

## Largest risks and how to avoid them

1. **Two writers** (Prisma and Java both writing the same tables) → data corruption. Freeze ownership per capability; enforce with route flags and a written matrix; delete Prisma runtime at cutover.
2. **Schema drift** — Hibernate `ddl-auto update` or leftover `prisma migrate` altering tables. Use `validate` only, Flyway only; keep the Prisma folder read-only from Step 2 onward.
3. **Enum/JSON mismatch** — Postgres enums as strings, minor-unit longs, snake_case DB vs camelCase JSON, nullability, `{qs}` saved-search JSON, `r<n>` revisions. Fixture conformance tests catch these; write them before controllers.
4. **Auth hole** — accepting agency/country ids from client input instead of token scope, or exposing Java publicly. Enforce scope in the security filter/repository and test negative cases.
5. **Model pipeline rewrite temptation** — porting Chromium/three.js/gltf-transform work to Java is slow and risky; keep the Node CLI worker until the seam is stable.
6. **No Java experience on the team** — this is why Phase 9 waits for a Java team. Phase 8 can ship without any of it. If you hire one Java developer, their first task should be Step 1–2 + Country/property read slice against the conformance fixtures; the Spring Boot + Flyway skeleton must come before any service rewrite.
