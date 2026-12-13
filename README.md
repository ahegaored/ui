# Getting started

A TypeScript workspace with a React frontend, a NestJS API, PostgreSQL, and S3-compatible storage.

## Prerequisites

Install Docker with Compose 2.32 or newer, Node.js 24, and pnpm 11.

Docker installs and runs all application dependencies.

## Workflow checkout

The app can connect to an existing ComfyUI server through `WORKER_COMFYUI_URL`. To build the optional local GPU service, check out the pinned ComfyUI project:

```sh
git submodule update --init
```

The worker's API workflow definitions live in `libs/inference/src/workflows`.

## Environment setup

Create the environment file and fill in the required values:

```sh
cp .env.example .env
```

## Running the application

Start the development environment from the repository root:

```sh
pnpm dev
```

Setup builds the applications, starts PostgreSQL, MinIO, and Redis, configures the storage bucket, and applies database migrations.

| Service         | Address               |
| --------------- | --------------------- |
| App             | http://localhost:5173 |
| API             | http://localhost:8000 |
| Storage console | http://localhost:9001 |

Source changes reload the applications automatically. Changes to package manifests or the lockfile rebuild the development images. Restart development after changing `.env`.

Follow application logs with `docker compose logs -f`. Stop the stack with `docker compose down`. Database and storage volumes persist across restarts.

## Database migrations

After changing a schema, generate a migration:

```sh
pnpm db:migrate
```

Review the generated files, then apply them:

```sh
pnpm db:apply
```
