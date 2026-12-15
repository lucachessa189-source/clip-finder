-- Gen Studio database setup.
-- Paste this whole file into the Supabase dashboard: SQL Editor -> New query -> Run.
-- Written for a fresh project, and safe to run again after changes.
--
-- Everything a user makes belongs to a WORKSPACE. Every user gets a personal workspace on
-- first sign-in, and agencies invite their clippers into a shared one. Row level security
-- is on for every table: people only see and change rows in workspaces they belong to.
-- The render worker uses the service role key, which bypasses these rules.

-- ===========================================================================
-- Workspaces and members
-- ===========================================================================

create table if not exists public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         text not null default 'member' check (role in ('owner', 'admin', 'member')),
  email        text not null,
  joined_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index if not exists workspace_members_user_idx on public.workspace_members (user_id);

create table if not exists public.workspace_invites (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email        text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role         text not null default 'member' check (role in ('admin', 'member')),
  invited_by   uuid default auth.uid() references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (workspace_id, email)
);

-- Membership checks used by the access rules below. SECURITY DEFINER lets them read
-- workspace_members without recursing into that table's own rules.
create or replace function public.is_member(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from workspace_members where workspace_id = ws and user_id = auth.uid());
$$;

create or replace function public.is_admin(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from workspace_members
                 where workspace_id = ws and user_id = auth.uid() and role in ('owner', 'admin'));
$$;

-- Storage paths start with the workspace id: "<workspace id>/<video id>/<file>".
create or replace function public.folder_workspace(path text)
returns uuid language sql immutable as $$
  select case when split_part(path, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then split_part(path, '/', 1)::uuid end;
$$;

-- Called by the app after sign-in: accepts pending invites for the user's email and
-- creates a personal workspace if the user has none. Returns the user's workspace ids.
create or replace function public.bootstrap()
returns setof uuid language plpgsql security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  mail  text;
  ws_id uuid;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  select lower(email) into mail from auth.users where id = uid;

  insert into workspace_members (workspace_id, user_id, role, email)
  select i.workspace_id, uid, i.role, mail from workspace_invites i where i.email = mail
  on conflict do nothing;
  delete from workspace_invites where email = mail;

  if not exists (select 1 from workspace_members where user_id = uid) then
    insert into workspaces (name, created_by) values ('Personal', uid) returning id into ws_id;
    insert into workspace_members (workspace_id, user_id, role, email) values (ws_id, uid, 'owner', mail);
  end if;

  return query select workspace_id from workspace_members where user_id = uid;
end $$;

-- Creates a workspace owned by the caller (for agencies and teams).
create or replace function public.create_workspace(ws_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  ws_id uuid;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if (select count(*) from workspace_members where user_id = uid and role = 'owner') >= 10 then
    raise exception 'You can own at most 10 workspaces';
  end if;
  insert into workspaces (name, created_by) values (btrim(ws_name), uid) returning id into ws_id;
  insert into workspace_members (workspace_id, user_id, role, email)
  values (ws_id, uid, 'owner', (select lower(email) from auth.users where id = uid));
  return ws_id;
end $$;

revoke execute on function public.bootstrap() from public, anon;
revoke execute on function public.create_workspace(text) from public, anon;
grant execute on function public.bootstrap() to authenticated;
grant execute on function public.create_workspace(text) to authenticated;

alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;

drop policy if exists "workspaces: members read"   on public.workspaces;
drop policy if exists "workspaces: admins rename"  on public.workspaces;
drop policy if exists "workspaces: owners delete"  on public.workspaces;
create policy "workspaces: members read"  on public.workspaces for select to authenticated using (is_member(id));
create policy "workspaces: admins rename" on public.workspaces for update to authenticated
  using (is_admin(id)) with check (is_admin(id));
create policy "workspaces: owners delete" on public.workspaces for delete to authenticated
  using (exists (select 1 from workspace_members m
                 where m.workspace_id = id and m.user_id = auth.uid() and m.role = 'owner'));

drop policy if exists "members: members read"            on public.workspace_members;
drop policy if exists "members: admins change roles"     on public.workspace_members;
drop policy if exists "members: admins remove, or leave" on public.workspace_members;
create policy "members: members read" on public.workspace_members for select to authenticated
  using (is_member(workspace_id));
-- The owner row can never be changed or removed this way.
create policy "members: admins change roles" on public.workspace_members for update to authenticated
  using (is_admin(workspace_id) and role <> 'owner')
  with check (is_admin(workspace_id) and role in ('admin', 'member'));
create policy "members: admins remove, or leave" on public.workspace_members for delete to authenticated
  using (role <> 'owner' and (is_admin(workspace_id) or user_id = auth.uid()));

drop policy if exists "invites: admins read"   on public.workspace_invites;
drop policy if exists "invites: admins create" on public.workspace_invites;
drop policy if exists "invites: admins delete" on public.workspace_invites;
create policy "invites: admins read"   on public.workspace_invites for select to authenticated using (is_admin(workspace_id));
create policy "invites: admins create" on public.workspace_invites for insert to authenticated
  with check (is_admin(workspace_id) and invited_by = auth.uid());
create policy "invites: admins delete" on public.workspace_invites for delete to authenticated using (is_admin(workspace_id));

-- New members arrive only through bootstrap() and create_workspace().
revoke insert, update on public.workspaces, public.workspace_members from authenticated, anon;
revoke update on public.workspace_invites from authenticated, anon;
grant update (name) on public.workspaces to authenticated;
grant update (role) on public.workspace_members to authenticated;

-- ===========================================================================
-- Videos, campaigns, clips and posts
-- ===========================================================================

create table if not exists public.videos (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  uploaded_by   uuid default auth.uid() references auth.users (id) on delete set null,
  title         text not null check (char_length(title) between 1 and 200),
  storage_path  text not null,               -- path inside the "videos" bucket
  thumb_path    text,                        -- path inside the "videos" bucket
  duration      double precision not null check (duration > 0),
  width         integer,
  height        integer,
  size_bytes    bigint,
  created_at    timestamptz not null default now()
);
create index if not exists videos_ws_created_idx on public.videos (workspace_id, created_at desc);

create table if not exists public.campaigns (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 120),
  marketplace   text check (char_length(marketplace) <= 60),   -- e.g. Content Rewards, Whop, direct deal
  cpm_usd       numeric(10, 2) check (cpm_usd >= 0),           -- pay per 1,000 views
  source_url    text check (char_length(source_url) <= 500),
  status        text not null default 'active' check (status in ('active', 'paused', 'ended')),
  notes         text check (char_length(notes) <= 2000),
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists campaigns_ws_idx on public.campaigns (workspace_id, created_at desc);

create table if not exists public.clips (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  user_id       uuid default auth.uid() references auth.users (id) on delete set null,  -- who made it
  video_id      uuid not null references public.videos (id) on delete cascade,
  campaign_id   uuid references public.campaigns (id) on delete set null,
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
create index if not exists clips_ws_created_idx on public.clips (workspace_id, created_at desc);
create index if not exists clips_video_idx on public.clips (video_id);
create index if not exists clips_campaign_idx on public.clips (campaign_id);
create index if not exists clips_queue_idx on public.clips (status, created_at);

-- Where a clip was posted, and what it earned.
create table if not exists public.clip_posts (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  clip_id       uuid not null references public.clips (id) on delete cascade,
  platform      text not null check (platform in ('tiktok', 'youtube', 'instagram', 'x', 'facebook', 'other')),
  account       text check (char_length(account) <= 100),
  url           text check (char_length(url) <= 500),
  posted_at     timestamptz not null default now(),
  views         bigint not null default 0 check (views >= 0),
  earnings_usd  numeric(12, 2) not null default 0 check (earnings_usd >= 0),
  status        text not null default 'posted'
                check (status in ('posted', 'submitted', 'approved', 'rejected', 'paid')),
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists clip_posts_clip_idx on public.clip_posts (clip_id);
create index if not exists clip_posts_ws_idx on public.clip_posts (workspace_id, posted_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists clips_touch_updated_at on public.clips;
create trigger clips_touch_updated_at before update on public.clips
  for each row execute function public.touch_updated_at();
drop trigger if exists campaigns_touch_updated_at on public.campaigns;
create trigger campaigns_touch_updated_at before update on public.campaigns
  for each row execute function public.touch_updated_at();
drop trigger if exists clip_posts_touch_updated_at on public.clip_posts;
create trigger clip_posts_touch_updated_at before update on public.clip_posts
  for each row execute function public.touch_updated_at();

alter table public.videos     enable row level security;
alter table public.campaigns  enable row level security;
alter table public.clips      enable row level security;
alter table public.clip_posts enable row level security;

-- Videos: any member can read and upload; the uploader or an admin can delete.
drop policy if exists "videos: members read"   on public.videos;
drop policy if exists "videos: members upload" on public.videos;
drop policy if exists "videos: members rename" on public.videos;
drop policy if exists "videos: uploader or admin deletes" on public.videos;
create policy "videos: members read" on public.videos for select to authenticated using (is_member(workspace_id));
create policy "videos: members upload" on public.videos for insert to authenticated
  with check (is_member(workspace_id) and uploaded_by = auth.uid()
              and folder_workspace(storage_path) = workspace_id
              and (thumb_path is null or folder_workspace(thumb_path) = workspace_id));
create policy "videos: members rename" on public.videos for update to authenticated
  using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy "videos: uploader or admin deletes" on public.videos for delete to authenticated
  using (uploaded_by = auth.uid() or is_admin(workspace_id));

-- Campaigns: any member can create and edit; the creator or an admin can delete.
drop policy if exists "campaigns: members read"   on public.campaigns;
drop policy if exists "campaigns: members create" on public.campaigns;
drop policy if exists "campaigns: members edit"   on public.campaigns;
drop policy if exists "campaigns: creator or admin deletes" on public.campaigns;
create policy "campaigns: members read" on public.campaigns for select to authenticated using (is_member(workspace_id));
create policy "campaigns: members create" on public.campaigns for insert to authenticated
  with check (is_member(workspace_id) and created_by = auth.uid());
create policy "campaigns: members edit" on public.campaigns for update to authenticated
  using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy "campaigns: creator or admin deletes" on public.campaigns for delete to authenticated
  using (created_by = auth.uid() or is_admin(workspace_id));

-- Clips: members queue jobs; status, progress and output are set by the worker only.
drop policy if exists "clips: members read"  on public.clips;
drop policy if exists "clips: members queue" on public.clips;
drop policy if exists "clips: members edit"  on public.clips;
drop policy if exists "clips: maker or admin deletes" on public.clips;
create policy "clips: members read" on public.clips for select to authenticated using (is_member(workspace_id));
create policy "clips: members queue" on public.clips for insert to authenticated
  with check (
    is_member(workspace_id) and user_id = auth.uid()
    and status = 'queued' and progress = 0 and attempts = 0
    and error is null and storage_path is null and size_bytes is null and claimed_at is null
    and exists (select 1 from public.videos v
                where v.id = video_id and v.workspace_id = clips.workspace_id and end_sec <= v.duration + 0.05)
    and (campaign_id is null or exists (select 1 from public.campaigns c
                                        where c.id = campaign_id and c.workspace_id = clips.workspace_id))
  );
create policy "clips: members edit" on public.clips for update to authenticated
  using (is_member(workspace_id))
  with check (is_member(workspace_id)
              and (campaign_id is null or exists (select 1 from public.campaigns c
                                                  where c.id = campaign_id and c.workspace_id = clips.workspace_id)));
create policy "clips: maker or admin deletes" on public.clips for delete to authenticated
  using (user_id = auth.uid() or is_admin(workspace_id));

-- Posts: any member can log and update; the logger or an admin can delete.
drop policy if exists "posts: members read" on public.clip_posts;
drop policy if exists "posts: members log"  on public.clip_posts;
drop policy if exists "posts: members edit" on public.clip_posts;
drop policy if exists "posts: logger or admin deletes" on public.clip_posts;
create policy "posts: members read" on public.clip_posts for select to authenticated using (is_member(workspace_id));
create policy "posts: members log" on public.clip_posts for insert to authenticated
  with check (is_member(workspace_id) and created_by = auth.uid()
              and exists (select 1 from public.clips c where c.id = clip_id and c.workspace_id = clip_posts.workspace_id));
create policy "posts: members edit" on public.clip_posts for update to authenticated
  using (is_member(workspace_id)) with check (is_member(workspace_id));
create policy "posts: logger or admin deletes" on public.clip_posts for delete to authenticated
  using (created_by = auth.uid() or is_admin(workspace_id));

-- Which columns people may change. Everything else (owners, workspaces, render state) is fixed.
revoke update on public.videos, public.campaigns, public.clips, public.clip_posts from authenticated, anon;
grant update (title) on public.videos to authenticated;
grant update (name, marketplace, cpm_usd, source_url, status, notes) on public.campaigns to authenticated;
grant update (title, campaign_id) on public.clips to authenticated;
grant update (platform, account, url, posted_at, views, earnings_usd, status) on public.clip_posts to authenticated;

-- Table access for signed-in users. Newer Supabase projects grant nothing by default, so
-- every permission is listed here; the row level security policies above still decide
-- WHICH rows each person can touch. Strangers (anon) get no access to any of these tables.
grant usage on schema public to anon, authenticated, service_role;
grant select, delete on public.workspaces, public.workspace_members to authenticated;
grant select, insert, delete on public.workspace_invites, public.videos, public.campaigns,
  public.clips, public.clip_posts to authenticated;
grant execute on function public.is_member(uuid), public.is_admin(uuid), public.folder_workspace(text)
  to authenticated;
-- The render worker uses the service role.
grant select, insert, update, delete on all tables in schema public to service_role;

-- Totals per campaign. security_invoker makes the view follow the tables' rules above.
create or replace view public.campaign_stats with (security_invoker = true) as
select c.id                                                  as campaign_id,
       c.workspace_id,
       count(distinct cl.id)                                 as clips,
       count(distinct cl.id) filter (where cl.status = 'done') as clips_ready,
       count(p.id)                                           as posts,
       coalesce(sum(p.views), 0)                             as views,
       coalesce(sum(p.earnings_usd), 0)                      as earnings_usd
  from public.campaigns c
  left join public.clips cl on cl.campaign_id = c.id
  left join public.clip_posts p on p.clip_id = cl.id
 group by c.id, c.workspace_id;
revoke all on public.campaign_stats from anon;
grant select on public.campaign_stats to authenticated;

-- ===========================================================================
-- Job queue: the worker calls this to take the oldest waiting clip.
-- SKIP LOCKED lets several workers run at once without taking the same job.
-- A job stuck in "processing" for 15 minutes (crashed worker) is picked up again,
-- up to 3 attempts.
-- ===========================================================================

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

-- ===========================================================================
-- Storage buckets (private). Files live under "<workspace id>/<video id>/...".
-- ===========================================================================

insert into storage.buckets (id, name, public)
values ('videos', 'videos', false), ('clips', 'clips', false)
on conflict (id) do nothing;

drop policy if exists "videos bucket: members read"    on storage.objects;
drop policy if exists "videos bucket: members upload"  on storage.objects;
drop policy if exists "videos bucket: uploader or admin deletes" on storage.objects;
drop policy if exists "clips bucket: members read"     on storage.objects;
drop policy if exists "clips bucket: maker or admin deletes" on storage.objects;

create policy "videos bucket: members read" on storage.objects for select to authenticated
  using (bucket_id = 'videos' and is_member(folder_workspace(name)));
create policy "videos bucket: members upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and is_member(folder_workspace(name)));
create policy "videos bucket: uploader or admin deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and is_member(folder_workspace(name))
         and (owner = auth.uid() or is_admin(folder_workspace(name))));

-- Clip files are written only by the worker; members can read them, and the clip's
-- maker or an admin can delete them.
create policy "clips bucket: members read" on storage.objects for select to authenticated
  using (bucket_id = 'clips' and is_member(folder_workspace(name)));
create policy "clips bucket: maker or admin deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'clips' and (is_admin(folder_workspace(name))
         or exists (select 1 from public.clips c where c.storage_path = name and c.user_id = auth.uid())));

-- ===========================================================================
-- Posting to TikTok and Instagram.
--
-- social_accounts : accounts a workspace has linked. Members see them; admins can unlink.
-- social_tokens   : the login tokens for those accounts. Only the server (service role) can
--                   read or write them: row level security is on, there are no policies and
--                   signed-in users have no grants, so the browser can never see a token.
-- oauth_states    : one-time codes that tie a "Connect" click to the login that comes back.
--                   Server only, like the tokens.
-- publications    : "post this clip to that account". Members queue them; the server posts
--                   each one once the clip has rendered, then logs it in clip_posts.
-- ===========================================================================

create table if not exists public.social_accounts (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  platform      text not null check (platform in ('tiktok', 'instagram')),
  external_id   text not null check (char_length(external_id) <= 200),   -- the platform's id for the account
  username      text not null check (char_length(username) <= 100),
  avatar_url    text check (char_length(avatar_url) <= 1000),
  status        text not null default 'connected' check (status in ('connected', 'expired')),
  connected_by  uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (workspace_id, platform, external_id)
);
create index if not exists social_accounts_ws_idx on public.social_accounts (workspace_id);

create table if not exists public.social_tokens (
  account_id          uuid primary key references public.social_accounts (id) on delete cascade,
  access_token        text not null,
  refresh_token       text,
  expires_at          timestamptz,
  refresh_expires_at  timestamptz,
  updated_at          timestamptz not null default now()
);

create table if not exists public.oauth_states (
  state         text primary key,
  user_id       uuid not null references auth.users (id) on delete cascade,
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  platform      text not null check (platform in ('tiktok', 'instagram')),
  created_at    timestamptz not null default now()
);

create table if not exists public.publications (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  clip_id       uuid not null references public.clips (id) on delete cascade,
  account_id    uuid not null references public.social_accounts (id) on delete cascade,
  caption       text not null default '' check (char_length(caption) <= 2200),
  -- public  : posted for everyone
  -- private : posted only visible to the account (TikTok "only me"; Instagram has no private reels)
  -- draft   : TikTok only, sent to the TikTok app's inbox to finish on the phone
  privacy       text not null default 'public' check (privacy in ('public', 'private', 'draft')),
  status        text not null default 'queued'
                check (status in ('queued', 'publishing', 'published', 'failed')),
  result_url    text check (char_length(result_url) <= 1000),
  message       text check (char_length(message) <= 500),
  error         text check (char_length(error) <= 1000),
  post_id       uuid references public.clip_posts (id) on delete set null,
  attempts      integer not null default 0,
  claimed_at    timestamptz,
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (clip_id, account_id)
);
create index if not exists publications_ws_idx on public.publications (workspace_id, created_at desc);
create index if not exists publications_clip_idx on public.publications (clip_id);
create index if not exists publications_queue_idx on public.publications (status, created_at);

drop trigger if exists social_accounts_touch_updated_at on public.social_accounts;
create trigger social_accounts_touch_updated_at before update on public.social_accounts
  for each row execute function public.touch_updated_at();
drop trigger if exists publications_touch_updated_at on public.publications;
create trigger publications_touch_updated_at before update on public.publications
  for each row execute function public.touch_updated_at();

alter table public.social_accounts enable row level security;
alter table public.social_tokens   enable row level security;
alter table public.oauth_states    enable row level security;
alter table public.publications    enable row level security;

drop policy if exists "social: members read"    on public.social_accounts;
drop policy if exists "social: admins unlink"   on public.social_accounts;
create policy "social: members read" on public.social_accounts for select to authenticated
  using (is_member(workspace_id));
create policy "social: admins unlink" on public.social_accounts for delete to authenticated
  using (is_admin(workspace_id));

drop policy if exists "publications: members read"  on public.publications;
drop policy if exists "publications: members queue" on public.publications;
drop policy if exists "publications: creator or admin cancels" on public.publications;
create policy "publications: members read" on public.publications for select to authenticated
  using (is_member(workspace_id));
create policy "publications: members queue" on public.publications for insert to authenticated
  with check (
    is_member(workspace_id) and created_by = auth.uid()
    and status = 'queued' and attempts = 0 and claimed_at is null
    and result_url is null and message is null and error is null and post_id is null
    and exists (select 1 from public.clips c where c.id = clip_id and c.workspace_id = publications.workspace_id)
    and exists (select 1 from public.social_accounts a
                where a.id = account_id and a.workspace_id = publications.workspace_id and a.status = 'connected')
    and (privacy <> 'draft' or exists (select 1 from public.social_accounts a
                                        where a.id = account_id and a.platform = 'tiktok'))
  );
-- A post can be cancelled while it waits, or cleared after it failed. Posts that went out stay.
create policy "publications: creator or admin cancels" on public.publications for delete to authenticated
  using ((created_by = auth.uid() or is_admin(workspace_id)) and status in ('queued', 'failed'));

revoke all on public.social_accounts, public.social_tokens, public.oauth_states, public.publications
  from anon, authenticated;
grant select, delete on public.social_accounts to authenticated;
grant select, insert, delete on public.publications to authenticated;
grant select, insert, update, delete on public.social_accounts, public.social_tokens,
  public.oauth_states, public.publications to service_role;

-- The server calls this to take the next post whose clip has finished rendering.
-- Posts for clips that failed to render fail too. A post stuck in "publishing" for 30 minutes
-- (the server stopped mid-post) is marked failed rather than tried again: the platform may
-- already have it, and posting a clip twice is worse than asking the user to check.
create or replace function public.claim_next_publication()
returns setof public.publications
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.publications p
     set status = 'failed', error = 'The clip failed to render, so it was not posted.'
    from public.clips c
   where c.id = p.clip_id and p.status = 'queued' and c.status = 'error';

  update public.publications
     set status = 'failed', error = 'Posting did not finish. Check the account before posting again.'
   where status = 'publishing' and claimed_at < now() - interval '30 minutes';

  return query
  update public.publications p
     set status = 'publishing', claimed_at = now(), attempts = p.attempts + 1, error = null
   where p.id = (
     select q.id from public.publications q
       join public.clips c on c.id = q.clip_id
      where c.status = 'done' and q.status = 'queued'
      order by q.created_at
      limit 1
      for update of q skip locked)
  returning p.*;
end $$;

revoke execute on function public.claim_next_publication() from public, anon, authenticated;
grant  execute on function public.claim_next_publication() to service_role;

-- Old login attempts are useless after 15 minutes; the server clears them.
create or replace function public.prune_oauth_states()
returns void language sql security definer set search_path = public as $$
  delete from public.oauth_states where created_at < now() - interval '15 minutes';
$$;
revoke execute on function public.prune_oauth_states() from public, anon, authenticated;
grant  execute on function public.prune_oauth_states() to service_role;

do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'publications') then
    alter publication supabase_realtime add table public.publications;
  end if;
end $$;

-- ===========================================================================
-- Importing videos from a YouTube link.
-- A member pastes a link; the worker downloads the video, stores it in the "videos" bucket
-- like an upload, and creates the videos row. Progress and results are set by the worker only.
-- ===========================================================================

create table if not exists public.video_imports (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  url           text not null check (char_length(url) <= 500 and url ~* '^https://([a-z0-9-]+\.)?(youtube\.com|youtu\.be)/'),
  status        text not null default 'queued' check (status in ('queued', 'downloading', 'done', 'failed')),
  progress      real not null default 0 check (progress between 0 and 1),
  title         text check (char_length(title) <= 200),
  error         text check (char_length(error) <= 500),
  video_id      uuid references public.videos (id) on delete set null,
  attempts      integer not null default 0,
  claimed_at    timestamptz,
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists video_imports_ws_idx on public.video_imports (workspace_id, created_at desc);
create index if not exists video_imports_queue_idx on public.video_imports (created_at) where status = 'queued';

drop trigger if exists video_imports_touch on public.video_imports;
create trigger video_imports_touch before update on public.video_imports
  for each row execute function public.touch_updated_at();

alter table public.video_imports enable row level security;

-- Members see their workspace's imports. They can only add a waiting import with no
-- results filled in, at most 20 waiting per workspace, and remove their own (or, for admins,
-- any) once it is no longer downloading.
drop policy if exists "imports: members read"  on public.video_imports;
drop policy if exists "imports: members add"   on public.video_imports;
drop policy if exists "imports: creator or admin removes" on public.video_imports;
create policy "imports: members read" on public.video_imports for select to authenticated
  using (is_member(workspace_id));
create policy "imports: members add" on public.video_imports for insert to authenticated
  with check (
    is_member(workspace_id) and created_by = auth.uid()
    and status = 'queued' and progress = 0 and attempts = 0
    and title is null and error is null and video_id is null and claimed_at is null
    and (select count(*) from public.video_imports w
          where w.workspace_id = video_imports.workspace_id and w.status in ('queued', 'downloading')) < 20);
create policy "imports: creator or admin removes" on public.video_imports for delete to authenticated
  using ((created_by = auth.uid() or is_admin(workspace_id)) and status <> 'downloading');

revoke all on public.video_imports from anon, authenticated;
grant select, insert, delete on public.video_imports to authenticated;
grant all on public.video_imports to service_role;

-- The worker calls this to take the oldest waiting import. One stuck in "downloading" for an
-- hour (crashed worker) is tried again, at most 3 times in all.
create or replace function public.claim_next_import()
returns setof public.video_imports
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.video_imports
     set status = case when attempts >= 3 then 'failed' else 'queued' end,
         error  = case when attempts >= 3 then 'The download kept stopping. Try again later.' else error end
   where status = 'downloading' and claimed_at < now() - interval '60 minutes';

  return query
  update public.video_imports i
     set status = 'downloading', claimed_at = now(), attempts = i.attempts + 1, progress = 0, error = null
   where i.id = (
     select q.id from public.video_imports q
      where q.status = 'queued'
      order by q.created_at
      limit 1
      for update skip locked)
  returning i.*;
end $$;

revoke execute on function public.claim_next_import() from public, anon, authenticated;
grant  execute on function public.claim_next_import() to service_role;

do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'video_imports') then
    alter publication supabase_realtime add table public.video_imports;
  end if;
end $$;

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
-- Read the list with the service role key (or in the dashboard).
grant select, update, delete on public.waitlist to service_role;
