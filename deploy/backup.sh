#!/usr/bin/env bash
set -euo pipefail
umask 077

base=/opt/rokirovka
release=$(readlink -f "$base/current")
[[ "$release" == "$base/releases/"* ]] || { echo "Invalid release path" >&2; exit 1; }
mkdir -p "$base/backups"
backup="$base/backups/daily-$(date -u +%Y%m%dT%H%M%SZ).dump"
trap 'rm -f -- "${backup}.partial"' EXIT
docker compose --env-file "$base/shared/runtime.env" --env-file "$release/deploy.env" \
  -f "$release/deploy/compose.production.yaml" exec -T db \
  pg_dump -U rokirovka -d rokirovka -Fc > "${backup}.partial"
test -s "${backup}.partial"
mv -- "${backup}.partial" "$backup"
python3 - "$base/backups" <<'PY'
import pathlib, sys
root=pathlib.Path(sys.argv[1]).resolve()
assert root == pathlib.Path('/opt/rokirovka/backups')
for path in sorted(root.glob('daily-*.dump'), reverse=True)[14:]:
    if path.is_file() and path.resolve().parent == root:
        path.unlink()
PY
printf '%s\n' "Database backup saved: $backup"
