-- Run this in your Supabase SQL Editor

-- 1. Profiles table (extends auth.users with role)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('creator', 'reviewer')),
  created_at timestamptz not null default now()
);

-- Automatically create a profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  user_role text;
begin
  user_role := coalesce(new.raw_user_meta_data->>'role', 'creator');
  if user_role not in ('creator', 'reviewer') then
    user_role := 'creator';
  end if;

  insert into public.profiles (id, email, role)
  values (new.id, new.email, user_role);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Requests table
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  status text not null default 'Draft'
    check (status in ('Draft', 'Submitted', 'Approved', 'Rejected', 'Cancelled')),
  created_by uuid not null references public.profiles(id) on delete cascade,
  extracted_data jsonb,
  ai_review jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists requests_updated_at on public.requests;
create trigger requests_updated_at
  before update on public.requests
  for each row execute procedure public.set_updated_at();

-- 3. Grants & Row Level Security (RLS)
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.requests to authenticated;

alter table public.profiles enable row level security;
alter table public.requests enable row level security;

-- Profiles: authenticated users can read profiles (avoids self-referential RLS recursion)
create policy "Authenticated users can view profiles"
  on public.profiles for select
  using (auth.role() = 'authenticated');

-- Requests: Creators see their own; Reviewers see all non-draft requests
create policy "Creators can view own requests"
  on public.requests for select
  using (created_by = auth.uid());

create policy "Reviewers can view non-draft requests"
  on public.requests for select
  using (
    status <> 'Draft'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'reviewer'
    )
  );

create policy "Creators can insert own requests"
  on public.requests for insert
  with check (
    created_by = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'creator'
    )
  );

create policy "Creators can update own non-approved requests"
  on public.requests for update
  using (
    created_by = auth.uid()
    and status <> 'Approved'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'creator'
    )
  )
  with check (
    created_by = auth.uid()
    and status in ('Draft', 'Submitted', 'Cancelled')
  );

create policy "Reviewers can update submitted requests"
  on public.requests for update
  using (
    status = 'Submitted'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'reviewer'
    )
  )
  with check (status in ('Approved', 'Rejected'));
