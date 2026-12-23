create table members (user_id uuid primary key references auth.users on delete cascade);
alter table members enable row level security;

create function is_member() returns boolean language sql security definer stable set search_path = public
as $$ select exists (select 1 from members where user_id = auth.uid()) $$;

create table memories (
  id uuid primary key default gen_random_uuid(),
  constellation_id text not null, title text not null, happened_on date not null,
  message text not null, joke text, quote text, x real not null, y real not null,
  created_by uuid default auth.uid(), created_at timestamptz default now()
);
create table memory_photos (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references memories on delete cascade,
  path text not null unique, position int not null
);
alter table memories enable row level security;
alter table memory_photos enable row level security;
grant select, insert, update, delete on memories, memory_photos to authenticated;
create policy us on memories for all to authenticated using (is_member()) with check (is_member());
create policy us on memory_photos for all to authenticated using (is_member()) with check (is_member());

insert into storage.buckets (id, name, public) values ('memories', 'memories', false);
create policy us_photos on storage.objects for all to authenticated
  using (bucket_id = 'memories' and is_member()) with check (bucket_id = 'memories' and is_member());

-- AFTER creating your two users (Authentication > Users), run:
-- insert into members select id from auth.users where email in ('you@example.com', 'her@example.com');
