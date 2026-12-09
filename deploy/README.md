# Codoven production deployment

These files target the existing Ubuntu 24.04 host with Caddy on ports 80/443 and Node.js at `/usr/local/bin/node` (22.12 or newer). Other applications on the host keep their current services, ports, databases and Caddy site blocks.

## Runtime layout

| Component | Location or address |
| --- | --- |
| Source/build releases | `/opt/codoven/releases/<release-id>/` |
| Active release symlink | `/opt/codoven/current` |
| Service account | `codoven`, dedicated system user/group |
| Website | `127.0.0.1:3100`, `codoven-web.service` |
| API | `127.0.0.1:4100/api/v1`, `codoven-api.service` |
| Persistent PGlite database | `/var/lib/codoven/pglite` |
| Production environment | `/etc/codoven/web.env`, `/etc/codoven/api.env` |
| Manual database backups | `/var/backups/codoven/` |
| Public canonical URL | `https://codoven.com`; `www` redirects to the apex |

Caddy proxies the website only. The browser uses `/api/backend/*` on the same origin; Next.js forwards its allowlisted API requests to `http://127.0.0.1:4100/api/v1`. The private HTTP hop is local to the server. `FRONTEND_ORIGINS=https://codoven.com` authorizes the public HTTPS origin and enables secure production session cookies. The API must not be exposed on a public interface.

Set `ADMIN_PANEL_ENTRY` only in the protected `/etc/codoven/web.env`: `portal-` plus 32–64 cryptographically random URL-safe characters. It is read at runtime and must never use a `NEXT_PUBLIC_` prefix or be committed to source. Missing or invalid configuration disables all admin UI routes. The panel is at `/<ADMIN_PANEL_ENTRY>` and login at its `/login` suffix; `/admin` and its children return 404 without a redirect. Keep the address in the operator's private bookmark rather than public documentation or `robots.txt`. Rotating this setting and restarting `codoven-web` changes the address without changing accounts, sessions or the database.

## Build and install

1. Transfer a source release from the intended Git revision, excluding `.git`, `.next`, `node_modules`, `backend/node_modules`, `backend/dist`, local data and all real environment files. Build on Linux; Windows build artifacts and dependencies are not release inputs.
2. In the new release, run `npm ci`, `npm --prefix backend ci`, `npm run build`, `npm run backend:build`, `npm run backend:test` and `npm run test:proxy`. Keep the prior release available for rollback. The tests use isolated data, never the production PGlite directory.
3. Create the dedicated account if absent. Make `/opt/codoven` releases root-owned and readable by `codoven`. Create the new release's `.next/cache` directory and make that directory writable by `codoven`; it is the web service's only writable release path. The current application uses no ISR page revalidation; revisit cache storage permissions if that changes.
4. Create `/var/lib/codoven` with owner/group `codoven:codoven` and mode `0700`. Its PGlite directory stays outside the release. Never copy a development database into it or place another app's database URL in Codoven's configuration.
5. Install `env/web.env.example` and `env/api.env.example` as `/etc/codoven/web.env` and `/etc/codoven/api.env`. Keep `/etc/codoven` root-owned with mode `0700` and the files mode `0600`. The systemd manager loads these files before dropping to the service account. No real credentials belong in the repository.
6. Point `/opt/codoven/current` to the prepared release. Install the two files from `systemd/` into `/etc/systemd/system/`. Validate them with `systemd-analyze verify`, run `systemctl daemon-reload`, then `systemctl enable --now codoven-api codoven-web` as root. The first API startup applies versioned migrations and seeds only the seven service definitions. Admins and contact requests start empty.

The API unit uses `StateDirectory=codoven`, which preserves `/var/lib/codoven` and grants it write access under `ProtectSystem=strict`. Both services run without root privileges and bind only to loopback. Next.js uses standard `next start`; a standalone build is not required.

## DNS, Caddy and HTTPS

Set the domain's apex `A` record to the deployment server's public IPv4 address. Set `www` to a `CNAME` for `codoven.com` or an equivalent `A` record. Remove a stale conflicting `AAAA` record only if the server does not serve this site over that IPv6 address. Preserve mail, verification and unrelated DNS records.

Install `caddy/codoven.caddy` as a separate included file, for example `/etc/caddy/sites/codoven.caddy`, using the host's existing import convention. If a new import is necessary, add that single import to the current Caddyfile; preserve its other contents. Back up the current configuration first.

Validate the complete active configuration with `caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile` and reload the existing Caddy service only after validation passes. Caddy manages the certificates and HTTP-to-HTTPS redirects. Its default reverse proxy streaming behavior handles Next.js responses without adding a response buffer. Do not start a second reverse proxy or alter the existing Caddy service's ports.

Public TLS verification requires correct public DNS and externally reachable ports 80/443. A healthy loopback server alone does not mean the domain deployment is complete.

## Verification

```bash
systemctl is-active codoven-api codoven-web
curl --fail http://127.0.0.1:4100/api/v1/health
curl --fail http://127.0.0.1:3100/api/backend/health
curl --fail https://codoven.com/api/backend/health
curl --head https://www.codoven.com/
```

Readiness should return `{"status":"ok"}` and `www` should redirect to `https://codoven.com/`. Check the homepage, `/services`, one service detail, `/compare`, `/process`, `/about`, `/contact` and the privately configured admin login in a browser. Confirm `/admin`, `/admin/login`, and incorrect entries return 404 with no replacement Location header. Run `npm run test:admin-routing` against a production build; it supplies isolated fixture entries and checks runtime rotation, fail-closed configuration, return URLs, public-page leakage and private response headers. Anonymous access to `/api/backend/requests`, `/api/backend/admins` and `/api/backend/dashboard` must return 401. Wrong-Origin writes must return 403. Use a clearly identified smoke request if testing a live contact submission, then remove or archive it through authorized admin tools as appropriate.

Inspect service logs with `journalctl -u codoven-api -u codoven-web --since '15 minutes ago'`. Check Caddy logs for certificate/route errors. Confirm `ss -lnt` shows ports 3100/4100 on loopback only.

## First manager account

There is no default admin or public account creation endpoint. Provision the owner's real account through an interactive terminal on the server. Do not put an admin password in shell arguments, environment variables, deployment logs or this repository.

Stop the API first because its PGlite directory has one process owner. This transient service passes the protected production environment to the dedicated user while preserving an interactive terminal:

```bash
sudo systemctl stop codoven-api
sudo systemd-run --quiet --wait --collect --pty \
  --uid=codoven --gid=codoven \
  --working-directory=/opt/codoven/current/backend \
  --property=EnvironmentFile=/etc/codoven/api.env \
  /usr/local/bin/node dist/auth/admin-cli.js
sudo systemctl start codoven-api
```

Enter the real owner's email, display name and a new 8–128-character password twice. Restart the API even if provisioning is cancelled. Then verify login, the secure session cookie, CSRF-protected admin operations and logout at the privately configured admin login address.

## Backups and restore

PGlite uses a single API process. Never copy its live files or open its directory from a second API, migration or provisioning process. For a consistent manual backup, run:

```bash
sudo bash /opt/codoven/current/deploy/scripts/backup-pglite.sh
```

The helper stops only Codoven's API, archives the closed database with restrictive permissions, checks that the archive can be listed, writes a SHA-256 checksum, and restarts the API if it was previously active. Contact/API operations are briefly unavailable during the copy. A failed backup is not a verified restore. Keep copies off the VPS using the operator's secure backup destination and retention policy; no off-site destination or automatic backup schedule is configured by these files. Back up production environment files separately with equivalent access restrictions.

To restore a trusted backup, verify its `.sha256` file and list its archive contents first. It should contain only the `pglite/` tree. Stop `codoven-api`; move the existing `/var/lib/codoven/pglite` to a timestamped sibling instead of overwriting it; extract the backup under `/var/lib/codoven`; restore owner/group `codoven:codoven` and directory permissions; then start the API and check readiness plus representative saved data. Keep the pre-restore copy until the restored data is verified. Use an application release compatible with the backed-up migration versions.

If Codoven later uses a dedicated PostgreSQL server, configure its own `DATABASE_URL`, use PostgreSQL-native backup/restore procedures, and retire the PGlite file-copy procedure. Do not reuse another application's database or role.

## Release updates and rollback

Before a migration-bearing update, take a verified database backup. Prepare and validate the new release before switching the `current` symlink. Stop Codoven's services, switch the symlink atomically, and restart the API before the website. Startup applies pending migrations against the same persistent database. Check readiness and the public routes before considering the update finished.

To roll back application files, point `current` to the prior known-good release and restart Codoven's services. A source rollback does not undo a database migration. If the schema is incompatible with the earlier code, restore the compatible database backup as a separate controlled recovery step. Preserve Caddy configuration backups and existing domains throughout.
