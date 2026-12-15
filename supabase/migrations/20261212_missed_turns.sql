-- Play by turns, rules agreed 2026-12-12 (analysis/ONLINE.md):
-- * A missed turn no longer forfeits. The edge function settles it (action 'expire'): offense missing loses the down, defense missing gives
--   the offense ten yards and the same down again. Two missed turns in a row by the same player: they surrender. Both missing: the turn gets
--   its time again once; twice in a row, a draw.
-- * Reminders: "your move" when a turn starts (as before), then with 2 hours left and with 10 minutes left. The sweep runs every minute.
-- * Random opponent: first come, first served (no rating window); a search gives up after 48 hours.
-- * Anyone can be challenged by username, not only friends (blocked pairs still can't).
alter table public.games add column if not exists nudged smallint not null default 0;      -- 0 none yet, 1 the 2-hour reminder went, 2 the 10-minute one

create or replace function private.try_match(u uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare o uuid; mx int := (private.async_rules() ->> 'max')::int; gid uuid;
begin
  select q.user_id into o from public.queue q
   where q.user_id <> u and not private.blocked(u, q.user_id) and not private.playing(u, q.user_id) and private.busy(q.user_id) < mx
   order by q.joined_at limit 1 for update skip locked;
  if o is null then return null; end if;
  delete from public.queue where user_id in (u, o);
  gid := private.new_game(o, u, true, 'active');
  perform private.notify(o, 'turn', gid); perform private.notify(u, 'turn', gid);
  return gid;
end $$;

create or replace function public.challenge(p_user uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); mx int := (private.async_rules() ->> 'max')::int; gid uuid;
begin
  if p_user is null or p_user = me or private.blocked(me, p_user) or not exists (select 1 from public.profiles where id = p_user) then raise exception 'No such player'; end if;
  if private.playing(me, p_user) then raise exception 'You two already have a game going'; end if;
  if private.busy(me) >= mx then raise exception 'You have % games going. Finish one first', mx; end if;
  if private.busy(p_user) >= mx then raise exception 'They have too many games going'; end if;
  gid := private.new_game(me, p_user, false, 'invited'); perform private.notify(p_user, 'invite', gid);
  return gid;
end $$;
create or replace function public.challenge_name(p_username text) returns uuid language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  perform private.me();
  select id into t from public.profiles where lower(username) = lower(btrim(coalesce(p_username, '')));
  return public.challenge(t);
end $$;

-- both players missed the turn (the first time): nothing happens, the same turn gets its full time again
create or replace function public.srv_again(p_game uuid, p_turn int, p_state jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if not found or g.status <> 'active' or g.turn <> p_turn then return; end if;
  update public.games set state = p_state, turn_at = now(), nudged = 0, updated_at = now() where id = p_game;
  perform private.notify(g.p0, 'turn', p_game); perform private.notify(g.p1, 'turn', p_game);
end $$;
create or replace function public.srv_expired() returns jsonb language sql security definer set search_path = '' as $$
  select coalesce(jsonb_agg(id), '[]'::jsonb) from (select id from public.games
   where status = 'active' and turn_at <= now() - make_interval(hours => (rules ->> 'hours')::int) order by turn_at limit 50) x $$;
-- p_tell null (a missed turn): both players hear about the new turn
create or replace function public.srv_resolve(p_game uuid, p_turn int, p_play jsonb, p_after jsonb, p_over boolean, p_winner smallint, p_reason text, p_tell uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if not found or g.status <> 'active' or g.turn <> p_turn then return false; end if;
  insert into public.game_plays (game_id, turn, play) values (p_game, p_turn, p_play);
  delete from public.game_plans where game_id = p_game;
  update public.games set state = p_after, turn = turn + 1, forms = null, turn_at = now(), reminded = false, nudged = 0, updated_at = now() where id = p_game;
  if p_over then perform private.finish(p_game, p_winner, p_reason);
  elsif p_tell is not null then perform private.notify(p_tell, 'turn', p_game);
  else perform private.notify(g.p0, 'turn', p_game); perform private.notify(g.p1, 'turn', p_game); end if;
  return true;
end $$;

-- the function's 'expire' nudge, sent by the sweep when a turn's time is up
create or replace function private.expire_kick() returns void language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(url := 'https://uksgncqhstamacsyynim.supabase.co/functions/v1/online', body := '{"action":"expire"}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb);
exception when others then null;
end $$;

-- every minute: the two reminders, turns whose time is up, old invites, searches older than 48 hours, the queue
create or replace function private.sweep() returns void language plpgsql security definer set search_path = '' as $$
declare g public.games; a boolean; b boolean; q record; due timestamptz; lvl smallint;
begin
  for g in select * from public.games where status = 'active' and nudged < 2
             and turn_at <= now() - make_interval(hours => (rules ->> 'hours')::int) + interval '2 hours' loop
    due := g.turn_at + make_interval(hours => (g.rules ->> 'hours')::int);
    if due <= now() then continue; end if;      -- time is up: the function settles it
    lvl := case when due - now() <= interval '10 minutes' then 2 else 1 end;
    if lvl <= g.nudged or (lvl = 1 and (g.rules ->> 'hours')::int <= 2) then continue; end if;
    update public.games set nudged = lvl where id = g.id;
    a := exists (select 1 from public.game_plans where game_id = g.id and turn = g.turn and user_id = g.p0);
    b := exists (select 1 from public.game_plans where game_id = g.id and turn = g.turn and user_id = g.p1);
    if not a then perform private.notify(g.p0, case when lvl = 2 then 'last' else 'remind' end, g.id); end if;
    if not b then perform private.notify(g.p1, case when lvl = 2 then 'last' else 'remind' end, g.id); end if;
  end loop;
  if exists (select 1 from public.games where status = 'active' and turn_at <= now() - make_interval(hours => (rules ->> 'hours')::int)) then perform private.expire_kick(); end if;
  delete from public.games where status = 'invited' and created_at < now() - interval '7 days';
  delete from public.push_outbox where created_at < now() - interval '2 days';
  for q in delete from public.queue where joined_at < now() - interval '48 hours' returning user_id loop perform private.notify(q.user_id, 'queue', null); end loop;
  for q in select user_id from public.queue order by joined_at loop
    if exists (select 1 from public.queue where user_id = q.user_id) then perform private.try_match(q.user_id); end if; end loop;
end $$;
select cron.unschedule('turkey-bowl-sweep');
select cron.schedule('turkey-bowl-sweep', '* * * * *', 'select private.sweep()');

revoke execute on function private.try_match, private.sweep, private.expire_kick from public, anon, authenticated;
revoke execute on function public.challenge, public.challenge_name from public, anon;
grant execute on function public.challenge, public.challenge_name to authenticated;
revoke execute on function public.srv_again, public.srv_expired, public.srv_resolve from public, anon, authenticated;
grant execute on function public.srv_again, public.srv_expired, public.srv_resolve to service_role;
