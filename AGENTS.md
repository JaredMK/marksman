# AGENTS.md: rules for any coding agent in this repo

Turkey Bowl '94 (repo `JaredMK/marksman`). Owner: Jared. Read `CODEX-HANDOFF.md` for the current state, open work and the hand-back steps. `HANDOFF.md` is the older, deeper reference (architecture, Supabase, gotchas); where the two disagree, `CODEX-HANDOFF.md` is newer.

## How to work with Jared
- Be concise and plain. Act like a trusted friend, not a cheerleader. No flattery, no preambles.
- Don't assume. If a request can be read two ways, ask one short question. Give a recommendation with it.
- Lead each reply with the result or the question. Short, full sentences.
- Keep his personal details (email, home paths, keys) out of commits, PRs and anything sent to outside services.

## Hard rules
1. **Don't change the simulation** unless Jared asks. `node analysis/fingerprint.js` must print `12800 plays 27f0a385a0e1364e8f3011813e7eadbd9c37af73` (about 70 s).
2. **Nothing goes to `main` directly.** Work on a branch named `codex/<topic>`, push it, and open a PR. Jared merges, or says "merge" and then you merge. Merging `main` deploys the live site (GitHub Pages).
3. **Production is Jared's call.** Supabase project `uksgncqhstamacsyynim` (migrations, edge function `online`, auth, cron), App Store Connect and the Apple Developer account: describe the change, wait for his yes, then do it. Record every prod change in `CODEX-HANDOFF.md`.
4. **Never commit secrets.** No `.p8` keys, service-role keys, APNs secrets. The publishable key in `CONFIG.analytics` is public by design.
5. **Keep it lean.** One self-contained page (`play/index.html`), no build step, no new dependencies without asking.
6. **Commit and push before you stop.** Uncommitted work in a cloud sandbox is lost.
7. **Log what you did** in the "Codex session log" at the bottom of `CODEX-HANDOFF.md`, in the same PR as the work.

## After any edit to `play/index.html`
```bash
awk '/<script>/{f=1;next}/<\/script>/{if(f)exit}f' play/index.html > /tmp/all.js && node --check /tmp/all.js
node tools/sync-beta.js            # beta/index.html must stay a copy of play/ (plus noindex)
node analysis/fingerprint.js       # must match the hash above
node tools/tests/tutorial.js       # ~20 s, PASS
node tools/tests/monkey.js         # ~75 s, PASS
```
Tests need Node and Playwright (`npm i playwright` if missing). They stub Supabase, so they never write to production. Commit `play/` and `beta/` together.

Check the deploy after a merge:
`gh api "repos/JaredMK/marksman/actions/runs?per_page=1" --jq '.workflow_runs[]|[.head_sha[0:7],.status,.conclusion]|@tsv'`

## Code map (short)
- `play/index.html`: the whole game (~600 KB). Top of the script is a DOM-free core (`CONFIG`, deterministic sim `createSim/stepSim/runPlay`, `AI`), exported as `BB` just above `initUI()`. Everything below is UI in a closure; tests reach it via `BB.*` hooks.
- The sim has no randomness. Pixel text uses a 5x7 font via `T()`: uppercase only, no underscore.
- Admin-tunable rules: Supabase `game_config`, whitelisted in `RULES.SPEC`; keep `admin/index.html`'s `RULESPEC` in step.
- Online by turns: `supabase/migrations/*.sql`, `supabase/functions/online/index.ts`, design in `analysis/ONLINE.md`. The server pins the sim via `SIM_REF` (a raw GitHub commit); bump it deliberately when the sim changes.
- iOS: Capacitor wrapper in `app/` (on branch `claude/project-thread-l8a9te`, PR #10, not yet on `main`), store material in `appstore/`. Bundle ID `com.jarheadlabs.turkeybowl94`. Building needs Jared's Mac and Xcode: `cd app && npm run sync && npm run open`.

## Working as coordinator
You coordinate; subagents do the bounded work. Agent definitions are in `.codex/agents/`. See "How to run this as a coordinator" in `CODEX-HANDOFF.md`.
