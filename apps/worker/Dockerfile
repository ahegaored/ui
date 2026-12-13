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
    pnpm --filter worker run build \
    && pnpm --filter worker deploy --prod --legacy /app/deploy

FROM node:24.10.0-bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/deploy ./
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/apps/worker/src/main.js"]
