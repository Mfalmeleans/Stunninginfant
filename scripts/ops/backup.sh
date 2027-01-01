#!/usr/bin/env bash
# Database and media backup in one dated folder.
#
#   DATABASE_URI=postgres://... ./scripts/ops/backup.sh [destination]
#
# Writes <destination>/<stamp>/database.dump (custom format, restorable with
# pg_restore) and <destination>/<stamp>/media.tar.gz, with checksums.
#
# The destination defaults to $BACKUP_ROOT, or $HOME/stunninginfant-backups when
# that is unset. It must sit outside the repository: a dump of the live database
# inside a public working tree is one stray `git add` away from being published.
set -euo pipefail

: "${DATABASE_URI:?DATABASE_URI must be set}"
dest="${1:-${BACKUP_ROOT:-$HOME/stunninginfant-backups}}"

# Resolve the destination without touching the filesystem, so a refused run
# leaves no empty folder behind.
if realpath -m / >/dev/null 2>&1; then
  dest_abs="$(realpath -m "$dest")"
else
  case "$dest" in
    /*) dest_abs="$dest" ;;
    *) dest_abs="$PWD/$dest" ;;
  esac
fi

repo_root="$(git rev-parse --show-toplevel 2>/dev/null || true)"
if [ -n "$repo_root" ]; then
  repo_abs="$(cd "$repo_root" && pwd -P)"
  case "$dest_abs" in
    "$repo_abs" | "$repo_abs"/*)
      echo "refusing to write a backup inside the repository: $dest_abs" >&2
      echo "pass a destination outside it, or set BACKUP_ROOT." >&2
      exit 2
      ;;
  esac
fi

mkdir -p "$dest_abs"
dest="$dest_abs"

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
