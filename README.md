# ClipForge

Upload long videos, trim the best moments on a timeline, and export short clips
for YouTube Shorts, TikTok and Reels.

- **client/**: React + Vite web app. Sign-in, uploads, the trim editor and downloads talk
  straight to Supabase.
- **server/**: a Node worker that renders clips with ffmpeg. It takes queued clips from
  the database, reads the source video from Supabase Storage, and uploads the result.
- **supabase/schema.sql**: tables, access rules, storage buckets and the job queue.

```
Browser ──(auth, rows, uploads)──▶ Supabase ◀──(claim job, read source, upload clip)── Worker + ffmpeg
```

## Features

- Email and password accounts with password reset (Supabase Auth)
- Resumable uploads for large files, with progress
- Zoomable timeline: drag the edges to trim, drag the middle to move, click to seek
- Keyboard shortcuts: Space play, I/O set start/end, P play selection, arrows step a frame
- Output formats: original, 9:16 crop with drag-to-reframe, 9:16 blur fill, 1:1 square
- Background rendering with live progress (Supabase Realtime), retry on failure
- Each user only sees their own videos and clips (row level security)

## Setup

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. In the dashboard open **SQL Editor**, paste all of `supabase/schema.sql` and run it.
   It creates the tables, access rules, the `videos` and `clips` storage buckets and the queue.
3. Under **Storage → Settings**, check the upload file size limit. The free plan allows
   50 MB per file; paid plans can raise it for long videos.
4. Under **Authentication → URL Configuration**, set the Site URL to where the app runs
   (for example `http://localhost:5173`) so confirmation and reset emails link back to it.

### 2. Web app

```bash
cd client
cp .env.example .env      # fill in the project URL and the anon key
npm install
npm run dev               # http://localhost:5173
```

### 3. Worker

Needs ffmpeg installed (`brew install ffmpeg`, `apt install ffmpeg`, or use Docker).

```bash
cd server
cp .env.example .env      # fill in the project URL and the service_role key
npm install
npm run test:ffmpeg       # optional: checks every output format, no Supabase needed
npm start
```

The service_role key bypasses all access rules: keep it on the server, never in `client/.env`.

## Deploying

- **Web app**: `npm run build` in `client/` gives a static site in `client/dist`. Host it on
  Vercel, Netlify, Cloudflare Pages or similar, with the two `VITE_` variables set at build
  time and all routes rewritten to `index.html`.
- **Worker**: any host that runs a long-lived container, such as Fly.io, Railway, Render or a VPS:
  ```bash
  docker build -t clipforge-worker server
  docker run --env-file server/.env clipforge-worker
  ```
  Run more copies, or raise `WORKER_CONCURRENCY`, to render several clips at once. The queue
  uses `FOR UPDATE SKIP LOCKED`, so workers never take the same job.

## How the queue works

The browser inserts a row in `clips` with status `queued`; access rules stop users from
setting any other status. The worker calls `claim_next_clip()`, which marks the oldest waiting
clip `processing`. The worker renders it and sets it to `done` or `error`. A job stuck in
`processing` for 15 minutes (a crashed worker) is picked up again, up to 3 attempts.

## Limits

- Clips are 0.5 seconds to 10 minutes long.
- The browser reads the video's length and thumbnail before uploading, so the file must
  play in the browser (MP4/H.264, WebM, most MOV). MKV and HEVC files may be rejected.
