-- Turkey Bowl '94, play by turns: how long data is kept (stated on /privacy/).
-- Once a day: finished games (and their plays) go 90 days after they end; an account with no sign-in and no game for a year is deleted
-- (every table cascades from auth.users, as with Delete account). Admin logins are kept.
create function private.retain() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.games where status = 'done' and updated_at < now() - interval '90 days';
  delete from auth.users u
   where coalesce(u.last_sign_in_at, u.created_at) < now() - interval '1 year'
     and not exists (select 1 from public.admins a where lower(a.email) = lower(u.email))      -- admin logins are never swept
     and not exists (select 1 from public.games g where u.id in (g.p0, g.p1) and g.updated_at > now() - interval '1 year');
end $$;
revoke execute on function private.retain from public, anon, authenticated;
select cron.schedule('turkey-bowl-retain', '17 4 * * *', 'select private.retain()');
