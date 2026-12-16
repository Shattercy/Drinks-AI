create table if not exists public.wines (
  id uuid primary key default gen_random_uuid(), name text not null, country text not null, region text, type text not null, grape text,
  price_min integer not null check (price_min >= 0), price_max integer not null check (price_max >= price_min), taste_json jsonb not null default '{}'::jsonb,
  food_pairing jsonb not null default '[]'::jsonb, scene_tags jsonb not null default '[]'::jsonb, description text, image_url text, created_at timestamptz not null default now()
);
create table if not exists public.users (id uuid primary key references auth.users(id) on delete cascade, email text not null unique, nickname text, avatar text, created_at timestamptz not null default now());
create table if not exists public.user_preferences (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users(id) on delete cascade, fruit_score smallint check (fruit_score between 0 and 100), body_score smallint check (body_score between 0 and 100), sweet_score smallint check (sweet_score between 0 and 100), tannin_score smallint check (tannin_score between 0 and 100), favorite_country text, favorite_grape text, updated_at timestamptz not null default now());
create table if not exists public.recommendation_history (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id) on delete set null, input_json jsonb not null, result_json jsonb not null, created_at timestamptz not null default now());
create table if not exists public.wine_feedback (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id) on delete set null, wine_id uuid not null references public.wines(id) on delete cascade, like_status boolean not null, comment text, created_at timestamptz not null default now());
alter table public.wines enable row level security;
alter table public.users enable row level security;
alter table public.user_preferences enable row level security;
alter table public.recommendation_history enable row level security;
alter table public.wine_feedback enable row level security;
