create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  city text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.plants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  vegetable_id text not null,
  planting_date date not null,
  harvest_date date not null,
  location text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plant_id uuid references public.plants (id) on delete cascade,
  plant_name text not null default 'Garden',
  title text not null,
  task_type text not null default 'care',
  due_date date not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.harvests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plant_name text not null,
  harvest_date date not null,
  quantity_kg numeric(10, 2) not null check (quantity_kg > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.plant_health_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  vegetable_id text not null,
  symptoms text not null check (char_length(symptoms) <= 1000),
  image_data text not null default '',
  care_notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null default 'Gardener',
  content text not null check (char_length(content) between 1 and 1000),
  image_url text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.post_likes (
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null default 'Gardener',
  content text not null check (char_length(content) between 1 and 300),
  created_at timestamptz not null default now()
);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.community_posts (id) on delete set null,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null default 'user_report',
  created_at timestamptz not null default now()
);

create table if not exists public.marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  seller_name text not null default 'Gardener',
  seller_email text not null default '',
  name text not null check (char_length(name) between 1 and 80),
  description text not null check (char_length(description) between 1 and 500),
  quantity text not null,
  price numeric(10, 2) not null default 0 check (price >= 0),
  image_url text not null default '',
  available boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists plants_user_id_idx on public.plants (user_id);
create index if not exists tasks_user_date_idx on public.tasks (user_id, due_date);
create index if not exists harvests_user_date_idx on public.harvests (user_id, harvest_date);
create index if not exists health_checks_user_date_idx on public.plant_health_checks (user_id, created_at desc);
create index if not exists community_posts_created_idx on public.community_posts (created_at desc);
create index if not exists marketplace_listings_created_idx on public.marketplace_listings (created_at desc);

alter table public.profiles enable row level security;
alter table public.plants enable row level security;
alter table public.tasks enable row level security;
alter table public.harvests enable row level security;
alter table public.plant_health_checks enable row level security;
alter table public.community_posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.content_reports enable row level security;
alter table public.marketplace_listings enable row level security;

create policy "Profiles are private to their owner" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "Garden plants are private to their owner" on public.plants
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Garden tasks are private to their owner" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Garden harvests are private to their owner" on public.harvests
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Health checks are private to their owner" on public.plant_health_checks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Community posts are publicly readable" on public.community_posts
  for select using (true);
create policy "Signed-in gardeners can create posts" on public.community_posts
  for insert with check (auth.uid() = user_id);
create policy "Authors can update their posts" on public.community_posts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Authors can delete their posts" on public.community_posts
  for delete using (auth.uid() = user_id);

create policy "Post likes are publicly readable" on public.post_likes
  for select using (true);
create policy "Gardeners can like as themselves" on public.post_likes
  for insert with check (auth.uid() = user_id);
create policy "Gardeners can remove their own likes" on public.post_likes
  for delete using (auth.uid() = user_id);

create policy "Post comments are publicly readable" on public.post_comments
  for select using (true);
create policy "Signed-in gardeners can comment as themselves" on public.post_comments
  for insert with check (auth.uid() = user_id);
create policy "Authors can delete their comments" on public.post_comments
  for delete using (auth.uid() = user_id);

create policy "Reporters can create reports" on public.content_reports
  for insert with check (auth.uid() = reporter_id);
create policy "Reporters can see their own reports" on public.content_reports
  for select using (auth.uid() = reporter_id);

create policy "Available listings are publicly readable" on public.marketplace_listings
  for select using (available = true);
create policy "Signed-in gardeners can publish listings" on public.marketplace_listings
  for insert with check (auth.uid() = user_id);
create policy "Sellers can update their own listings" on public.marketplace_listings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Sellers can delete their own listings" on public.marketplace_listings
  for delete using (auth.uid() = user_id);
