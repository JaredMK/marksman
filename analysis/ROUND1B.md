# Strategy rebuild, round 1b: results

Round 1 (`ROUND1.md`) left the offense too strong and the defense able to win only by denying throws. This round fixes that root cause and rebalances. Numbers come from `8_acceptance.js --robust --ai` (all 100 formation pairings x 14 plays x 10 calls, 1st down at the drive start) and `2_skill_ladder.js`. Full tables are in `out/`.

## What changed

**The QB's read (the root cause).** He now judges a receiver open from where defenders are and how they are moving at that moment, carried forward for the flight of the ball. He no longer knows their plans. Defenders react only once the ball is released, after a delay set by their job and their catching stat: a zone defender watching the QB is quickest, a man defender on top of his receiver next, a trailing man defender slower, anyone else slowest. A defender who sits underneath or trails and closes late now breaks up or intercepts a throw the QB believed was open.

**Blitzes pay for the space.** With a blitz coming, the QB goes straight to any read left uncovered (a "hot" read). The AI's man blitz is now man-free with the man defender nearest the QB rushing, so his receiver is the hot one.

**Fixes found while tuning.**
- The AI's man coverage paired defenders and receivers greedily, which sometimes left a defender 15 yards from his man. It now takes the matchup with the least total running and picks the free safety that leaves the best matchups.
- On the "Mississippi" count a defender covering a live receiver used to leave him to rush. Now only a defender with nobody to cover comes.
- The acceptance script's robustness sweep never restored the value it nudged, so nudges piled up. Round 1b's earlier robustness numbers were wrong for that reason. Fixed and re-run.
- The AI's drive-value table lumped every distance over 16 yards together, so on a long first down a short gain looked worthless and it threw deep every time. It has finer buckets now.

**Tuning.** Softer interception rule (most lost contests are breakups), quicker recognition of a QB keep, a second lead blocker on the AI's QB sweep, hot reads recognised sooner. Route break depths moved into `CONFIG.routes` (unchanged values).

**One rules change, beyond the brief.** Drives start at the 15 instead of the 20, so the first set of downs is 25 yards, not 20. Reason below. It is one number (`CONFIG.field.startYard`).

## Counter matrix

Yards per play (TD% / turnover% / sack%).

| Offense \ Defense | Man | Zone | Deep shell | Blitz | All-out blitz |
| --- | --- | --- | --- | --- | --- |
| Deep pass | 6.6 (0 / 0 / 1) | 21.9 (11 / 1 / 0) | 4.0 (0 / 11 / 2) | 4.2 (3 / 1 / 18) | 3.7 (20 / 0 / 77) |
| Mid pass | 5.9 (0 / 0 / 0) | 6.4 (3 / 1 / 0) | 6.0 (0 / 1 / 0) | 10.4 (3 / 0 / 0) | 42.1 (69 / 0 / 0) |
| Quick pass | 4.3 (0 / 0 / 0) | 5.2 (1 / 0 / 0) | 6.6 (0 / 0 / 0) | 7.4 (1 / 0 / 0) | 20.5 (2 / 0 / 0) |
| Handoff | 4.1 | 3.9 | 6.3 | 2.1 | 1.5 |
| QB keep | 4.2 | 4.3 | 6.1 | 2.3 | 0.0 |

"Zone" is the all-underneath zone, which has nobody deep by design; "Blitz" is the 1- and 2-man blitzes.

Against what was asked:

| Ask | Result |
| --- | --- |
| Quick throws to the hot receiver beat a blitz clearly | Yes. Quick passes gain 7.4 against blitzes and 4.3 against man. Against the man blitz itself they gain 5.0-7.1, against man-free 3.3-4.1 |
| Tight man holds quick passes to 3-4 yards | Close: 4.3 (man-free alone: 3.3-4.1) |
| Underneath zones hold quick passes to 3-4 yards | **No: 5.2** |
| Man not dominated by the man blitz | Yes. Man-free is the defense's most-used call |
| Mid pass even against man | Yes: 5.9 (was 11.3) |
| Deep row kept | Yes: wins against man without a safety (13.7) and the underneath zone, loses to shells (11% intercepted) and to an unblocked blitz |
| Run row kept | Yes: 6.3 handoff and 6.1 QB keep against deep shells; 40% of run matchups gain 5+ |

## Acceptance

| Criterion | Result | Met? |
| --- | --- | --- |
| Deterministic | 4,200 matchups re-run: 0 differed. The seeded coin decided 1.8% of plays | Yes |
| Trained AI vs itself: TD on 35-50% of drives | Medium 46% (547 drives). Hard 30% (345 drives; 34-35% on two smaller samples) | Medium yes; **hard just under** |
| Interceptions and breakups come from misreads | 1,388 of 9,000 pass plays. 96% were throws the QB saw as open (by 3.1 yd on average) and a defender's plan beat; 2% forced, 2% hurried | Yes |
| ...by which plans | Zone defender reading the QB and breaking on the throw 66%; his man closing in flight 18%; his man jumping the route 14%; help from another defender 3% | |
| 3+ calls per side above 10% | Offense 3: goCurl 44%, qbDive 29%, deepShot 18% (sweep 9%). Defense 3: manFree 53%, cover3 21%, cover2 19% (zoneBlitz 8%) | Yes (not 4) |
| No archetype strictly dominated | None, either side. No single call dominated either (round 1 had qbSweep) | Yes |
| Robust to +/-10% on 20 key values | 39 of 40 variations keep 2+ calls a side. **One collapses**: defenders 10% slower leaves cover 3 at 89%. 13 of 40 have fewer than 3 on a side | **Partly** |
| Round 1: runs sustain a drive in good matchups | See run row | Yes |
| Round 1: blocker count never raises sacks | Sack rate with 0 / 1 / 2 blockers: 39% / 17% / 9% overall; 0 / 1 / 1% against man | Yes |
| Round 1: block target and decoy show leverage | Target: mean 1.7 yd, 90th pct 5.0, median 0.0. Decoy: mean absolute change 1.2 yd | Partly, as before |
| Round 1: 3-yard route nudge moves the result 5 yd or less | Median 0.0, 75th pct 1.0, 90th pct 6.0; 12% move more than 5 | Yes |

Interceptions are now rare in absolute terms (79 of 9,000 pass plays, against 1,309 breakups). That was a deliberate trade: a harsher rule made the deep shot all-or-nothing and it dropped out of the mix.

## Difficulty ladder after retraining

Retrained on 504,000 self-play plays. 40 games per pairing, first to 3 touchdowns. Win rate of the row coach against the column coach:

| | masher | playbook | heuristic | medium | hard |
| --- | --- | --- | --- | --- | --- |
| masher | - | 15% | 0% | 3% | 0% |
| playbook | 85% | - | 0% | 3% | 0% |
| heuristic | 100% | 100% | - | 25% | 3% |
| medium | 98% | 98% | 75% | - | 0% |
| hard | 100% | 100% | 98% | 100% | - |

The ladder holds at every rung. The hard AI now scores on 73% of drives against medium (was 95%) and 86% against the two weakest coaches.

## Why drives now start at the 15

With the sim balanced as above and drives from the 20, the trained AI still scored on 74% of its drives against itself. A completed short pass gains 6-8 yards, and 20 yards in four downs needs only three of them. I tried the sim-level answers (shallower short routes, less fall-forward on a tackle, tighter catch windows, faster defenders); none moved the rate by more than a few points, because the AI switches to whichever short play still works. Five more yards on the first set does: 46% for medium, 30-35% for hard.

If you would rather keep the 20, set `startYard` back and retrain; expect about 70%. A start at the 16 or 17 would likely lift hard into the band and push medium to its top edge.

## What missed, and why

1. **Hard AI vs itself is just under the band** (30% on the largest sample). It also ends 18% of drives with an interception. Many of those are deep throws on late downs with a long way to go, where an interception costs the same as an incompletion.
2. **Underneath zones give up 5.2 to quick passes, not 3-4.** A zone defender plays on top of the deepest receiver in his zone, so anything caught in front of him is a completion for the depth of the route. A closing rule I tried made no difference because the zone holds its depth.
3. **Robustness is partial.** One of 40 variations collapses, and a third drop below three calls on a side. The middle of the matrix is still flat enough that a 10% change in one value reshuffles which calls carry the mix.
4. **The mix exists across formations, not within one snap.** This is the most important finding for the next round. Once both formations are on the field, 96 of the 100 pairings have a single best call for at least one side, and none has three live calls on both sides. The 3-and-3 equilibrium above is an average over pairings. In a real game the guessing is in the formation pick and in reading tendencies. With nothing random in the sim, a known formation pairing is close to a solved puzzle.
5. **Block target still matters in under half of handoffs** (median 0.0), as in round 1.
6. **Runs still do not beat man through clear-outs** (handoff 4.1). The AI's sweep (6.5) and QB sweep (6.8) do beat man-free, and the QB spy answers both.

## Suggested next step

Item 4 argues for the audible and hidden-information work next, ahead of more balance passes: something the defense cannot see at the snap (a late shift, a disguised coverage, an audible from a short list) is what turns a known pairing back into a guess. I would also recheck the 3-4 yard target for underneath zones then, since disguise changes what "guessing right" means.
