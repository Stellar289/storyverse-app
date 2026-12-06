-- Sxiri backend schema for Supabase (free tier). Paste this whole file into the Supabase SQL Editor and press Run.
-- Row Level Security is on for every table: people can only change their own data.

create extension if not exists pgcrypto;

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  bio text not null default '' check (char_length(bio) <= 300),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public" on public.profiles for select using (true);
drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare want text := coalesce(nullif(trim(new.raw_user_meta_data->>'username'), ''), 'writer' || substr(new.id::text, 1, 6));
begin
  begin
    insert into public.profiles (id, username) values (new.id, want);
  exception when unique_violation or check_violation then
    insert into public.profiles (id, username) values (new.id, 'writer' || substr(new.id::text, 1, 8));
  end;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- private per-user data: backups of projects and settings ----------
create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null check (char_length(key) <= 80),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.user_data enable row level security;
drop policy if exists "own data" on public.user_data;
create policy "own data" on public.user_data for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- published stories ----------
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  local_id text not null,
  title text not null check (char_length(title) between 1 and 120),
  blurb text not null default '' check (char_length(blurb) <= 2000),
  genre text not null default 'Other',
  tags text[] not null default '{}',
  language text not null default 'English',
  rating text not null default 'Everyone',
  copyright text not null default 'All rights reserved',
  status text not null default 'Ongoing',
  cover text,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (author_id, local_id)
);
alter table public.stories enable row level security;
drop policy if exists "read public or own stories" on public.stories;
create policy "read public or own stories" on public.stories for select using (visibility = 'public' or author_id = auth.uid());
drop policy if exists "authors add stories" on public.stories;
create policy "authors add stories" on public.stories for insert with check (author_id = auth.uid());
drop policy if exists "authors edit stories" on public.stories;
create policy "authors edit stories" on public.stories for update using (author_id = auth.uid());
drop policy if exists "authors delete stories" on public.stories;
create policy "authors delete stories" on public.stories for delete using (author_id = auth.uid());

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  idx int not null,
  title text not null check (char_length(title) <= 160),
  body text not null default '',
  publish_at timestamptz not null default now(),
  unique (story_id, idx)
);
alter table public.chapters enable row level security;
drop policy if exists "read released chapters" on public.chapters;
create policy "read released chapters" on public.chapters for select using (
  exists (select 1 from public.stories s where s.id = story_id and (s.author_id = auth.uid() or (s.visibility = 'public' and publish_at <= now())))
);
drop policy if exists "authors add chapters" on public.chapters;
create policy "authors add chapters" on public.chapters for insert with check (exists (select 1 from public.stories s where s.id = story_id and s.author_id = auth.uid()));
drop policy if exists "authors edit chapters" on public.chapters;
create policy "authors edit chapters" on public.chapters for update using (exists (select 1 from public.stories s where s.id = story_id and s.author_id = auth.uid()));
drop policy if exists "authors delete chapters" on public.chapters;
create policy "authors delete chapters" on public.chapters for delete using (exists (select 1 from public.stories s where s.id = story_id and s.author_id = auth.uid()));

create table if not exists public.story_likes (
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (story_id, user_id)
);
alter table public.story_likes enable row level security;
drop policy if exists "likes are public" on public.story_likes;
create policy "likes are public" on public.story_likes for select using (true);
drop policy if exists "like as yourself" on public.story_likes;
create policy "like as yourself" on public.story_likes for insert with check (user_id = auth.uid());
drop policy if exists "unlike yourself" on public.story_likes;
create policy "unlike yourself" on public.story_likes for delete using (user_id = auth.uid());

create table if not exists public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table public.story_comments enable row level security;
drop policy if exists "comments are public" on public.story_comments;
create policy "comments are public" on public.story_comments for select using (true);
drop policy if exists "comment as yourself" on public.story_comments;
create policy "comment as yourself" on public.story_comments for insert with check (user_id = auth.uid());
drop policy if exists "delete own comment" on public.story_comments;
create policy "delete own comment" on public.story_comments for delete using (user_id = auth.uid());

-- ---------- communities ----------
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text unique not null check (char_length(name) between 3 and 40),
  about text not null default '' check (char_length(about) <= 500),
  topic text not null default 'General',
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.communities enable row level security;
drop policy if exists "communities are public" on public.communities;
create policy "communities are public" on public.communities for select using (true);
drop policy if exists "create a community" on public.communities;
create policy "create a community" on public.communities for insert with check (created_by = auth.uid());
drop policy if exists "owner edits community" on public.communities;
create policy "owner edits community" on public.communities for update using (created_by = auth.uid());
drop policy if exists "owner deletes community" on public.communities;
create policy "owner deletes community" on public.communities for delete using (created_by = auth.uid());

create table if not exists public.community_members (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);
alter table public.community_members enable row level security;
drop policy if exists "members are public" on public.community_members;
create policy "members are public" on public.community_members for select using (true);
drop policy if exists "join as yourself" on public.community_members;
create policy "join as yourself" on public.community_members for insert with check (user_id = auth.uid());
drop policy if exists "leave as yourself" on public.community_members;
create policy "leave as yourself" on public.community_members for delete using (user_id = auth.uid());

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.posts enable row level security;
drop policy if exists "posts are public" on public.posts;
create policy "posts are public" on public.posts for select using (true);
drop policy if exists "members post" on public.posts;
create policy "members post" on public.posts for insert with check (
  author_id = auth.uid() and exists (select 1 from public.community_members m where m.community_id = posts.community_id and m.user_id = auth.uid())
);
drop policy if exists "delete own post" on public.posts;
create policy "delete own post" on public.posts for delete using (author_id = auth.uid());

-- ---------- reports (safety) ----------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('story', 'comment', 'post', 'user')),
  target_id text not null,
  reason text not null check (char_length(reason) between 3 and 500),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
drop policy if exists "file a report" on public.reports;
create policy "file a report" on public.reports for insert with check (reporter_id = auth.uid());
