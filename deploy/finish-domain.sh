#!/usr/bin/env bash
set -euo pipefail
umask 077

base=/opt/rokirovka
exec 9>"$base/shared/domain-activation.lock"
flock -n 9 || exit 0
record_status() {
    python3 - "$1" <<'PY'
import json,pathlib,sys
from datetime import datetime,timezone
path=pathlib.Path('/opt/rokirovka/shared/domain-activation.json')
pending=path.with_suffix('.tmp')
pending.write_text(json.dumps({'status':sys.argv[1],'checked_at':datetime.now(timezone.utc).isoformat()},indent=2)+'\n')
pending.chmod(0o600)
pending.replace(path)
PY
}
stop_checks() {
    systemctl disable --now rokirovka-domain-activation.timer
}
deadline=$(cat "$base/shared/domain-activation-deadline")
[[ "$deadline" =~ ^[0-9]+$ ]] || exit 1
if (( $(date +%s) > deadline )); then
    record_status timed_out
    stop_checks
    echo "Domain activation timed out after 48 hours; inspect DNS and the current HTTPS configuration."
    exit 1
fi
if bash "$base/shared/enable-domain.sh" --check; then
    if bash "$base/shared/enable-domain.sh"; then
        :
    else
        result=$?
        if [[ "$result" == 2 ]]; then
            record_status waiting_for_dns
            echo "DNS changed during verification; waiting before requesting a certificate."
            exit 0
        fi
        record_status certificate_or_nginx_failed
        stop_checks
        echo "HTTPS activation failed; automatic certificate attempts stopped. Inspect this service log." >&2
        exit 1
    fi
    if curl --ipv4 --fail --silent --show-error --max-time 20 https://rokirovka.uz/api/health/ | \
        python3 -c 'import json,sys; assert json.load(sys.stdin)["status"]=="ok"'; then
        record_status complete
        stop_checks
        echo "Rokirovka public HTTPS is healthy; temporary activation timer disabled."
    else
        record_status waiting_for_public_https
        echo "Origin HTTPS is configured; waiting for public DNS/edge certificate propagation."
    fi
else
    result=$?
    if [[ "$result" == 2 ]]; then
        record_status waiting_for_dns
        echo "Waiting for public DNS; no certificate request made."
    else
        record_status preflight_failed
        stop_checks
        exit "$result"
    fi
fi
