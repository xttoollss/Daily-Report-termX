create table if not exists public.members(email text primary key);
alter table public.members enable row level security;
-- Akaun kongsi: login sebagai "operator" dalam app; tambah ahli lain dengan cara yang sama
insert into public.members values ('operator@daily-report.internal') on conflict do nothing;
create or replace function public.is_member() returns boolean language sql security definer set search_path=public stable
as $$ select exists(select 1 from members where lower(email)=lower(auth.jwt()->>'email')) $$;
create table if not exists public.terminal_reports(terminal text check(terminal in('T1','T2','T3')),report_date date,data jsonb not null,updated_by text,updated_at timestamptz,primary key(terminal,report_date));
alter table public.terminal_reports enable row level security;
drop policy if exists team on public.terminal_reports;
create policy team on public.terminal_reports for all to authenticated using(public.is_member()) with check(public.is_member());
create or replace function public.stamp() returns trigger language plpgsql as $$ begin new.updated_at=clock_timestamp(); new.updated_by=auth.jwt()->>'email'; return new; end $$;
drop trigger if exists stamp on public.terminal_reports;
create trigger stamp before insert or update on public.terminal_reports for each row execute function public.stamp();
