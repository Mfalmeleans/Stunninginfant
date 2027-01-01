#!/usr/bin/env bash
# Database and media backup in one dated folder.
#
#   DATABASE_URI=postgres://... ./scripts/ops/backup.sh [destination]
#
# Produces backups/<stamp>/database.dump (custom format, restorable with
# pg_restore) and backups/<stamp>/media.tar.gz, with checksums.
set -euo pipefail

: "${DATABASE_URI:?DATABASE_URI must be set}"
dest="${1:-backups}"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
out="$dest/$stamp"
mkdir -p "$out"

pg_dump --format=custom --no-owner --no-privileges --file="$out/database.dump" "$DATABASE_URI"

media_dir="${MEDIA_DIR:-media}"
if [ -d "$media_dir" ]; then
  tar -czf "$out/media.tar.gz" "$media_dir"
fi

( cd "$out" && sha256sum database.dump > SHA256SUMS && if [ -f media.tar.gz ]; then sha256sum media.tar.gz >> SHA256SUMS; fi )

echo "backup written to $out"
du -sh "$out"
