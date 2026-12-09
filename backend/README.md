# Codoven API

NestJS 11 and TypeScript API for the Codoven requests and admin panel. NestJS 11 is pinned to keep the backend on the conventional CommonJS toolchain; Node.js 22.12 or newer is required. All package versions and the npm lockfile are committed.

## Run locally

From the repository root:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
npm run admin:provision
npm run dev
```

The API listens at `http://127.0.0.1:4000/api/v1`. The Next.js application proxies its API calls to this server, so the browser uses the same frontend origin. `HOST` and `PORT` can be overridden in `.env`. Open `/admin/login` to sign in.

`admin:provision` is a local interactive command: enter your email, display name and an 8–128-character password twice. Password input is hidden, never printed, never accepted in command arguments or environment variables, and cannot be piped. It creates a new active manager or restores an existing record with that email as an active manager and revokes that account's sessions. There are no default credentials, public signup or HTTP bootstrap endpoint. Existing admin records retain their data after migration but cannot log in until a manager provisions a password or this local command is used.

```powershell
npm run build
npm start
npm run db:migrate
npm test
```

`dev` uses Node's file watcher and `ts-node` with decorator metadata enabled. Production `start` runs compiled JavaScript. The test command compiles first and exercises the real HTTP pipeline with Node's built-in test runner.

## Database

Local development uses **PGlite**, an embedded PostgreSQL engine backed by files at `backend/data/pglite`. Data is retained after server restarts; it is not browser storage or a JSON mock. The data directory, `.env`, build outputs and dependencies are gitignored. `PGLITE_DATA_DIR` accepts an absolute path, a path relative to the backend working directory, or `memory://` for isolated tests. One API process should own a local PGlite data directory.

**Stop the API before `admin:provision` or `db:migrate` when using PGlite.** Those commands open the same local database. The provisioner rejects an API listener on its configured host/port as an additional check; it cannot detect every unrelated process opening the directory. PostgreSQL uses pooled connections and transaction locks, so its provisioning command can run while the API is online.

Set `DATABASE_URL` to use a conventional PostgreSQL server through a `pg` connection pool instead. Both adapters run the same parameterized SQL, schema and migration files. External PostgreSQL requires a pre-created database and a database user that can apply the migrations.

```dotenv
DATABASE_URL=postgresql://codoven:password@127.0.0.1:5432/codoven
```

Migrations in `migrations/` execute in a transaction and are recorded with SHA-256 checksums in `schema_migrations`. They run automatically on application startup unless `DB_AUTO_MIGRATE=false`; use `npm run db:migrate` for a separate migration step. Applied migration files must remain unchanged; add another numbered SQL file for future schema changes. The initial migration seeds only the seven canonical services. Admin and request records start empty.

## Structure

```text
src/
  auth/         session authentication, CSRF/RBAC guards, password hashing and local provisioner
  admins/       controllers, DTOs, service, repository and response types
  requests/     controllers, DTOs, service, repository and response types
  dashboard/    real aggregate counts and recent request summaries
  catalog/      canonical service catalog
  common/       input normalization and safe API exception handling
  database/     adapters, lifecycle, migration runner and migration CLI
  health/       database-backed readiness endpoint
  app.ts        shared application factory and global validation
migrations/     versioned PostgreSQL SQL
test/           isolated HTTP integration and disk persistence tests
```

Controllers validate inputs and call services. Services implement business rules and transaction boundaries. Repositories hold parameterized queries. `DatabaseService` selects the local PGlite adapter or pooled PostgreSQL adapter. Requests, services and admins use normalized tables, UUID keys, foreign keys, indexes and timestamps. Request status changes are stored separately as history.

## API

All paths below start with `/api/v1`.

| Method | Path | Access and purpose |
| --- | --- | --- |
| GET | `/health` | Public readiness: `{status:"ok"}` only |
| GET | `/services` | Public service catalog |
| POST | `/requests` | Public, validated and rate-limited contact submission |
| POST | `/auth/login` | Public, rate-limited email/password login |
| GET | `/auth/me` | Signed-in admin profile and CSRF token |
| POST | `/auth/logout` | Signed-in admin + CSRF; invalidate current session |
| PUT | `/auth/password` | Signed-in admin + CSRF; verify current password, replace it, revoke all sessions |
| GET | `/auth/assignees` | Signed-in admins; active `{id,name,isActive}` assignment options |
| GET | `/requests` | Signed-in admins; search, filter and paginate requests |
| GET | `/requests/:id` | Signed-in admins; details and status history |
| PATCH | `/requests/:id` | Signed-in admins + CSRF; update status, note or assignee |
| DELETE | `/requests/:id` | Managers + CSRF; permanently delete one request and its service links/history; empty 204 on success |
| GET | `/admins` | Managers only; search/filter management records |
| POST | `/admins` | Managers + CSRF; create an admin record, optionally with password |
| PATCH | `/admins/:id` | Managers + CSRF; edit record/access or reset another person's password |
| GET | `/dashboard` | Signed-in admins; counts and recent request summaries |

Every unsafe request, including login and public contact submission, must send `Origin` matching an exact entry in `FRONTEND_ORIGINS` and JSON content (`application/json`; bodyless logout is allowed). The development defaults are `http://localhost:3000,http://127.0.0.1:3000`. Privileged writes also require `X-CSRF-Token` from login or `/auth/me`. The Next.js proxy forwards the host-only session cookie and these headers; the session token never needs to be read by frontend JavaScript.

Public request body:

```json
{
  "name": "شرکت نمونه",
  "phone": "09123456789",
  "serviceIds": ["website", "crm"],
  "description": "سامان‌دهی درخواست‌ها و فرایندهای فروش شرکت",
  "submissionKey": "d19a9e3c-f311-4d7b-b16b-8da5a759e6ce"
}
```

`submissionKey` is an optional client-generated UUID v4. Retrying the same normalized payload returns the original request ID and timestamp. Reusing the key with different content returns HTTP 409. Request creation, selected services and initial history are committed together.

Names require 2–100 characters and at least two letters; phone numbers accept Persian or Arabic digits and normalize separators to 8–15 digits with an optional leading `+`; descriptions require 10–2000 characters. Select 1–7 different valid service IDs: `website`, `telegram`, `ai`, `mobile`, `wordpress`, `cms`, `crm`. Unknown fields are rejected. Validation errors have `{ "statusCode": 400, "message": [...] }`; other API errors use the same structure with a string or array message and never expose SQL details.

Request list queries accept `q` (name or phone), `status`, `serviceId`, `page` (default 1) and `pageSize` (default 10, maximum 50). Results are newest first and return `{items,total,page,pageSize}`. Status values are `new`, `in_progress`, `completed`, and `archived`.

Request patch bodies accept `status`, `internalNote` (maximum 4000 characters), and `assignedAdminId` (an active admin UUID or `null` to clear). Changing a status appends a history event. Patching the current status does not duplicate history.

Permanent request deletion requires a current manager session, a valid CSRF token, an allowed Origin and JSON content type, including when the DELETE body is empty. The transaction rechecks manager access before deleting. Database foreign keys remove the request's selected-service links and status history; service definitions, admins and other requests remain. A missing request returns 404, including a repeated deletion; malformed UUIDs return 400. Deleted requests leave search, pagination and dashboard aggregates immediately and cannot be restored through the application.

Admin creation accepts `name`, `email`, optional `phone` and `password`, and `role` (`manager` or `admin`). Emails are trimmed, lowercased and unique case-insensitively. Admin patch bodies also accept `isActive` and optional `password` for another person. Credential/profile edits and session revocations happen in one transaction. Managers cannot demote, deactivate or reset their own account through admin-record edits; use `/auth/password` with `{currentPassword,newPassword}` for your password. Serialized account transactions preserve at least one active, login-enabled manager. Admin records have no delete endpoint. Admin list queries accept `q` and `isActive=true|false`.

## Security behavior

- Global authentication is deny-by-default; only explicitly public routes bypass it. Managers administer users and permanently delete requests; both active roles can read and update requests.
- Newly provisioned, created or replaced passwords must contain 8–128 characters. Login and current-password verification retain their existing bounds for credential compatibility.
- Passwords use asynchronous Node.js scrypt (`N=131072,r=8,p=1`), random salts and constant-time comparisons. At most two password derivations run concurrently to bound memory. Unknown users incur the same derivation cost.
- Login generates a random 256-bit opaque session token; the database stores its SHA-256 hash. Sessions expire after 8 hours or 30 minutes idle, with at most ten live sessions per account. Logout removes the token; password, role, activity or email changes revoke all target sessions. Credential state is checked again after hashing to prevent reset/revocation races.
- Cookies are HttpOnly, SameSite=Strict, Path=/ and host-only. Production uses `__Host-codoven_session; Secure`; development uses `codoven_session`. CSRF tokens are cryptographically bound to the session. No auth tokens are stored in localStorage.
- The backend requires explicit HTTPS `FRONTEND_ORIGINS` when `NODE_ENV=production`. Deploy the public Next.js application behind HTTPS and keep the NestJS port private. The default backend bind is loopback. CORS is not broadly enabled.
- Helmet headers, private/no-store caching, 32 KiB JSON limits, disabled compressed bodies, strict DTO whitelists and safe errors apply centrally. SQL values use parameters; filters and update statements are static SQL.
- Per-process bounded throttles apply: 240 API requests/minute per peer, 20 login attempts/minute per peer, five failed login attempts/15 minutes per normalized account, and 20 public contact submissions/minute per peer. Arbitrary forwarding headers are ignored. Through the Next.js proxy, users share the backend peer quota; deployment-specific per-client limits belong at a trusted edge. Use a shared limiter store before running multiple API instances.

## Verification

`npm test` exercises the real HTTP pipeline: authenticated CRUD, anonymous denials, manager/admin boundaries, Origin/CSRF checks, cookie flags, hashed tokens/passwords, session expiry/revocation, in-flight credential/permission races, last-manager safety, request/login limits, body parsing, static-SQL injection regression cases, public contact idempotency and file-backed persistence across restarts. Tests use memory or temporary database directories and never write to normal development data.

The external PostgreSQL adapter shares SQL and migrations with the tested PGlite adapter. A live external PostgreSQL instance is not required for local development and is not exercised by these local tests.
