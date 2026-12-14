// Renders a generated test video in every format and checks the output size.
// Needs only ffmpeg; no Supabase project. Run: npm run test:ffmpeg
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderClip } from './ffmpeg.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clipforge-test-'));
const src = path.join(dir, 'source.mp4');
execFileSync('ffmpeg', ['-v', 'error', '-y',
  '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=30:duration=8',
  '-f', 'lavfi', '-i', 'sine=frequency=440:duration=8',
  '-c:v', 'libx264', '-c:a', 'aac', '-shortest', src]);

const expected = { original: '1280x720', vertical: '1080x1920', vertical_blur: '1080x1920', square: '1080x1080' };
let failed = 0;
for (const [format, size] of Object.entries(expected)) {
  const out = path.join(dir, `${format}.mp4`);
  let last = 0;
  await renderClip({ input: src, output: out, start: 2, end: 5, format, cropX: 0.25, onProgress: (p) => { last = p; } });
  const probe = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height:format=duration',
    '-of', 'json', out]).toString();
  const info = JSON.parse(probe);
  const v = info.streams.find((s) => s.codec_type === 'video');
  const hasAudio = info.streams.some((s) => s.codec_type === 'audio');
  const got = `${v.width}x${v.height}`;
  const dur = Number(info.format.duration);
  const ok = got === size && hasAudio && Math.abs(dur - 3) < 0.15 && last > 0.9;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${format.padEnd(14)} ${got} ${dur.toFixed(2)}s audio=${hasAudio} progress=${last.toFixed(2)}`);
}
fs.rmSync(dir, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
