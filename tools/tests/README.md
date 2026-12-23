# Offline game checks

The browser harness serves the repo from disk, stubs Supabase requests, and blocks PeerJS.

```sh
awk '/<script>/{f=1;next}/<\/script>/{if(f)exit}f' play/index.html | node --check
node tools/sync-beta.js
git diff --exit-code -- beta/index.html
node analysis/fingerprint.js --check
node tools/tests/tutorial.js
node tools/tests/monkey.js
```

Run beta parity against a clean checkout. In a change that edits the game, regenerate beta and include both files in the commit. The browser commands use Playwright and Chromium. To install them outside the repo, set `test_dir` to a temporary directory, then run:

```sh
npm install --prefix "$test_dir" playwright@1.58.2
"$test_dir/node_modules/.bin/playwright" install chromium
export NODE_PATH="$test_dir/node_modules"
```

| Test | Coverage | Time |
|---|---|---|
| `node tools/tests/tutorial.js` | Both tutorial downs through the real buttons | ~20 s |
| `node tools/tests/monkey.js [seed=7] [taps=600]` | Random taps and drags across offline screens | ~75 s |

`lib.js` also has `autoPlay(page, until)`, which advances the game through the same controls, and `fire(page, action, value)` for canvas actions.

# Online integration checks

Use a loopback Supabase instance or a dedicated staging project with its own migrations, database, and Edge Function callbacks. Pin the deployed test function’s simulation to the commit used for the test. Create two dedicated email/password accounts in the test project and remove them there after the run. The test changes their profiles, plays a game between them, and exercises blocking.

Set these environment variables through your local shell or test secret store:

| Variable | Value |
|---|---|
| `TB_TEST_API_URL` | Loopback Supabase origin, or HTTPS origin of the dedicated staging project |
| `TB_TEST_STAGING_REF` | Project reference for the staging origin. Omit for loopback. |
| `TB_TEST_API_KEY` | Test project's publishable or anon key |
| `TB_TEST_EMAIL_A`, `TB_TEST_EMAIL_B` | Two dedicated test accounts |
| `TB_TEST_PASSWORD_A`, `TB_TEST_PASSWORD_B` | Their passwords |

Run `node analysis/14_online.js [path/to/play/index.html]`. The test checks the accepted friend request, sequential and simultaneous plan submission, plan visibility, replay parity, and blocking. Unexpected results exit nonzero.

Run the full offline suite with `tools/tests/check.sh` after installing Playwright and Chromium as above.
