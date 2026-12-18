# Online: accounts, friends, play by turns

One page. What is built, where it lives, and the choices made.

## Shape

- **Client**: `play/index.html` only, no SDK. Auth and data go through Supabase's REST endpoints with `fetch`. One extra file, `play/sw.js`, because a push notification needs a service worker.
- **Database**: Postgres tables with row-level security. Everything a player changes goes through a checked SQL function (RPC); there are no direct table writes from the phone.
- **One edge function, `online`**: deals formations, stores plans, runs the play, sends pushes. It loads the sim from `play/index.html` at a pinned commit (`SIM_REF`, raw GitHub; the DOM-free core above the UI section), so the server runs the game's own code and a balance change reaches it only when `SIM_REF` is bumped.
- **A cron job** (every minute, in SQL): reminders, a nudge to the function when a turn's time is up, pairing the queue.

Offline play, vs. computer, pass-and-play, room codes and the tournament never touch any of this.

## Accounts

- Sign in with Apple only (Supabase OAuth redirect on the web; native sign-in in the iOS app, which hands its token over). No email sign-in, so no mail service is needed; Android and PC players need an Apple ID to play by turns (decided 2026-12-08).
- `profiles`: username (3-14 letters and digits, the game's pixel font has no underscore; unique ignoring case; word filter), team colours (one of the eight squad colour sets), rating, games, wins. Anyone signed in can read profiles; only `set_profile()` writes one.
- **Delete account** (Settings): `delete_account()` removes the auth user; every table hangs off it with `on delete cascade`, so profile, friends, blocks, games, plans, plays, queue entry and push subscriptions go with it. An opponent's copy of a shared game goes too.
- Analytics: once signed in, events carry `account_id` in `data`.

## Friends

`friends(a, b, status)`, `blocks(blocker, blocked)`. RPCs: `friend_request(username)`, `friend_respond`, `friend_remove`, `block_user`, `unblock_user`. An invite link is `?friend=<username>`: opening it signed in sends the request. Anyone can be challenged by username (`challenge_name`), friend or not; friends can also be picked from the list. A player can report a username by account ID with `report_username(p_user)`. Only admins can read `username_reports`, which records the name and timestamp at submission. Reports are deduplicated by reporter, target and name, with a limit of 20 per reporter per day. A block removes the friendship and any open game invites, and a blocked pair can't invite, challenge or be matched; the blocked side just sees "No such player".

## Play by turns

- `games`: two players, status (`invited`, `active`, `done`), the rules it started with, state (score, possession, down, ball, offensive downs used by each side), turn number, the two formations for this turn, when the turn started.
- `game_plans`: one row per player per turn. RLS lets a player read only their own row; the function writes them. **The opponent's plan is unreadable until the play is resolved**, at which point both plans are copied into `game_plays` (readable by the two players) and the plan rows are deleted.
- **A turn**: the server deals one offensive and one defensive formation for the down; both players see both lineups and each sends one plan, in any order, whenever they like. The second submission sets `resolving` in the same transaction that stores the plan. The edge function retries a pending resolution when either player opens the game and on the next sweep. Only the first resolution for that turn can commit. The function cleans both plans (positions always come from the dealt formation, numbers clamped), runs `runPlay`, applies the result and deals the next down. Each phone then re-runs the same two plans to replay it and takes the score from the server.
- **Differs from live play**: no formation pick (it would double the number of turns), no clock, no live throw. The challenger plays the PIE roster, the other GRAVY, shown in each player's colours.
- **Ends**: first to `asyncTds` touchdowns (2), or when each side has run `asyncDowns` offensive downs (20): most touchdowns wins, level is a draw.
- **Time** (decided 2026-12-12): `asyncTurnHours` (24) per turn. Pushes: "your move" when the turn starts, then with 2 hours left, then with 10 minutes left (to whoever has not sent a plan).
- **Missed turn**: when the time is up with one plan missing, the function (action `expire`) settles it. Offense missed: the down is used with no gain. Defense missed: the offense gets ten yards and the same down again (a first down if that reaches the marker, a touchdown if it reaches the end zone). Two missed turns in a row by the same player: they surrender (reason `timeout`, rated as a loss). Both missed: the first time nothing happens and the same turn gets 24 more hours; a second time in a row ends the game a draw (reason `expired`, no rating change). Opening a game whose time is up settles it on the spot, so the sweep is not the only way in.
- **Limit**: `asyncMaxGames` (10) games or invites at once.
- The drive settings `driveDowns` and `startYard` also stay fixed for each game. All settings (`asyncRemindHours` is no longer used) are admin settings (`game_config`, profile `live`), read when a game starts and kept for that game.

## Matchmaking and rating

"Find random opponent" joins `queue`. A join pairs with the longest-waiting player (first come, first served, no rating window; decided 2026-12-12) who is not blocked either way and not already in a game with you. A search gives up after 48 hours (with a push). Matched games are rated: Elo, K = 32, start 1000, a draw counts half. Friend games are unrated.

## Notifications

- `push_subs` holds a browser push subscription or an Apple device token per device. Events that notify: your turn, play resolved, invite, reminder, game over.
- **Web push** is sent without a payload (only a signed VAPID header, no encryption library): the service worker shows "Your move in Turkey Bowl" and opens Your games. The VAPID key pair is generated inside the function on first use and never leaves the server; the page asks the function for the public half.
- **iOS native**: the wrapper calls `window.turkeyBowlPushToken(token)`; the function sends through APNs when the four `APNS_*` secrets exist. Until then that path is skipped.

## Rolling out online reliability

Before applying `20261218_online_reliability.sql`, set the callback URL for that database. Replace the example URL with the full address of its own online function. For isolated tests use a local callback or a pg_net stub.

```sql
insert into private.kv (key, value)
values ('online_url', to_jsonb('http://127.0.0.1:54321/functions/v1/online'::text))
on conflict (key) do update set value = excluded.value;
```

Apply the migration first, then promptly deploy the matching edge function. The existing `SIM_REF` works with this migration. New games keep the old goal-line and midfield rules until a compatible sim is pinned and `once_per_drive` in `private.kv` is set to JSON true. Existing games retain the rules saved at creation.

Each push has a separate outbox row per subscription. Workers claim eight deliveries at a time with a two-minute lease. A successful provider response marks that delivery sent. Temporary failures back off from one to 32 minutes. The sweep discards obsolete turn reminders and removes records after two days. A worker crash after sending but before acknowledging can cause a repeat delivery.

Run `supabase/tests/online_reliability.sql` against a disposable database with the migrations applied and empty online tables. It rolls back test data, including simulated deadlines and account cleanup. The private activity table keeps last-play timestamps after game history expires. Backfill uses surviving games.

## Activating the revised gameplay rules

After the web game and the function with a compatible simulation are live, verify the function's effective `SIM_REF`. If an environment override exists, set it to the merged commit containing `driveRulesVersion: 2`. Run the isolated online suite against that same pin before enabling the flag.

Once approved, enable the new behavior for newly created games:

```sql
insert into private.kv (key, value) values ('once_per_drive', 'true'::jsonb)
on conflict (key) do update set value = excluded.value;
```

Existing games retain the previous goal-line and midfield rules for both simulation and playback. Turning the flag off applies to future games. Keep a compatible simulation pinned while any game uses the new rules.

## Checked

Use the isolated online runner from the review-checks changes with two disposable accounts to replay a full game. See tools/tests/README.md for setup. Previous manual checks covered two phones at 390 px, sign-in, usernames, friend requests, challenges, a 40-down game, matchmaking, Elo, blocks, reminders, timeout and draw rules, and account deletion.

## Left to configure by hand

Apple sign-in (Services ID, key, Supabase provider), the auth redirect URLs, and the APNs key. Steps are in the hand-off summary.
