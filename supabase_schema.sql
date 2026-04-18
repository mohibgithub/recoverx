-- ============================================================
-- RecoverX — Complete Supabase Schema (v2)
-- Run this FULL script in: Supabase Dashboard → SQL Editor → New Query
-- Safe to run on fresh project OR existing project (uses IF NOT EXISTS)
-- ============================================================

-- ── 1. MEMBERS ────────────────────────────────────────────────────────────────
create table if not exists public.members (
  id            uuid    default gen_random_uuid() primary key,
  gym_id        uuid    references auth.users(id) on delete cascade not null,
  name          text    not null,
  email         text,
  phone         text    not null,
  plan          text    default 'Monthly',
  due_date      date,
  due_amount    numeric default 0,
  status        text    default 'active'
                  check (status in ('active','overdue','paid','new','critical','frozen')),
  last_paid_at  timestamptz,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

alter table public.members enable row level security;

drop policy if exists "Gym owner sees own members" on public.members;
create policy "Gym owner sees own members"
  on public.members for all
  using (gym_id = auth.uid());

-- ── 2. PAYMENT LOGS (source of truth for recovered revenue) ───────────────────
create table if not exists public.payment_logs (
  id            uuid    default gen_random_uuid() primary key,
  member_id     uuid    references public.members(id) on delete cascade,
  gym_id        uuid    references auth.users(id) on delete cascade not null,
  amount        numeric not null default 0,
  sequence_day  integer default 0,
  notes         text,
  paid_at       timestamptz default now(),
  created_at    timestamptz default now()
);

alter table public.payment_logs enable row level security;

drop policy if exists "Gym owner sees own payment logs" on public.payment_logs;
create policy "Gym owner sees own payment logs"
  on public.payment_logs for all
  using (gym_id = auth.uid());

-- ── 3. ACTIVITY LOGS ─────────────────────────────────────────────────────────
create table if not exists public.activity_logs (
  id            uuid    default gen_random_uuid() primary key,
  gym_id        uuid    references auth.users(id) on delete cascade not null,
  member_id     uuid    references public.members(id) on delete set null,
  message       text    not null,
  type          text    default 'info'
                  check (type in ('payment','message','member','failed','info')),
  amount        numeric default 0,
  note          text,
  created_at    timestamptz default now()
);

alter table public.activity_logs enable row level security;

drop policy if exists "Gym owner sees own activity" on public.activity_logs;
create policy "Gym owner sees own activity"
  on public.activity_logs for all
  using (gym_id = auth.uid());

-- ── 4. GYM PROFILES (new — stores gym name from signup) ──────────────────────
create table if not exists public.gym_profiles (
  id            uuid    primary key references auth.users(id) on delete cascade,
  gym_name      text    not null default 'My Gym',
  email         text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

alter table public.gym_profiles enable row level security;

drop policy if exists "Owner manages own profile" on public.gym_profiles;
create policy "Owner manages own profile"
  on public.gym_profiles for all
  using (id = auth.uid());

-- ── 5. AUTO updated_at TRIGGER ───────────────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists members_updated_at on public.members;
create trigger members_updated_at
  before update on public.members
  for each row execute function public.handle_updated_at();

drop trigger if exists gym_profiles_updated_at on public.gym_profiles;
create trigger gym_profiles_updated_at
  before update on public.gym_profiles
  for each row execute function public.handle_updated_at();

-- ── 6. MIGRATION: add missing columns to existing tables (safe) ──────────────
-- Only needed if you already ran the old schema — safe to run either way
alter table public.activity_logs add column if not exists note text;
alter table public.activity_logs add column if not exists amount numeric default 0;
alter table public.activity_logs add column if not exists member_id uuid references public.members(id) on delete set null;

-- ── 7. OPTIONAL SAMPLE DATA ───────────────────────────────────────────────────
-- Remove the comment block below after creating your account, replace YOUR-USER-ID
-- with your actual Supabase user UUID (find it in Auth → Users)

/*
insert into public.gym_profiles (id, gym_name, email) values
  ('YOUR-USER-ID', 'FitZone Jaipur', 'owner@fitzone.com')
  on conflict (id) do nothing;

insert into public.members (gym_id, name, phone, email, plan, due_date, due_amount, status) values
  ('YOUR-USER-ID', 'Rahul Sharma',  '+91 98765 43210', 'rahul@ex.com',  'Elite Performance', current_date - 12, 12500, 'overdue'),
  ('YOUR-USER-ID', 'Priya Mehta',   '+91 98234 56789', 'priya@ex.com',  'Daily Recovery',    current_date + 5,  4500,  'active'),
  ('YOUR-USER-ID', 'Amit Verma',    '+91 91234 87654', 'amit@ex.com',   'Pro-Athlete Suite', current_date - 15, 18000, 'critical'),
  ('YOUR-USER-ID', 'Sunita Rao',    '+91 70012 34567', 'sunita@ex.com', 'Basic Recovery',    current_date - 3,  2500,  'overdue'),
  ('YOUR-USER-ID', 'Deepak Kumar',  '+91 99887 76655', 'deepak@ex.com', 'Monthly',           current_date - 1,  1500,  'overdue');
*/
