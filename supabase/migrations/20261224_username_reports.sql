-- Report a username (App Review guideline 1.2: a way to report offensive content, next to the name filter and Block).
-- Only the reporter and the reported player's id come in. The name is read here, as it stands, so a later rename does not hide it.
-- Reports are private: the game cannot read them back, only admins can (admin sign-in, or the table editor).
-- Additive: no existing table or function changes. Apply before the game's "Report name" button goes live.
create table public.username_reports (
  reporter uuid not null references public.profiles(id) on delete cascade,
  reported uuid not null references public.profiles(id) on delete cascade,
  username text not null,
  reported_at timestamptz not null default now(),
  primary key (reporter, reported, username),
  check (reporter <> reported)
);
alter table public.username_reports enable row level security;
revoke all on public.username_reports from public, anon, authenticated;
grant select on public.username_reports to authenticated;
create policy "admins read username reports" on public.username_reports for select to authenticated
  using (exists (select 1 from public.admins a where lower(a.email) = lower(auth.jwt() ->> 'email')));

create function public.report_username(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); n text;
begin
  select username into n from public.profiles where id = p_user and id <> me;
  if not found then raise exception 'No such player'; end if;
  if exists (select 1 from public.username_reports where reporter = me and reported = p_user and username = n) then return; end if;      -- the same name twice counts once
  if (select count(*) from public.username_reports where reporter = me and reported_at > now() - interval '1 day') >= 20 then
    raise exception 'Report limit reached. Try again tomorrow.'; end if;
  insert into public.username_reports (reporter, reported, username) values (me, p_user, n);
end $$;
revoke execute on function public.report_username from public, anon;
grant execute on function public.report_username to authenticated;
