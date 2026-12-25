#!/usr/bin/env bash
# Run on your laptop: bash scripts/deploy-lightsail.sh path/to/key.pem ubuntu@host
set -euo pipefail
cd "$(dirname "$0")/.."
key=${1:?Specify the SSH private key file}
target=${2:?Specify ubuntu@host}
ssh_cmd=(ssh -i "$key" -o IdentitiesOnly=yes "$target")

VITE_API_URL='' npm run build:frontend

# Send tracked backend sources only. Keep credentials and uploaded files on the server.
{ git ls-files -z -- backend/Dockerfile backend/.dockerignore backend/package.json backend/prisma.config.ts backend/prisma backend/src &&
  printf '%s\0' compose.lightsail.yaml Caddyfile.lightsail scripts/backup-db.sh frontend/dist
} | tar --null -T - -czf - | "${ssh_cmd[@]}" 'mkdir -p ~/eduplatform && tar -xzf - -C ~/eduplatform'

"${ssh_cmd[@]}" 'bash -se' <<'REMOTE'
cd ~/eduplatform
sudo systemctl enable --now docker
if [ ! -e .env ]; then
  umask 077
  password=$(openssl rand -hex 24)
  secret=$(openssl rand -hex 48)
  printf 'POSTGRES_PASSWORD=%s\nJWT_SECRET=%s\n' "$password" "$secret" > .env
fi
compose() { sudo docker compose -f compose.lightsail.yaml "$@"; }
compose up -d --build --wait --wait-timeout 120
# tar replaces the bind-mounted Caddyfile, so Caddy only sees the new one after a restart.
compose restart web
compose ps
# Nightly database backup at 02:30 Vietnam time (the server clock is UTC).
mkdir -p ~/backups
echo "30 19 * * * $USER bash $PWD/scripts/backup-db.sh >> $HOME/backups/backup.log 2>&1" | sudo tee /etc/cron.d/eduplatform-backup > /dev/null
curl -fsS http://127.0.0.1:3000/health
echo
REMOTE
