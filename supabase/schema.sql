-- HBPlus Fit Domain-Restricted Authentication Schema (Supabase / PostgreSQL)
-- Run this SQL in your Supabase SQL Editor to enforce @hbplus.fit domain access,
-- store authenticated user profiles, and enable Role-Based Access Control (RBAC).

-- 1. Profiles table linked to Supabase Auth users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  avatar_url text,
  domain text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  last_login_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_allowed_domain_check
    check (lower(split_part(email, '@', 2)) = 'hbplus.fit')
);

-- 2. Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 3. Server-side domain enforcement on auth.users creation
create or replace function public.enforce_allowed_domain_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  email_domain text;
  assigned_role text;
begin
  email_domain := lower(split_part(coalesce(new.email, ''), '@', 2));

  if email_domain <> 'hbplus.fit' then
    raise exception 'Access restricted. Please login using your official domain email.';
  end if;

  assigned_role := case
    when lower(split_part(new.email, '@', 1)) = 'admin' then 'admin'
    else 'user'
  end;

  insert into public.profiles (id, email, full_name, avatar_url, domain, role, last_login_at)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url',
    email_domain,
    assigned_role,
    now()
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        last_login_at = now();

  return new;
end;
$$;

drop trigger if exists trg_enforce_domain_after_auth_user on auth.users;
create trigger trg_enforce_domain_after_auth_user
  after insert on auth.users
  for each row execute function public.enforce_allowed_domain_on_signup();

-- 4. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;

-- Helper function to check if current user is an admin without infinite recursion
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Users can read their own profile; admins can read all domain profiles
drop policy if exists "Users read own profile or admins read all" on public.profiles;
create policy "Users read own profile or admins read all"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

-- Users can insert their own @hbplus.fit profile
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (
    auth.uid() = id
    and lower(split_part(email, '@', 2)) = 'hbplus.fit'
    and role = 'user'
  );

-- Users can update their own non-role fields; admins can update any profile including role
drop policy if exists "Users update own profile and admins manage roles" on public.profiles;
create policy "Users update own profile and admins manage roles"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      auth.uid() = id
      and role = (select p.role from public.profiles p where p.id = auth.uid())
    )
  );
