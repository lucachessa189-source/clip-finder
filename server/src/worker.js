import 'dotenv/config';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { renderClip } from './ffmpeg.js';
import { startApi } from './api.js';
import { startPublisher } from './publisher.js';
import { startImporter } from './importer.js';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see server/.env.example).');
  process.exit(1);
}

const POLL_MS = Number(process.env.POLL_INTERVAL_MS) || 2000;
const CONCURRENCY = Math.max(1, Number(process.env.WORKER_CONCURRENCY) || 1);

// The service role key bypasses row level security: keep it on the server only.
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString(), ...a);

let stopping = false;
const active = new Set(); // ids of clips this process is rendering

async function claimNext() {
  const { data, error } = await supabase.rpc('claim_next_clip');
  if (error) throw new Error(`claim_next_clip failed: ${error.message}`);
  return data?.[0] ?? null;
}

async function updateClip(id, fields) {
  const { error } = await supabase.from('clips').update(fields).eq('id', id);
  if (error) log(`Could not update clip ${id}:`, error.message);
}

async function processClip(clip) {
  const { data: video, error: vErr } = await supabase
    .from('videos').select('id, storage_path, duration').eq('id', clip.video_id).single();
  if (vErr || !video) throw new Error('The source video no longer exists.');

  const end = Math.min(clip.end_sec, video.duration);
  if (end - clip.start_sec < 0.5) throw new Error('The selected range is too short.');

  // ffmpeg reads the source straight from storage with HTTP range requests,
  // so only the part around the clip is downloaded.
  const { data: signed, error: sErr } = await supabase.storage
    .from('videos').createSignedUrl(video.storage_path, 60 * 60);
  if (sErr) throw new Error(`Could not open the source video: ${sErr.message}`);

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'clip-'));
  const outFile = path.join(tmpDir, 'out.mp4');
  try {
    let lastSent = 0;
    await renderClip({
      input: signed.signedUrl,
      output: outFile,
      start: clip.start_sec,
      end,
      format: clip.format,
      cropX: clip.crop_x,
      onProgress: (p) => {
        const now = Date.now();
        if (now - lastSent > 1000) {
          lastSent = now;
          // Leave the last 5% for the upload.
          updateClip(clip.id, { progress: Math.min(0.95, p * 0.95) });
        }
      },
    });

    const body = await fs.readFile(outFile);
    // Clip files live in the workspace folder, next to the source video.
    const storagePath = `${clip.workspace_id}/${clip.video_id}/${clip.id}.mp4`;
    const { error: upErr } = await supabase.storage
      .from('clips').upload(storagePath, body, { contentType: 'video/mp4', upsert: true });
    if (upErr) throw new Error(`Upload failed: ${upErr.message}`);

    await updateClip(clip.id, {
      status: 'done', progress: 1, storage_path: storagePath, size_bytes: body.length, error: null,
    });
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

async function runSlot(slot) {
  while (!stopping) {
    let clip = null;
    try {
      clip = await claimNext();
    } catch (err) {
      log(`[slot ${slot}]`, err.message);
      await sleep(POLL_MS * 3);
      continue;
    }
    if (!clip) {
      await sleep(POLL_MS);
      continue;
    }

    active.add(clip.id);
    const started = Date.now();
    log(`[slot ${slot}] rendering ${clip.id} (${clip.format}, ${clip.start_sec}s-${clip.end_sec}s)`);
    try {
      await processClip(clip);
      log(`[slot ${slot}] done ${clip.id} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
    } catch (err) {
      if (stopping) break; // shutdown() puts the job back in the queue
      log(`[slot ${slot}] failed ${clip.id}:`, err.message);
      await updateClip(clip.id, { status: 'error', error: err.message.slice(0, 500) });
    } finally {
      active.delete(clip.id);
    }
  }
}

async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  log(`${signal} received, returning ${active.size} job(s) to the queue`);
  await Promise.all([...active].map((id) =>
    supabase.from('clips').update({ status: 'queued', progress: 0 }).eq('id', id)));
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

log(`Worker started: ${CONCURRENCY} slot(s), polling every ${POLL_MS}ms`);
// The account-linking API runs in the same process unless API_PORT is set to 0.
const API_PORT = Number(process.env.API_PORT ?? process.env.PORT ?? 8787);
if (API_PORT) startApi({ supabase, log, port: API_PORT });
await Promise.all([
  ...Array.from({ length: CONCURRENCY }, (_, i) => runSlot(i + 1)),
  startPublisher({ supabase, log, isStopping: () => stopping }),
  // YouTube links pasted in the app. IMPORT_ENABLED=0 turns this off (e.g. on render-only workers).
  ...(process.env.IMPORT_ENABLED === '0' ? [] : [startImporter({
    supabase, supabaseUrl: SUPABASE_URL, serviceKey: SUPABASE_SERVICE_ROLE_KEY, log, isStopping: () => stopping,
  })]),
]);
