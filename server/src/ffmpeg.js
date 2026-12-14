import { spawn } from 'node:child_process';

const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

/** Keeps a number inside [min, max]. */
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/**
 * Builds the -filter_complex graph for an output format. The graph reads [0:v]
 * and writes [v]. cropX (0..1) slides the crop window from left to right.
 */
export function buildFilter(format, cropX = 0.5) {
  const x = clamp(Number(cropX) || 0, 0, 1).toFixed(4);
  switch (format) {
    case 'vertical':
      return (
        `[0:v]crop='min(iw,ih*9/16)':'min(ih,iw*16/9)':'(iw-ow)*${x}':'(ih-oh)/2',` +
        `scale=1080:1920,setsar=1,format=yuv420p[v]`
      );
    case 'square':
      return (
        `[0:v]crop='min(iw,ih)':'min(iw,ih)':'(iw-ow)*${x}':'(ih-oh)/2',` +
        `scale=1080:1080,setsar=1,format=yuv420p[v]`
      );
    case 'vertical_blur':
      return (
        `[0:v]split=2[bg][fg];` +
        `[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=24:2[bgb];` +
        `[fg]scale=1080:1920:force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2[fgs];` +
        `[bgb][fgs]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p[v]`
      );
    case 'original':
      // libx264 needs even dimensions.
      return `[0:v]scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1,format=yuv420p[v]`;
    default:
      throw new Error(`Unknown format: ${format}`);
  }
}

/**
 * Renders [start, end) of `input` (a local path or an http(s) URL) to an MP4.
 * onProgress receives a fraction between 0 and 1.
 */
export function renderClip({ input, output, start, end, format, cropX, onProgress }) {
  const duration = end - start;
  if (!(duration > 0)) return Promise.reject(new Error('End must be after start'));

  const isRemote = /^https?:\/\//i.test(input);
  const args = [
    '-hide_banner', '-nostdin', '-y',
    ...(isRemote ? ['-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_delay_max', '5'] : []),
    '-ss', start.toFixed(3),
    '-i', input,
    '-t', duration.toFixed(3),
    '-filter_complex', buildFilter(format, cropX),
    '-map', '[v]',
    '-map', '0:a:0?',
    '-c:v', 'libx264', '-preset', process.env.X264_PRESET || 'veryfast', '-crf', '20',
    '-r', '30',
    '-c:a', 'aac', '-b:a', '160k', '-ac', '2',
    '-movflags', '+faststart',
    '-progress', 'pipe:1', '-nostats',
    output,
  ];

  return new Promise((resolve, reject) => {
    const proc = spawn(FFMPEG, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    let buffered = '';

    proc.stdout.on('data', (chunk) => {
      buffered += chunk.toString();
      const lines = buffered.split('\n');
      buffered = lines.pop();
      for (const line of lines) {
        // out_time_us is the position written so far, in microseconds.
        const m = line.match(/^out_time_(?:us|ms)=(\d+)/);
        if (m && onProgress) onProgress(clamp(Number(m[1]) / 1e6 / duration, 0, 1));
      }
    });
    proc.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk.toString()).slice(-4000);
    });
    proc.on('error', (err) => reject(new Error(`Could not start ffmpeg: ${err.message}`)));
    proc.on('close', (code) => {
      if (code === 0) return resolve();
      const lastLines = stderr.trim().split('\n').slice(-3).join(' ');
      reject(new Error(`ffmpeg exited with code ${code}: ${lastLines}`));
    });
  });
}
