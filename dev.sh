#!/usr/bin/env bash
# Starts everything for local development. Ctrl+C stops the API and the web app; the database keeps running.
set -euo pipefail
cd "$(dirname "$0")"

# The Docker copies of the API and web app use the same ports.
docker compose stop frontend backend
docker compose up -d postgres

for port in 3000 5173; do
  if (exec 3<>"/dev/tcp/localhost/$port") 2>/dev/null; then
    echo "Port $port is already in use. Find the program with: ss -ltnp | grep :$port" >&2
    exit 1
  fi
done

echo "Waiting for PostgreSQL..."
for try in {1..60}; do
  # -h: the first-run setup server listens on the socket only.
  docker compose exec -T postgres pg_isready -q -h localhost -U eduplatform && break
  if [ "$try" = 60 ]; then echo "PostgreSQL did not start. See: docker compose logs postgres" >&2; exit 1; fi
  sleep 1
done

# npm updates this hidden lockfile on every install.
if [ ! node_modules/.package-lock.json -nt package-lock.json ]; then npm install; fi
npm run build --workspace backend
npm run db:migrate --workspace backend

trap 'trap - EXIT INT TERM; kill 0' EXIT INT TERM
npm run dev:backend &
npm run dev:frontend &
# If one of them stops, stop the other too.
wait -n
