import { readFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const base = process.env.WORKER_COMFYUI_URL?.replace(/\/+$/, '');
if (!base) throw new Error('WORKER_COMFYUI_URL is required');

async function call(path, options) {
  const response = await fetch(base + path, {
    signal: AbortSignal.timeout(30000),
    ...options,
  });
  if (!response.ok)
    throw new Error(
      `${path} returned ${response.status} ${(await response.text()).slice(0, 600)}`,
    );
  return response;
}

async function run(mode, graph, seed) {
  const queue = await (await call('/queue')).json();
  if (queue.queue_running.length || queue.queue_pending.length)
    throw new Error('ComfyUI is busy');
  const { prompt_id } = await (
    await call('/prompt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: graph }),
    })
  ).json();
  const deadline = Date.now() + 3600000;
  let peak = 0;
  while (Date.now() < deadline) {
    await sleep(2000);
    const entry = (await (await call(`/history/${prompt_id}`)).json())[
      prompt_id
    ];
    if (entry) {
      const { status, outputs } = entry;
      if (
        !status.completed ||
        status.status_str !== 'success' ||
        !outputs['101']
      )
        throw new Error(`${mode} failed, see ComfyUI history ${prompt_id}`);
      const times = Object.fromEntries(
        status.messages.map(([name, data]) => [name, data.timestamp]),
      );
      console.log({
        mode,
        seed,
        seconds: (times.execution_success - times.execution_start) / 1000,
        sampledDeviceGiB: +(peak / 2 ** 30).toFixed(2),
        prompt_id,
      });
      return outputs['101'];
    }
    const { devices } = await (await call('/system_stats')).json();
    peak = Math.max(peak, devices[0].vram_total - devices[0].vram_free);
  }
  throw new Error(`Timed out waiting for ${prompt_id}`);
}

const { devices } = await (await call('/system_stats')).json();
console.log('GPU', devices[0].name);
let source;
for (const mode of ['text-to-image', 'image-to-image', 'image-to-video']) {
  const graph = JSON.parse(
    await readFile(`libs/inference/src/workflows/${mode}.api.json`, 'utf8'),
  );
  const node = (type) =>
    Object.values(graph).find((n) => n.class_type === type).inputs;
  if (mode === 'text-to-image') {
    node('CLIPTextEncode').text =
      'Studio photograph of a red ceramic teapot on a wooden table, soft morning light, no people.';
    node('ResolutionSelector').megapixels = 3.5;
  } else {
    node('LoadImage').image = source;
    if (mode === 'image-to-image')
      node('Krea2EditGroundedEncode').prompt =
        'Change the teapot to cobalt blue.';
    else {
      node('MiniMaxH3ImageToVideo').prompt =
        'Steam rises slowly from the teapot. Quiet room tone, stationary camera.';
      node('SaveVideo').filename_prefix = 'benchmarks/teapot';
    }
  }
  for (const seed of [1701, 1702]) {
    if (mode === 'image-to-video') node('RandomNoise').noise_seed = seed;
    else node('KSampler').seed = seed;
    const output = await run(mode, graph, seed);
    if (!source) {
      const { filename, subfolder, type } = output.images[0];
      const file = await call(
        `/view?${new URLSearchParams({ filename, subfolder, type })}`,
      );
      const form = new FormData();
      form.append(
        'image',
        await file.blob(),
        `benchmark-${crypto.randomUUID()}.png`,
      );
      source = (
        await (
          await call('/upload/image', { method: 'POST', body: form })
        ).json()
      ).name;
      if (!source) throw new Error('Benchmark source upload failed');
    }
  }
}
