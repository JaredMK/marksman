-- Disposable database only. All changes, including pg_net requests, roll back.
begin;
set local plpgsql.check_asserts = on;
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  c uuid := gen_random_uuid();
  gid uuid;
  initial jsonb;
  delivery jsonb;
  retry_id bigint;
begin
  insert into auth.users(id, created_at) values (a, now() - interval '2 years'),
    (b, now() - interval '2 years'), (c, now() - interval '2 years');
  insert into public.profiles(id, username) values (a, 'TeamA001'), (b, 'TeamB002');
  gid := private.new_game(a, b, false, 'active');
  -- Age the fixture as though it finished 100 days ago.
  update public.games set status = 'done', updated_at = now() - interval '100 days' where id = gid;
  update private.player_activity set last_played_at = now() - interval '100 days' where user_id in (a,b);
  perform private.retain();
  assert not exists (select 1 from public.games where id = gid);
  assert (select count(*) from auth.users where id in (a,b)) = 2, 'recent players lost with game history';
  assert not exists (select 1 from auth.users where id = c), 'inactive account survived';

  perform set_config('request.jwt.claim.sub', a::text, true);
  perform public.report_username(b);
  perform public.report_username(b);
  update public.profiles set username = 'Revised002' where id = b;
  assert (select count(*) from public.username_reports where reporter = a and reported = b and username = 'TeamB002') = 1;
  assert not has_table_privilege('anon', 'public.username_reports', 'select');
  assert not has_table_privilege('authenticated', 'public.username_reports', 'insert');
  assert not has_function_privilege('authenticated', 'public.srv_ack_push(bigint,integer,text)', 'execute');

  gid := private.new_game(a, b, true, 'active');
  select state into initial from public.games where id = gid;
  assert public.srv_plan(gid, 1, a, '{"original":true}') = 1;
  assert public.srv_plan(gid, 1, a, '{}') = 1;
  assert (public.srv_plans(gid,1) -> a::text ->> 'original')::boolean, 'duplicate changed plan';
  assert public.srv_player_view(gid,c) is null;
  assert not has_function_privilege('authenticated', 'public.srv_player_view(uuid,uuid)', 'execute');
  assert (public.srv_player_view(gid,a)->>'sent')::boolean;
  assert not (public.srv_player_view(gid,b)->>'sent')::boolean;
  assert public.srv_plan(gid, 1, b, '{}') = 2;
  assert (public.my_games() #>> '{games,0,resolving}')::boolean;
  assert (public.my_games() #>> '{self,id}')::uuid = a;
  assert public.srv_expired() ? gid::text, 'both plans ready but sweep cannot retry';
  assert public.srv_resolve(gid, 1, '{}', initial, false, null, null, null);
  assert not public.srv_resolve(gid, 1, '{}', initial, false, null, null, null), 'turn committed twice';
  assert not (public.my_games() #>> '{games,0,resolving}')::boolean;
  assert (public.srv_player_view(gid,a) #>> '{game,turn}')::int = 2;
  assert (public.srv_player_view(gid,a) #>> '{last,turn}')::int = 1;
  assert not (public.srv_player_view(gid,a)->>'sent')::boolean;

  update public.games set turn_at = now() - interval '8 days' where id = gid;
  assert public.srv_plan(gid, 2, a, '{}') = 0, 'past-deadline submission accepted';
  perform public.srv_again(gid, 2, initial || '{"both":1}');
  assert (select state->>'both' = '1' and turn_at = now() from public.games where id = gid);
  assert not public.srv_resolve(gid, 2, '{"missed":"both"}', initial, true, null, 'expired', null), 'stale timeout ended renewed turn';
  update public.games set turn_at = now() - interval '8 days' where id = gid;
  assert public.srv_resolve(gid, 2, '{"missed":"both"}', initial, true, null, 'expired', null);
  assert (select status = 'done' and winner is null and reason = 'expired' from public.games where id = gid);

  -- A queued player can fill the last slot with a direct challenge before the sweep.
  insert into auth.users(id) values (c);
  insert into public.profiles(id, username) values (c, 'TeamC003');
  update public.game_config set settings = '{"asyncMaxGames":1}' where profile = 'live';
  if not found then insert into public.game_config(profile, settings) values ('live', '{"asyncMaxGames":1}'); end if;
  perform public.queue_join();
  gid := public.challenge(b);
  insert into public.queue(user_id, rating) values (c, 1000);
  assert private.try_match(a) is null, 'initiating player exceeded capacity';
  perform public.game_forfeit(gid);
  gid := private.try_match(a);
  assert gid is not null, 'free players were never matched';
  assert private.try_match(a) is null, 'stale sweep row started a second game';

  perform public.push_register('web','https://push.example.invalid/a');
  perform public.push_register('web','https://push.example.invalid/b');
  perform private.notify(a,'friend',null);
  perform private.notify(a,'friend',null);
  delivery := public.srv_outbox();
  assert jsonb_array_length(delivery) = 4, 'lost concurrent notifications to same endpoint';
  assert public.srv_outbox() = '[]'::jsonb, 'duplicate lease';
  retry_id := (delivery->0->>'id')::bigint;
  perform public.srv_ack_push(retry_id, 1, 'retry');
  perform public.srv_ack_push((delivery->1->>'id')::bigint, 1, 'sent');
  assert (select count(*) from public.push_outbox where user_id = a and sent) = 1;
  assert public.srv_outbox() = '[]'::jsonb, 'missing backoff';
  update public.push_outbox set available_at = now() where id = retry_id;
  perform private.sweep();
  delivery := public.srv_outbox();
  assert jsonb_array_length(delivery) = 1 and (delivery->0->>'attempt')::int = 2;
  perform public.srv_ack_push(retry_id, 1, 'sent');
  assert not (select sent from public.push_outbox where id = retry_id), 'stale worker completed a newer lease';
  perform public.srv_ack_push(retry_id, 2, 'sent');
  assert (select sent from public.push_outbox where id = retry_id);

  update public.games set turn_at = now() - interval '23 hours 55 minutes',
    rules = rules || '{"hours":24}' where id = gid;
  perform private.sweep();
  assert (select count(*) = 2 from public.push_outbox where user_id = a and game_id = gid and kind = 'last'),
    'missing imminent deadline reminder';
  perform public.srv_plan(gid, 1, a, '{}');
  perform private.sweep();
  assert not exists (select 1 from public.push_outbox where user_id = a and game_id = gid and kind = 'last'),
    'obsolete reminder still pending';
end $$;
rollback;
