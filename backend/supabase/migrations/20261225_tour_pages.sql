-- Migration: Add tour page fields & multi-photo support while keeping existing data
-- Run this in Supabase Dashboard -> SQL Editor

-- 1. Packages: add slug, images, trip_type, departure_dates, pickup_point, inclusions, exclusions, faqs
alter table public.packages
  add column if not exists slug text,
  add column if not exists images text[] not null default '{}',
  add column if not exists trip_type text not null default 'custom',
  add column if not exists departure_dates text[] not null default '{}',
  add column if not exists pickup_point text not null default '',
  add column if not exists inclusions text[] not null default '{}',
  add column if not exists exclusions text[] not null default '{}',
  add column if not exists faqs jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'packages_trip_type_check'
  ) then
    alter table public.packages
      add constraint packages_trip_type_check check (trip_type in ('fixed', 'custom'));
  end if;
end $$;

-- Backfill images from existing image column where images is still empty
update public.packages
set images = array[image]
where coalesce(image, '') <> ''
  and coalesce(array_length(images, 1), 0) = 0;

-- Backfill unique slugs for existing packages without overwriting any existing slug
update public.packages
set slug = trim(both '-' from regexp_replace(lower(destination), '[^a-z0-9]+', '-', 'g'))
           || '-' || left(id::text, 6)
where coalesce(slug, '') = '';

create unique index if not exists idx_packages_slug_unique
  on public.packages (slug)
  where slug is not null and slug <> '';

-- 2. Places: add images array and backfill from existing img column
alter table public.places
  add column if not exists images text[] not null default '{}';

update public.places
set images = array[img]
where coalesce(img, '') <> ''
  and coalesce(array_length(images, 1), 0) = 0;
