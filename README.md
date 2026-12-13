<img src="docs/logo.png" width="72" alt="ahegaored/ui">

# ahegaored/ui

[![Docker Compose: 2.32+](https://img.shields.io/badge/Docker_Compose-2.32%2B-2496ED?logo=docker&logoColor=white)](#getting-started)
[![Node.js: 24](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)](#getting-started)
[![pnpm: 11](https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white)](package.json)

**ahegaored/ui** is a web interface for generating, editing, and organizing NSFW images and videos with [ahegaored/core](https://github.com/ahegaored/core).

## Getting started

Install Docker with Compose 2.32 or newer, Node.js 24, and pnpm 11. Docker installs and runs the application dependencies.

### Environment setup

Copy the example file from the repository root, then fill in the required values in `.env`.

```sh
cp .env.example .env
```

### Connect to ComfyUI

- **Local GPU** — When setup detects an NVIDIA GPU and the NVIDIA Docker runtime, it starts `ghcr.io/ahegaored/core:latest`. Keep `WORKER_COMFYUI_URL=http://comfyui:8188` and set `COMFYUI_HF_TOKEN` and `COMFYUI_CA_TOKEN` in `.env`.
- **Existing server** — Set `WORKER_COMFYUI_URL` to a ComfyUI address the worker container can reach. See [ahegaored/core](https://github.com/ahegaored/core#getting-started) for hardware requirements and RunPod setup.

### Run ahegaored/ui locally

Start the development environment from the repository root.

```sh
pnpm dev
```

Setup starts PostgreSQL, Redis, and MinIO for S3-compatible storage, configures the storage bucket, builds the applications, and applies database migrations.

| Service               | Address               |
| --------------------- | --------------------- |
| App                   | http://localhost:5173 |
| API                   | http://localhost:8000 |
| MinIO storage console | http://localhost:9001 |

Source changes reload the applications automatically. Changes to package manifests or the lockfile rebuild the development images. Restart the stack after editing `.env`.

Follow application logs with `docker compose logs -f`. Stop the stack with `docker compose down`. Database and storage volumes persist across restarts.

## Database migrations

With the API container running, generate a migration after changing a schema.

```sh
pnpm db:migrate
```

Review the generated files, then apply the migration.

```sh
pnpm db:apply
```
