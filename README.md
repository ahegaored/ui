<img src="docs/logo.png" width="72" alt="ahegaored/ui">

# ahegaored/ui

[![Image publish](https://img.shields.io/github/actions/workflow/status/ahegaored/ui/publish.yaml?branch=main&label=publish&logo=githubactions&logoColor=white)](https://github.com/ahegaored/ui/actions/workflows/publish.yaml)
[![Docker platform: linux/amd64 + arm64](https://img.shields.io/badge/Docker-linux%2Famd64_+_arm64-2496ED?logo=docker&logoColor=white)](#running-locally)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](#getting-started)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

**ahegaored/ui** is an AI-infused harness built on top of [ahegaored/core](https://github.com/ahegaored/core), providing the web interface for generating, editing, and organizing studio-grade adult content.

<img src="docs/hero.webp" alt="ahegaored/ui on a Mac and an iPhone with blur mode enabled">

## Prerequisites

UI runs on top of [ahegaored/core](https://github.com/ahegaored/core). Follow [its getting started guide](https://github.com/ahegaored/core#getting-started) to start it. Once [ComfyUI](http://localhost:8188) loads, ahegaored/core is ready.

## Getting started

### Running locally

Create an [OpenRouter key](https://openrouter.ai/keys) and save it in a file named `.env`. `WORKER_COMFYUI_URL` is required and must point at the ahegaored/core instance you started in the prerequisites: `host.docker.internal` is Docker's name for your own machine, or use a public URL when core runs on RunPod or another machine.

```dotenv
API_OPENROUTER_KEY=your_openrouter_key
WORKER_COMFYUI_URL=http://host.docker.internal:8188
```

Run this command from the folder containing `.env`.

```sh
docker compose --env-file .env -f oci://ghcr.io/ahegaored/ui:latest up -d --wait
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Generation performance

The image workflows target 16 GB of VRAM. Video and mixed workloads target 32 GB. The worker submits one generation at a time. Regenerating an unchanged job reuses its saved rendered prompt with a fresh seed.

Text-to-image uses eight Krea Turbo steps. Image edits use a single reference and scale large inputs to about 2 megapixels, rounded to a 16-pixel grid. Video uses the four-step Ref2V adapter and keeps the five-second duration and audio.

To measure the workflow graphs from this checkout, use an idle development worker with a video-capable pod.

```sh
docker compose exec -T worker node --input-type=module < scripts/generation.benchmark.mjs
```

This consumes GPU time. It runs two fixed seeds per workflow and uses the first generated still as the source for both edits and videos. It writes a benchmark input and video outputs on ComfyUI without adding gallery jobs. Run times exclude prompt rewriting and storage. The first run can include initialization. Device memory samples include cached weights and other processes, and may miss short peaks.

---

## Disclaimer

You are solely responsible for how you use the software and for everything you create, store, or distribute with it. Use it only in compliance with all applicable laws. Do not use it to create sexual content depicting minors, real or fictional, or intimate content of a real person without their consent. You must be of legal age in your jurisdiction to use the software.

## License

Distributed under the [Apache License 2.0](LICENSE).
