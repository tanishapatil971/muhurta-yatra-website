-- Muhurta Yatra - Supabase Postgres Schema
-- Run this in Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto;

-- 1. Packages table
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  destination text not null,
  price numeric not null default 0,
  max_people integer not null default 1,
  image text not null default '',
  images text[] not null default '{}',
  duration text not null default '',
  description text not null default '',
  itinerary text[] not null default '{}',
  transport text not null default '',
  trip_type text not null default 'custom' check (trip_type in ('fixed', 'custom')),
  departure_dates text[] not null default '{}',
  pickup_point text not null default '',
  inclusions text[] not null default '{}',
  exclusions text[] not null default '{}',
  faqs jsonb not null default '[]'::jsonb,
  status text not null default 'Active',
  emoji text not null default '✈️',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Places table
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  id_key text not null unique,
  category_key text not null check (category_key in ('forts', 'hills', 'beaches', 'pilgrim')),
  name text not null,
  img text not null default '',
  images text[] not null default '{}',
  "desc" text not null default '',
  highlights text[] not null default '{}',
  best_time text not null default '',
  distance text not null default '',
  itinerary text[] not null default '{}',
  food text not null default 'Meals included as per local availability. Vegetarian options preferred.',
  max_capacity integer not null default 15,
  price_per_person numeric not null default 0,
  departure_info text not null default 'Standard pickup points available.',
  travel_details text not null default 'Travel by AC bus/traveler. Rest stops will be provided.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Enquiries table
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text not null default '',
  message text not null default '',
  status text not null default 'pending' check (status in ('pending', 'contacted', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Enquiry rate-limit tracking table (serverless-safe for Vercel)
create table if not exists public.enquiry_rate_limits (
  id uuid primary key default gen_random_uuid(),
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_enquiry_rate_limits_ip_created
  on public.enquiry_rate_limits (ip_hash, created_at desc);

-- Enable Row Level Security (RLS) with NO public policies.
-- Only the backend using SUPABASE_SERVICE_ROLE_KEY can access these tables.
alter table public.packages enable row level security;
alter table public.places enable row level security;
alter table public.enquiries enable row level security;
alter table public.enquiry_rate_limits enable row level security;
