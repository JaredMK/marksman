-- Games played before signing in carry over (decided 2026-12-15). A device's Player ID (analytics player_id) is linked to the account the
-- first time someone signs in on it; the account's stats then count every finished game that Player ID logged, before and after.
-- First sign-in wins: a later account on the same device does not take its history. Deleting the account deletes its links.
create table public.device_links (
  player_id text primary key check (char_length(player_id) between 8 and 64),
  account_id uuid not null references public.profiles(id) on delete cascade,
  linked_at timestamptz not null default now());
create index device_links_account on public.device_links (account_id);
alter table public.device_links enable row level security;
revoke all on public.device_links from anon, authenticated;

create function public.link_device(p_player_id text) returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := private.me();
begin
  if p_player_id is null or char_length(p_player_id) not between 8 and 64 then return false; end if;
  if (select count(*) from public.device_links where account_id = me) >= 20 then return false; end if;
  insert into public.device_links (player_id, account_id) values (p_player_id, me) on conflict (player_id) do nothing;
  return exists (select 1 from public.device_links where player_id = p_player_id and account_id = me);
end $$;

-- the signed-in player's record outside play by turns: finished games from their linked devices, and anything logged while signed in
create function public.my_stats() returns jsonb language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() as id),
  ends as (
    select e.game_id, e.data from public.events e, me
     where e.type = 'game_end' and e.game_id is not null and coalesce((e.data ->> 'finished')::boolean, false)
       and not coalesce((e.data ->> 'dev')::boolean, false) and not coalesce((e.data ->> 'by_turns')::boolean, false)
       and (e.player_id in (select player_id from public.device_links where account_id = me.id) or e.data ->> 'account_id' = me.id::text)),
  g as (
    select distinct on (x.game_id) x.game_id, x.data ->> 'winner' as winner, s.data ->> 'mode' as mode, s.data ->> 'difficulty' as level, x.data ? 'tournament_id' as tour
      from ends x left join public.events s on s.game_id = x.game_id and s.type = 'game_start' order by x.game_id),
  bowls as (
    select t.data ->> 'difficulty' as level from public.events t, me
     where t.type = 'tournament_end' and coalesce((t.data ->> 'won')::boolean, false) and not coalesce((t.data ->> 'dev')::boolean, false)
       and (t.player_id in (select player_id from public.device_links where account_id = me.id) or t.data ->> 'account_id' = me.id::text))
  select jsonb_build_object(
    'quick', jsonb_build_object('played', count(*) filter (where mode = 'cpu' and not tour), 'won', count(*) filter (where mode = 'cpu' and not tour and winner = 'me')),
    'live', jsonb_build_object('played', count(*) filter (where mode = 'online'), 'won', count(*) filter (where mode = 'online' and winner = 'me')),
    'pass', count(*) filter (where mode = 'same_phone'),
    'bowls', (select count(*) from bowls)) from g $$;

revoke execute on function public.link_device, public.my_stats from public, anon;
grant execute on function public.link_device, public.my_stats to authenticated;
