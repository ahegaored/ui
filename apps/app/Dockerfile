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

RUN VITE_API_URL=http://localhost:5173/api pnpm --filter app run build

FROM nginx:stable-alpine
RUN apk upgrade --no-cache \
    && sed -i -e '/^user /d' -e 's|/run/nginx.pid|/tmp/nginx.pid|' /etc/nginx/nginx.conf \
    && chown -R nginx:nginx /var/cache/nginx
USER nginx
COPY apps/app/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/
