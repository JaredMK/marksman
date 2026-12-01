## Acceptance, rounds 1, 1b and 2 (12800 plan pairs: every formation pairing x every play x every call)

### 1. Identical plans give identical results
4300 matchups re-run from fresh copies of the same two plans: **0 differed**. A "50/50 ball" (the seeded coin) decided 231 of 12800 plays (1.8%).

### 2. Counter matrix: yards per play / TD% / turnover% / sack%

| Offense \\ Defense | Man | Zone | Deep shell | Blitz | All-out blitz |
| --- | --- | --- | --- | --- | --- |
| Deep pass | 7.8 / 0 / 0 / 0 | 21.8 / 11 / 1 / 0 | 5.3 / 0 / 9 / 0 | 4.7 / 3 / 1 / 16 | 4.1 / 21 / 0 / 76 |
| Mid pass | 6.9 / 0 / 0 / 0 | 7.5 / 5 / 1 / 0 | 5.9 / 0 / 1 / 0 | 12.2 / 4 / 0 / 0 | 42.2 / 69 / 0 / 0 |
| Quick pass | 4.3 / 0 / 0 / 0 | 5.3 / 1 / 0 / 0 | 6.6 / 0 / 0 / 0 | 7.3 / 1 / 0 / 0 | 20.7 / 2 / 0 / 0 |
| Handoff | 4.4 / 0 / 0 / 0 | 3.9 / 0 / 0 / 0 | 6.4 / 0 / 0 / 0 | 2.4 / 0 / 0 / 0 | 1.6 / 0 / 0 / 0 |
| QB keep | 3.9 / 0 / 0 / 0 | 4.3 / 0 / 0 / 0 | 6.1 / 0 / 0 / 0 | 2.2 / 0 / 0 / 0 | 0.0 / 0 / 0 / 0 |

Adjusted yards (interception = -15) for every play against every call:

|  | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| slants | 4.3 | 4.1 | 6.0 | 11.3 | 6.6 | 5.8 | 6.2 | 8.1 | 4.9 | 20.2 |
| slantFlat | 3.3 | 4.4 | 5.6 | 8.2 | 6.0 | 7.3 | 4.6 | 7.6 | 4.9 | 17.7 |
| flat | 4.3 | 5.2 | 6.1 | 8.3 | 3.5 | 7.2 | 3.8 | 7.7 | 8.1 | 11.2 |
| outs | 3.4 | 6.4 | 7.4 | 12.4 | 4.6 | 6.8 | 7.0 | 8.0 | 5.5 | 30.8 |
| mesh | 3.6 | 4.3 | 5.3 | 11.2 | 5.8 | 7.0 | 6.1 | 7.6 | 3.4 | 23.8 |
| curlFlat | 4.0 | 1.6 | 9.4 | 17.9 | 5.1 | 6.7 | 6.6 | 5.3 | 5.3 | 41.9 |
| goCurl | 5.7 | 16.1 | 9.1 | 21.2 | 4.3 | 7.0 | 9.0 | 6.1 | 9.6 | 42.5 |
| deepShot | 8.3 | 15.3 | 9.1 | -0.0 | 4.2 | 4.5 | 9.9 | 7.4 | 24.2 | 2.8 |
| maxProtect | -0.7 | 8.2 | -0.8 | 10.4 | 1.1 | 2.7 | -0.9 | 3.7 | 19.3 | 5.5 |
| dive | 3.7 | 3.7 | 2.9 | 1.9 | 7.2 | 4.6 | 2.9 | 8.7 | 3.8 | 1.6 |
| sweep | 6.2 | 5.2 | 3.0 | 1.9 | 4.4 | 4.7 | 1.7 | 7.4 | 3.9 | 1.4 |
| draw | 3.9 | 3.8 | 2.8 | 2.0 | 7.4 | 4.3 | 2.9 | 8.5 | 4.0 | 1.6 |
| qbDive | 4.8 | 2.2 | 2.8 | 1.7 | 8.6 | 5.5 | 3.2 | 8.8 | 5.7 | 1.7 |
| qbSweep | 6.0 | 2.7 | 3.3 | 0.4 | 3.8 | 4.2 | 1.9 | 5.6 | 2.9 | -1.6 |

### 3. Equilibrium (on adjusted yards)
- Offense: goCurl 41%, qbDive 38%, deepShot 21% — **3 calls above 10%**
- Defense: cover3 39%, manFree 39%, cover2 22% — **3 calls above 10%**
- Value: 5.9 adjusted yards per play
- Strictly dominated archetypes (another is at least 0.25 yd better in every column): offense QB keep; defense none
- Strictly dominated single calls: offense none; defense none
- Second method: an exact linear-programme solve of the same matrix gives 5.91 (regret matching 5.92), with 3 offensive and 3 defensive calls above 10%. Over the 100 single-pairing games the two methods differ by at most 0.004 yd.

### 3b. Once the formations are known, can either side announce its call?
Pairings where a side could name its call in advance and lose 0.05 yd or less: **0 of 100**. Being read costs the offense 2.41 yd a play on average and never less than 0.34 (Tight vs Press); the defense 2.17 and never less than 0.37 (Wall vs Blitz look). Mean value of a pairing 6.25.

### 4. Runs
| Run | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dive | 3.7 | 3.7 | 2.9 | 1.9 | 7.2 | 4.6 | 2.9 | 8.7 | 3.8 | 1.6 |
| sweep | 6.2 | 5.2 | 3.0 | 1.9 | 4.4 | 4.7 | 1.7 | 7.4 | 3.9 | 1.4 |
| draw | 3.9 | 3.8 | 2.8 | 2.0 | 7.4 | 4.3 | 2.9 | 8.5 | 4.0 | 1.6 |
| qbDive | 4.8 | 2.2 | 2.8 | 1.7 | 8.6 | 5.5 | 3.2 | 8.8 | 5.7 | 1.7 |
| qbSweep | 6.0 | 2.7 | 3.3 | 0.4 | 3.8 | 4.2 | 1.9 | 5.6 | 2.9 | -1.6 |

39% of all run matchups gain 5 or more; best archetype cells: handoff 6.4, QB keep 6.1 yd/play.

### 5. Blocks, decoys, protection
- **Whom the lead blocker takes** (5 options, 900 handoffs): best minus worst = median 0.0 yd, mean 1.7, 90th percentile 5.0.
- **Block vs decoy route** for that player: mean change man -0.1 yd, zone -0.1 yd, blitz -0.5 yd (positive = the decoy is better); mean absolute change 1.2 yd.
- **Blockers kept in on a deep post** (sack rate / yards):

| Against | 0 blockers | 1 blocker | 2 blockers |
| --- | --- | --- | --- |
| 1-man blitzes | 97% / -6.5 yd | 6% / 7.4 yd | 1% / -0.9 yd |
| 2-man blitz | 95% / -6.3 yd | 76% / -0.7 yd | 16% / 10.4 yd |
| All-out blitz | 100% / -6.7 yd | 79% / 3.7 yd | 73% / 5.5 yd |
| Man (no blitz) | 0% / 10.5 yd | 0% / 9.0 yd | 0% / 3.8 yd |
| Zones | 0% / 9.4 yd | 0% / 5.7 yd | 0% / 6.7 yd |
| ALL | 39% / 3.3 yd | 17% / 5.8 yd | 9% / 4.8 yd |

### 6. Small plan changes, small result changes
Moving the end of the first read's route sideways (9000 cases each):

| Nudge | Median change | 75th pct | 90th pct | Changed by more than 5 yd |
| --- | --- | --- | --- | --- |
| 1.5 yd | 0.0 | 1.0 | 2.0 | 6% |
| 3 yd | 0.0 | 1.0 | 6.0 | 12% |

### 7. Interceptions and breakups: misread or bad throw?
1420 of 9000 pass plays ended in an interception (70) or a breakup (1350).

| Why the throw was made | Share | Interceptions | Breakups |
| --- | --- | --- | --- |
| Misread: the QB saw a clean window and a defender's plan beat it | 97% | 69 | 1307 |
| Forced: no clean look, he tried the tightest window | 3% | 0 | 37 |
| Hurried: thrown early and short with a rusher on him | 0% | 1 | 6 |

How the misread throws were beaten: a zone defender reading the QB broke on the throw 64%; the receiver's man closed while the ball was in the air 18%; the receiver's man jumped the route 14%; another defender came off his own man 3%. On those throws the QB saw his receiver open by 3.0 yd on average.

### 8. Robustness: each key CONFIG value at -10% and +10% (all 100 formation pairings)
Unchanged: offense 3 calls above 10%, defense 3, value 5.9; pairings with a call a side could announce: 0. Each cell: calls above 10% for offense / defense on the pooled matrix, its value, then the number of pairings with an announceable call.

| Value | -10%: calls off / def, value, announceable | +10%: calls off / def, value, announceable |
| --- | --- | --- |
| qb.throwMargin | 2 / 3, 5.8, 2 | 3 / 3, 5.7, 4 |
| qb.tightMargin | 3 / 3, 5.9, 0 | 3 / 3, 5.9, 0 |
| qb.hotMargin | 3 / 3, 5.9, 1 | 3 / 3, 5.9, 0 |
| pass.speed | 3 / 3, 5.2, 7 | 3 / 3, 7.9, 3 |
| pass.holdOn | 3 / 3, 6.1, 1 | 3 / 3, 5.8, 1 |
| pass.cleanMargin | 3 / 3, 5.9, 0 | 3 / 3, 5.9, 0 |
| speed.def | 3 / 3, 7.6, 2 | 3 / 2, 4.4, 7 |
| accel.def | 4 / 2, 7.0, 3 | 3 / 3, 5.3, 1 |
| speed.carrierMult | 3 / 3, 5.6, 0 | 2 / 3, 6.4, 0 |
| tackle.radius | 3 / 3, 6.0, 0 | 3 / 3, 5.8, 0 |
| cover.zoneReact | 3 / 3, 5.9, 0 | 3 / 3, 6.0, 0 |
| cover.manReact | 3 / 3, 5.9, 0 | 3 / 3, 5.9, 1 |
| cover.manTurn | 4 / 3, 5.3, 1 | 2 / 3, 6.2, 2 |
| cover.manCutLag | 3 / 3, 5.9, 0 | 3 / 3, 5.9, 0 |
| cover.zoneSink | 3 / 2, 5.7, 0 | 3 / 4, 5.8, 0 |
| cover.runReactZone | 3 / 3, 5.9, 0 | 3 / 3, 6.0, 0 |
| cover.runReactMan | 3 / 3, 5.9, 0 | 3 / 3, 5.9, 0 |
| rush.home | 3 / 3, 5.9, 0 | 3 / 3, 5.9, 1 |
| block.holdBase | 3 / 3, 5.9, 0 | 3 / 3, 5.9, 0 |
| block.protHold | 3 / 3, 5.9, 0 | 3 / 3, 6.0, 0 |

Across all 40 variations: offense 2-4 calls above 10%, defense 2-4, value 4.4-7.9. **Collapsed to one call on a side: none.** Fewer than 3 on a side: 6 of 40. Pairings with an announceable call: 0-7 of 100 (25 of 40 variations have none); worst: pass.speed x0.9 7, speed.def x1.1 7, qb.throwMargin x1.1 4.

### 9. The trained AI against itself

| Matchup | Drives | Touchdown | Turnover | Yards per play | Plays per drive |
| --- | --- | --- | --- | --- | --- |
| hard vs hard | 690 | 29% | 16% | 4.7 | 4.4 |
| medium vs medium | 560 | 43% | 9% | 6.2 | 4.7 |
