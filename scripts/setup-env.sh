#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ ! -f .env ]; then cp .env.example .env; fi
set -a
. ./.env
set +a

# The ComfyUI service runs only where a GPU actually renders: enable the gpu
# profile when the host has nvidia-smi and Docker has the nvidia runtime,
# otherwise leave the profile off. Exported for every compose call below, and
# the script execs the final compose up itself so the profile survives.
if command -v nvidia-smi >/dev/null 2>&1 \
	&& docker info 2>/dev/null | grep -q nvidia; then
	export COMPOSE_PROFILES=gpu
else
	export COMPOSE_PROFILES=
fi

echo 'Starting PostgreSQL, MinIO, and Redis...'
docker compose up -d --wait --wait-timeout 90 db storage queue

echo 'Configuring MinIO bucket...'
docker compose exec -T storage mc alias set local http://localhost:9000 "$API_S3_ACCESS_KEY" "$API_S3_SECRET_KEY" >/dev/null
docker compose exec -T storage mc mb --ignore-existing "local/$API_S3_PUBLIC_BUCKET" >/dev/null
docker compose exec -T storage mc anonymous set download "local/$API_S3_PUBLIC_BUCKET" >/dev/null

echo 'Building applications...'
docker compose build api app worker

echo 'Applying database migrations...'
docker compose run --rm --no-deps api pnpm --filter @libs/shared run apply

echo 'Starting applications...'
docker compose up -d --wait --wait-timeout 120 api app worker
printf '%s\n' 'Ready: http://localhost:5173 (app), http://localhost:8000 (API), http://localhost:9001 (MinIO).'

exec docker compose up --watch
