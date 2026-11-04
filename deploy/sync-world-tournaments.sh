#!/usr/bin/env bash
set -euo pipefail
umask 077

base=/opt/rokirovka
release=$(readlink -f "$base/current")
[[ "$release" == "$base/releases/"* ]] || { echo "Invalid release path" >&2; exit 1; }
exec 9>"$base/shared/world-tournaments-sync.lock"
flock -n 9 || { echo "Tournament sync is already running." >&2; exit 75; }
docker compose --env-file "$base/shared/runtime.env" --env-file "$release/deploy.env" \
  -f "$release/deploy/compose.production.yaml" run --rm --no-deps -T \
  backend python manage.py sync_world_tournaments "$@"
