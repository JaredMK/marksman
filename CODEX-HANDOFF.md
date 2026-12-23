# Codex handoff: Turkey Bowl '94

Opened by Claude on 2026-12-18. Updated by Codex on 2026-12-23 for the handoff back to Claude/Fable. Rules are in `AGENTS.md`; read that first. Deep background (architecture, Supabase internals, gotchas) is in `HANDOFF.md` from 2026-12-08. Some of its "open questions" and "unmerged" notes are out of date; this file wins.

Live site: https://jaredmk.github.io/marksman/play/ (beta: `/beta/`). Deploys from `main` via GitHub Pages.

## 1. What the game is

A free retro (1994 pixel-art) backyard Thanksgiving football **strategy** game by JarHead Labs. You pick a formation, draw routes and defensive jobs, and out-guess the other side. It is decided by skill, not dice (`analysis/REPORT.md`). Target platform is an iPhone app (Capacitor wrapper), with the web page as the source.

Menu: Quick play (1P vs computer, Easy/Medium/Hard plus a Play button), Turkey Bowl (1P tournament: draft 32 players, bracket, commentary), Play human (2P): challenge a friend or any username, random opponent, Pass & play, live room-code link.

## 2. State of `main` (7d5ae87, verified 2026-12-23)

Live at https://jaredmk.github.io/marksman/play/. GitHub Pages run 51101923921 succeeded for this commit.

- The web game still ships the generated chiptune from #11.
- #21 shipped only First to 1 to Play and Beta. It is an untimed option in Quick Play and Pass & play. An opening touchdown gives the other team a full reply drive. A failed reply gives the opener the win. Once both teams have had possession, the next touchdown breaks a tie. Standard remains the default.
- #22 holds AI picks until the draft room fills and shows the whole round in a sortable stat table. Pages is green. Codex has not playtested this change.
- The fingerprint measured on the #21 release was `12800 plays 27f0a385a0e1364e8f3011813e7eadbd9c37af73`. #17 has a different draft baseline. Check out the exact commit before comparing.
- Supabase last reported state remains migrations 20261207, 20261208, 20261212 and 20261215, online edge v8, sweep and retention cron, Apple provider and APNs configured. Codex made no changes to Supabase production, Apple Developer, or App Store Connect and did not recheck their live settings.

## 3. Decisions Jared made (don't reopen without him)

- Merges go through PRs. Jared merges, or says "merge".
- Live throw is ON for both `live` and `beta` profiles.
- Server sim pinned via `SIM_REF` (raw GitHub commit).
- Retention: finished games 90 days, idle accounts 1 year (admins kept).
- 0-0 draws in turn games are allowed for now.
- Sign in with Apple only for play by turns. The admin page still uses an email magic link.
- Play by turns rules: menu = Quick play 1P / Turkey Bowl 1P / Play human 2P. Missed turn: offense loses the down, defense gives 10 yards and the same down. Two misses in a row = surrender. Both miss = 24 h more, then a draw. Pushes at turn start, 2 h left, 10 min left. Keep the name "Pass & play".
- Games played on a device before sign-in carry over to the first account on that device.
- 2026-12-18/19: Jared set aside the #19 starter-play, short-match, and replay-coach prototype. He approved First to 1 separately and asked to release it to the website.
- 2026-12-19 onward: Jared said the live music feels wrong and the five original music demos also missed. Replacement remains undecided. Existing candidates to audition include HoliznaCC0's Americana and Breath, Joth's Funked Up, and Kevin MacLeod's Cold Funk and Porch Blues. Verify each source license before bundling.
- App icon: turkey holding a big football tucked against its belly (drawn by `app/scripts/make-icons.js`; the in-game turkey is unchanged).

## 4. Open work, in priority order

1. Audit the game as a player and a maintainer. Start from the live build and separate findings from proposed PR behavior. Review onboarding, route drawing, defensive assignments, difficulty and fairness, clock/scoring, match pacing, First to 1, draft, replays, music/SFX, touch and accessibility, and offline/online modes. Verify what matters in a browser or with the sim fixtures. Label hypotheses and real-device checks separately.
2. #13–#17 are a stack on #12. #13 protects saves and fixes analytics retries. #14 adds local offline checks and an isolated online runner. #15 adds key-moment replay, coalesced preview work and notification handoffs. #16 addresses retention, stuck turns, push retries, stable forfeits, and username reports. #17 fixes goal-line scoring, clock expiry, repeated first downs, and AI zone limits. Reconcile with live #21 and #22 before proposing merges. Prioritize the account deletion review in #16. Its backfill only knows surviving games, so review how already-purged activity is handled before enabling deletion on production.
3. #12 is the original handoff. #19 is a declined prototype for reference. #20 is superseded for the web by #21. Do not roll either prototype or duplicate change into main. Approved merges still go through PRs.
4. #10 is the iOS backup. #18 adds release prep and verified unsigned simulator screenshots/build on the draft stack. Physical iPhone testing remains open for native Apple sign-in, push, full two-phone game, haptics, save/resume, and audio. Keep Capacitor for now. Compare Safari and the app on the oldest supported iPhone while dragging routes, locking in against Hard CPU, and watching a tournament-final replay before considering a native renderer.
5. Music replacement awaits Jared's choice. The local Music Playtest.html contains the original demos and copyable feedback. The existing-track shortlist is a starting point, without a selection or integration decision. Audition source recordings with snaps and whistles rather than assuming the license or production mix.
6. The isolated production-shaped Supabase run, signed entitlements, and store submission remain open. The checked-in production-targeted online script on main should not be run against live accounts for this audit. Use the isolated runner on #14 and fixtures or mocks. The owner's separate Mac checkout contains pre-existing local work and is behind. Preserve it.

## 5. Dates and things that expire

- Prior handoff estimates the Supabase Apple client secret expires around 2027-06-13. Its status and expiry were not reverified by Codex. Confirm the actual expiry before planning the rotation.
- Earlier advice to rotate the Apple sign-in/APNs signing key is still open. If Jared proceeds, update the dependent Supabase Apple and APNs settings under his authorization.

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

### 2026-12-18: Prepare iOS for device testing
- Asked: Implement the code review recommendations.
- Done: Fixed packaged privacy and invite links, added an explicit native alerts flow and notification tap handling, separated distribution and development push entitlements, and updated release materials. Captured five new RGB screenshots from the integrated simulator build. PR #18 (open), incorporating the app backup from PR #10.
- Prod changes: none. No App Store Connect or Apple Developer changes.
- Checks: Capacitor sync, unsigned Xcode Release simulator build, Swift syntax, property lists, and all five 1320 × 2868 screenshots PASS.
- Open: Verify signed entitlements, native Apple sign-in, notification permission and delivery, and a full two-phone game on physical iPhones before submission.

### 2026-12-18: Playtest a shorter Quick Play
- Asked: Mock up editable starter plays, a short match and replay coaching so Jared can test them before implementation.
- Done: Built an offline HTML preview that uses the simulator from PR #17. It includes one drive per side, the full timed match, starter calls on both sides of the ball, route editing and situational cues. PR #19 (open for evaluation).
- Prod changes: none.
- Checks: fingerprint unchanged from PR #17, tutorial PASS, monkey PASS, offline preview PASS through a route edit, both possessions, coaching, a rematch and the full-match entry.
- Open: none. Jared declined the prototype changes.

### 2026-12-18: First to 1 with an opening reply
- Asked: Set aside the Quick Play prototype and add a first-touchdown win option where both teams get a possession.
- Done: Added an untimed First to 1 option to Quick Play and Pass & play. An opening touchdown gives the other team a reply drive. A failed reply ends the game, and an answering touchdown sets up next-score-wins. Saved games retain the reply state. PR #20 (open), based on PR #17.
- Prod changes: none.
- Checks: fingerprint unchanged, syntax and beta parity OK, gameplay rules PASS, First to 1 browser and saved-game checks PASS, pointer input at two phone widths PASS, tutorial PASS, monkey PASS.
- Open: none for the web release. #21 superseded this draft.

### 2026-12-19: Deploy First to 1 to the live site
- Asked: “push it to the site.”
- Done: Ported just First to 1 to the live baseline and merged standalone PR #21 at 2314bdc1c25d6412d9a80234c4ee02fc6211e5e2. This supersedes PR #20 for the web deployment. PR #19 remains a separate prototype.
- Prod changes: GitHub Pages deployed the new untimed local match option to play and beta. Pages run 50455947846 succeeded. The public play page matched the deployed source and a browser verified both setup menus with Supabase stubbed.
- Checks: original live fingerprint 27f0a385a0e1364e8f3011813e7eadbd9c37af73 OK, syntax and beta parity OK, rule and saved-game tests PASS, tutorial PASS, monkey PASS.
- Open: none for the web deployment.


### 2026-12-23: Consolidate the handoff and audit context
- Asked: Give Jared a prompt to hand the project back to Fable and audit the game itself.
- Done: Opened the documentation-only handoff PR #23 and consolidated the release and draft PR logs. Recorded the rejected prototype, undecided music, and the recommendation to profile Capacitor on an actual iPhone before a rewrite. Music audition HTML is a standalone local artifact and had no repository changes.
- Prod changes: none by Codex in this handoff. Independently verified that the separately merged draft change #22 is deployed through green Pages run 51101923921.
- Checks: checked current main, open PRs and Pages status. Earlier check outcomes remain recorded above.
- Open: Jared's priorities after the audit, music selection, and authorization for any follow-up merges or production work.
