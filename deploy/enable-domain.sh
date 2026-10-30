#!/usr/bin/env bash
set -euo pipefail
umask 077

[[ "$EUID" == 0 ]] || { echo "Run as root." >&2; exit 1; }
base=/opt/rokirovka
release=$(readlink -f "$base/current")
[[ "$release" == "$base/releases/"* ]] || { echo "Invalid release path." >&2; exit 1; }
test -f "$release/frontend/dist/index.html"
test -f /etc/letsencrypt/options-ssl-nginx.conf
nginx -t

# Verify the public route before requesting a certificate, including proxied DNS.
probe_token=$(openssl rand -hex 16)
probe_path="/var/www/rokirovka-acme/.well-known/acme-challenge/deploy-check-$probe_token"
mkdir -p /var/www/rokirovka-acme/.well-known/acme-challenge
printf '%s' "$probe_token" > "$probe_path"
chmod 0644 "$probe_path"
trap 'rm -f -- "$probe_path"' EXIT
for domain in rokirovka.uz www.rokirovka.uz; do
    for resolver in 1.1.1.1 8.8.8.8; do
        addresses=$(dig +time=3 +tries=1 +short "@$resolver" "$domain" A | grep -E '^[0-9.]+$' || true)
        [[ -n "$addresses" ]] || {
            echo "$domain has no public A record at $resolver yet." >&2
            exit 2
        }
        ipv6=$(dig +time=3 +tries=1 +short "@$resolver" "$domain" AAAA | grep ':' || true)
        [[ "$addresses" != 193.164.17.34 || -z "$ipv6" ]] || {
            echo "Review the AAAA record for $domain before enabling HTTPS on this IPv4 deployment." >&2
            exit 2
        }
    done
    public_probe=$(curl --ipv4 --fail --silent --show-error --max-time 15 \
        "http://$domain/.well-known/acme-challenge/deploy-check-$probe_token") || {
        echo "$domain does not reach the ACME webroot yet." >&2
        exit 2
    }
    [[ "$public_probe" == "$probe_token" ]] || {
        echo "$domain reaches a different HTTP server; waiting for DNS propagation." >&2
        exit 2
    }
done
[[ "${1:-}" != --check ]] || { echo "Both domains reach the Rokirovka ACME webroot."; exit 0; }

curl --fail --silent --show-error -H 'X-Forwarded-Proto: https' \
    http://127.0.0.1:18326/api/health/ >/dev/null
mkdir -p /var/www/rokirovka-acme
certbot certonly --non-interactive --agree-tos --register-unsafely-without-email \
    --webroot -w /var/www/rokirovka-acme --cert-name rokirovka.uz \
    -d rokirovka.uz -d www.rokirovka.uz --keep-until-expiring

configuration=/etc/nginx/conf.d/rokirovka.conf
backup="$base/shared/nginx-before-https-$(date -u +%Y%m%dT%H%M%SZ).conf"
cp -- "$configuration" "$backup"
install -m 0644 "$release/deploy/nginx.production.conf" "$configuration"
if ! nginx -t; then
    cp -- "$backup" "$configuration"
    echo "Nginx validation failed; previous configuration restored." >&2
    exit 1
fi
systemctl reload nginx

install -d -m 0755 /etc/letsencrypt/renewal-hooks/deploy
cat > /etc/letsencrypt/renewal-hooks/deploy/rokirovka-nginx <<'HOOK'
#!/usr/bin/env bash
set -euo pipefail
if [[ "${RENEWED_LINEAGE:-}" == /etc/letsencrypt/live/rokirovka.uz ]]; then
    nginx -t && systemctl reload nginx
fi
HOOK
chmod 0750 /etc/letsencrypt/renewal-hooks/deploy/rokirovka-nginx
systemctl enable --now certbot.timer
echo "HTTPS configuration enabled for https://rokirovka.uz. Verify it from an external browser."
