<img src="docs/logo.png" width="72" alt="ahegaored/ui">

# ahegaored/ui

[![Docker Compose: 2.32+](https://img.shields.io/badge/Docker_Compose-2.32%2B-2496ED?logo=docker&logoColor=white)](#getting-started)
[![Node.js: 24](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)](#getting-started)
[![pnpm: 11](https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white)](package.json)

**ahegaored/ui** is a web interface for generating, editing, and organizing NSFW images and videos with [ahegaored/core](https://github.com/ahegaored/core).

## Getting started

[Download Docker Desktop](https://www.docker.com/products/docker-desktop/), install it, and open it. Then clone the repository and start the app.

```sh
git clone https://github.com/ahegaored/ui.git
cd ui
pnpm dev
```

## Local services

| Service               | Address               |
| --------------------- | --------------------- |
| App                   | http://localhost:5173 |
| API                   | http://localhost:8000 |
| MinIO storage console | http://localhost:9001 |

Source changes reload the applications automatically. Changes to package manifests or the lockfile rebuild the development images. Restart the stack after editing `.env`.

Follow application logs with `docker compose logs -f`. Stop the stack with `docker compose down`. Database and storage volumes persist across restarts.
