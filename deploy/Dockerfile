# ── Build : dépendances + SPA ───────────────────────────────
FROM oven/bun:1.3.14-alpine AS build

WORKDIR /app

# Cache layer : uniquement les manifests
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Sources
COPY . .
RUN bun run build

# ── Runtime : Bun sert les statiques + l'API /api/state ──────
FROM oven/bun:1.3.14-alpine

WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/data

COPY --from=build /app/dist ./dist
COPY server ./server

RUN mkdir -p /data && chown -R bun:bun /app /data

USER bun
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1

CMD ["bun", "run", "server/index.ts"]
