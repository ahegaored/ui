FROM node:24.10.0-bookworm-slim AS build

WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/app/package.json apps/app/
COPY apps/worker/package.json apps/worker/
COPY libs/types/package.json libs/types/
COPY libs/shared/package.json libs/shared/
COPY libs/storage/package.json libs/storage/
COPY libs/compression/package.json libs/compression/
COPY libs/queue/package.json libs/queue/
COPY libs/ai/package.json libs/ai/
COPY libs/inference/package.json libs/inference/
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store,sharing=locked \
    pnpm install --frozen-lockfile --store-dir /pnpm/store

COPY . .

RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store,sharing=locked \
    pnpm --filter api run build \
    && pnpm --filter api deploy --prod --legacy /app/deploy \
    && pnpm --filter @libs/shared deploy --prod --legacy /app/migrator

FROM node:24.10.0-bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NODE_ENV=production API_PORT=8000 COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install --global pnpm@11.17.0
COPY --from=build /app/deploy ./
COPY --from=build /app/migrator ./migrator
COPY --from=build /app/dist ./dist
USER node
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=30s --retries=3 CMD node -e "fetch('http://127.0.0.1:' + process.env.API_PORT + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["sh", "-c", "pnpm --dir migrator --config.verify_deps_before_run=false run apply && exec node dist/apps/api/src/main.js"]
