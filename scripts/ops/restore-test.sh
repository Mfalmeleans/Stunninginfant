#!/usr/bin/env bash
# Proves a backup restores, without touching the live database.
#
#   DATABASE_URI=postgres://... ./scripts/ops/restore-test.sh ~/stunninginfant-backups/<stamp>
#
# Restores into a scratch database, compares row counts against the source,
# then drops the scratch database.
set -euo pipefail

: "${DATABASE_URI:?DATABASE_URI must be set}"
dump_dir="${1:?point at a backup folder}"
scratch="${RESTORE_DB:-stunning_restore_test}"

base="${DATABASE_URI%%\?*}"
admin="${base%/*}/postgres"
scratch_uri="${base%/*}/$scratch"

echo "recreating $scratch"
psql "$admin" -v ON_ERROR_STOP=1 -q -c "DROP DATABASE IF EXISTS $scratch" -c "CREATE DATABASE $scratch"
pg_restore --no-owner --no-privileges --exit-on-error --dbname="$scratch_uri" "$dump_dir/database.dump"

tables="projects media users enquiries home_page site_settings"
printf "%-16s %10s %10s\n" table source restored
status=0
for table in $tables; do
  src=$(psql "$base" -tAc "select count(*) from $table" 2>/dev/null || echo 0)
  dst=$(psql "$scratch_uri" -tAc "select count(*) from $table" 2>/dev/null || echo 0)
  printf "%-16s %10s %10s\n" "$table" "$src" "$dst"
  [ "$src" = "$dst" ] || status=1
done

if [ -f "$dump_dir/media.tar.gz" ]; then
  tmp="$(mktemp -d)"
  tar -xzf "$dump_dir/media.tar.gz" -C "$tmp"
  files=$(find "$tmp" -type f | wc -l | tr -d ' ')
  echo "media files in archive: $files"
  find "$tmp" -type f -delete
  find "$tmp" -depth -type d -exec rmdir {} \; 2>/dev/null || true
fi

psql "$admin" -q -c "DROP DATABASE IF EXISTS $scratch"
if [ "$status" -eq 0 ]; then
  echo "RESTORE TEST PASSED: every table matched"
else
  echo "RESTORE TEST FAILED: a table did not match"
  exit 1
fi
