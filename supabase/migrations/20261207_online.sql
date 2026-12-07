-- Accounts, friends, play by turns, matchmaking, push. Design: analysis/ONLINE.md
-- Rule of the house: phones read through RLS and change things only through the checked functions below.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

/* ---------- tables ---------- */
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9]{3,14}$'),
  colors smallint not null default 0 check (colors between 0 and 7),
  rating int not null default 1000, games int not null default 0, wins int not null default 0,
  created_at timestamptz not null default now());
create unique index profiles_username_key on public.profiles (lower(username));

create table public.friends (
  a uuid not null references public.profiles(id) on delete cascade,      -- who asked
  b uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(), primary key (a, b), check (a <> b));
create index friends_b on public.friends (b);

create table public.blocks (
  blocker uuid not null references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (blocker, blocked));
create index blocks_blocked on public.blocks (blocked);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  p0 uuid not null references public.profiles(id) on delete cascade,      -- side 0: the challenger, or whoever waited longer in the queue
  p1 uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'invited' check (status in ('invited', 'active', 'done')),
  rated boolean not null default false,
  rules jsonb not null,                -- { tds, downs, hours, remind, max } as they stood when the game was made
  state jsonb not null,                -- { score: [a, b], offense, down, los, used: [a, b] }
  turn int not null default 1,
  forms jsonb,                         -- this turn's two formations, dealt by the edge function
  turn_at timestamptz not null default now(), reminded boolean not null default false,
  winner smallint, reason text, delta jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check (p0 <> p1));
create index games_p0 on public.games (p0); create index games_p1 on public.games (p1);
create index games_active on public.games (turn_at) where status = 'active';

create table public.game_plans (       -- a locked plan, waiting for the other side. Only its owner can read it
  game_id uuid not null references public.games(id) on delete cascade, turn int not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan jsonb not null check (pg_column_size(plan) <= 16384),
  created_at timestamptz not null default now(), primary key (game_id, turn, user_id));

create table public.game_plays (       -- a resolved play: both plans and what happened
  game_id uuid not null references public.games(id) on delete cascade, turn int not null,
  play jsonb not null, created_at timestamptz not null default now(), primary key (game_id, turn));

create table public.queue (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  rating int not null, joined_at timestamptz not null default now());

create table public.push_subs (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('web', 'apns')),
  endpoint text not null unique check (char_length(endpoint) between 16 and 1024),
  created_at timestamptz not null default now());
create index push_subs_user on public.push_subs (user_id);

create table public.push_outbox (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null, game_id uuid, sent boolean not null default false, created_at timestamptz not null default now());

create table private.kv (key text primary key, value jsonb not null);      -- server-only values (the push signing key)

alter table public.profiles enable row level security; alter table public.friends enable row level security; alter table public.blocks enable row level security;
alter table public.games enable row level security; alter table public.game_plans enable row level security; alter table public.game_plays enable row level security;
alter table public.queue enable row level security; alter table public.push_subs enable row level security; alter table public.push_outbox enable row level security;
alter table private.kv enable row level security;

create policy "signed-in players read profiles" on public.profiles for select to authenticated using (true);
create policy "read own friendships" on public.friends for select to authenticated using ((select auth.uid()) in (a, b));
create policy "read own blocks" on public.blocks for select to authenticated using (blocker = (select auth.uid()));
create policy "players read their games" on public.games for select to authenticated using ((select auth.uid()) in (p0, p1));
create policy "read only your own plan" on public.game_plans for select to authenticated using (user_id = (select auth.uid()));
create policy "players read their plays" on public.game_plays for select to authenticated
  using (exists (select 1 from public.games g where g.id = game_id and (select auth.uid()) in (g.p0, g.p1)));
create policy "read own queue entry" on public.queue for select to authenticated using (user_id = (select auth.uid()));
create policy "read own push subscriptions" on public.push_subs for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete, truncate on public.profiles, public.friends, public.blocks, public.games, public.game_plans, public.game_plays, public.queue, public.push_subs, public.push_outbox from anon, authenticated;
revoke all on public.push_outbox from anon, authenticated;

/* ---------- helpers (private) ---------- */
create function private.cfg_int(k text, def int, lo int, hi int) returns int language plpgsql stable security definer set search_path = '' as $$
declare v int;
begin
  begin select (settings ->> k)::int into v from public.game_config where profile = 'live'; exception when others then v := null; end;
  return least(hi, greatest(lo, coalesce(v, def)));
end $$;
create function private.async_rules() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('tds', private.cfg_int('asyncTds', 2, 1, 5), 'downs', private.cfg_int('asyncDowns', 20, 4, 40), 'hours', private.cfg_int('asyncTurnHours', 24, 1, 168),
    'remind', private.cfg_int('asyncRemindHours', 20, 0, 167), 'max', private.cfg_int('asyncMaxGames', 10, 1, 20)) $$;
create function private.me() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'Sign in first'; end if;
  if not exists (select 1 from public.profiles where id = u) then raise exception 'Pick a username first'; end if;
  return u;
end $$;
create function private.blocked(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker = x and blocked = y) or (blocker = y and blocked = x)) $$;
create function private.busy(u uuid) returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.games where status in ('invited', 'active') and u in (p0, p1) $$;
create function private.playing(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.games where status in ('invited', 'active') and ((p0 = x and p1 = y) or (p0 = y and p1 = x))) $$;
create function private.bad_name(n text) returns boolean language sql immutable set search_path = '' as $$
  select translate(lower(n), '013457_', 'oieast') ~ '(fuck|shit|bitch|cunt|dick|cock|pussy|penis|vagin|whore|slut|nigg|fag|rapist|nazi|hitler|porn|boob|bastard|asshole|retard|kike|chink|twat|wank|jizz|dildo|admin|grandma|turkeybowl)' $$;
create function private.notify(u uuid, k text, g uuid) returns void language sql security definer set search_path = '' as $$
  insert into public.push_outbox (user_id, kind, game_id) select u, k, g where exists (select 1 from public.push_subs where user_id = u) $$;
create function private.new_game(a uuid, b uuid, is_rated boolean, st text) returns uuid language sql security definer set search_path = '' as $$
  insert into public.games (p0, p1, status, rated, rules, state)
  values (a, b, st, is_rated, private.async_rules(), jsonb_build_object('score', '[0,0]'::jsonb, 'offense', floor(random() * 2)::int, 'down', 1, 'los', null, 'used', '[0,0]'::jsonb))
  returning id $$;
-- a game ends: w = 0 / 1, or null for a draw. Rated games move both ratings (Elo, K = 32); 'expired' (nobody played the turn) moves nothing
create function private.finish(gid uuid, w smallint, why text) returns void language plpgsql security definer set search_path = '' as $$
declare g public.games; ra int; rb int; ea numeric; d int := 0;
begin
  select * into g from public.games where id = gid and status = 'active' for update; if not found then return; end if;
  if g.rated and why <> 'expired' then
    select rating into ra from public.profiles where id = g.p0; select rating into rb from public.profiles where id = g.p1;
    ea := 1.0 / (1 + power(10, (rb - ra) / 400.0)); d := round(32 * ((case when w = 0 then 1 when w = 1 then 0 else 0.5 end) - ea));
    update public.profiles set rating = rating + d, games = games + 1, wins = wins + (case when w = 0 then 1 else 0 end) where id = g.p0;
    update public.profiles set rating = rating - d, games = games + 1, wins = wins + (case when w = 1 then 1 else 0 end) where id = g.p1;
  end if;
  update public.games set status = 'done', winner = w, reason = why, delta = jsonb_build_array(d, -d), forms = null, updated_at = now() where id = gid;
  delete from public.game_plans where game_id = gid;
  perform private.notify(g.p0, 'over', gid); perform private.notify(g.p1, 'over', gid);
end $$;
-- pair u with the longest-waiting queued player in range (anyone, after an hour), not blocked, not already playing u, with room for another game
create function private.try_match(u uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare o uuid; r int; mx int := (private.async_rules() ->> 'max')::int; gid uuid;
begin
  select rating into r from public.profiles where id = u;
  select q.user_id into o from public.queue q
   where q.user_id <> u and not private.blocked(u, q.user_id) and not private.playing(u, q.user_id) and private.busy(q.user_id) < mx
     and (abs(q.rating - r) <= 200 or q.joined_at < now() - interval '1 hour')
   order by q.joined_at limit 1 for update skip locked;
  if o is null then return null; end if;
  delete from public.queue where user_id in (u, o);
  gid := private.new_game(o, u, true, 'active');
  perform private.notify(o, 'turn', gid); perform private.notify(u, 'turn', gid);
  return gid;
end $$;

/* ---------- what a signed-in player can do ---------- */
create function public.set_profile(p_username text, p_colors int) returns public.profiles language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); n text := btrim(coalesce(p_username, '')); r public.profiles;
begin
  if u is null then raise exception 'Sign in first'; end if;
  if n !~ '^[A-Za-z0-9]{3,14}$' then raise exception 'Names are 3 to 14 letters and numbers'; end if;
  if private.bad_name(n) then raise exception 'Pick another name'; end if;
  begin
    insert into public.profiles (id, username, colors) values (u, n, least(7, greatest(0, coalesce(p_colors, 0))))
    on conflict (id) do update set username = excluded.username, colors = excluded.colors returning * into r;
  exception when unique_violation then raise exception 'That name is taken'; end;
  return r;
end $$;

create function public.friend_request(p_username text) returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); t uuid;
begin
  select id into t from public.profiles where lower(username) = lower(btrim(p_username));
  if t is null or t = me or private.blocked(me, t) then raise exception 'No such player'; end if;
  if exists (select 1 from public.friends where a = t and b = me and status = 'pending') then
    update public.friends set status = 'accepted' where a = t and b = me; return 'accepted'; end if;
  if exists (select 1 from public.friends where (a = me and b = t) or (a = t and b = me)) then return 'already'; end if;
  if (select count(*) from public.friends where a = me and status = 'pending') >= 30 then raise exception 'Too many requests waiting'; end if;
  insert into public.friends (a, b) values (me, t); perform private.notify(t, 'friend', null);
  return 'sent';
end $$;
create function public.friend_respond(p_user uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if p_accept then update public.friends set status = 'accepted' where a = p_user and b = me and status = 'pending';
  else delete from public.friends where a = p_user and b = me and status = 'pending'; end if;
end $$;
create function public.friend_remove(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin delete from public.friends where (a = me and b = p_user) or (a = p_user and b = me); end $$;
create function public.block_user(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if p_user = me or not exists (select 1 from public.profiles where id = p_user) then return; end if;
  insert into public.blocks (blocker, blocked) values (me, p_user) on conflict do nothing;
  delete from public.friends where (a = me and b = p_user) or (a = p_user and b = me);
  delete from public.games where status = 'invited' and ((p0 = me and p1 = p_user) or (p0 = p_user and p1 = me));
end $$;
create function public.unblock_user(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin delete from public.blocks where blocker = private.me() and blocked = p_user; end $$;
create function public.my_friends() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'friends', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'colors', p.colors, 'rating', p.rating, 'status', f.status, 'incoming', f.b = auth.uid()) order by f.status desc, lower(p.username))
       from public.friends f join public.profiles p on p.id = case when f.a = auth.uid() then f.b else f.a end where auth.uid() in (f.a, f.b)), '[]'::jsonb),
    'blocked', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username) order by lower(p.username)) from public.blocks b join public.profiles p on p.id = b.blocked where b.blocker = auth.uid()), '[]'::jsonb)) $$;

create function public.challenge(p_user uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); mx int := (private.async_rules() ->> 'max')::int; gid uuid;
begin
  if private.blocked(me, p_user) or not exists (select 1 from public.friends where status = 'accepted' and ((a = me and b = p_user) or (a = p_user and b = me))) then raise exception 'You can only challenge a friend'; end if;
  if private.playing(me, p_user) then raise exception 'You two already have a game going'; end if;
  if private.busy(me) >= mx then raise exception 'You have % games going. Finish one first', mx; end if;
  if private.busy(p_user) >= mx then raise exception 'They have too many games going'; end if;
  gid := private.new_game(me, p_user, false, 'invited'); perform private.notify(p_user, 'invite', gid);
  return gid;
end $$;
create function public.challenge_respond(p_game uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); g public.games;
begin
  select * into g from public.games where id = p_game and status = 'invited' and p1 = me for update; if not found then raise exception 'That invite is gone'; end if;
  if not p_accept then delete from public.games where id = p_game; return; end if;
  update public.games set status = 'active', turn_at = now(), updated_at = now() where id = p_game; perform private.notify(g.p0, 'turn', p_game);
end $$;
create function public.game_forfeit(p_game uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); g public.games;
begin
  select * into g from public.games where id = p_game and me in (p0, p1) for update; if not found then return; end if;
  if g.status = 'invited' then delete from public.games where id = p_game;
  elsif g.status = 'active' then perform private.finish(p_game, (case when g.p0 = me then 1 else 0 end)::smallint, 'forfeit'); end if;
end $$;
create function public.queue_join() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me(); mx int := (private.async_rules() ->> 'max')::int; gid uuid;
begin
  if private.busy(me) >= mx then raise exception 'You have % games going. Finish one first', mx; end if;
  gid := private.try_match(me);
  if gid is not null then return jsonb_build_object('game', gid); end if;
  insert into public.queue (user_id, rating) select me, rating from public.profiles where id = me on conflict (user_id) do nothing;
  return jsonb_build_object('game', null);
end $$;
create function public.queue_leave() returns void language sql security definer set search_path = '' as $$ delete from public.queue where user_id = auth.uid() $$;
-- Your games: open invites and live games, plus the last week's finished ones; whose move it is; whether you are in the queue
create function public.my_games() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('queued', exists (select 1 from public.queue where user_id = auth.uid()), 'rules', private.async_rules(),
    'games', coalesce((select jsonb_agg(x.j order by x.ord, x.at desc) from (
      select g.updated_at as at, case when g.status = 'done' then 2 when g.status = 'invited' then 0 else 1 end as ord,
        jsonb_build_object('id', g.id, 'me', case when g.p0 = auth.uid() then 0 else 1 end, 'status', g.status, 'rated', g.rated, 'rules', g.rules, 'state', g.state, 'turn', g.turn, 'forms', g.forms,
          'turn_at', g.turn_at, 'winner', g.winner, 'reason', g.reason, 'delta', g.delta,
          'sent', exists (select 1 from public.game_plans pl where pl.game_id = g.id and pl.turn = g.turn and pl.user_id = auth.uid()),
          'opp', jsonb_build_object('id', o.id, 'username', o.username, 'colors', o.colors, 'rating', o.rating)) as j
      from public.games g join public.profiles o on o.id = case when g.p0 = auth.uid() then g.p1 else g.p0 end
      where auth.uid() in (g.p0, g.p1) and (g.status <> 'done' or g.updated_at > now() - interval '7 days')
      order by g.updated_at desc limit 40) x), '[]'::jsonb)) $$;
create function public.push_register(p_kind text, p_endpoint text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  delete from public.push_subs where endpoint = p_endpoint or id in (select id from public.push_subs where user_id = me order by id desc offset 7);
  insert into public.push_subs (user_id, kind, endpoint) values (me, p_kind, p_endpoint);
end $$;
create function public.push_unregister(p_endpoint text) returns void language sql security definer set search_path = '' as $$
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid() $$;
-- Apple's rule: an account can be deleted in the app. Rated games in progress are forfeited first, then the user row goes and everything hangs off it
create function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); g record;
begin
  if u is null then raise exception 'Sign in first'; end if;
  for g in select id, p0 from public.games where status = 'active' and rated and u in (p0, p1) loop
    perform private.finish(g.id, (case when g.p0 = u then 1 else 0 end)::smallint, 'forfeit'); end loop;
  delete from public.profiles where id = u; delete from auth.users where id = u;
end $$;

/* ---------- the edge function's doors (service role only) ---------- */
create function public.srv_deal(p_game uuid, p_turn int, p_forms jsonb, p_los int) returns void language sql security definer set search_path = '' as $$
  update public.games set forms = p_forms, state = jsonb_set(state, '{los}', to_jsonb(coalesce((state ->> 'los')::int, p_los)))
   where id = p_game and turn = p_turn and status = 'active' and forms is null $$;
create function public.srv_plan(p_game uuid, p_turn int, p_user uuid, p_plan jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare g public.games; n int; o uuid;
begin
  select * into g from public.games where id = p_game for update;      -- one at a time, so two plans landing together both count
  if not found or g.status <> 'active' or g.turn <> p_turn or p_user not in (g.p0, g.p1) then return 0; end if;
  insert into public.game_plans (game_id, turn, user_id, plan) values (p_game, p_turn, p_user, p_plan) on conflict do nothing;
  select count(*) into n from public.game_plans where game_id = p_game and turn = p_turn;
  o := case when g.p0 = p_user then g.p1 else g.p0 end;      -- first plan in: tell the other player, unless this turn already told them
  if n = 1 and not exists (select 1 from public.push_outbox where user_id = o and game_id = p_game and created_at >= g.turn_at) then perform private.notify(o, 'turn', p_game); end if;
  return n;
end $$;
create function public.srv_plans(p_game uuid, p_turn int) returns jsonb language sql security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(user_id, plan), '{}'::jsonb) from public.game_plans where game_id = p_game and turn = p_turn $$;
-- both plans are in and the play has been run: record it, move the game on, end it if it is over. False if someone else got there first
create function public.srv_resolve(p_game uuid, p_turn int, p_play jsonb, p_after jsonb, p_over boolean, p_winner smallint, p_reason text, p_tell uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if not found or g.status <> 'active' or g.turn <> p_turn then return false; end if;
  insert into public.game_plays (game_id, turn, play) values (p_game, p_turn, p_play);
  delete from public.game_plans where game_id = p_game;
  update public.games set state = p_after, turn = turn + 1, forms = null, turn_at = now(), reminded = false, updated_at = now() where id = p_game;
  if p_over then perform private.finish(p_game, p_winner, p_reason); elsif p_tell is not null then perform private.notify(p_tell, 'turn', p_game); end if;
  return true;
end $$;
create function public.srv_kv(p_key text, p_value jsonb default null) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if p_value is not null then insert into private.kv (key, value) values (p_key, p_value) on conflict (key) do nothing; end if;
  return (select value from private.kv where key = p_key);
end $$;
create function public.srv_outbox() returns jsonb language sql security definer set search_path = '' as $$
  with o as (update public.push_outbox set sent = true where not sent returning user_id, kind, game_id)
  select coalesce(jsonb_agg(jsonb_build_object('kind', o.kind, 'game', o.game_id, 'sub', s.kind, 'endpoint', s.endpoint)), '[]'::jsonb) from o join public.push_subs s on s.user_id = o.user_id $$;
create function public.srv_drop_sub(p_endpoint text) returns void language sql security definer set search_path = '' as $$ delete from public.push_subs where endpoint = p_endpoint $$;

/* ---------- every 10 minutes: reminders, time-outs, old invites, the queue; and a nudge to the function whenever there is something to send ---------- */
create function private.kick() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(url := 'https://uksgncqhstamacsyynim.supabase.co/functions/v1/online', body := '{"action":"flush"}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb);
  return null;
exception when others then return null;
end $$;
create trigger push_outbox_kick after insert on public.push_outbox for each statement execute function private.kick();
create function private.sweep() returns void language plpgsql security definer set search_path = '' as $$
declare g public.games; a boolean; b boolean; q record;
begin
  for g in select * from public.games where status = 'active' and turn_at < now() - make_interval(hours => least((rules ->> 'remind')::int, (rules ->> 'hours')::int)) loop
    a := exists (select 1 from public.game_plans where game_id = g.id and turn = g.turn and user_id = g.p0);
    b := exists (select 1 from public.game_plans where game_id = g.id and turn = g.turn and user_id = g.p1);
    if g.turn_at < now() - make_interval(hours => (g.rules ->> 'hours')::int) then
      perform private.finish(g.id, (case when a and not b then 0 when b and not a then 1 else null end)::smallint, case when a = b then 'expired' else 'timeout' end);
    elsif not g.reminded then
      update public.games set reminded = true where id = g.id;
      if not a then perform private.notify(g.p0, 'remind', g.id); end if; if not b then perform private.notify(g.p1, 'remind', g.id); end if;
    end if;
  end loop;
  delete from public.games where status = 'invited' and created_at < now() - interval '7 days';
  delete from public.push_outbox where created_at < now() - interval '2 days';
  for q in select user_id from public.queue order by joined_at loop
    if exists (select 1 from public.queue where user_id = q.user_id) then perform private.try_match(q.user_id); end if; end loop;
end $$;
select cron.schedule('turkey-bowl-sweep', '*/10 * * * *', 'select private.sweep()');

/* ---------- who may call what ---------- */
revoke execute on function private.cfg_int, private.async_rules, private.me, private.blocked, private.busy, private.playing, private.bad_name, private.notify, private.new_game, private.finish, private.try_match, private.kick, private.sweep from public, anon, authenticated;
revoke execute on function public.set_profile, public.friend_request, public.friend_respond, public.friend_remove, public.block_user, public.unblock_user, public.my_friends, public.challenge, public.challenge_respond,
  public.game_forfeit, public.queue_join, public.queue_leave, public.my_games, public.push_register, public.push_unregister, public.delete_account from public, anon;
grant execute on function public.set_profile, public.friend_request, public.friend_respond, public.friend_remove, public.block_user, public.unblock_user, public.my_friends, public.challenge, public.challenge_respond,
  public.game_forfeit, public.queue_join, public.queue_leave, public.my_games, public.push_register, public.push_unregister, public.delete_account to authenticated;
revoke execute on function public.srv_deal, public.srv_plan, public.srv_plans, public.srv_resolve, public.srv_kv, public.srv_outbox, public.srv_drop_sub from public, anon, authenticated;
grant execute on function public.srv_deal, public.srv_plan, public.srv_plans, public.srv_resolve, public.srv_kv, public.srv_outbox, public.srv_drop_sub to service_role;
