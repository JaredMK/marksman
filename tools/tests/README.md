# UI tests

Headless Chromium through Playwright (`require('playwright')`; elsewhere `npm i playwright`). No web server is needed: `lib.js` serves the repo from disk under a fake origin, answers Supabase with empty replies and blocks PeerJS, so a test never writes to the production database.

| Test | What it checks | Time |
|---|---|---|
| `node tools/tests/tutorial.js` | The tutorial from the title to "That's the tutorial", both downs, through the real buttons | ~20 s |
| `node tools/tests/draft.js` | The Turkey Bowl draft: no computer pick while players are still walking, and all eight players' stats on screen | ~35 s |
| `node tools/tests/routes-log.js` | The play log names each receiver's route: a preset, a flipped preset, a drawn route on a Live throw, and the computer's | ~30 s |
| `node tools/tests/box-score.js` | The final stats: 3,840 plays add up, then the end screen after Quick Play, Pass & play, Turkey Bowl, live (two pages) and by turns (a stubbed server); a saved game keeps its stats. `SHOTS=dir` also writes screenshots | ~85 s |
| `node tools/tests/save-and-analytics.js` | A saved game survives How to play, Pass & play asks before replacing it, and failed analytics sends back off | ~15 s |
| `node tools/tests/forfeit-id.js` | Play by turns: the game tapped is the one forfeited, even if the list reorders before "Sure?" | ~5 s |
| `node tools/tests/peer-load.js` | PeerJS (live rooms) is fetched only when a live room is wanted, once, again after a failed try, and from inside the iPhone app there | ~5 s |
| `node tools/tests/two-phones.js` | A live room over the real PeerJS and WebRTC, with a stand-in matchmaking server: the link and a typed code, the host switching to Messages and back, a line lost mid-game, a full room, a wrong code, rejoin, the invite. Needs `app/node_modules` or `PEERJS=file`, or fetches PeerJS from unpkg. `SHOTS=dir` also writes screenshots | ~35 s |
| `node tools/tests/preview-cache.js` | The planning preview is run again only when a plan or setting changes, and always matches a fresh run; the throw-time handle has its football | ~10 s |
| `node tools/tests/live-trial.js` | The computer's trial runs of a Live throw (which skip the rings only the screen needs) end exactly as the same play does on screen: 300 plays, the Live-thrower coverages included. No browser | ~10 s |
| `node tools/tests/hard-film.js` | What Hard keeps of your own drawings: a zone drawn over a receiver follows him to another lineup, a drawn route keeps its sense from the other side of the field, an older page's scouting report still loads, a call that keeps falling short of its trial runs gives way to another, and Easy and Medium take no notice | ~15 s |
| `node tools/tests/goal-line.js` | An end-zone catch scores before a same-step tackle; server-resolved plays keep the old ruling | ~2 s |
| `node tools/tests/result-hold.js` | The result waits for the first Next of a game; "Last play" on the board; the Live throw hint | ~60 s |
| `node tools/tests/refresh-audible.js` | Refresh and Audible: three entirely different lineups, once per side and drive; vs the computer, Pass & play, live (two pages), saved games and the admin limits. `SHOTS=dir` also writes screenshots | ~20 s |
| `node tools/tests/daily.js` | Quick start, sharing and the daily drive: a first visit reaches a real play in two taps with Coach's play drawn; the daily drive is midfield, four downs, no first downs, the same lineups and defense for two players, kept after every play, one try a day; Share gives the words and a link; a shared link opens the drive; the admin switch hides it; link-preview tags. `SHOTS=dir` also writes screenshots | ~45 s |
| `node tools/tests/menus.js` | The menus: how many choices each screen offers, one gold button, saved games with Continue and New, a newcomer can reach Play a friend, Back from every screen, and nothing runs off a small phone | ~15 s |
| `node tools/tests/admin.js` | The admin page over a made-up database: its numbers, naming a player, what Settings saves, and that its settings match the game's `RULES.SPEC`. `SHOTS=dir` also writes screenshots | ~5 s |
| `node tools/tests/app-live.js` | The iPhone app's shell (`app/src/app.js`) in a browser: starts offline on its built-in game, picks up a newer page from the website on the next start, and falls back when that page is broken, not the game, needs a newer app, or the admin switch is off | ~60 s |
| `node tools/tests/monkey.js [seed=7] [taps=600]` | Seeded random taps and drags across every screen except live online; no page errors | ~75 s |

Each prints `PASS` or `FAIL` and exits 0 or 1. Run both after any change to `play/index.html`, together with the sim fingerprint.

`lib.js` also has `autoPlay(page, until)`, which presses the highlighted button and fills in whatever the plan still needs, and `fire(page, action, value)`, which runs an action the game normally takes from a tap on the field.

The sim fingerprint: `node analysis/fingerprint.js` (about 70 s) must print the hash named in its first line.

The link-preview pictures (`assets/share.png`, `assets/share-daily.png`) are drawn by `node tools/make-share.js` in the game's own pixel font.
