FROM node:24.24.0-alpine AS build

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

FROM node:24.24.0-alpine
RUN apk upgrade --no-cache \
    && apk add --no-cache ffmpeg \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/deploy ./
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/apps/worker/src/main.js"]
