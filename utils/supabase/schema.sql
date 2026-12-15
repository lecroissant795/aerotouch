
-- Create the reviews table
create table public.reviews (
  id uuid default gen_random_uuid() primary key,
  product_id text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  author_name text not null,
  content text,
  image_url text, -- Optional URL for user uploaded photo
  is_verified boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS)
alter table public.reviews enable row level security;

-- Create policies

-- 1. Allow anyone to read reviews
create policy "Reviews are viewable by everyone" 
  on public.reviews for select 
  using ( true );

-- 2. Allow anyone to insert reviews (you might want to add auth later, but for now open is fine with potential spam moderation)
create policy "Anyone can insert a review" 
  on public.reviews for insert 
  with check ( true );

-- Optional: Create an index on product_id for faster lookups
create index reviews_product_id_idx on public.reviews (product_id);

-- Create the leads table (for Discount Popup)
create table public.leads (
  id uuid default gen_random_uuid() primary key,
  first_name text not null,
  email text not null unique,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS) for leads
alter table public.leads enable row level security;

-- Policy: Allow anyone (anon) to insert leads
create policy "Anyone can insert a lead" 
  on public.leads for insert 
  with check ( true );

-- Popup discount claims (one code per email). Access only via service role from /api/send-popup-email.
create table public.popup_discount_claims (
  id uuid default gen_random_uuid() primary key,
  email_normalized text not null,
  first_name text not null,
  discount_code text not null,
  status text not null default 'sent',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  -- Welcome-series tracking (added 2026-05-12). See migrations/20260512_welcome_series.sql.
  reminder_sent_at timestamptz,
  story_sent_at timestamptz,
  expiry_warning_sent_at timestamptz,
  -- Welcome-series v2 (2026-05-16). See migrations/20260516_welcome_series_v2.sql.
  testimonials_sent_at timestamptz,
  educational_sent_at timestamptz,
  mint_editorial_sent_at timestamptz,
  forgot_code_sent_at timestamptz,
  redeemed_at timestamptz,
  unsubscribed_at timestamptz,
  unsubscribe_token text
);

create unique index popup_discount_claims_email_normalized_key
  on public.popup_discount_claims (email_normalized);

create unique index popup_discount_claims_unsub_token_key
  on public.popup_discount_claims (unsubscribe_token)
  where unsubscribe_token is not null;

create index popup_discount_claims_pending_idx
  on public.popup_discount_claims (created_at)
  where unsubscribed_at is null and redeemed_at is null;

alter table public.popup_discount_claims enable row level security;
-- No policies for anon/authenticated: only the Supabase service role (server) may access this table.
