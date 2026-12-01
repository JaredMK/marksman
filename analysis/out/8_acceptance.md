## Acceptance, rounds 1 and 1b (12500 plan pairs: every formation pairing x every play x every call)

### 1. Identical plans give identical results
4200 matchups re-run from fresh copies of the same two plans: **0 differed**. A "50/50 ball" (the seeded coin) decided 230 of 12500 plays (1.8%).

### 2. Counter matrix: yards per play / TD% / turnover% / sack%

| Offense \\ Defense | Man | Zone | Deep shell | Blitz | All-out blitz |
| --- | --- | --- | --- | --- | --- |
| Deep pass | 6.6 / 0 / 0 / 1 | 21.9 / 11 / 1 / 0 | 4.0 / 0 / 11 / 2 | 4.2 / 3 / 1 / 18 | 3.7 / 20 / 0 / 77 |
| Mid pass | 5.9 / 0 / 0 / 0 | 6.4 / 3 / 1 / 0 | 6.0 / 0 / 1 / 0 | 10.4 / 3 / 0 / 0 | 42.1 / 69 / 0 / 0 |
| Quick pass | 4.3 / 0 / 0 / 0 | 5.2 / 1 / 0 / 0 | 6.6 / 0 / 0 / 0 | 7.4 / 1 / 0 / 0 | 20.5 / 2 / 0 / 0 |
| Handoff | 4.1 / 0 / 0 / 0 | 3.9 / 0 / 0 / 0 | 6.3 / 0 / 0 / 0 | 2.1 / 0 / 0 / 0 | 1.5 / 0 / 0 / 0 |
| QB keep | 4.2 / 0 / 0 / 0 | 4.3 / 0 / 0 / 0 | 6.1 / 0 / 0 / 0 | 2.3 / 0 / 0 / 0 | 0.0 / 0 / 0 / 0 |

Adjusted yards (interception = -15) for every play against every call:

|  | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| slants | 3.8 | 3.8 | 5.8 | 10.4 | 5.9 | 5.8 | 5.3 | 7.3 | 4.5 | 19.4 |
| slantFlat | 3.3 | 4.1 | 5.5 | 8.9 | 6.3 | 7.0 | 5.2 | 7.5 | 5.0 | 17.1 |
| flat | 4.1 | 4.9 | 6.0 | 9.3 | 3.8 | 8.0 | 4.6 | 7.8 | 7.2 | 11.5 |
| outs | 3.4 | 6.5 | 7.1 | 13.0 | 4.7 | 6.7 | 8.6 | 7.6 | 6.0 | 30.5 |
| mesh | 4.1 | 4.6 | 5.0 | 9.6 | 5.8 | 7.0 | 6.0 | 7.6 | 3.4 | 23.9 |
| curlFlat | 3.5 | 0.6 | 8.7 | 15.1 | 4.9 | 6.8 | 6.4 | 5.4 | 4.9 | 41.5 |
| goCurl | 4.9 | 14.7 | 8.1 | 17.4 | 5.2 | 7.0 | 6.6 | 6.4 | 7.8 | 42.6 |
| deepShot | 7.5 | 13.7 | 8.6 | -0.6 | 1.9 | 2.4 | 8.4 | 5.3 | 24.3 | 2.4 |
| maxProtect | -0.7 | 5.8 | -0.5 | 9.3 | 1.0 | 2.3 | -0.7 | 4.4 | 19.4 | 5.1 |
| dive | 3.7 | 2.3 | 2.0 | 1.6 | 7.2 | 3.8 | 2.2 | 8.5 | 3.3 | 1.4 |
| sweep | 6.5 | 5.9 | 3.5 | 2.1 | 4.7 | 5.1 | 1.8 | 7.6 | 4.2 | 1.6 |
| draw | 4.1 | 2.4 | 2.1 | 1.8 | 7.0 | 4.0 | 2.1 | 8.4 | 4.2 | 1.4 |
| qbDive | 4.9 | 2.1 | 2.6 | 1.7 | 8.5 | 5.3 | 3.0 | 8.6 | 5.5 | 1.6 |
| qbSweep | 6.8 | 2.8 | 4.1 | 0.6 | 3.8 | 4.4 | 2.1 | 5.8 | 3.0 | -1.6 |

### 3. Equilibrium (on adjusted yards)
- Offense: goCurl 44%, qbDive 29%, deepShot 18%, sweep 9% — **3 calls above 10%**
- Defense: manFree 53%, cover3 21%, cover2 19%, zoneBlitz 8% — **3 calls above 10%**
- Value: 5.5 adjusted yards per play
- Strictly dominated archetypes (another is at least 0.25 yd better in every column): offense none; defense none
- Strictly dominated single calls: offense none; defense none

### 4. Runs
| Run | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dive | 3.7 | 2.3 | 2.0 | 1.6 | 7.2 | 3.8 | 2.2 | 8.5 | 3.3 | 1.4 |
| sweep | 6.5 | 5.9 | 3.5 | 2.1 | 4.7 | 5.1 | 1.8 | 7.6 | 4.2 | 1.6 |
| draw | 4.1 | 2.4 | 2.1 | 1.8 | 7.0 | 4.0 | 2.1 | 8.4 | 4.2 | 1.4 |
| qbDive | 4.9 | 2.1 | 2.6 | 1.7 | 8.5 | 5.3 | 3.0 | 8.6 | 5.5 | 1.6 |
| qbSweep | 6.8 | 2.8 | 4.1 | 0.6 | 3.8 | 4.4 | 2.1 | 5.8 | 3.0 | -1.6 |

40% of all run matchups gain 5 or more; best archetype cells: handoff 6.3, QB keep 6.1 yd/play.

### 5. Blocks, decoys, protection
- **Whom the lead blocker takes** (5 options, 750 handoffs): best minus worst = median 0.0 yd, mean 1.7, 90th percentile 5.0.
- **Block vs decoy route** for that player: mean change man -0.3 yd, zone -0.4 yd, blitz -0.5 yd (positive = the decoy is better); mean absolute change 1.2 yd.
- **Blockers kept in on a deep post** (sack rate / yards):

| Against | 0 blockers | 1 blocker | 2 blockers |
| --- | --- | --- | --- |
| 1-man blitzes | 97% / -6.2 yd | 7% / 9.2 yd | 1% / -0.6 yd |
| 2-man blitz | 96% / -6.1 yd | 76% / -0.7 yd | 17% / 9.3 yd |
| All-out blitz | 100% / -6.4 yd | 79% / 4.0 yd | 73% / 5.1 yd |
| Man (no blitz) | 0% / 8.7 yd | 1% / 7.5 yd | 1% / 2.6 yd |
| Zones | 0% / 9.5 yd | 0% / 5.2 yd | 0% / 6.8 yd |
| ALL | 39% / 3.1 yd | 17% / 5.8 yd | 9% / 4.5 yd |

### 6. Small plan changes, small result changes
Moving the end of the first read's route sideways (9000 cases each):

| Nudge | Median change | 75th pct | 90th pct | Changed by more than 5 yd |
| --- | --- | --- | --- | --- |
| 1.5 yd | 0.0 | 1.0 | 2.0 | 7% |
| 3 yd | 0.0 | 1.0 | 6.0 | 12% |

### 7. Interceptions and breakups: misread or bad throw?
1388 of 9000 pass plays ended in an interception (79) or a breakup (1309).

| Why the throw was made | Share | Interceptions | Breakups |
| --- | --- | --- | --- |
| Misread: the QB saw a clean window and a defender's plan beat it | 96% | 78 | 1250 |
| Forced: no clean look, he tried the tightest window | 2% | 0 | 34 |
| Hurried: thrown early and short with a rusher on him | 2% | 1 | 25 |

How the misread throws were beaten: a zone defender reading the QB broke on the throw 66%; the receiver's man closed while the ball was in the air 18%; the receiver's man jumped the route 14%; another defender came off his own man 3%. On those throws the QB saw his receiver open by 3.1 yd on average.

### 8. Robustness: each key CONFIG value at -10% and +10% (36 formation pairings)
Unchanged on this sample: offense 4 calls above 10%, defense 3, value 5.7.

| Value | -10%: calls off / def, value | +10%: calls off / def, value |
| --- | --- | --- |
| qb.throwMargin | 3 / 4, 6.0 | 4 / 3, 5.4 |
| qb.tightMargin | 4 / 3, 5.7 | 4 / 2, 5.7 |
| qb.hotMargin | 3 / 2, 5.7 | 3 / 2, 5.7 |
| pass.speed | 4 / 3, 4.9 | 2 / 3, 6.6 |
| pass.holdOn | 4 / 3, 5.9 | 2 / 3, 5.6 |
| pass.cleanMargin | 4 / 3, 5.7 | 4 / 3, 5.7 |
| speed.def | 3 / 1, 7.1 | 4 / 4, 4.4 |
| accel.def | 3 / 3, 6.8 | 4 / 4, 5.3 |
| speed.carrierMult | 3 / 3, 5.3 | 3 / 3, 6.1 |
| tackle.radius | 3 / 2, 5.8 | 4 / 4, 5.6 |
| cover.zoneReact | 4 / 2, 5.7 | 3 / 3, 5.8 |
| cover.manReact | 4 / 3, 5.7 | 3 / 2, 5.7 |
| cover.manTurn | 3 / 4, 5.0 | 3 / 4, 6.2 |
| cover.manCutLag | 4 / 4, 5.7 | 3 / 3, 5.7 |
| cover.zoneSink | 3 / 3, 5.8 | 3 / 3, 5.6 |
| cover.runReactZone | 3 / 2, 5.7 | 4 / 3, 5.8 |
| cover.runReactMan | 3 / 2, 5.7 | 4 / 3, 5.7 |
| rush.home | 3 / 3, 5.7 | 4 / 2, 5.7 |
| block.holdBase | 4 / 3, 5.7 | 4 / 2, 5.7 |
| block.protHold | 3 / 3, 5.8 | 3 / 3, 5.8 |

Across all 40 variations: offense 2-4 calls above 10%, defense 1-4, value 4.4-7.1. **Collapsed to one call on a side: speed.def x0.9 (outs 47%, qbDive 37%, deepShot 16% | cover3 89%, cover2 9%).** Fewer than 3 on a side: 13 of 40.

### 9. The trained AI against itself

| Matchup | Drives | Touchdown | Turnover | Yards per play | Plays per drive |
| --- | --- | --- | --- | --- | --- |
| hard vs hard | 489 | 21% | 37% | 3.9 | 3.8 |
| medium vs medium | 562 | 43% | 11% | 6.3 | 4.5 |
