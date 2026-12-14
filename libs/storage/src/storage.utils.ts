import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { imageSize } from 'image-size';

const execFileAsync = promisify(execFile);

type MediaDimensions = { width: number; height: number };

const probeOptions = { timeout: 15_000, maxBuffer: 64 * 1024 };

export function getImageDimensions(buffer: Buffer): MediaDimensions {
  const { width, height, orientation } = imageSize(buffer);
  if (!width || !height) throw new Error('Image has no valid dimensions');

  return orientation !== undefined && orientation >= 5 && orientation <= 8
    ? { width: height, height: width }
    : { width, height };
}

export async function getVideoDimensions(
  buffer: Buffer,
): Promise<MediaDimensions> {
  const directory = await mkdtemp(join(tmpdir(), 'media-'));

  try {
    // MP4 metadata can follow the video data, so ffprobe needs a seekable input.
    const path = join(directory, 'media');
    await writeFile(path, buffer);
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'error',
        '-protocol_whitelist',
        'file',
        '-format_whitelist',
        'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm',
        '-select_streams',
        'V:0',
        '-show_entries',
        'stream=width,height:stream_side_data=rotation',
        '-of',
        'json',
        path,
      ],
      probeOptions,
    );
    const { streams } = JSON.parse(stdout) as {
      streams: Array<{
        width?: number;
        height?: number;
        side_data_list?: Array<{ rotation?: number }>;
      }>;
    };
    const stream = streams[0];
    const { width, height } = stream ?? {};
    if (
      !width ||
      !height ||
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 0 ||
      height < 0
    ) {
      throw new Error('Media has no valid visual dimensions');
    }
    const rotation = stream.side_data_list?.find(
      (entry) => entry.rotation !== undefined,
    )?.rotation;
    return rotation !== undefined && Math.abs(rotation % 180) === 90
      ? { width: height, height: width }
      : { width, height };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
