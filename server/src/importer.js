/**
 * Imports videos from YouTube links.
 *
 * A member pastes a link in the app (a row in `video_imports`). This loop takes the oldest
 * waiting one, downloads it with yt-dlp, makes sure it plays in browsers (H.264/AAC MP4 with
 * the index at the front), makes a thumbnail, uploads both to the "videos" bucket like a
 * normal upload, and creates the `videos` row. The editor then works the same as for uploads.
 *
 * Settings (all optional):
 *   YTDLP_PATH           yt-dlp binary (default "yt-dlp")
 *   YTDLP_COOKIES        path to a cookies.txt file, for videos YouTube only shows when signed in,
 *                        or when YouTube asks the server to "confirm you're not a bot"
 *   YTDLP_PROXY          proxy URL for YouTube requests (e.g. a residential proxy)
 *   IMPORT_MAX_MINUTES   longest video accepted (default 240)
 *   IMPORT_MAX_HEIGHT    highest resolution downloaded (default 1080)
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import * as tus from 'tus-js-client';

const YTDLP = process.env.YTDLP_PATH || 'yt-dlp';
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';
const FFPROBE = process.env.FFPROBE_PATH || 'ffprobe';
const MAX_MINUTES = Number(process.env.IMPORT_MAX_MINUTES) || 240;
const MAX_HEIGHT = Number(process.env.IMPORT_MAX_HEIGHT) || 1080;

export const YOUTUBE_URL = /^https:\/\/([a-z0-9-]+\.)?(youtube\.com|youtu\.be)\//i;

/** Runs a program; resolves with stdout, rejects with the last lines of stderr. */
function run(cmd, args, { onLine } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    let partial = '';
    child.stdout.on('data', (d) => {
      const text = d.toString();
      out += text;
      if (onLine) {
        const lines = (partial + text).split(/\r|\n/);
        partial = lines.pop();
        lines.forEach(onLine);
      }
    });
    child.stderr.on('data', (d) => { err = (err + d.toString()).slice(-4000); });
    child.on('error', (e) => reject(e.code === 'ENOENT' ? new Error(`${cmd} is not installed on the server.`) : e));
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(err.trim() || `${cmd} exited with ${code}`))));
  });
}

function ytdlpArgs() {
  const args = ['--no-playlist', '--no-warnings', '--js-runtimes', 'node'];
  if (process.env.YTDLP_COOKIES) args.push('--cookies', process.env.YTDLP_COOKIES);
  if (process.env.YTDLP_PROXY) args.push('--proxy', process.env.YTDLP_PROXY);
  return args;
}

/** Turns yt-dlp's errors into something a person can act on. */
export function friendlyError(message) {
  const m = String(message);
  if (/confirm you.?re not a bot|sign in to confirm/i.test(m)) {
    return 'YouTube blocked the server from downloading. The server needs YouTube cookies (YTDLP_COOKIES) or a proxy; see the README.';
  }
  if (/private video/i.test(m)) return 'This video is private.';
  if (/members-only|join this channel/i.test(m)) return 'This video is for channel members only.';
  if (/age|inappropriate/i.test(m) && /sign in/i.test(m)) return 'This video is age-restricted. The server needs YouTube cookies (YTDLP_COOKIES) to fetch it.';
  if (/video unavailable|not available|removed|does not exist|incomplete youtube id/i.test(m)) return 'This video is unavailable. Check the link.';
  if (/live event|is live|premieres in/i.test(m)) return 'Live streams and premieres can be imported once they have finished.';
  if (/not installed/i.test(m)) return m;
  return `Download failed: ${m.split('\n').filter(Boolean).pop()?.replace(/^ERROR:\s*/, '').slice(0, 300)}`;
}

/** Reads title, length and live state without downloading. */
async function lookup(url) {
  const out = await run(YTDLP, [...ytdlpArgs(), '--dump-single-json', '--skip-download', url]);
  const info = JSON.parse(out);
  if (info.is_live || info.live_status === 'is_live' || info.live_status === 'is_upcoming') {
    throw new Error('is live');
  }
  if (info.duration && info.duration > MAX_MINUTES * 60) {
    const err = new Error(`This video is ${Math.round(info.duration / 60)} minutes long. The limit is ${MAX_MINUTES} minutes.`);
    err.friendly = true;
    throw err;
  }
  return { title: String(info.title || 'YouTube video').slice(0, 200), duration: info.duration };
}

/** Downloads the best MP4-friendly version up to MAX_HEIGHT. onProgress gets 0..1. */
async function download(url, dir, onProgress) {
  const file = path.join(dir, 'download.%(ext)s');
  const h = MAX_HEIGHT;
  await run(YTDLP, [
    ...ytdlpArgs(),
    '-f', `bv*[height<=${h}][vcodec^=avc1]+ba[ext=m4a]/b[height<=${h}][ext=mp4]/bv*[height<=${h}]+ba/b[height<=${h}]/b`,
    '--merge-output-format', 'mp4',
    '--newline', '--progress', '--progress-template', 'download:GSPROG %(progress.downloaded_bytes)s %(progress.total_bytes)s %(progress.total_bytes_estimate)s',
    '-o', file, url,
  ], {
    onLine: (line) => {
      const m = line.match(/GSPROG (\d+) (\S+) (\S+)/);
      if (!m) return;
      const total = Number(m[2]) || Number(m[3]);
      if (total > 0) onProgress(Math.min(1, Number(m[1]) / total));
    },
  });
  const name = (await fsp.readdir(dir)).find((f) => f.startsWith('download.') && !f.endsWith('.part'));
  if (!name) throw new Error('yt-dlp finished without a file.');
  return path.join(dir, name);
}

async function probe(file) {
  const out = await run(FFPROBE, ['-v', 'error', '-show_entries',
    'format=duration:stream=codec_type,codec_name,width,height', '-of', 'json', file]);
  const info = JSON.parse(out);
  const video = info.streams.find((s) => s.codec_type === 'video');
  const audio = info.streams.find((s) => s.codec_type === 'audio');
  if (!video) throw Object.assign(new Error('The download has no video track.'), { friendly: true });
  return {
    duration: Number(info.format.duration),
    width: video.width, height: video.height,
    vcodec: video.codec_name, acodec: audio?.codec_name ?? null,
  };
}

/**
 * Makes a browser-friendly MP4. H.264/AAC is copied as is (fast); anything else (VP9, AV1,
 * Opus) is converted. +faststart puts the index first so the editor can seek right away.
 */
async function normalise(input, output, meta) {
  const copyVideo = meta.vcodec === 'h264';
  const copyAudio = !meta.acodec || meta.acodec === 'aac';
  await run(FFMPEG, ['-hide_banner', '-nostdin', '-y', '-i', input,
    '-map', '0:v:0', '-map', '0:a:0?',
    ...(copyVideo ? ['-c:v', 'copy'] : ['-c:v', 'libx264', '-preset', process.env.X264_PRESET || 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p']),
    ...(copyAudio ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', '160k']),
    '-movflags', '+faststart', output]);
}

async function thumbnail(input, output, duration) {
  await run(FFMPEG, ['-hide_banner', '-nostdin', '-y', '-ss', String(Math.min(1, duration / 2)), '-i', input,
    '-frames:v', '1', '-vf', 'scale=640:-2', '-q:v', '4', output]);
}

/** Uploads a big file to Supabase Storage in 6 MB resumable chunks. */
function uploadLarge({ supabaseUrl, serviceKey, bucket, objectName, file, onProgress }) {
  const size = fs.statSync(file).size;
  return new Promise((resolve, reject) => {
    const upload = new tus.Upload(fs.createReadStream(file), {
      endpoint: `${supabaseUrl}/storage/v1/upload/resumable`,
      uploadSize: size,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: { authorization: `Bearer ${serviceKey}`, apikey: serviceKey, 'x-upsert': 'true' },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      metadata: { bucketName: bucket, objectName, contentType: 'video/mp4', cacheControl: '3600' },
      chunkSize: 6 * 1024 * 1024,
      onError: reject,
      onProgress: (sent, total) => onProgress?.(sent / total),
      onSuccess: () => resolve(size),
    });
    upload.start();
  });
}

export async function importVideo({ supabase, supabaseUrl, serviceKey, job, report }) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'import-'));
  const videoId = crypto.randomUUID();
  const folder = `${job.workspace_id}/${videoId}`;
  const sourcePath = `${folder}/source.mp4`;
  const thumbPath = `${folder}/thumb.jpg`;
  let stored = false;
  try {
    const info = await lookup(job.url);
    await report({ title: info.title, progress: 0.01 });

    // Progress: download 0-70%, convert 70-75%, upload 75-99%.
    const raw = await download(job.url, dir, (p) => report({ progress: 0.01 + p * 0.69 }));
    const meta = await probe(raw);
    const ready = path.join(dir, 'source.mp4');
    await normalise(raw, ready, meta);
    await fsp.rm(raw, { force: true });
    await report({ progress: 0.75 });

    const thumb = path.join(dir, 'thumb.jpg');
    let haveThumb = true;
    try { await thumbnail(ready, thumb, meta.duration); } catch { haveThumb = false; }

    stored = true;
    const size = await uploadLarge({
      supabaseUrl, serviceKey, bucket: 'videos', objectName: sourcePath, file: ready,
      onProgress: (p) => report({ progress: 0.75 + p * 0.24 }),
    });
    if (haveThumb) {
      const { error } = await supabase.storage.from('videos')
        .upload(thumbPath, await fsp.readFile(thumb), { contentType: 'image/jpeg', upsert: true });
      if (error) haveThumb = false;
    }

    const { error: insErr } = await supabase.from('videos').insert({
      id: videoId,
      workspace_id: job.workspace_id,
      uploaded_by: job.created_by,
      title: info.title,
      storage_path: sourcePath,
      thumb_path: haveThumb ? thumbPath : null,
      duration: meta.duration || info.duration,
      width: meta.width,
      height: meta.height,
      size_bytes: size,
    });
    if (insErr) throw new Error(`Could not save the video: ${insErr.message}`);
    return { videoId, title: info.title };
  } catch (err) {
    if (stored) await supabase.storage.from('videos').remove([sourcePath, thumbPath]).catch(() => {});
    throw err;
  } finally {
    await fsp.rm(dir, { recursive: true, force: true });
  }
}

/** Runs imports one at a time next to the render slots. */
export async function startImporter({ supabase, supabaseUrl, serviceKey, log, isStopping, pollMs = 3000 }) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  while (!isStopping()) {
    const { data, error } = await supabase.rpc('claim_next_import');
    if (error) {
      // An older database without the imports table: check again now and then.
      log('[import]', error.message);
      await sleep(pollMs * 20);
      continue;
    }
    const job = data?.[0];
    if (!job) { await sleep(pollMs); continue; }

    log(`[import] ${job.id} ${job.url}`);
    let last = 0;
    const report = async (fields) => {
      const now = Date.now();
      if ('progress' in fields && !fields.title && now - last < 1500) return;
      last = now;
      await supabase.from('video_imports').update(fields).eq('id', job.id);
    };
    try {
      const { videoId, title } = await importVideo({ supabase, supabaseUrl, serviceKey, job, report });
      await supabase.from('video_imports')
        .update({ status: 'done', progress: 1, video_id: videoId, title, error: null }).eq('id', job.id);
      log(`[import] done ${job.id} -> video ${videoId}`);
    } catch (err) {
      if (isStopping()) {
        await supabase.from('video_imports').update({ status: 'queued', progress: 0 }).eq('id', job.id);
        break;
      }
      const message = err.friendly ? err.message : friendlyError(err.message);
      log(`[import] failed ${job.id}:`, err.message.slice(0, 300));
      await supabase.from('video_imports').update({ status: 'failed', error: message.slice(0, 500) }).eq('id', job.id);
    }
  }
}
