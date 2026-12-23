# UI tests

Headless Chromium through Playwright (`require('playwright')`; elsewhere `npm i playwright`). No web server is needed: `lib.js` serves the repo from disk under a fake origin, answers Supabase with empty replies and blocks PeerJS, so a test never writes to the production database.

| Test | What it checks | Time |
|---|---|---|
| `node tools/tests/tutorial.js` | The tutorial from the title to "That's the tutorial", both downs, through the real buttons | ~20 s |
| `node tools/tests/draft.js` | The Turkey Bowl draft: no computer pick while players are still walking, and all eight players' stats on screen | ~35 s |
| `node tools/tests/routes-log.js` | The play log names each receiver's route: a preset, a flipped preset, a drawn route on a Live throw, and the computer's | ~30 s |
| `node tools/tests/box-score.js` | The final stats: 3,840 plays add up, then the end screen after Quick Play, Pass & play, Turkey Bowl, live (two pages) and by turns (a stubbed server); a saved game keeps its stats. `SHOTS=dir` also writes screenshots | ~85 s |
| `node tools/tests/refresh-audible.js` | Refresh and Audible: three entirely different lineups, once per side and drive; vs the computer, Pass & play, live (two pages), saved games and the admin limits. `SHOTS=dir` also writes screenshots | ~20 s |
| `node tools/tests/admin.js` | The admin page over a made-up database: its numbers, naming a player, what Settings saves, and that its settings match the game's `RULES.SPEC`. `SHOTS=dir` also writes screenshots | ~5 s |
| `node tools/tests/monkey.js [seed=7] [taps=600]` | Seeded random taps and drags across every screen except live online; no page errors | ~75 s |

Each prints `PASS` or `FAIL` and exits 0 or 1. Run both after any change to `play/index.html`, together with the sim fingerprint.

`lib.js` also has `autoPlay(page, until)`, which presses the highlighted button and fills in whatever the plan still needs, and `fire(page, action, value)`, which runs an action the game normally takes from a tap on the field.
