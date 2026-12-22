# UI tests

Headless Chromium through Playwright (`require('playwright')`; elsewhere `npm i playwright`). No web server is needed: `lib.js` serves the repo from disk under a fake origin, answers Supabase with empty replies and blocks PeerJS, so a test never writes to the production database.

| Test | What it checks | Time |
|---|---|---|
| `node tools/tests/tutorial.js` | The tutorial from the title to "That's the tutorial", both downs, through the real buttons | ~20 s |
| `node tools/tests/draft.js` | The Turkey Bowl draft: no computer pick while players are still walking, and all eight players' stats on screen | ~35 s |
| `node tools/tests/monkey.js [seed=7] [taps=600]` | Seeded random taps and drags across every screen except live online; no page errors | ~75 s |

Each prints `PASS` or `FAIL` and exits 0 or 1. Run both after any change to `play/index.html`, together with the sim fingerprint.

`lib.js` also has `autoPlay(page, until)`, which presses the highlighted button and fills in whatever the plan still needs, and `fire(page, action, value)`, which runs an action the game normally takes from a tap on the field.
