# AlfaLogistica Turborepo Workspace

Centralized workspace for the Alfa stack in a clearer layout:

- `apps/backend` (Bun + Elysia API)
- `apps/web` (Next.js web app)
- `apps/mobile` (Expo mobile app)
- `packages/contracts` (shared transport contracts)
- `packages/api-types` (type-only `App` export for Eden Treaty)

## Commands

From `alfalogistica/`:

```bash
bun install

# Turbo orchestration
bun run dev
bun run build
bun run typecheck

# Targeted commands
bun run dev:backend
bun run dev:web
bun run dev:mobile
bun run check

# Docker (local containers)
bun run docker:up
bun run docker:up:build
bun run docker:logs
bun run docker:down
```

## Docker Local Stack (`docker-compose.yml`)

This workspace now includes a dev-oriented `docker-compose.yml` for:

- `backend` (Bun + hot reload)
- `web` (Next.js dev server)
- `db` (Postgres)
- `kurrentdb`
- `minio`

Quick start:

```bash
cd alfalogistica
cp .env.docker.example .env.docker   # optional overrides
docker compose up -d
```

Endpoints:

- Web: `http://localhost:3000`
- API: `http://localhost:4000`
- Postgres: `localhost:5433`
- KurrentDB: `http://localhost:2113`
- MinIO API: `http://localhost:9000`
- MinIO Console: `http://localhost:9001`

Notes:

- Compose is **dev/hot-reload** oriented and mounts the whole `alfalogistica/` workspace.
- A `workspace-install` one-shot service runs `bun install --frozen-lockfile` before `backend` and `web`.
- `web` uses `NEXT_PUBLIC_BACKEND_URL=http://localhost:4000` by default so browser requests hit the host-exposed API.

## Shared Config (`config/`)

Shared configuration presets live in `config/` and are extended by each app/package:

- `config/typescript/*` (base/node/next/package presets)
- `config/eslint/*` (base/node/next/package presets)
- `config/prettier/base.cjs`

App-specific configs still exist and can diverge when needed:

- `apps/web/eslint.config.mjs` extends shared Next config
- `apps/backend/eslint.config.mjs` extends shared Node config (Biome remains the primary linter/formatter for backend)
- `apps/*` and `packages/*` `tsconfig*.json` extend shared TypeScript presets

## Notes

- This workspace is the new organization target.
- Git flatten/consolidation was executed with `git subtree` and `alfalogistica/.git` is now the central repository.
- `apps/backend`, `apps/web`, and `apps/mobile` no longer contain nested `.git` directories.
- A temporary `_web_preflatten` folder may remain if older root-owned `.next` artifacts block cleanup; it is excluded from the repo and safe to remove later with local sudo.
