# Codex handoff: Turkey Bowl '94

Written 2026-12-18 by Claude (the project coordinator so far) for Codex, which takes over until Jared hands the work back. Rules are in `AGENTS.md`; read that first. Deep background (architecture, Supabase internals, gotchas) is in `HANDOFF.md` from 2026-12-08. Some of its "open questions" and "unmerged" notes are out of date; this file wins.

Live site: https://jaredmk.github.io/marksman/play/ (beta: `/beta/`). Deploys from `main` via GitHub Pages.

## 1. What the game is

A free retro (1994 pixel-art) backyard Thanksgiving football **strategy** game by JarHead Labs. You pick a formation, draw routes and defensive jobs, and out-guess the other side. It is decided by skill, not dice (`analysis/REPORT.md`). Target platform is an iPhone app (Capacitor wrapper), with the web page as the source.

Menu: Quick play (1P vs computer, Easy/Medium/Hard plus a Play button), Turkey Bowl (1P tournament: draft 32 players, bracket, commentary), Play human (2P): challenge a friend or any username, random opponent, Pass & play, live room-code link.

## 2. State of `main` (6ee6c33, 2026-12-15, deploy green)

All merged and live:
- PR #1 route-button fix + no tournament screen after reset.
- PR #3 offline UI tests in `tools/tests/` (tutorial, monkey).
- PR #4/#5 menu tidy (Continue / Discard with "Sure?", Quick play Play button, one top-left Back/Menu button `#backBtn` on all menus), iOS safe-area layout, iOS hooks (audio unlock, `TB_BUZZ` haptics, `TB_INVITE_BASE`).
- PR #2/#6/#8/#9 play by turns: Sign in with Apple only (no email sign-in), friends, challenge any username, random opponent (first come first served, 48 h cap, rated Elo), missed-turn rules, retention, pinned server sim, device games carry over to the account on first sign-in.
- PR #11 music: the generated chiptune (Web Audio, no mp3s, no credits). Jared tried licensed funk and 8-bit tracks and chose this. Separate Music and Sound settings.

Production (Supabase `uksgncqhstamacsyynim`) matches `main`: migrations `20261207_online`, `20261208_retention`, `20261212_missed_turns`, `20261215_device_link` applied; edge function `online` v8; crons `turkey-bowl-sweep` (10 min) and `turkey-bowl-retain` (daily). Apple provider, redirect URLs and `APNS_*` secrets set up by Jared on 2026-12-15.

## 3. Decisions Jared made (don't reopen without him)

- Merges go through PRs. Jared merges, or says "merge".
- Live throw is ON for both `live` and `beta` profiles.
- Server sim pinned via `SIM_REF` (raw GitHub commit).
- Retention: finished games 90 days, idle accounts 1 year (admins kept).
- 0-0 draws in turn games are allowed for now.
- Sign in with Apple only for play by turns. The admin page still uses an email magic link.
- Play by turns rules: menu = Quick play 1P / Turkey Bowl 1P / Play human 2P. Missed turn: offense loses the down, defense gives 10 yards and the same down. Two misses in a row = surrender. Both miss = 24 h more, then a draw. Pushes at turn start, 2 h left, 10 min left. Keep the name "Pass & play".
- Games played on a device before sign-in carry over to the first account on that device.
- Music = generated chiptune (Jared's pick, mood "cozy and warm, 8-bit Thanksgiving family football").
- App icon: turkey holding a big football tucked against its belly (drawn by `app/scripts/make-icons.js`; the in-game turkey is unchanged).

## 4. Open work, in priority order

1. **PR #10 (open): back up `app/` and `appstore/`** (branch `claude/project-thread-l8a9te`, 43 files, no secrets). Until it merges, the iOS wrapper lives only on Jared's Mac (`~/Developer/marksman/app`) and that branch. Ask Jared whether to merge it. It doesn't touch the game.
2. **Jared's Mac checkout is behind `main`** and had old uncommitted edits that `main` already contains. Before he builds in Xcode: `cd ~/Developer/marksman && git stash && git pull && cd app && npm run sync && npm run open`. Ask him whether he has done this before giving other iOS steps.
3. **Real-device test on iPhone** (never done): Sign in with Apple (native), push permission and delivery, a full Play human game between two phones, random-opponent match, missed-turn push timings, haptics, music and sound (loop seams, first-tap unlock). Jared runs it; you write him a short checklist and fix what he reports.
4. **App Store prep** (Jared said "not yet" on 2026-12-12; only on his ask):
   - `appstore/xcode-upload.md` still names the old bundle ID `com.jaredkrosser.turkeybowl94` and the old `~/Documents` path.
   - The 5 screenshots in `appstore/screenshots/` have an alpha channel (App Store Connect rejects it); flatten to 1320x2868 and retake from the current build.
   - Accounts change the store answers: privacy labels (linked user ID), "no accounts" lines in the listing and `/privacy/`, age rating. Usernames + strangers = user-generated content: there is block but no **report** option yet.
   - `aps-environment` is `development`; production builds need `production` and `APNS_HOST` pointing at the production APNs host.
5. **Online UI tests** (tools/tests): not written. They need two throwaway prod users and a machine that can reach `supabase.co` (Claude's cloud sandbox couldn't). `analysis/14_online.js` is the server end-to-end test; its header says how.
6. **Housekeeping:** delete superseded branches (`claude/audio`, `claude/beautiful-ptolemy-elkx9t`, `claude/players`, `claude/round-2`, `claude/routes`, `claude/wizardly-bardeen-s4flvo`, `claude/online`, `claude/tests`) only with Jared's OK. `play/manifest.webmanifest` has no icons.

## 5. Dates and things that expire

- **Apple client secret for Supabase expires around 2027-06-13.** Regenerate it (Jared's Mac, node script, same key) and paste it into Supabase Auth > Apple before then.
- Jared was advised to rotate the Sign in with Apple/APNs key after it was shared in a chat. If he does, the Supabase client secret and the `APNS_KEY`/`APNS_KEY_ID` function secrets must be updated too.

## 6. Environment notes

- Claude's cloud sandbox could not reach `supabase.co`; Jared's Mac can. If you have a Supabase MCP or CLI, still ask before any write to production.
- Building iOS needs Xcode on Jared's Mac. The `app/` folder is untracked on his Mac until PR #10 merges.
- Bundle ID `com.jarheadlabs.turkeybowl94`; Services ID `com.jarheadlabs.turkeybowl94.web`. Capacitor 8; native code in `app/ios/App/App/` (`NativeBridge.swift` = Apple sign-in + push token bridge, `AppDelegate.swift`).
- Page hooks the wrapper calls: `window.turkeyBowlAppleToken(idToken, rawNonce)`, `window.turkeyBowlPushToken(hex)`; the page posts to `webkit.messageHandlers.appleSignIn`. `window.TB_PLATFORM === 'ios'` switches iOS behaviour.

## 7. How to run this as a coordinator

Work the way Claude did: you are the coordinator. You talk to Jared, keep the plan, decide, and review. Subagents do bounded pieces in parallel. Agent files are in `.codex/agents/` (models and efforts are set in each file, which overrides spawn-time values):

| Agent | Model / effort | Use for |
|---|---|---|
| `explorer` | gpt-6-luna / low | Finding code in the 600 KB page, read-only |
| `implementer` | gpt-6.2-sol / high | One scoped change plus the required checks |
| `tester` | gpt-6-luna / medium | Running checks and UI tests, reporting pass/fail |
| `reviewer` | gpt-6.3-astra / high | Independent review of a diff before the PR |

Raise a level only when a task needs it: use `gpt-6.3-astra` / `xhigh` for sim, balance or online-protocol work, and drop to `low` for lookups. Don't spawn agents for a one-line fix you can do yourself.

Per request:
1. Restate the goal in one line. If it can be read two ways, ask Jared one question, with your recommendation.
2. Post a short checklist and keep it current.
3. Fan out: explorers to locate, then one implementer per independent change on its own `codex/<topic>` branch (or worktree). Never let two agents edit `play/index.html` at once; it is one file.
4. Tester runs the checks; reviewer reads the diff. Fix findings.
5. Push, open a PR, give Jared the link and one line on what to test. Append to the session log below.
6. Anything that can't be undone (merge to `main`, production database, App Store, deleting branches) waits for Jared's yes.

## 8. Handing back to Claude

When Jared says he's switching back:
1. Commit and push all work. No uncommitted changes anywhere, including Jared's Mac if you worked there.
2. Update this file: rewrite sections 2 (state of `main`), 4 (open work) and 5 (expiries) so they are true now. Add any new decisions to section 3 with the date.
3. Make sure the session log below lists every PR, every production change (what, when, verified how) and any open question for Jared.
4. Open a PR named "Handoff back to Claude" with those edits (or include them in your last PR) and give Jared its link.

Jared then tells Claude: "Codex is done. Read CODEX-HANDOFF.md on main (or PR <n>) and pick up as coordinator."

## Codex session log

Append one entry per session or PR, newest last. Format:

```
### YYYY-MM-DD: <short title>
- Asked: <what Jared asked, in his words if short>
- Done: <what changed>; PR #n (<merged | open>)
- Prod changes: <none | what, verified how>
- Checks: fingerprint <ok>, tutorial <PASS>, monkey <PASS>
- Open: <questions for Jared, follow-ups>
```

### 2026-12-18: Preserve saves and back off analytics
- Asked: Implement the code review recommendations.
- Done: Tutorial preserves saves, Pass & play confirms replacement, saved TD limits survive reloads, and analytics backs off with a bounded queue. PR #13 (open), stacked on PR #12.
- Prod changes: none.
- Checks: syntax and beta parity OK, original fingerprint OK, tutorial PASS, monkey PASS, save and analytics regression PASS.
- Open: Jared's review and merge approval.

### 2026-12-18: Make game checks repeatable
- Asked: Implement the code review recommendations.
- Done: Added a full offline check command, fingerprint assertion, fixed clock analysis, and isolated online test runner. PR #14 (open).
- Prod changes: none.
- Checks: original fingerprint OK, clock fixture PASS in all three modes, mocked online game and project restrictions PASS.
- Open: Run the online suite on an isolated Supabase project. GitHub rejected adding a new Actions workflow because the credential lacks workflow scope, so the checks run locally.

### 2026-12-18: Review controls and notification handoffs
- Asked: Implement the code review recommendations.
- Done: Added a paused key moment, a result auto-advance setting, frame-coalesced drag previews, and web/native game notification handoffs. PR #15 (open).
- Prod changes: none.
- Checks: JavaScript and service-worker syntax OK. See the integrated checks on the gameplay PR for the browser suites.
- Open: Verify alert permission, delivery, and tap-to-open on an iPhone.

### 2026-12-18: Recover online turns and notifications
- Asked: Implement the code review recommendations.
- Done: Preserved durable account activity, made turn and push processing retriable, stabilized game actions, and added username reports and an admin view. PR #16 (open).
- Prod changes: none.
- Checks: disposable PostgreSQL migration and regression fixtures PASS, Deno typing and stubbed requests PASS, offline game-list regression PASS.
- Open: Set this project's callback URL and apply the migration before deploying the matching edge function, only with Jared's approval. Verify on isolated Supabase first.

### 2026-12-18: Fix scoring, the clock, and drive markers
- Asked: Implement the code review recommendations.
- Done: Secured end-zone possession scores before contact, pending runoff can end a game before the next snap, midfield earns one first down per possession, and CPU zones follow the same limit as the editor. PR #17 (open).
- Prod changes: none.
- Checks: new fingerprint fbb8f4cae13ffe3a1f83cc1e568a93b3154484d6 OK, syntax and beta parity OK, gameplay rules PASS, tutorial PASS, monkey PASS, save and analytics PASS, online-list PASS, key-moment replay smoke test PASS, pinned online rule compatibility PASS with stubbed requests.
- Open: Keep existing online games on their saved rules. Enable the new rules for future online games only after the web release and compatible function pin are live and Jared has approved the production change.

### 2026-12-18: First to 1 with an opening reply
- Asked: Set aside the Quick Play prototype and add a first-touchdown win option where both teams get a possession.
- Done: Added an untimed First to 1 option to Quick Play and Pass & play. An opening touchdown gives the other team a reply drive. A failed reply ends the game, and an answering touchdown sets up next-score-wins. Saved games retain the reply state. PR #20 (open), based on PR #17.
- Prod changes: none.
- Checks: fingerprint unchanged, syntax and beta parity OK, gameplay rules PASS, First to 1 browser and saved-game checks PASS, pointer input at two phone widths PASS, tutorial PASS, monkey PASS.
- Open: Jared's review and merge approval. PR #19 remains a prototype for reference.

### 2026-12-19: Deploy First to 1 to the live site
- Asked: “push it to the site.”
- Done: Ported just First to 1 to the live baseline and merged standalone PR #21 at 2314bdc1c25d6412d9a80234c4ee02fc6211e5e2. This supersedes PR #20 for the web deployment. PR #19 remains a separate prototype.
- Prod changes: GitHub Pages deployed the new untimed local match option to play and beta. Pages run 50455947846 succeeded. The public play page matched the deployed source and a browser verified both setup menus with Supabase stubbed.
- Checks: original live fingerprint 27f0a385a0e1364e8f3011813e7eadbd9c37af73 OK, syntax and beta parity OK, rule and saved-game tests PASS, tutorial PASS, monkey PASS.
- Open: none for the web deployment.
