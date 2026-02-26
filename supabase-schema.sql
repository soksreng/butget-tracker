-- ============================================================
-- Budget Tracker — Supabase Schema
-- Run this in your Supabase SQL Editor (supabase.com/dashboard)
-- ============================================================

-- Enable RLS (Row Level Security) is on by default for new tables

-- ── Transactions ────────────────────────────────────────────
create table if not exists public.transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  type        text not null check (type in ('income', 'expense')),
  amount      numeric(12, 2) not null check (amount > 0),
  category    text not null,
  description text not null default '',
  date        date not null,
  created_at  timestamptz not null default now()
);

alter table public.transactions enable row level security;

create policy "Users can manage their own transactions"
  on public.transactions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index on public.transactions (user_id, date desc);

-- ── Budgets ─────────────────────────────────────────────────
create table if not exists public.budgets (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  category     text not null,
  limit_amount numeric(12, 2) not null check (limit_amount > 0),
  month        text not null,   -- format: YYYY-MM
  created_at   timestamptz not null default now(),
  unique (user_id, category, month)
);

alter table public.budgets enable row level security;

create policy "Users can manage their own budgets"
  on public.budgets
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index on public.budgets (user_id, month);
