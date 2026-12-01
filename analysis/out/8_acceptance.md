## Acceptance, rounds 1 and 1b (12500 plan pairs: every formation pairing x every play x every call)

### 1. Identical plans give identical results
4200 matchups re-run from fresh copies of the same two plans: **0 differed**. A "50/50 ball" (the seeded coin) decided 415 of 12500 plays (3.3%).

### 2. Counter matrix: yards per play / TD% / turnover% / sack%

| Offense \\ Defense | Man | Zone | Deep shell | Blitz | All-out blitz |
| --- | --- | --- | --- | --- | --- |
| Deep pass | 7.5 / 0 / 25 / 1 | 21.5 / 13 / 12 / 0 | 4.0 / 1 / 32 / 2 | 4.0 / 3 / 23 / 20 | 2.8 / 20 / 0 / 77 |
| Mid pass | 9.4 / 1 / 9 / 0 | 6.5 / 3 / 7 / 0 | 6.0 / 0 / 4 / 0 | 11.9 / 5 / 9 / 0 | 37.9 / 83 / 0 / 0 |
| Quick pass | 5.1 / 0 / 10 / 0 | 5.2 / 1 / 6 / 0 | 6.6 / 0 / 1 / 0 | 7.6 / 2 / 4 / 0 | 19.6 / 5 / 0 / 0 |
| Handoff | 4.2 / 0 / 0 / 0 | 3.9 / 0 / 0 / 0 | 6.3 / 0 / 0 / 0 | 2.2 / 0 / 0 / 0 | 1.5 / 0 / 0 / 0 |
| QB keep | 3.2 / 0 / 0 / 0 | 4.2 / 0 / 0 / 0 | 5.8 / 0 / 0 / 0 | 1.6 / 0 / 0 / 0 | -0.1 / 0 / 0 / 0 |

Adjusted yards (interception = -15) for every play against every call:

|  | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| slants | 2.4 | 3.8 | 5.2 | 9.2 | 5.7 | 4.8 | 4.5 | 7.3 | 3.5 | 19.9 |
| slantFlat | 3.7 | 4.8 | 7.4 | 10.5 | 6.1 | 6.9 | 5.6 | 7.5 | 4.3 | 13.6 |
| flat | 5.8 | 4.8 | 7.3 | 9.2 | 3.8 | 8.0 | 4.8 | 7.8 | 6.2 | 11.5 |
| outs | 0.9 | 0.6 | 4.2 | 10.9 | 3.1 | 6.5 | 6.5 | 7.6 | 5.4 | 29.5 |
| mesh | 4.0 | 5.6 | 5.2 | 9.9 | 5.8 | 7.3 | 5.6 | 7.6 | 2.3 | 23.3 |
| curlFlat | 7.8 | 1.3 | 9.7 | 14.9 | 2.7 | 6.8 | 6.3 | 5.5 | 3.3 | 36.6 |
| goCurl | 6.7 | 16.4 | 6.5 | 19.4 | 4.3 | 6.9 | 6.3 | 5.9 | 7.5 | 39.1 |
| deepShot | 1.5 | 16.3 | 0.4 | -0.5 | -6.1 | -5.3 | 3.3 | -1.1 | 20.5 | 1.5 |
| maxProtect | -8.4 | 5.9 | -8.1 | 9.1 | 1.0 | 2.3 | -0.7 | 4.4 | 19.0 | 4.0 |
| dive | 3.7 | 2.7 | 2.2 | 1.6 | 7.2 | 3.8 | 2.2 | 8.5 | 3.3 | 1.4 |
| sweep | 6.0 | 5.8 | 3.3 | 2.1 | 4.7 | 5.1 | 1.8 | 7.6 | 4.2 | 1.6 |
| draw | 4.0 | 3.0 | 2.3 | 1.8 | 7.0 | 4.0 | 2.1 | 8.4 | 4.2 | 1.4 |
| qbDive | 4.6 | 2.4 | 2.8 | 1.9 | 9.0 | 5.5 | 3.3 | 8.7 | 6.0 | 1.8 |
| qbSweep | 3.5 | 2.2 | 1.4 | -0.7 | 3.6 | 3.5 | 0.7 | 4.2 | 2.5 | -2.0 |

### 3. Equilibrium (on adjusted yards)
- Offense: goCurl 57%, slantFlat 25%, qbDive 18% — **3 calls above 10%**
- Defense: zoneBlitz 52%, cover2 37%, manFree 11% — **3 calls above 10%**
- Value: 5.6 adjusted yards per play
- Strictly dominated archetypes (another is at least 0.25 yd better in every column): offense none; defense none
- Strictly dominated single calls: offense qbSweep; defense none

### 4. Runs
| Run | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dive | 3.7 | 2.7 | 2.2 | 1.6 | 7.2 | 3.8 | 2.2 | 8.5 | 3.3 | 1.4 |
| sweep | 6.0 | 5.8 | 3.3 | 2.1 | 4.7 | 5.1 | 1.8 | 7.6 | 4.2 | 1.6 |
| draw | 4.0 | 3.0 | 2.3 | 1.8 | 7.0 | 4.0 | 2.1 | 8.4 | 4.2 | 1.4 |
| qbDive | 4.6 | 2.4 | 2.8 | 1.9 | 9.0 | 5.5 | 3.3 | 8.7 | 6.0 | 1.8 |
| qbSweep | 3.5 | 2.2 | 1.4 | -0.7 | 3.6 | 3.5 | 0.7 | 4.2 | 2.5 | -2.0 |

34% of all run matchups gain 5 or more; best archetype cells: handoff 6.3, QB keep 5.8 yd/play.

### 5. Blocks, decoys, protection
- **Whom the lead blocker takes** (5 options, 750 handoffs): best minus worst = median 0.0 yd, mean 1.7, 90th percentile 5.0.
- **Block vs decoy route** for that player: mean change man 0.1 yd, zone -0.4 yd, blitz -0.4 yd (positive = the decoy is better); mean absolute change 1.1 yd.
- **Blockers kept in on a deep post** (sack rate / yards):

| Against | 0 blockers | 1 blocker | 2 blockers |
| --- | --- | --- | --- |
| 1-man blitzes | 100% / -6.4 yd | 5% / 9.5 yd | 2% / -0.8 yd |
| 2-man blitz | 98% / -6.3 yd | 77% / -0.7 yd | 19% / 9.2 yd |
| All-out blitz | 100% / -6.4 yd | 79% / 3.0 yd | 73% / 4.0 yd |
| Man (no blitz) | 0% / 8.1 yd | 2% / 8.0 yd | 1% / 2.4 yd |
| Zones | 0% / 9.2 yd | 0% / 5.2 yd | 0% / 6.7 yd |
| ALL | 40% / 2.8 yd | 17% / 5.8 yd | 10% / 4.3 yd |

### 6. Small plan changes, small result changes
Moving the end of the first read's route sideways (9000 cases each):

| Nudge | Median change | 75th pct | 90th pct | Changed by more than 5 yd |
| --- | --- | --- | --- | --- |
| 1.5 yd | 0.0 | 1.0 | 2.0 | 7% |
| 3 yd | 0.0 | 1.0 | 6.0 | 12% |

### 7. Interceptions and breakups: misread or bad throw?
1429 of 9000 pass plays ended in an interception (785) or a breakup (644).

| Why the throw was made | Share | Interceptions | Breakups |
| --- | --- | --- | --- |
| Misread: the QB saw a clean window and a defender's plan beat it | 95% | 747 | 609 |
| Forced: no clean look, he tried the tightest window | 3% | 18 | 18 |
| Hurried: thrown early and short with a rusher on him | 3% | 20 | 17 |

How the misread throws were beaten: a zone defender reading the QB broke on the throw 68%; the receiver's man closed while the ball was in the air 15%; the receiver's man jumped the route 13%; another defender came off his own man 4%. On those throws the QB saw his receiver open by 3.2 yd on average.

### 8. Robustness: each key CONFIG value at -10% and +10% (36 formation pairings)
Unchanged on this sample: offense 3 calls above 10%, defense 3, value 5.8.

| Value | -10%: calls off / def, value | +10%: calls off / def, value |
| --- | --- | --- |
| qb.throwMargin | 3 / 3, 5.4 | 3 / 4, 5.9 |
| qb.tightMargin | 3 / 3, 5.8 | 3 / 3, 5.8 |
| qb.hotMargin | 3 / 3, 5.4 | 3 / 2, 5.8 |
| pass.speed | 3 / 3, 5.4 | 3 / 2, 6.1 |
| pass.holdOn | 3 / 3, 5.7 | 3 / 2, 5.7 |
| pass.cleanMargin | 3 / 3, 5.4 | 3 / 2, 6.1 |
| speed.def | 2 / 4, 6.3 | 3 / 3, 5.8 |
| accel.def | 3 / 4, 5.5 | 3 / 3, 5.9 |
| speed.carrierMult | 3 / 2, 5.6 | 3 / 3, 5.9 |
| tackle.radius | 3 / 4, 5.6 | 3 / 3, 5.8 |
| cover.zoneReact | 2 / 2, 5.6 | 3 / 3, 6.0 |
| cover.manReact | 3 / 4, 5.6 | 3 / 3, 5.8 |
| cover.manTurn | 2 / 3, 5.6 | 3 / 3, 5.9 |
| cover.manCutLag | 3 / 4, 5.6 | 3 / 3, 5.8 |
| cover.zoneSink | 2 / 2, 6.0 | 3 / 4, 5.7 |
| cover.runReactZone | 3 / 4, 5.5 | 3 / 4, 5.9 |
| cover.runReactMan | 2 / 2, 6.0 | 3 / 4, 5.7 |
| rush.home | 3 / 4, 5.4 | 3 / 3, 5.9 |
| block.holdBase | 2 / 2, 5.9 | 3 / 4, 5.7 |
| block.protHold | 3 / 4, 5.4 | 3 / 3, 5.9 |

Across all 40 variations: offense 2-3 calls above 10%, defense 2-4, value 5.4-6.3. **Collapsed to one call on a side: none.** Fewer than 3 on a side: 11 of 40.
