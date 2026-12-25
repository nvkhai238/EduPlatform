#!/usr/bin/env bash
# Runs on the server every night; deploy-lightsail.sh installs the cron entry. Keeps the last 14 dumps.
# Restore: gunzip -c FILE | sudo docker compose -f compose.lightsail.yaml exec -T postgres psql -U eduplatform NEW_EMPTY_DB
# shortcut: dumps stay on this machine, copy them elsewhere (Lightsail snapshots, S3) once losing the server would hurt.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
mkdir -p ~/backups
out=~/backups/daily-$(date +%F).sql.gz
sudo docker compose -f compose.lightsail.yaml exec -T postgres pg_dump -U eduplatform eduplatform | gzip > "$out.tmp"
# Only a complete dump gets the final name, so a failed run never replaces or rotates out a good one.
mv "$out.tmp" "$out"
ls -1t ~/backups/daily-*.sql.gz | tail -n +15 | xargs -r rm --
echo "$(date -Is) $(du -h "$out" | cut -f1) $out"
