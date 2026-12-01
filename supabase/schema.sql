-- TabletGrounds: схема Supabase.
-- Выполните целиком в Supabase → SQL Editor → New query → Run.

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null,
  coins      integer not null default 0,
  avatar     jsonb   not null default '{}'::jsonb,
  owned      jsonb   not null default '[]'::jsonb,
  settings   jsonb   not null default '{}'::jsonb,
  wins       integer not null default 0,
  losses     integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Ник уникален без учёта регистра
create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;

-- Игрок видит и меняет только свой профиль
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
