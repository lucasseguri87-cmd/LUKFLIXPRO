create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 plan text not null default 'free' check (plan in ('free','premium')),
 premium_until timestamptz
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
drop policy if exists own_profile on public.profiles;
create policy own_profile on public.profiles for select to authenticated using (auth.uid() = id);
create or replace function public.create_lukflix_profile() returns trigger language plpgsql security definer set search_path = '' as $$ begin insert into public.profiles(id) values(new.id) on conflict do nothing; return new; end; $$;
drop trigger if exists lukflix_profile on auth.users;
create trigger lukflix_profile after insert on auth.users for each row execute function public.create_lukflix_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;
