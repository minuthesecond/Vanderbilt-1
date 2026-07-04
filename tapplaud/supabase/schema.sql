-- Tapplaud schema. Paste into the Supabase SQL editor and run once.

create table if not exists public.users (
  id         uuid primary key default gen_random_uuid(),
  email      text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.cards (
  id            uuid primary key default gen_random_uuid(),
  code          text unique not null,
  user_id       uuid references public.users(id),
  place_id      text,
  business_name text,
  review_url    text,
  status        text not null default 'unclaimed'
                check (status in ('unclaimed', 'active', 'disabled')),
  claimed_at    timestamptz,
  created_at    timestamptz not null default now()
);

create table if not exists public.taps (
  id         bigint generated always as identity primary key,
  card_id    uuid not null references public.cards(id) on delete cascade,
  source     text not null default 'nfc' check (source in ('nfc', 'qr')),
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists taps_card_id_idx on public.taps (card_id);
create index if not exists cards_user_id_idx on public.cards (user_id);

-- Row-level security. The app's server routes use the service-role key, which
-- bypasses RLS. These policies only govern the dashboard, where the browser
-- talks to Supabase directly with the anon key + a magic-link session. Card
-- ownership is matched on the email inside the caller's JWT.

alter table public.users enable row level security;
alter table public.cards enable row level security;
alter table public.taps  enable row level security;

create policy "own user row"
  on public.users for select
  to authenticated
  using (email = auth.jwt() ->> 'email');

create policy "own cards"
  on public.cards for select
  to authenticated
  using (
    user_id in (
      select id from public.users where email = auth.jwt() ->> 'email'
    )
  );

create policy "taps on own cards"
  on public.taps for select
  to authenticated
  using (
    card_id in (
      select c.id from public.cards c
      join public.users u on u.id = c.user_id
      where u.email = auth.jwt() ->> 'email'
    )
  );
