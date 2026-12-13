# Agent rules

Non-negotiable rules for ANY agent working in this repo. Read this file fully
before touching code. If a change would violate a rule here, stop and follow
the rule, not the shortcut.

---

## 1. File naming schema

All source files are kebab-case with the file's role separated by a dot:

- `auth.provider.tsx` — context provider
- `auth.screen.tsx`, `dashboard.screen.tsx` — screens
- `fullscreen-spinner.component.tsx` — shared components
- `itch.strategy.ts`, `itch.guard.ts` — backend
- `db.module.ts`, `db.inference.ts`, `users.service.ts`, `base.repository.ts`

Excluded from the dot rule (entry/config files): `App.tsx`, `main.ts`,
`*.config.*`, `*.json`, `tsconfig*`, `metro.config.js`.

## 2. REST API design (STRICT)

- Everything is a RESOURCE. Routes are nested under the owning resource:
  - `GET users/{user_id}/payments` — a user's payments (list)
  - `GET users/{user_id}/payments/{payment_id}` — single payment
  - `POST users/{user_id}/payments` — create (import) payments
  - `GET users/{user_id}/itch/profile` — external itch.io data of the user
- `me` is STRICTLY reserved for the auth endpoint that returns the decoded
  JWT (`GET /auth/me`). NEVER name anything else "me".
- **Controller = lowest level.** The `@Controller()` decorator is only the
  top-level segment (e.g. `@Controller('users')`); method decorators carry
  the rest (`@Get(':user_id/payments')`). NEVER nest resource paths inside
  `@Controller('users/:user_id/payments')` and NEVER create per-sub-resource
  controllers for the same top-level resource.
- Controllers contain route handlers only. Put reusable validation and
  orchestration in domain services. Do not define helper methods in controllers.
- One resource = one controller file. All `users/*` routes live in
  `users.controller.ts` (users, their payments, their itch sub-resources).
- Entity list endpoints use the companion protocol's `PaginatedDto<T>`:
  `{ data, meta: { total, limit, offset } }`.
- Computed/non-entity responses (aggregates, summaries) are isolated
  dedicated DTOs — rare, never as envelopes around entities.
- Do not invent endpoints nobody calls. Every endpoint must have a consumer
  (frontend). No speculative endpoints.

## 3. DTO = ENTITY, ALWAYS

- The types library follows the companion project's `src/dtos` structure, explicit
  barrel exports, Swagger properties, validation, and transformation decorators.
- Keep the companion's `pagination.dto.ts` and `health.dto.ts` unchanged.
  Public entity DTOs declare `id`, `created_at`, and `updated_at` explicitly;
  database rows include those columns.

- The wire DTO mirrors the database entity **field-for-field, 1:1, ALL
  columns** — including ones you personally find icky (PII like email, ip,
  billing). No cherry-picking columns, no `columns:` projections in
  drizzle queries to "clean up" the payload, no omissions.
- Drizzle `columns:` objects may only be used for internal optimizations
  where the result is never returned to a client.
- Column aliasing in queries is forbidden (drizzle typing breaks) — if the
  name differs, the DTO field name IS the entity field name.
- Dates are typed as `Date` in DTOs (serialized as ISO over the wire).
- NEVER write `toDto()`/mapping functions in controllers or services. Rows
  flow straight from repository → service → controller → wire.
- If a response genuinely needs a different shape than the entity, create an
  ISOLATED dedicated DTO (e.g. `PaymentsSummaryDto`). This is the exception,
  not the pattern.

## 4. Pagination

- Reusable `PaginationDto` (in `libs/types`) for ALL list endpoints:
  `limit` (1–100, default 20) and `offset` (≥ 0, default 0), validated via
  class-validator decorators.
- Controllers pass `pagination.limit` / `pagination.offset` DIRECTLY into
  the repository call. NO fallback values (`?? 20`) in controllers — the
  DTO owns defaults, minimums and maximums.
- Offset pagination (`limit`/`offset`), matching `BaseRepository.findMany`.
- The frontend uses response `meta.total`, `meta.limit`, and `meta.offset` for pagination.

## 5. Shared lib patterns (STRICT)

- Data access lives ONLY in `libs/shared` and follows the layered pattern:
  - `db/schemas/*.sql.ts` — one explicit table definition per file; `index.sql.ts` only exports tables
  - Define `id`, `created_at`, and `updated_at` first, followed by a blank line and domain columns.
    Write each column definition explicitly; do not use column factories or spread metadata helpers.
  - `types/*.types.ts` — `InferSelectModel`/`InferInsertModel` types
  - `repositories/*.repository.ts` — thin `BaseRepository` subclass
  - `services/*.service.ts` — thin `BaseService` subclass
  - `modules/*.module.ts` — wires repository + service, exports service
- Database bootstrap, inference, constants, and Drizzle setup follow the companion
  without custom context services, lock keys, transaction wrappers, or migration runners.
- Base repository and base service are copied unchanged from the companion
  API. Entity repositories inject `DATABASE_KEY`; services use the inherited
  CRUD, query, batch, and transaction methods. NO custom
  query methods, NO direct `database` injection in services, NO raw SQL in
  feature code, NO `onConflictDo...` outside the base layer.
- Feature-specific LOGIC (mapping, parsing, orchestration) lives in the
  domain lib (`libs/itch` etc.) and composes the shared services through
  their public methods.
- NEVER bypass the pattern by injecting `DATABASE_KEY` into feature
  services or controllers.
- Symbol-based injection token constants end in `_KEY`. The symbol
  description uses the same name without `_KEY`, such as
  `S3_PUBLIC_BUCKET_KEY = Symbol('S3_PUBLIC_BUCKET')`.
- Config values NEVER reach services through `ConfigService` directly.
  Services inject dedicated `Symbol()` keys (e.g. `TOKEN_ENC_KEY`,
  `JWT_SECRET_KEY`, `AUTH_CONFIG_KEY`, `DATABASE_URL_KEY`); only module-level
  providers touch `ConfigService` via `inject: [ConfigService]` +
  `getOrThrow` factories.

## 6. Storage

- Asset bytes belong only in private S3-compatible object storage through
  `libs/storage`. PostgreSQL stores file metadata and cleanup jobs only.
  Never persist asset bytes, base64 files, or image blobs in PostgreSQL.
  Authorize file reads before accessing storage. Keep storage credentials
  server-side and preserve deletion retries when storage is unavailable.

## 7. Frontend

- Use Vite, React, and TypeScript in `apps/app`.
- Import wire types from `@libs/types` using type-only imports.
- Validate required browser environment variables with Zod.
- Keep secrets out of `VITE_` variables.

## 8. General engineering

- Keep the base repository and base service unchanged.
- Do not add speculative code, endpoints, hooks, or exports.
- Keep comments for non-obvious invariants.
- After changes, run API and app typechecks, `biome check`, `nest build api`, and the Vite build.
- Generate schema migrations with `pnpm db:migrate` and apply to a fresh template database.

## 9. Docker development

- Every application in `apps/*` must include `Dockerfile` for production and `Dockerfile.dev` with hot reload.
- Docker Compose is the default development environment for all applications and supporting services.
- `pnpm dev` starts the complete stack. Run database commands in the API container.
- Bind source directories only. Keep container dependencies in the image and never mount host `node_modules`.
- Watch dependency manifests and lockfiles to rebuild affected development images automatically.
- Keep application Dockerfiles, Compose services, setup, and documentation in sync when adding an application.
