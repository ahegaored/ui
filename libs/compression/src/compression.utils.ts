import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';

const execFileAsync = promisify(execFile);
const frameOptions = { timeout: 30_000, maxBuffer: 1024 * 1024 };

export async function compressThumbnail(
  buffer: Buffer,
  contentType: string,
): Promise<Buffer> {
  if (contentType.startsWith('video/')) {
    return compressImage(await extractVideoFrame(buffer));
  }

  return compressImage(buffer);
}

function compressImage(source: Buffer): Promise<Buffer> {
  return sharp(source)
    .autoOrient()
    .resize({
      width: 640,
      height: 960,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 70 })
    .toBuffer();
}

async function extractVideoFrame(buffer: Buffer): Promise<Buffer> {
  const directory = await mkdtemp(join(tmpdir(), 'media-'));

  try {
    // MP4 metadata can follow the video data, so ffmpeg needs a seekable input.
    const input = join(directory, 'media');
    const output = join(directory, 'frame.png');
    await writeFile(input, buffer);
    await execFileAsync(
      'ffmpeg',
      [
        '-nostdin',
        '-v',
        'error',
        '-protocol_whitelist',
        'file',
        '-format_whitelist',
        'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,image2,png',
        '-i',
        input,
        '-map',
        '0:v:0',
        '-frames:v',
        '1',
        '-y',
        output,
      ],
      frameOptions,
    );
    return await readFile(output);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
