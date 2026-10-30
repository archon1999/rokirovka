#!/usr/bin/env bash
set -euo pipefail
umask 077

base=/opt/rokirovka
release=$(readlink -f "$base/current")
[[ "$release" == "$base/releases/"* ]] || { echo "Invalid release path" >&2; exit 1; }
exec 9>"$base/shared/fide-sync.lock"
flock -n 9 || { echo "A FIDE sync is already running." >&2; exit 75; }
compose=(docker compose --env-file "$base/shared/runtime.env" --env-file "$release/deploy.env" \
  -f "$release/deploy/compose.production.yaml")
"${compose[@]}" run --rm --no-deps -T backend python manage.py sync_fide
"${compose[@]}" run --rm --no-deps -T backend python manage.py sync_world_ratings
python3 - "$release" <<'PY'
import json, pathlib, sys
from datetime import datetime, timezone
path=pathlib.Path('/opt/rokirovka/shared/fide-last-success.json')
pending=path.with_suffix('.tmp')
pending.write_text(json.dumps({'completed_at':datetime.now(timezone.utc).isoformat(),'release':pathlib.Path(sys.argv[1]).name},indent=2)+'\n')
pending.chmod(0o600)
pending.replace(path)
PY
echo "FIDE profile histories and six world rating lists updated."
