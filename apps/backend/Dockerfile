FROM oven/bun:1.3-alpine AS base
WORKDIR /app

FROM base AS install
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

FROM base AS release
COPY --from=install /app/node_modules ./node_modules
COPY src ./src
COPY drizzle ./drizzle
COPY scripts ./scripts
COPY package.json tsconfig.json drizzle.config.ts ./

RUN chmod +x scripts/entrypoint.sh

ENV NODE_ENV=production
USER bun
EXPOSE 4000/tcp

HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=10s \
  CMD bun -e "fetch('http://localhost:4000/health').then(r=>r.ok?process.exit(0):process.exit(1)).catch(()=>process.exit(1))"

ENTRYPOINT ["./scripts/entrypoint.sh"]
