#!/usr/bin/env bash
set -euo pipefail
umask 077

if [[ ${EUID} -ne 0 ]]; then
  printf '%s\n' 'Run this backup helper as root.' >&2
  exit 1
fi

readonly data_dir=/var/lib/codoven/pglite
readonly backup_dir=/var/backups/codoven

if [[ ! -d "$data_dir" || -L "$data_dir" ]]; then
  printf '%s\n' 'Expected a real PGlite directory at /var/lib/codoven/pglite.' >&2
  exit 1
fi
if [[ -f /etc/codoven/api.env ]] && grep -Eq '^DATABASE_URL=.+$' /etc/codoven/api.env; then
  printf '%s\n' 'DATABASE_URL is configured. Use the PostgreSQL backup procedure instead.' >&2
  exit 1
fi

was_active=false
if systemctl is-active --quiet codoven-api.service; then
  was_active=true
fi

resume_api() {
  if [[ "$was_active" == true ]]; then
    systemctl start codoven-api.service
  fi
}
trap resume_api EXIT

# PGlite has one owner: close the API before copying its database files.
systemctl stop codoven-api.service
install -d -o root -g root -m 0700 "$backup_dir"
backup_path=$(mktemp "$backup_dir/pglite-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXX.tar.gz")
tar --numeric-owner -C /var/lib/codoven -czf "$backup_path" pglite
tar -tzf "$backup_path" >/dev/null
sha256sum "$backup_path" >"$backup_path.sha256"
printf 'Backup saved: %s\n' "$backup_path"
