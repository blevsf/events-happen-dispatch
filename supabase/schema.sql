-- Events Happen Dispatch — database schema
-- Run this once in your Supabase project's SQL Editor (see SETUP.md).
-- Safe to re-run: uses "if not exists" / drop-and-recreate where sensible.

create extension if not exists pgcrypto;

-- ---------- Companies (your catering clients) ----------
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text,
  phone text,
  created_at timestamptz not null default now()
);

-- ---------- Drivers ----------
create table if not exists drivers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  pin_hash text not null,               -- bcrypt hash of the driver's PIN, never stored in plain text
  status text not null default 'available'
    check (status in ('available','on_delivery','off_duty')),
  color text default '#2a78d6',
  created_at timestamptz not null default now()
);

-- ---------- Orders ----------
-- Order numbers start at 1001 and count up, just like the prototype.
create sequence if not exists orders_id_seq start with 1001;

create table if not exists orders (
  id bigint primary key default nextval('orders_id_seq'),
  company_id uuid not null references companies(id) on delete restrict,
  driver_id uuid references drivers(id) on delete set null,
  description text,
  amount numeric(10,2) not null default 0,
  pickup_address text not null,
  delivery_address text not null,
  requested_time text,
  status text not null default 'pending'
    check (status in ('pending','assigned','en_route','delivered')),
  progress int not null default 0,       -- 0-100, simulated GPS progress for now
  created_at timestamptz not null default now(),
  picked_up_at timestamptz,
  delivered_at timestamptz
);

alter sequence orders_id_seq owned by orders.id;

create index if not exists orders_status_idx on orders (status);
create index if not exists orders_driver_idx on orders (driver_id);
create index if not exists orders_company_idx on orders (company_id);

-- ---------- Row Level Security ----------
-- The app only ever talks to Supabase from the server (Next.js API routes)
-- using the SERVICE ROLE key, which bypasses RLS entirely. We enable RLS
-- with zero policies below so that, even if a browser somehow got hold of
-- the public/anon key, it could not read or write anything directly.
alter table companies enable row level security;
alter table drivers    enable row level security;
alter table orders     enable row level security;

-- ---------- Sample starting data (optional) ----------
-- Feel free to delete these rows once you've added your real companies.
-- (Guarded so re-running this file doesn't create duplicates.)
insert into companies (name, contact, phone)
select v.name, v.contact, v.phone
from (values
  ('Riverside Weddings & Events', 'Elena Torres', '(555) 201-4488'),
  ('Metro Office Catering', 'Jon Baptiste', '(555) 340-9021')
) as v(name, contact, phone)
where not exists (select 1 from companies c where c.name = v.name);
