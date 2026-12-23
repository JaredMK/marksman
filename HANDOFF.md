# Handoff: Turkey Bowl '94

Written 2026-12-08 at the end of a working session. Repo `JaredMK/marksman`. Live site (GitHub Pages, deploys from `main`): https://jaredmk.github.io/marksman/

Everything below is from that session. I could not hear audio, use a real phone, receive email, or sign in with Apple, so those parts are marked untested.

## 1. Goal

Turkey Bowl '94 is a free retro (1994, pixel-art) backyard Thanksgiving football **strategy** game by JarHead Labs. You pick a formation, draw routes and defensive jobs, and out-guess the other side. `analysis/REPORT.md` is the design argument: the game should be decided by skill, not by dice, and it has been tuned and measured against that.

Modes on `main`: Quick Play vs. the computer (a ladder of levels that unlock), pass-and-play on one phone, live online with a 4-letter room code, and the Turkey Bowl tournament (draft 32 players, bracket, turkey legs, Grandma and Dad commentary).

This session added three things, all still unmerged (section 3): a route-button fix, generated music and sound, and accounts, friends and play by turns (async games with an Elo queue and push notifications).

The game ships as a web page now and is meant to be wrapped for iOS later. The page checks `window.TB_PLATFORM === 'ios'`. No iOS wrapper is in this repo.

## 2. Current state

**On `main` (8829c53, deployed, Pages build green):** the full game as above. Nothing in this session has been merged.

**Done and pushed, not merged:**
- `claude/routes`: route chips, planning preview and simulated path now agree for every preset, spot and formation (mirrored included), and for saved plays reloaded on a mirrored formation. The balance is unchanged. `analysis/13_routes.js` checks 2,340 route calls and found 0 mismatches. `analysis/8_acceptance.js` numbers are identical.
- `claude/audio`: music (title, plan, draft, two-minute tense, final, win and lose jingles) and a full effects set, all Web Audio, with Music and Sound as separate settings, ducking, and iOS unlock on the first tap. It is lint- and measurement-checked only. **No human has listened to it.**
- `claude/online`: client screens in `play/index.html`, `play/sw.js`, `play/manifest.webmanifest` (and `beta/` copies), `supabase/migrations/20261207_online.sql`, `supabase/functions/online/index.ts`, `analysis/ONLINE.md` (the one-page design), `analysis/14_online.js` (server end-to-end test), 5 new admin settings in `admin/index.html`, and `privacy/index.html` updated.

**Already live in production Supabase, ahead of the client (project ref `uksgncqhstamacsyynim`, name "turkey-bowl"):** the tables, RLS, RPCs, the cron job `turkey-bowl-sweep` (every 10 minutes), and edge function `online` (version 2, `verify_jwt` off). Playing by turns is not reachable by players until the client merges. Test accounts were deleted afterwards and all online tables are empty.

**Tested this session (online):**
- Two-phone browser test at 390 px against the real backend: sign-in, name filter and taken-name errors, friend request and accept, challenge and accept, a whole 40-down game (both phones saw the end, no page errors).
- A full game through the function: every replay re-run locally matched the server's result.
- Opponent's plan is unreadable, direct table writes are refused, and the server doors (`srv_*`) are closed to users.
- Queue match, Elo (+16 / -16 at equal ratings), block rules, reminder at 20 h, time-out forfeit, both-silent draw (no rating change), account deletion removing every row.
- Push registration, filtering to known push hosts, and dropping dead addresses.
- Regressions: sim fingerprint unchanged, tutorial and monkey tests pass.

**Untested:** web push to a real browser, the emailed link coming back to the page, the 6-digit code path, Sign in with Apple (web and native), the iOS hooks, saving the five new settings from the admin page (needs an admin login), and the admin's Live throw switch (see section 7).

**Known broken:** nothing known. Caveats are in sections 5 and 6.

## 3. Branches and PRs

No PRs exist. By standing rule, nothing is merged or opened as a PR unless the owner says so.

| Branch | Head | Ahead of main | Status | Before merging |
|---|---|---|---|---|
| `claude/routes` | 5f0cb52 | 1 | done | Run `node analysis/13_routes.js` (exit 0), `node analysis/8_acceptance.js` and the fingerprint. |
| `claude/audio` | 3f7400f | 1 | done, unheard | Someone must listen on a phone: loop seams, ducking, the two-minute tune, jingles, first-tap unlock on iOS. |
| `claude/online` | 510aa64 | 6 | done, partly untested | Owner's manual setup (section 5), then try magic link, push and Apple on real devices. Answer section 7 questions 3 and 4. |
| `claude/wizardly-bardeen-s4flvo` | 5d4510c | 1 | unknown | One commit (2026-12-03, "no tournament screen without a tournament") that is not on main. Check whether it is superseded. |
| `claude/players`, `claude/round-2`, `claude/beautiful-ptolemy-elkx9t` | | 0 | merged or empty | Safe to delete. |

**Merge order I would use:** routes, then audio, then online. `routes` merges cleanly with each of the others. **`audio` and `online` conflict in `play/index.html` in two single lines**, and in `beta/index.html`:
1. The end of `finishPlay()`: keep both `crowdCall(...)` (audio) and `if (isTurns()) turnAfter();` (online).
2. The Settings cover line in `updateUI()`: keep the `Music` button (audio) and the `Account` button (online).

Then regenerate the beta copy with `node tools/sync-beta.js`. After the merge, run the fingerprint and the tutorial and monkey tests. After pushing to main, check the deploy: `gh api "repos/JaredMK/marksman/actions/runs?per_page=1" --jq '.workflow_runs[]|[.head_sha[0:7],.status,.conclusion]|@tsv'`.

## 4. Key decisions

**Stack and layout**
- One self-contained file, `play/index.html` (about 600 KB, no build step, no dependencies except PeerJS from unpkg for live online). `beta/index.html` is the same file plus a `noindex` tag (`tools/sync-beta.js`). The page decides its rules profile (`live` or `beta`) from its path.
- The top of the script is a **DOM-free core**: `CONFIG`, the deterministic sim (`createSim`, `stepSim`, `runPlay`), `advance`, `applyResult`, rosters and teams, and the computer opponent (`AI`). It is exported as `BB` just above `if (typeof document !== 'undefined') (function initUI() {`. Everything below that is UI and lives in a closure, so tests reach it only through `BB.*` hooks.
- **The sim has no random numbers.** The same two plans always give the same play, and a dead-even contest is settled by a coin seeded from the play state. Plans are plain data (`makeOffPlan`, `makeDefPlan`), so an AI, a network peer or a server can produce them. Balance is guarded by a fingerprint of the sim (section 6): it must not change unless balance is meant to change.
- Pixel art is drawn on canvas. Text is rendered by `T()` from a custom 5x7 pixel font (uppercase only, **no underscore**; see `norm()` and the glyph table just above `T()`).

**Rules and admin**
- Admin-tunable rules live in Supabase `game_config` (`profile` live or beta, `settings` jsonb). The page applies them through `RULES.SPEC` (a whitelist with min, max and default). `admin/index.html` edits them (magic-link login, allow-list in table `admins`; its list `GROUPS` must be kept in step with `RULES.SPEC`; `node tools/tests/admin.js` checks that).
- Anonymous analytics go to the insert-only `events` table (`CONFIG.analytics`; the publishable key there is public by design). The `type` column has a CHECK list; do not invent event types without extending it.

**Play by turns (`analysis/ONLINE.md` has the one-page design)**
- Client uses plain `fetch` against Supabase (no SDK) and one extra file `play/sw.js` for push. Everything a player changes goes through a checked SQL function (RPC); there are no direct table writes from phones. RLS is select-only.
- The edge function `online` deals formations, sanitises and stores plans, runs the play, and sends pushes. It **loads the sim from the live site's own `play/index.html`** (cuts the script at the `BB` export and evaluates it), so the server and phones run the same code without a second copy. The 580 KB file is too large to upload through the deploy tool. Trade-off in section 5.
- Plans are never trusted: positions come from the dealt formation and every number is clamped (`clean()` in the function). The opponent's plan is unreadable until the play resolves (RLS: you may only read your own `game_plans` row).
- Async game differs from live play on purpose: no formation pick (it doubles the turns), no clock, no live throw. The challenger plays the PIE roster and the other player GRAVY, each in their chosen squad colour.
- Ends at `asyncTds` (2) touchdowns, or when each side has run `asyncDowns` (20) offensive downs (most touchdowns wins; level is a draw). 24 h per turn with a reminder at 20 h; the player who has not sent a plan forfeits at the limit; if neither has, a draw with no rating change. Up to 10 games at once. These five numbers are admin settings, read from the `live` profile when a game is created and kept for that game.
- Friend games are unrated. Matched games are rated: Elo, K = 32, start 1000, pairing within 200 points (anyone after an hour in the queue).
- Usernames: 3 to 14 letters and digits, unique ignoring case, word filter `private.bad_name()` (leet-normalised). Blocking removes the friendship and open invites, and blocked pairs get "No such player", cannot challenge and are never matched.
- Account deletion (`delete_account()`) forfeits rated games in progress, then deletes the auth user; every table cascades from it. It is reachable from Settings, Account and from Your games, Profile.
- Web push is sent **without a payload** (a signed VAPID header is enough), so no encryption library is needed. The VAPID key pair is generated by the function on first use and stored in `private.kv`. iOS push goes through APNs when the `APNS_*` secrets exist.
- Analytics events carry `account_id` once signed in (and `by_turns` in a turns game). `/privacy/` was updated for email or Apple ID, username, friends, games and notification addresses.

## 5. Next steps, in priority order

1. **Owner answers section 7**, mainly questions 1 to 3.
2. **Listen to `claude/audio`** on a phone and fix what sounds wrong. Then merge `claude/routes`, then `claude/audio` (after review), and check the deploy.
3. **Online configuration** (owner, in the Supabase and Apple dashboards):
   - Supabase Auth, URL configuration: add `https://jaredmk.github.io/marksman/play/` and `/beta/` as redirect URLs.
   - Supabase Auth, email template: show `{{ .Token }}` in the magic-link email so the 6-digit code box works in an installed app (a link opens Safari there).
   - Sign in with Apple, web: App ID with the Sign in with Apple capability, a Services ID, and a key (.p8); enable the Apple provider in Supabase with them. Apple's client secret expires every 6 months, so set a reminder.
   - Sign in with Apple, iOS app: the wrapper handles `window.webkit.messageHandlers.appleSignIn` by signing in natively, then calls `window.turkeyBowlAppleToken(idToken, rawNonce)`. Add the app's bundle ID to the provider's authorised client IDs.
   - Native push: Push Notifications capability, an APNs auth key (.p8), and these function secrets: `APNS_KEY` (the .p8 text), `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_TOPIC` (the bundle ID), and `APNS_HOST=api.sandbox.push.apple.com` for development builds. The wrapper calls `window.turkeyBowlPushToken(hexToken)`.
4. **Real-device checks** of everything marked untested in section 2. Create two fresh throwaway users and run `node analysis/14_online.js` (its header says how). Also save the five new settings once from the admin page.
5. **Merge `claude/online`** (after resolving the two-line conflict, section 3). It is a sim-independent change, so the fingerprint must still match.
6. **Hardening and gaps** (none are blockers):
   - Pin the sim the server uses (section 7, question 3).
   - Data retention for finished async games (section 7, question 4).
   - A friend's invite link is stored in `localStorage` and cleared from the URL on load. If the magic link opens in a different browser than the one that opened the invite, the invite is lost; the player has to type the name.
   - `play/manifest.webmanifest` has no icons, so the page is not installable from it yet. It is a minimal manifest (name, colours, standalone display).
7. **Save the UI test scripts** (section 6, "tests that are not in the repo").
8. **Clean up** the dead branches in section 3.

## 6. Gotchas

**Setup.** No `package.json` and no build. Node and Playwright are all the tests need (`require('playwright')` already works in the cloud container; elsewhere `npm i playwright`). `analysis/lib.js` loads the game by evaluating the script, so analysis scripts run headless.

**Serve locally:** `python3 -m http.server 8766` from the repo root, then open `http://localhost:8766/play/`. (I always served a copy under a `/marksman/` folder to mimic Pages; the repo root should work too but I did not test it.)

**Checks I ran every time** (from the repo root, after any edit to `play/index.html`):
```bash
# syntax of the game's script
awk '/<script>/{f=1;next}/<\/script>/{if(f)exit}f' play/index.html > /tmp/all.js && node --check /tmp/all.js
# keep beta identical to play
node tools/sync-beta.js
```

**The fingerprint** must print `12800 plays 27f0a385a0e1364e8f3011813e7eadbd9c37af73` unless balance is deliberately changed. The script lived only in the session scratchpad, so here it is (save as `analysis/fingerprint.js` and run `node analysis/fingerprint.js`):
```js
const dir = process.argv[2] || __dirname + '/..', L = require(dir + '/analysis/lib.js'), { A, B } = L, crypto = require('crypto'), h = crypto.createHash('sha1'); let n = 0;
for (const oF of B.OFF_FORMS) for (const dF of B.DEF_FORMS) { const of = L.offForm(oF.name), df = L.defForm(dF.name);
  A.OFF_PLAYS.forEach((pl, oi) => { const op = A.offPlan(oi, of, df.pts, L.LOS, L.ON); if (!op) return;
    A.DEF_PLAYS.forEach((dl, di) => { const r = L.run(op, A.defPlan(di, df, of.pts, L.LOS, L.DN), 1, L.LOS, false); h.update(JSON.stringify([r.result, r.events.map(e => [e.type, Math.round(e.t * 1000)]), r.frames.length])); n++; }); }); }
console.log(n, 'plays', h.digest('hex'));
```

**Other scripts:**
- `node analysis/8_acceptance.js [workers] [--robust]` is the balance acceptance. Without `--robust` it rewrites `analysis/out/8_acceptance.md` without section 8, so restore it with `git checkout analysis/out/8_acceptance.md`. `--robust` takes about 25 minutes on 4 cores.
- `node tools/check-routes.js` checks that drawn assignments are obeyed. `analysis/13_routes.js` (on `claude/routes`) is the route-agreement check; `--quick` skips the full sim and also overwrites its out file, so re-run it in full before committing.
- `node analysis/14_online.js` (on `claude/online`) needs two throwaway users, tbtest1@example.com and tbtest2@example.com, with a password you set. Create them in the Supabase dashboard (or by SQL into `auth.users` with every token column set to `''`; NULLs break sign-in). Delete them afterwards through the game's Delete account or `delete_account()`.

**Tests that are not in the repo.** The session's Playwright UI tests (tutorial, monkey, pass-and-play, live online, route buttons, audio, the two-phone online game, and about 100 others) lived in the session's scratchpad and were **not saved**. The ones I leaned on were `tut3`, `t_monkey 7`, the two-phone `ui.js`, and `mm.js` (queue, Elo, block). If they are wanted, they must be rewritten or recovered from the old session. The test hooks they used are in the game: `BB.ui`, `BB.game`, `BB.view`, `BB.toScreen`, `BB.egg`, `BB.tourDbg`, and on the branches `BB.book`, `BB.sfx`, `BB.set`, `BB.act`, `BB.planChanged`.

**When a UI test runs, stub the analytics.** Route `**/rest/v1/events**` to a fake 201 so tests never write to the production `events` table. Do not blanket-stub `**/rest/v1/**` in online tests: it swallows the real RPCs.

**Supabase**
- Secrets: none are in the repo. The publishable key is in `CONFIG.analytics.key` (public, insert-only by RLS). The service role key exists only inside the edge function's environment. The web-push private key lives in table `private.kv` (never exposed to a client); if that row is deleted every saved web subscription stops working until phones re-register. The `APNS_*` values are set as function secrets in the dashboard.
- Auth settings at the time: email on, Apple off, `mailer_autoconfirm` off, signups on.
- The function is deployed with `verify_jwt` off because the publishable key is not a JWT; it checks the bearer token itself. The action `flush` needs no sign-in on purpose (it only sends pushes already queued). A trigger on `push_outbox` calls it through `pg_net`, one call per queued row.
- The function caches the sim for 10 minutes per instance. On a cold start it fetches the whole page (about 350 ms).
- `supabase/migrations/20261207_online.sql` is the consolidated state. The database actually received it as four migrations (`online`, `online_srv_plan`, `online_username_rule`, `online_kick_per_row`); I mirrored each later change into the file by hand, so rebuilding a fresh project from the file should match but is untested.
- The Supabase `execute_sql` tool returns only the last statement's result. To read a result from a `DO` block I raised an exception with it, which also rolls the block back.
- An access token from a deleted account still passes PostgREST until it expires (it just sees nothing). The edge function rejects it.

**Working agreements stated by the owner (still in force):**
- Be concise and plain, no flattery; ask when unsure rather than assume.
- Do not change the simulation unless asked; keep the fingerprint.
- Keep it lean.
- Commit and push before ending a turn.
- Do not open PRs unless asked. "Merge" means pushing to `main`, only when the owner says so.
- The owner's personal details stay out of anything sent to outside services.
- Commits end with `Co-Authored-By` and `Claude-Session` trailer lines.

**Things that tripped me up**
- Route fix edge case: a flipped `go` from Tight's centre spot changed side on reload; `presetRoute` has a `force` parameter and `presetSided` picks the flip that reproduces the saved side.
- The audio tests could not reach `SFX` or `SET` because the UI is in a closure; hence the `BB.sfx`, `BB.set` and `ui.devTune` hooks.
- Lock In refuses a pass nobody can catch in the plan preview (`The pass can't reach #24`). The preview only rebuilds when the plan changes, so a test that sets a plan through data must call `BB.planChanged(false)` before `BB.act.lock()`.
- "Your games" only refreshes every 20 s and when the page becomes visible again. Two phones in a test should force a refresh before looking.
- Two squads can share a colour: in a turns game the second player's squad moves to the next colour, and an away kit is used if they are still too close.

## 7. Open questions for the owner

1. **Live throw:** the admin Live throw switch (`liveThrow` in `game_config`) was never answered: turn it on for `beta` only, or for both profiles? Nothing was changed, so it is whatever the admin currently has.
2. **Merging:** merge `routes`, then `audio`, then `online` straight to `main`, or through PRs? And should `audio` wait for a listening pass first?
3. **Pinning the sim on the server:** the function runs whatever is on the live site, so a future balance change on `main` changes the server's results immediately, while phones that still hold the old page replay the old sim (they take the score from the server, but the replay animation could differ). Options: pin a tagged copy (for example fetch from raw GitHub at a commit or tag, or a Storage object), or accept it and ship balance changes together with a version bump. Which?
4. **Retention:** finished async games and their plays are kept indefinitely (only invites older than 7 days and push-queue rows older than 2 days are purged). Is there a policy to state in `/privacy/` and enforce (for example delete finished games after 90 days and inactive accounts after a year)?
5. **`claude/wizardly-bardeen-s4flvo`:** is that one commit still wanted?
6. **Async balance:** two evenly matched players can finish 0-0 and draw after 20 downs each (my scripted test plans did). Is a draw acceptable, or should it go to a one-down tie-break?
7. **iOS wrapper:** where does it live? This repo has none. I only defined the hooks (`turkeyBowlAppleToken`, `turkeyBowlPushToken`, `webkit.messageHandlers.appleSignIn`). Who writes the native side, and what is the bundle ID?
8. **Test scripts:** do you want the lost Playwright tests rebuilt and committed (for example under `tools/tests/`)?
