# Codoven API

NestJS 11 and TypeScript API for the Codoven requests and admin panel. NestJS 11 is pinned to keep the backend on the conventional CommonJS toolchain; Node.js 22.12 or newer is required. All package versions and the npm lockfile are committed.

## Run locally

From the repository root:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
npm run dev
```

The API listens at `http://127.0.0.1:4000/api/v1`. The Next.js application proxies its API calls to this server, so the browser uses the same frontend origin. `HOST` and `PORT` can be overridden in `.env`.

```powershell
npm run build
npm start
npm run db:migrate
npm test
```

`dev` uses Node's file watcher and `ts-node` with decorator metadata enabled. Production `start` runs compiled JavaScript. The test command compiles first and exercises the real HTTP pipeline with Node's built-in test runner.

## Database

Local development uses **PGlite**, an embedded PostgreSQL engine backed by files at `backend/data/pglite`. Data is retained after server restarts; it is not browser storage or a JSON mock. The data directory, `.env`, build outputs and dependencies are gitignored. `PGLITE_DATA_DIR` accepts an absolute path, a path relative to the backend working directory, or `memory://` for isolated tests. One API process should own a local PGlite data directory.

Set `DATABASE_URL` to use a conventional PostgreSQL server through a `pg` connection pool instead. Both adapters run the same parameterized SQL, schema and migration files. External PostgreSQL requires a pre-created database and a database user that can apply the migrations.

```dotenv
DATABASE_URL=postgresql://codoven:password@127.0.0.1:5432/codoven
```

Migrations in `migrations/` execute in a transaction and are recorded with SHA-256 checksums in `schema_migrations`. They run automatically on application startup unless `DB_AUTO_MIGRATE=false`; use `npm run db:migrate` for a separate migration step. Applied migration files must remain unchanged; add another numbered SQL file for future schema changes. The initial migration seeds only the seven canonical services. Admin and request records start empty.

## Structure

```text
src/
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

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Check API and database readiness |
| GET | `/services` | List the seven services |
| POST | `/requests` | Submit a public contact request |
| GET | `/requests` | Search, filter and paginate requests |
| GET | `/requests/:id` | Request details and status history |
| PATCH | `/requests/:id` | Update status, internal note or assigned admin |
| GET | `/admins` | Search admins and filter active records |
| POST | `/admins` | Create an admin management record |
| PATCH | `/admins/:id` | Edit a record or toggle its active state |
| GET | `/dashboard` | Counts, service breakdown and five recent requests |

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

Admin creation accepts `name`, `email`, optional `phone`, and `role` (`manager` or `admin`). Emails are trimmed, lowercased and unique case-insensitively. Admin patch bodies also accept `isActive`. There is no delete endpoint. Admin list queries accept `q` and `isActive=true|false`.

Authentication is intentionally absent at this stage. Admin records and role labels are management data; they do not grant access or create login accounts. The default loopback binding keeps this development API local. Add authentication and authorization before exposing management endpoints publicly.

## Verification

`npm test` checks empty initial state, seeded catalog, DTO rejection, Persian phone normalization, atomic request creation, concurrent retry idempotency, mismatched replay errors, search/filter/pagination bounds, admin uniqueness and activation, active assignment rules, status history, safe errors and file-backed persistence across a full application restart. Tests use memory or temporary database directories and do not write to the development data directory.

The external PostgreSQL adapter shares SQL and migrations with the tested PGlite adapter. A live external PostgreSQL instance is not required for local development and is not exercised by these local tests.
