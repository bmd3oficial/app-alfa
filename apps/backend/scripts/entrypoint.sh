#!/bin/sh
set -e

echo "=== Running database migrations ==="
timeout 5m bun run scripts/migrate.ts || exit 1

echo "=== Starting application ==="
exec bun run src/index.ts
