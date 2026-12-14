-- ClipForge database setup.
-- Paste this whole file into the Supabase dashboard: SQL Editor -> New query -> Run.
-- It is safe to run more than once.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.videos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 200),
  storage_path  text not null,               -- path inside the "videos" bucket
  thumb_path    text,                        -- path inside the "videos" bucket
  duration      double precision not null check (duration > 0),
  width         integer,
  height        integer,
  size_bytes    bigint,
  created_at    timestamptz not null default now()
);

create index if not exists videos_user_created_idx on public.videos (user_id, created_at desc);

create table if not exists public.clips (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  video_id      uuid not null references public.videos (id) on delete cascade,
  title         text not null check (char_length(title) between 1 and 200),
  start_sec     double precision not null check (start_sec >= 0),
  end_sec       double precision not null,
  -- original      : keep the source framing
  -- vertical      : 9:16 crop (1080x1920)
  -- vertical_blur : 9:16 with the full frame over a blurred background
  -- square        : 1:1 crop (1080x1080)
  format        text not null default 'original'
                check (format in ('original', 'vertical', 'vertical_blur', 'square')),
  crop_x        double precision not null default 0.5 check (crop_x between 0 and 1),
  status        text not null default 'queued'
                check (status in ('queued', 'processing', 'done', 'error')),
  progress      double precision not null default 0 check (progress between 0 and 1),
  error         text,
  storage_path  text,                        -- path inside the "clips" bucket once done
  size_bytes    bigint,
  attempts      integer not null default 0,
  claimed_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint clip_range check (end_sec - start_sec >= 0.5 and end_sec - start_sec <= 600)
);

create index if not exists clips_user_created_idx on public.clips (user_id, created_at desc);
create index if not exists clips_video_idx on public.clips (video_id);
create index if not exists clips_queue_idx on public.clips (status, created_at);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists clips_touch_updated_at on public.clips;
create trigger clips_touch_updated_at before update on public.clips
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security: every user only sees and changes their own rows.
-- The worker uses the service role key, which bypasses RLS.
-- ---------------------------------------------------------------------------

alter table public.videos enable row level security;
alter table public.clips  enable row level security;

drop policy if exists "videos: owner reads"   on public.videos;
drop policy if exists "videos: owner inserts" on public.videos;
drop policy if exists "videos: owner updates" on public.videos;
drop policy if exists "videos: owner deletes" on public.videos;

create policy "videos: owner reads"   on public.videos for select to authenticated
  using (user_id = auth.uid());
create policy "videos: owner inserts" on public.videos for insert to authenticated
  with check (user_id = auth.uid()
              and storage_path like auth.uid()::text || '/%'
              and (thumb_path is null or thumb_path like auth.uid()::text || '/%'));
create policy "videos: owner updates" on public.videos for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "videos: owner deletes" on public.videos for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "clips: owner reads"   on public.clips;
drop policy if exists "clips: owner inserts" on public.clips;
drop policy if exists "clips: owner updates" on public.clips;
drop policy if exists "clips: owner deletes" on public.clips;

create policy "clips: owner reads" on public.clips for select to authenticated
  using (user_id = auth.uid());
-- Users can only queue new jobs; status, progress and output are set by the worker.
create policy "clips: owner inserts" on public.clips for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'queued' and progress = 0 and attempts = 0
    and error is null and storage_path is null and size_bytes is null and claimed_at is null
    and exists (select 1 from public.videos v
                where v.id = video_id and v.user_id = auth.uid() and end_sec <= v.duration + 0.05)
  );
create policy "clips: owner updates" on public.clips for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "clips: owner deletes" on public.clips for delete to authenticated
  using (user_id = auth.uid());

-- Users may only rename things; every other column is off limits to them.
revoke update on public.videos from authenticated, anon;
revoke update on public.clips  from authenticated, anon;
grant  update (title) on public.videos to authenticated;
grant  update (title) on public.clips  to authenticated;

-- ---------------------------------------------------------------------------
-- Job queue: the worker calls this to take the oldest waiting clip.
-- SKIP LOCKED lets several workers run at once without taking the same job.
-- A job stuck in "processing" for 15 minutes (crashed worker) is picked up again,
-- up to 3 attempts.
-- ---------------------------------------------------------------------------

create or replace function public.claim_next_clip()
returns setof public.clips
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Give up on jobs that have crashed too many times.
  update public.clips
     set status = 'error', error = 'Rendering failed repeatedly; please try again.'
   where status = 'processing'
     and claimed_at < now() - interval '15 minutes'
     and attempts >= 3;

  return query
  update public.clips c
     set status = 'processing', claimed_at = now(), attempts = c.attempts + 1,
         progress = 0, error = null
   where c.id = (
     select id from public.clips
      where status = 'queued'
         or (status = 'processing' and claimed_at < now() - interval '15 minutes' and attempts < 3)
      order by created_at
      limit 1
      for update skip locked)
  returning c.*;
end $$;

revoke execute on function public.claim_next_clip() from public, anon, authenticated;
grant  execute on function public.claim_next_clip() to service_role;

-- Live progress updates in the browser.
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'clips') then
    alter publication supabase_realtime add table public.clips;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Storage buckets (private). Files live under "<user id>/<video id>/...".
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('videos', 'videos', false), ('clips', 'clips', false)
on conflict (id) do nothing;

drop policy if exists "videos bucket: owner reads"   on storage.objects;
drop policy if exists "videos bucket: owner uploads" on storage.objects;
drop policy if exists "videos bucket: owner deletes" on storage.objects;
drop policy if exists "clips bucket: owner reads"    on storage.objects;
drop policy if exists "clips bucket: owner deletes"  on storage.objects;

create policy "videos bucket: owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "videos bucket: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "videos bucket: owner deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Clip files are written only by the worker; users can read and delete their own.
create policy "clips bucket: owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'clips' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "clips bucket: owner deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'clips' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- Waitlist for the marketing site (gen-studio.app).
-- Anyone can add themselves; nobody can read, change or delete rows through the
-- public API. Read the list in the dashboard (Table Editor) or with the service key.
-- ---------------------------------------------------------------------------

create table if not exists public.waitlist (
  id                uuid primary key default gen_random_uuid(),
  email             text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role              text not null check (role in ('clipper', 'agency', 'creator', 'other')),
  clips_per_month   text check (clips_per_month in ('0-50', '50-200', '200-1000', '1000+')),
  platforms         text check (char_length(platforms) <= 200),
  pain              text check (char_length(pain) <= 1000),
  founding_interest boolean not null default false,
  interview_ok      boolean not null default false,
  source            text check (char_length(source) <= 200),
  referrer          text check (char_length(referrer) <= 500),
  created_at        timestamptz not null default now()
);

-- One entry per address; a repeat sign-up returns HTTP 409, which the form treats as success.
create unique index if not exists waitlist_email_key on public.waitlist (lower(email));

alter table public.waitlist enable row level security;

drop policy if exists "waitlist: anyone can join" on public.waitlist;
create policy "waitlist: anyone can join" on public.waitlist for insert to anon, authenticated
  with check (created_at > now() - interval '1 minute');

revoke all on public.waitlist from anon, authenticated;
grant insert (email, role, clips_per_month, platforms, pain, founding_interest, interview_ok, source, referrer)
  on public.waitlist to anon, authenticated;
