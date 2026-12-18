-- Set private.kv['online_url'] to this project's full /functions/v1/online URL before
-- applying this migration (see analysis/ONLINE.md). Never infer another project's URL.
do $$
begin
  if not exists (select 1 from private.kv where key = 'online_url'
                 and value #>> '{}' ~ '^https?://[^/]+/functions/v1/online$') then
    raise exception 'Set private.kv key online_url to this project''s online function URL first';
  end if;
end $$;

-- Activity outlives the 90-day game history. Keep this timestamp off public profiles.
create table private.player_activity (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_played_at timestamptz not null
);
alter table private.player_activity enable row level security;
revoke all on private.player_activity from public, anon, authenticated;

create function private.touch_players() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into private.player_activity (user_id, last_played_at)
  select id, new.updated_at from unnest(array[new.p0, new.p1]) id order by id
  on conflict (user_id) do update set last_played_at = greatest(player_activity.last_played_at, excluded.last_played_at);
  return null;
end $$;
create trigger record_game_activity after insert or update of updated_at on public.games
  for each row when (new.status <> 'invited') execute function private.touch_players();

insert into private.player_activity (user_id, last_played_at)
select player, max(g.updated_at)
from public.games g cross join lateral unnest(array[g.p0, g.p1]) player
where g.status <> 'invited' group by player
on conflict (user_id) do update set last_played_at = greatest(player_activity.last_played_at, excluded.last_played_at);

create or replace function private.retain() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.games where status = 'done' and updated_at < now() - interval '90 days';
  delete from auth.users u
   where coalesce(u.last_sign_in_at, u.created_at) < now() - interval '1 year'
     and not exists (select 1 from public.admins a where lower(a.email) = lower(u.email))
     and not exists (select 1 from private.player_activity a where a.user_id = u.id and a.last_played_at >= now() - interval '1 year')
     and not exists (select 1 from public.games g where g.status = 'active' and u.id in (g.p0, g.p1));
end $$;

-- Snapshot settings for an entire game. The new marker rule is opt-in after the matching sim ships.
create or replace function private.async_rules() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'tds', private.cfg_int('asyncTds', 2, 1, 5), 'downs', private.cfg_int('asyncDowns', 20, 4, 40),
    'hours', private.cfg_int('asyncTurnHours', 24, 1, 168), 'remind', private.cfg_int('asyncRemindHours', 20, 0, 167),
    'max', private.cfg_int('asyncMaxGames', 10, 1, 20), 'driveDowns', private.cfg_int('downs', 4, 3, 5),
    'startYard', private.cfg_int('startYard', 15, 5, 30),
    'oncePerDrive', exists (select 1 from private.kv where key = 'once_per_drive' and value = 'true'::jsonb))
$$;
update public.games set rules = jsonb_build_object('driveDowns', private.cfg_int('downs', 4, 3, 5),
  'startYard', private.cfg_int('startYard', 15, 5, 30), 'oncePerDrive', false) || rules
  where status <> 'done';

-- Both plans and the ready flag commit together. The existing turn number is the
-- compare-and-swap guard if a submit, retry, open and sweep all resolve at once.
alter table public.games add column resolving boolean not null default false;
update public.games g set resolving = true where g.status = 'active' and
  (select count(*) from public.game_plans p where p.game_id = g.id and p.turn = g.turn) = 2;
create index games_resolving on public.games(turn_at) where resolving and status = 'active';

create or replace function public.srv_plan(p_game uuid, p_turn int, p_user uuid, p_plan jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare g public.games; n int; o uuid;
begin
  select * into g from public.games where id = p_game for update;
  if not found or g.status <> 'active' or g.turn <> p_turn or p_user not in (g.p0, g.p1)
     or g.turn_at + make_interval(hours => (g.rules ->> 'hours')::int) <= clock_timestamp() then return 0; end if;
  insert into public.game_plans (game_id, turn, user_id, plan) values (p_game, p_turn, p_user, p_plan) on conflict do nothing;
  select count(*) into n from public.game_plans where game_id = p_game and turn = p_turn;
  o := case when g.p0 = p_user then g.p1 else g.p0 end;
  if n = 2 then
    update public.games set resolving = true where id = p_game and not resolving;
  elsif not exists (select 1 from public.push_outbox where user_id = o and game_id = p_game and created_at >= g.turn_at) then
    perform private.notify(o, 'turn', p_game);
  end if;
  return n;
end $$;

-- Expiration extends the same turn number on the first double miss. Check the
-- current deadline under the lock to reject a delayed duplicate extension.
create or replace function public.srv_again(p_game uuid, p_turn int, p_state jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if not found or g.status <> 'active' or g.turn <> p_turn or coalesce((g.state->>'both')::int, 0) <> 0
     or g.turn_at + make_interval(hours => (g.rules->>'hours')::int) > now()
     or exists (select 1 from public.game_plans where game_id = p_game and turn = p_turn) then return; end if;
  update public.games set state = p_state, turn_at = now(), nudged = 0, updated_at = now() where id = p_game;
  perform private.notify(g.p0, 'turn', p_game);
  perform private.notify(g.p1, 'turn', p_game);
end $$;

create or replace function public.srv_resolve(p_game uuid, p_turn int, p_play jsonb, p_after jsonb,
    p_over boolean, p_winner smallint, p_reason text, p_tell uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if not found or g.status <> 'active' or g.turn <> p_turn then return false; end if;
  if p_play ? 'missed' then
    if g.resolving or g.turn_at + make_interval(hours => (g.rules->>'hours')::int) > now() then return false; end if;
  elsif not g.resolving then return false;
  end if;
  insert into public.game_plays (game_id, turn, play) values (p_game, p_turn, p_play);
  delete from public.game_plans where game_id = p_game and turn = p_turn;
  update public.games set state = p_after, turn = turn + 1, forms = null, resolving = false,
    turn_at = now(), reminded = false, nudged = 0, updated_at = now() where id = p_game;
  if p_over then perform private.finish(p_game, p_winner, p_reason);
  elsif p_tell is not null then perform private.notify(p_tell, 'turn', p_game);
  else perform private.notify(g.p0, 'turn', p_game); perform private.notify(g.p1, 'turn', p_game); end if;
  return true;
end $$;

create or replace function public.srv_expired() returns jsonb language sql security definer set search_path = '' as $$
  select coalesce(jsonb_agg(id), '[]'::jsonb) from (
    select id from public.games where status = 'active'
    and (resolving or turn_at <= now() - make_interval(hours => (rules->>'hours')::int))
    order by turn_at limit 50
  ) pending
$$;

-- Read the game, submitted flag and last play from one statement snapshot.
create function public.srv_player_view(p_game uuid, p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('game', to_jsonb(g), 'me', case when g.p0 = p_user then 0 else 1 end,
    'sent', g.status = 'active' and exists (select 1 from public.game_plans p
      where p.game_id = g.id and p.turn = g.turn and p.user_id = p_user),
    'last', (select jsonb_build_object('turn', p.turn, 'play', p.play)
      from public.game_plays p where p.game_id = g.id and p.turn = g.turn - 1))
  from public.games g where g.id = p_game and p_user in (g.p0, g.p1)
$$;
revoke execute on function public.srv_player_view from public, anon, authenticated;
grant execute on function public.srv_player_view to service_role;

create or replace function public.my_games() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('queued', exists (select 1 from public.queue where user_id = auth.uid()), 'rules', private.async_rules(),
    'self', (select jsonb_build_object('id', id, 'username', username, 'colors', colors, 'rating', rating, 'games', games, 'wins', wins)
             from public.profiles where id = auth.uid()),
    'games', coalesce((select jsonb_agg(x.j order by x.ord, x.at desc, x.id) from (
      select g.id, g.updated_at as at, case when g.status = 'done' then 2 when g.status = 'invited' then 0 else 1 end as ord,
        jsonb_build_object('id', g.id, 'me', case when g.p0 = auth.uid() then 0 else 1 end, 'status', g.status,
          'rated', g.rated, 'rules', g.rules, 'state', g.state, 'turn', g.turn, 'forms', g.forms,
          'turn_at', g.turn_at, 'winner', g.winner, 'reason', g.reason, 'delta', g.delta,
          'resolving', g.status = 'active' and g.resolving,
          'sent', exists (select 1 from public.game_plans pl where pl.game_id = g.id and pl.turn = g.turn and pl.user_id = auth.uid()),
          'opp', jsonb_build_object('id', o.id, 'username', o.username, 'colors', o.colors, 'rating', o.rating)) as j
      from public.games g join public.profiles o on o.id = case when g.p0 = auth.uid() then g.p1 else g.p0 end
      where auth.uid() in (g.p0, g.p1) and (g.status <> 'done' or g.updated_at > now() - interval '7 days')
      order by ord, g.updated_at desc, g.id limit 40) x), '[]'::jsonb))
$$;

-- Enqueue before matching so the interactive path and the sweep can both lock
-- and validate the initiating row as well as the other player.
create or replace function public.queue_join() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); mx int := (private.async_rules() ->> 'max')::int;
begin
  if private.busy(me) >= mx then raise exception 'You have % games going. Finish one first', mx; end if;
  insert into public.queue (user_id, rating) select me, rating from public.profiles where id = me on conflict (user_id) do nothing;
  return jsonb_build_object('game', private.try_match(me));
end $$;
create or replace function private.try_match(u uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare o uuid; mx int := (private.async_rules() ->> 'max')::int; gid uuid;
begin
  perform 1 from public.queue where user_id = u for update skip locked;
  if not found or private.busy(u) >= mx then return null; end if;
  select q.user_id into o from public.queue q
   where q.user_id <> u and not private.blocked(u, q.user_id) and not private.playing(u, q.user_id) and private.busy(q.user_id) < mx
   order by q.joined_at, q.user_id limit 1 for update skip locked;
  if o is null then return null; end if;
  perform id from public.profiles where id in (u, o) order by id for no key update;
  if private.busy(u) >= mx or private.busy(o) >= mx or private.playing(u, o) or private.blocked(u, o) then return null; end if;
  delete from public.queue where user_id in (u, o);
  gid := private.new_game(o, u, true, 'active');
  perform private.notify(o, 'turn', gid);
  perform private.notify(u, 'turn', gid);
  return gid;
end $$;
create or replace function public.challenge(p_user uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); mx int := (private.async_rules() ->> 'max')::int; gid uuid;
begin
  perform id from public.profiles where id in (me, p_user) order by id for no key update;
  if p_user is null or p_user = me or private.blocked(me, p_user) or not exists (select 1 from public.profiles where id = p_user) then raise exception 'No such player'; end if;
  if private.playing(me, p_user) then raise exception 'You two already have a game going'; end if;
  if private.busy(me) >= mx then raise exception 'You have % games going. Finish one first', mx; end if;
  if private.busy(p_user) >= mx then raise exception 'They have too many games going'; end if;
  gid := private.new_game(me, p_user, false, 'invited'); perform private.notify(p_user, 'invite', gid);
  return gid;
end $$;

-- Only the reporter and the target ID enter the RPC. Capture the current name on
-- the server and keep reports private to administrators.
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
create policy "admins review username reports" on public.username_reports for select to authenticated
  using (exists (select 1 from public.admins a where lower(a.email) = lower(auth.jwt() ->> 'email')));
create function public.report_username(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); target_name text;
begin
  perform id from public.profiles where id = me for no key update;
  select username into target_name from public.profiles where id = p_user and id <> me;
  if not found then raise exception 'No such player'; end if;
  if exists (select 1 from public.username_reports where reporter = me and reported = p_user and username = target_name) then return; end if;
  if (select count(*) from public.username_reports where reporter = me and reported_at > now() - interval '1 day') >= 20 then
    raise exception 'Report limit reached. Try again tomorrow.';
  end if;
  insert into public.username_reports (reporter, reported, username) values (me, p_user, target_name);
end $$;
revoke execute on function private.touch_players, public.report_username from public, anon, authenticated;
grant execute on function public.report_username to authenticated;

-- Fan out once when enqueuing. If a token is reassigned to another account or
-- unregistered, pending deliveries to that subscription disappear with it.
drop trigger push_outbox_kick on public.push_outbox;
alter table public.push_outbox
  add column subscription_id bigint references public.push_subs(id) on delete cascade,
  add column attempt integer not null default 0,
  add column available_at timestamptz not null default now();
create index push_due on public.push_outbox(available_at, id) where not sent;
create index push_subscription on public.push_outbox(subscription_id);
with previous as (
  delete from public.push_outbox where not sent returning user_id, kind, game_id, created_at
)
insert into public.push_outbox(user_id, kind, game_id, created_at, subscription_id)
select p.user_id, p.kind, p.game_id, p.created_at, s.id
from previous p join public.push_subs s on s.user_id = p.user_id;

create or replace function private.notify(u uuid, k text, g uuid) returns void language sql security definer set search_path = '' as $$
  insert into public.push_outbox (user_id, kind, game_id, subscription_id)
  select u, k, g, id from public.push_subs where user_id = u
$$;
create or replace function public.push_register(p_kind text, p_endpoint text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if exists (select 1 from public.push_subs where user_id = me and endpoint = p_endpoint and kind = p_kind) then return; end if;
  delete from public.push_subs where endpoint = p_endpoint or id in (select id from public.push_subs where user_id = me order by id desc offset 7);
  insert into public.push_subs (user_id, kind, endpoint) values (me, p_kind, p_endpoint);
end $$;

-- An attempt number uniquely identifies the lease. A delayed worker cannot
-- acknowledge a more recent attempt. A crashed worker's lease expires on its own.
create or replace function public.srv_outbox() returns jsonb language sql security definer set search_path = '' as $$
  with pending as (
    select o.id from public.push_outbox o
     where not o.sent and o.available_at <= now() and o.created_at >= now() - interval '2 days'
     order by o.available_at, o.id limit 8 for update skip locked
  ), claimed as (
    update public.push_outbox o set available_at = now() + interval '2 minutes', attempt = attempt + 1
    from pending where pending.id = o.id returning o.*
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id::text, 'attempt', c.attempt, 'kind', c.kind,
      'game', c.game_id, 'sub', s.kind, 'endpoint', s.endpoint) order by c.id), '[]'::jsonb)
    from claimed c join public.push_subs s on s.id = c.subscription_id and s.user_id = c.user_id
$$;
create function public.srv_ack_push(p_id bigint, p_attempt int, p_outcome text)
returns void language plpgsql security definer set search_path = '' as $$
declare sub bigint;
begin
  select subscription_id into sub from public.push_outbox
    where id = p_id and attempt = p_attempt and not sent for update;
  if not found then return; end if;
  if p_outcome = 'sent' then
    update public.push_outbox set sent = true where id = p_id;
  elsif p_outcome = 'invalid' then
    delete from public.push_subs where id = sub;
  elsif p_outcome = 'retry' then
    update public.push_outbox set available_at = now() + make_interval(mins => 1 << least(5, attempt - 1)) where id = p_id;
  else raise exception 'Unknown delivery outcome';
  end if;
end $$;
revoke execute on function public.srv_ack_push from public, anon, authenticated;
grant execute on function public.srv_ack_push to service_role;

create function private.kick_online(action text) returns void language plpgsql security definer set search_path = '' as $$
declare target text;
begin
  select value #>> '{}' into target from private.kv where key = 'online_url';
  perform net.http_post(url := target, body := jsonb_build_object('action', action), headers := '{"Content-Type":"application/json"}'::jsonb);
exception when others then raise warning 'Unable to queue online % callback', action;
end $$;
revoke execute on function private.kick_online from public, anon, authenticated;
create or replace function private.kick() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from queued) then perform private.kick_online('flush'); end if;
  return null;
end $$;
create trigger push_outbox_kick after insert on public.push_outbox
  referencing new table as queued for each statement execute function private.kick();
create or replace function private.expire_kick() returns void language sql security definer set search_path = '' as $$
  select private.kick_online('expire')
$$;

-- Let the same sweep recover stalled submissions and retriable push failures.
create or replace function private.sweep() returns void language plpgsql security definer set search_path = '' as $$
declare g public.games; q record; due timestamptz; lvl smallint;
begin
  delete from public.push_outbox o where o.created_at < now() - interval '2 days'
    or (not o.sent and o.game_id is not null and o.kind in ('turn','last','remind','invite') and not exists (
      select 1 from public.games g1 where g1.id = o.game_id and
      ((o.kind = 'invite' and g1.status = 'invited') or
       (o.kind <> 'invite' and g1.status = 'active' and g1.turn_at <= o.created_at and
        not exists (select 1 from public.game_plans p where p.game_id = g1.id and p.turn = g1.turn and p.user_id = o.user_id)))));
  if exists (select 1 from public.push_outbox where not sent and available_at <= now()) then perform private.kick_online('flush'); end if;
  for g in select * from public.games where status = 'active' and nudged < 2 and not resolving
             and turn_at <= now() - make_interval(hours => (rules ->> 'hours')::int) + interval '2 hours' for update skip locked loop
    due := g.turn_at + make_interval(hours => (g.rules ->> 'hours')::int);
    if due <= now() then continue; end if;
    lvl := case when due - now() <= interval '10 minutes' then 2 else 1 end;
    if lvl <= g.nudged or (lvl = 1 and (g.rules ->> 'hours')::int <= 2) then continue; end if;
    update public.games set nudged = lvl where id = g.id;
    for q in select id from unnest(array[g.p0, g.p1]) id
      where not exists (select 1 from public.game_plans where game_id = g.id and turn = g.turn and user_id = id) loop
      perform private.notify(q.id, case when lvl = 2 then 'last' else 'remind' end, g.id);
    end loop;
  end loop;
  if exists (select 1 from public.games where status = 'active' and
    (resolving or turn_at <= now() - make_interval(hours => (rules->>'hours')::int))) then perform private.expire_kick(); end if;
  delete from public.games where status = 'invited' and created_at < now() - interval '7 days';
  for q in delete from public.queue where joined_at < now() - interval '48 hours' returning user_id loop
    perform private.notify(q.user_id, 'queue', null);
  end loop;
  for q in select user_id from public.queue order by joined_at loop
    perform private.try_match(q.user_id);
  end loop;
end $$;
