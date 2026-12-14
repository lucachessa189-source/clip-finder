# Gen Studio

Upload long videos, trim the best moments on a timeline, and export short clips
for YouTube Shorts, TikTok and Reels.

- **site/**: the marketing site for gen-studio.app. Astro with React (TSX) components, every page
  prerendered to static HTML for SEO. Landing page, waitlist, Terms, Refund policy and Privacy policy.
- **client/**: React + Vite web app (app.gen-studio.app). Sign-in, uploads, the trim editor and downloads talk
  straight to Supabase.
- **server/**: a Node worker that renders clips with ffmpeg. It takes queued clips from
  the database, reads the source video from Supabase Storage, and uploads the result.
- **supabase/schema.sql**: tables, access rules, storage buckets and the job queue.

```
Browser ──(auth, rows, uploads)──▶ Supabase ◀──(claim job, read source, upload clip)── Worker + ffmpeg
```

## Marketing site (gen-studio.app)

```bash
cd site
cp .env.example .env      # same Supabase URL and anon key as the app
npm install
npm run dev               # http://localhost:4321
npm run build             # static files in site/dist
```

- Edit `site/src/config.ts` before launch: contact email, legal entity, address and governing law are
  placeholders, and `legalDraft: true` shows a "draft" notice on the legal pages until a lawyer has reviewed them.
  Founding-offer numbers live there too.
- Page copy is in `site/src/content.ts` and `site/src/components/`.
- The waitlist form posts to the `waitlist` table created by `supabase/schema.sql`. Anyone can join; nobody can
  read the list through the public API. View sign-ups in the Supabase dashboard (Table Editor).
- Deploy `site/dist` to any static host (Cloudflare Pages, Netlify, Vercel) on the root domain. Set the build
  command to `npm run build`, the output folder to `dist`, and the two `PUBLIC_` variables.
- SEO: each page has its own title, description, canonical URL, Open Graph image and JSON-LD; `sitemap-index.xml`
  and `robots.txt` are generated. Submit the sitemap in Google Search Console after launch.

## Planning docs

- `docs/research-report/`: market, tools, structure and build-plan research.
- `docs/interview-script.md`: clipper interview script and pre-sale test.

## App features

- Email and password accounts with password reset (Supabase Auth)
- **Workspaces**: every user gets a personal workspace; agencies create shared ones and invite
  clippers by email (owner, admin and member roles). Invites are accepted automatically when
  the invited person signs in.
- **Bulk clipping**: upload many videos at once; in the editor press **B** (or "Add to batch")
  to collect clip after clip, then render the whole batch in one click
- **Campaign tracker**: tag clips to campaigns (marketplace, CPM, brief link), log each post
  (platform, account, link, views, earnings, status) and see totals per campaign
- Resumable uploads for large files, with progress
- Zoomable timeline: drag the edges to trim, drag the middle to move, click to seek
- Keyboard shortcuts: Space play, I/O set start/end, P play selection, arrows step a frame
- Output formats: original, 9:16 crop with drag-to-reframe, 9:16 blur fill, 1:1 square
- Background rendering with live progress (Supabase Realtime), retry on failure
- Row level security on every table: people only see and change what is in workspaces they
  belong to. Files are stored under `<workspace id>/<video id>/` and the storage rules check
  membership the same way.

## Demo build

`cd client && npm run build:demo` builds a self-contained demo in `client/dist-demo/` with
sample data and no backend (Supabase is swapped for an in-memory stand-in; rendering is
simulated). Useful for showing the app before it is hosted. The normal build is unaffected.
Then `python3 scripts/build-demo-file.py` packs it into one `gen-studio-demo.html` that opens
straight from disk in any browser.

## Setup

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. In the dashboard open **SQL Editor**, paste all of `supabase/schema.sql` and run it.
   It creates the tables (workspaces, members, invites, videos, campaigns, clips, clip posts,
   waitlist), access rules, the `videos` and `clips` storage buckets and the queue.
   It is written for a **fresh project**: if you ran an older version that stored files by user
   id, start from a new project (or drop the old tables) before running it.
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
