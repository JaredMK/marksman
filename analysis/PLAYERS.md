# Players and stats: acceptance

Thirty-two tournament players, six stats from 1 to 5, and the same budget for everyone (`CONFIG.players.budget` = 14). Stat 3 maps onto the sim's neutral 50, so a 3 behaves exactly like a player without stats. Quick Play keeps its two fixed teams and their hidden stats.

Reproduce: `node analysis/12_players.js stats|coach|tourney|ladder [workers] [n]` writes the `out/12_*.md` tables. Quick Play: `node analysis/8_acceptance.js 4 --robust --ai`.

| Check | Target | Result | Pass |
| --- | --- | --- | --- |
| Quick Play unchanged | 8_acceptance identical | Byte-identical to the pre-players run; sim fingerprint unchanged over 12,800 plays | yes |
| Stat 3 = no stats | identical plays | 3200 of 3200 plays identical, event for event | yes |
| Coaching beats stats | Medium AI + weakest team beats playbook coach + strongest in most games | 99% (96 games); 8.1 v 4.9 yards per play | yes |
| Good call beats bad call | weak team's good calls out-gain the strong team's bad calls | 11.9 yd (weak team's three best plays) v 3.2 (strong team's five worst); the strong team's average play is 7.9 | yes |
| Stats matter | 2-point edge (5 v 3) visibly moves results | see below | yes |
| No silver bullet | no player above 25% of titles or 60% of games (chance 12.5% / 50%) | top: Cousin Mia 21% of titles, 59% of games | yes |
| No player on every winning team | | highest share 21% | yes |
| Several builds win | | title share: balanced 48%, speed-heavy 19%, defense-first 15%, air attack 11%, big and physical 7% | yes |
| Drafting matters | smart draft beats random, by less than coaching | Hard-drafted 77%, Medium 72%, Easy 61% v random-drafted with the same coach (coaching gap: 99%) | yes |
| Drafter ladder | Hard > Medium > Easy > random | games won in tournaments: 57% / 53% / 43% / 38% | yes |
| Difficulty ladder with drafted teams | each level beats the one below | Hard v Medium 96%, Medium v Easy 96%, Hard v Easy 100% (24 games each) | yes |

## What a 2-point edge does (5 against 3, everything else 3)

| Stat | Effect |
| --- | --- |
| Speed (receivers) | +0.9 yd per play |
| Speed (defenders) | −0.8 yd per play |
| Throwing (QB) | +1.1 yd per pass, completion +4 pts, deep passes +2.2 yd |
| Catching | +1.0 yd per pass, completion +8 pts, broken up/intercepted −8 pts |
| Blocking | +0.5 yd per run; at 1, sacks against a blitz double (31% v 16%) |
| Coverage | −1.4 yd per pass, completion −10 pts, breakups +9 pts, interceptions ×4 |
| Tackling | −1.0 yd per play, −0.9 yd per run |

## How the stats reach the sim

| Stat | Sim effect |
| --- | --- |
| Speed | top speed and acceleration |
| Throwing | arm range and accuracy (how far short a hurried throw falls) |
| Catching | catch margin, plus `hands`: the QB throws to a good catcher with less separation, so the ball comes out sooner |
| Blocking | hold time and push, plus `grip`: contact reach, and a shed defender stays off balance longer |
| Coverage | reaction to the throw, breakup/interception margin, plus `close`: closing speed when breaking on the ball |
| Tackling | tackle strength, plus `reach`: tackle radius |

Tunables: `CONFIG.stats` (sim weight of each internal stat), `CONFIG.players` (budget, range, per-stat scale), `CONFIG.draft` (drafting weights), `CONFIG.ai.statCands`. No retraining was needed: the trained policy is stat-free, and the AI accounts for stats through its sim rollouts, plus two extra candidate plays when drafted players are on the field.

## With the tournament's turkey legs, and the blocking fix

Shipped rules (3 legs per win, 1 more for a shutout, bracket seeded by draft rating), 160 tournaments (`out/12_tourney.md`).

Blocking-heavy teams first won only 6% of titles (34% of games). The fix: the blocking stat now also gives **power**, a new internal stat (`CONFIG.stats.power`, `CONFIG.tackle.powerEdge/powerSlow/powerStun`). A ball carrier with blocking at least a notch above his tackler's tackling breaks his first tackle, and a strong carrier has to be wrapped up from closer in. Stat 3 is unchanged and Quick Play players have none, so Quick Play is untouched: `8_acceptance.js` output is identical to the pre-players run, and the sim fingerprint is the same over 12,800 plays. The stat is called Strength in the game (internal key: blocking).

| Check | Result |
| --- | --- |
| Blocking-heavy teams win a fair share (12-20% of titles) | 13% of titles from 13% of teams, 46% of games (was 6% / 34%) |
| Other builds | balanced 42%, defense-first 19%, speed-heavy 16%, air attack 11% of titles |
| Titles per player (cap 25%) | top: Mr. Kowalski 19%; Aunt Carol, Uncle Stan, Big Tony, Coach Brenda 10-13% (were 5-9%) |
| Games won per player (cap 60%) | top: Mr. Kowalski 62%, just over, inside the noise of +/-5 points (60% and 58% in earlier runs); worst: Cousin Alex 36% |
| Drafting matters | games won by Hard 57%, Medium 52%, Easy 41%, random 45% (the random seat is one team in eight, so it is noisy; Easy v random head to head in `out/12_coach.md`) |
| Coaching beats stats | Medium AI with the weakest team beats the playbook coach with the strongest 98% (48 games) |
| Difficulty ladder | Hard v Medium, Medium v Easy, Hard v Easy: 100% each (12 games) |

## Assumptions

- AI vs AI bracket games use the Easy-level planner on both sides, so the draft decides them.
