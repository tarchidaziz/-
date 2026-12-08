-- مفتون: جدول مستقل متوافق مع ملفات الموقع الحالية.
-- لا يحذف أو يغيّر جدول public.actors القديم.

create table if not exists public.maftoun_actors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  status text,
  episodes integer not null default 0 check (episodes >= 0),
  birth_date text,
  city text,
  bio text,
  photo_url text,
  created_at timestamptz not null default now()
);

alter table public.maftoun_actors enable row level security;

drop policy if exists "Public can read Maftoun actors" on public.maftoun_actors;
drop policy if exists "Maftoun admin can insert actors" on public.maftoun_actors;
drop policy if exists "Maftoun admin can update actors" on public.maftoun_actors;
drop policy if exists "Maftoun admin can delete actors" on public.maftoun_actors;

create policy "Public can read Maftoun actors"
  on public.maftoun_actors for select to anon, authenticated using (true);

create policy "Maftoun admin can insert actors"
  on public.maftoun_actors for insert to authenticated
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'moufhwa@gmail.com');

create policy "Maftoun admin can update actors"
  on public.maftoun_actors for update to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'moufhwa@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'moufhwa@gmail.com');

create policy "Maftoun admin can delete actors"
  on public.maftoun_actors for delete to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'moufhwa@gmail.com');

insert into storage.buckets (id, name, public)
values ('actor-photos', 'actor-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view actor photos" on storage.objects;
drop policy if exists "Only site admin can upload actor photos" on storage.objects;
drop policy if exists "Only site admin can update actor photos" on storage.objects;
drop policy if exists "Only site admin can delete actor photos" on storage.objects;

create policy "Public can view actor photos" on storage.objects
  for select to anon, authenticated using (bucket_id = 'actor-photos');

create policy "Only site admin can upload actor photos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'actor-photos'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'moufhwa@gmail.com'
  );

create policy "Only site admin can update actor photos" on storage.objects
  for update to authenticated using (
    bucket_id = 'actor-photos'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'moufhwa@gmail.com'
  ) with check (
    bucket_id = 'actor-photos'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'moufhwa@gmail.com'
  );

create policy "Only site admin can delete actor photos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'actor-photos'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'moufhwa@gmail.com'
  );
