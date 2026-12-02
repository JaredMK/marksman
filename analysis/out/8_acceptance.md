## Acceptance, rounds 1, 1b and 2 (12800 plan pairs: every formation pairing x every play x every call)

### 1. Identical plans give identical results
4300 matchups re-run from fresh copies of the same two plans: **0 differed**. A "50/50 ball" (the seeded coin) decided 236 of 12800 plays (1.8%).

### 2. Counter matrix: yards per play / TD% / turnover% / sack%

| Offense \\ Defense | Man | Zone | Deep shell | Blitz | All-out blitz |
| --- | --- | --- | --- | --- | --- |
| Deep pass | 7.6 / 0 / 0 / 0 | 21.9 / 10 / 1 / 0 | 6.1 / 0 / 9 / 0 | 4.8 / 3 / 1 / 17 | 4.1 / 21 / 0 / 76 |
| Mid pass | 7.0 / 0 / 0 / 0 | 7.5 / 5 / 1 / 0 | 5.9 / 0 / 1 / 0 | 12.4 / 4 / 0 / 0 | 42.9 / 83 / 0 / 0 |
| Quick pass | 4.3 / 0 / 0 / 0 | 5.3 / 1 / 0 / 0 | 6.6 / 0 / 0 / 0 | 7.3 / 1 / 0 / 0 | 22.1 / 5 / 0 / 0 |
| Handoff | 4.2 / 0 / 0 / 0 | 4.0 / 0 / 0 / 0 | 6.4 / 0 / 0 / 0 | 2.5 / 0 / 0 / 0 | 1.9 / 0 / 0 / 0 |
| QB keep | 3.9 / 0 / 0 / 0 | 4.5 / 0 / 0 / 0 | 6.3 / 0 / 0 / 0 | 2.3 / 0 / 0 / 0 | 0.1 / 0 / 0 / 0 |

Adjusted yards (interception = -15) for every play against every call:

|  | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| slants | 4.3 | 4.1 | 6.0 | 11.3 | 6.6 | 5.8 | 6.2 | 8.0 | 4.9 | 21.4 |
| slantFlat | 3.3 | 4.4 | 5.6 | 8.2 | 6.0 | 7.3 | 4.6 | 7.6 | 4.9 | 19.0 |
| flat | 4.3 | 5.2 | 6.1 | 8.3 | 3.5 | 7.2 | 3.8 | 7.6 | 8.1 | 11.7 |
| outs | 3.4 | 6.4 | 7.4 | 12.3 | 4.6 | 6.8 | 7.0 | 8.0 | 5.5 | 32.9 |
| mesh | 3.4 | 4.5 | 5.4 | 11.5 | 5.8 | 7.0 | 6.1 | 7.6 | 3.3 | 25.8 |
| curlFlat | 4.0 | 1.6 | 9.4 | 18.1 | 5.0 | 6.7 | 7.2 | 5.3 | 5.3 | 42.4 |
| goCurl | 6.0 | 16.3 | 9.2 | 21.3 | 4.3 | 7.0 | 9.0 | 6.0 | 9.6 | 43.4 |
| deepShot | 8.4 | 14.9 | 9.5 | -0.0 | 4.2 | 4.7 | 9.9 | 7.3 | 24.1 | 2.8 |
| maxProtect | -1.2 | 8.2 | -1.2 | 10.2 | 3.6 | 3.7 | -0.1 | 4.9 | 19.6 | 5.5 |
| dive | 3.7 | 3.4 | 2.9 | 1.9 | 7.2 | 4.8 | 2.9 | 8.7 | 3.8 | 2.5 |
| sweep | 6.2 | 5.2 | 2.9 | 1.8 | 4.4 | 4.8 | 1.8 | 7.4 | 4.1 | 1.4 |
| draw | 3.6 | 3.4 | 2.8 | 2.1 | 7.5 | 4.4 | 2.9 | 8.5 | 4.1 | 1.8 |
| qbDive | 4.8 | 2.3 | 3.0 | 1.9 | 8.8 | 5.8 | 3.2 | 8.6 | 5.7 | 1.8 |
| qbSweep | 5.8 | 2.9 | 3.6 | 0.3 | 4.0 | 4.2 | 1.9 | 6.6 | 3.2 | -1.6 |

### 3. Equilibrium (on adjusted yards)
- Offense: goCurl 40%, qbDive 39%, deepShot 21% — **3 calls above 10%**
- Defense: manFree 40%, cover3 39%, cover2 21% — **3 calls above 10%**
- Value: 6.1 adjusted yards per play
- Strictly dominated archetypes (another is at least 0.25 yd better in every column): offense QB keep; defense none
- Strictly dominated single calls: offense none; defense none
- Second method: an exact linear-programme solve of the same matrix gives 6.06 (regret matching 6.06), with 3 offensive and 3 defensive calls above 10%. Over the 100 single-pairing games the two methods differ by at most 0.004 yd.

### 3b. Once the formations are known, can either side announce its call?
Pairings where a side could name its call in advance and lose 0.05 yd or less: **0 of 100**. Being read costs the offense 2.47 yd a play on average and never less than 0.34 (Tight vs Press); the defense 2.16 and never less than 0.37 (Wall vs Blitz look). Mean value of a pairing 6.30.

### 4. Runs
| Run | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dive | 3.7 | 3.4 | 2.9 | 1.9 | 7.2 | 4.8 | 2.9 | 8.7 | 3.8 | 2.5 |
| sweep | 6.2 | 5.2 | 2.9 | 1.8 | 4.4 | 4.8 | 1.8 | 7.4 | 4.1 | 1.4 |
| draw | 3.6 | 3.4 | 2.8 | 2.1 | 7.5 | 4.4 | 2.9 | 8.5 | 4.1 | 1.8 |
| qbDive | 4.8 | 2.3 | 3.0 | 1.9 | 8.8 | 5.8 | 3.2 | 8.6 | 5.7 | 1.8 |
| qbSweep | 5.8 | 2.9 | 3.6 | 0.3 | 4.0 | 4.2 | 1.9 | 6.6 | 3.2 | -1.6 |

40% of all run matchups gain 5 or more; best archetype cells: handoff 6.4, QB keep 6.3 yd/play.

### 5. Blocks, decoys, protection
- **Whom the lead blocker takes** (5 options, 900 handoffs): best minus worst = median 1.0 yd, mean 1.7, 90th percentile 5.0.
- **A pass blocker's job** (protect the QB, protect either teammate, or block any of the four defenders; 2000 pass plays, adjusted yards): best minus worst = median 4.0 yd, mean 7.5, 90th percentile 24.0. The best job is protecting the QB in 55% of them, protecting a teammate in 27%, blocking a defender in 18%; the best job beats protecting the QB by 3.7 yd on average.
- **Block vs decoy route** for that player: mean change man -0.0 yd, zone -0.2 yd, blitz -0.5 yd (positive = the decoy is better); mean absolute change 1.1 yd.
- **Blockers kept in on a deep post** (sack rate / yards):

| Against | 0 blockers | 1 blocker | 2 blockers |
| --- | --- | --- | --- |
| 1-man blitzes | 97% / -6.5 yd | 6% / 7.8 yd | 1% / -0.6 yd |
| 2-man blitz | 95% / -6.3 yd | 76% / -0.7 yd | 19% / 10.2 yd |
| All-out blitz | 100% / -6.7 yd | 79% / 3.7 yd | 73% / 5.5 yd |
| Man (no blitz) | 0% / 10.6 yd | 0% / 9.1 yd | 0% / 3.5 yd |
| Zones | 0% / 9.5 yd | 0% / 5.9 yd | 0% / 7.9 yd |
| ALL | 39% / 3.3 yd | 17% / 6.0 yd | 9% / 5.3 yd |

### 6. Small plan changes, small result changes
Moving the end of the first read's route sideways (9000 cases each):

| Nudge | Median change | 75th pct | 90th pct | Changed by more than 5 yd |
| --- | --- | --- | --- | --- |
| 1.5 yd | 0.0 | 1.0 | 2.0 | 7% |
| 3 yd | 0.0 | 1.0 | 6.0 | 12% |

### 7. Interceptions and breakups: misread or bad throw?
1432 of 9000 pass plays ended in an interception (69) or a breakup (1363).

| Why the throw was made | Share | Interceptions | Breakups |
| --- | --- | --- | --- |
| Misread: the QB saw a clean window and a defender's plan beat it | 96% | 68 | 1313 |
| Forced: no clean look, he tried the tightest window | 3% | 0 | 44 |
| Hurried: thrown early and short with a rusher on him | 0% | 1 | 6 |

How the misread throws were beaten: a zone defender reading the QB broke on the throw 65%; the receiver's man closed while the ball was in the air 18%; the receiver's man jumped the route 14%; another defender came off his own man 3%. On those throws the QB saw his receiver open by 3.1 yd on average.

### 8. Robustness: each key CONFIG value at -10% and +10% (all 100 formation pairings)
Unchanged: offense 3 calls above 10%, defense 3, value 6.1; pairings with a call a side could announce: 0. Each cell: calls above 10% for offense / defense on the pooled matrix, its value, then the number of pairings with an announceable call.

| Value | -10%: calls off / def, value, announceable | +10%: calls off / def, value, announceable |
| --- | --- | --- |
| qb.throwMargin | 2 / 3, 6.0, 2 | 3 / 2, 5.7, 4 |
| qb.tightMargin | 3 / 3, 6.1, 0 | 3 / 3, 6.0, 0 |
| qb.hotMargin | 3 / 3, 6.1, 1 | 3 / 3, 6.1, 0 |
| pass.speed | 3 / 3, 5.3, 7 | 2 / 3, 7.9, 4 |
| pass.holdOn | 3 / 3, 6.2, 1 | 3 / 3, 6.0, 1 |
| pass.cleanMargin | 3 / 3, 6.1, 0 | 3 / 3, 6.1, 0 |
| speed.def | 3 / 3, 7.6, 3 | 2 / 2, 4.4, 7 |
| accel.def | 3 / 2, 7.1, 3 | 3 / 2, 5.5, 2 |
| speed.carrierMult | 3 / 3, 5.7, 0 | 2 / 3, 6.5, 0 |
| tackle.radius | 3 / 3, 6.1, 1 | 3 / 3, 5.9, 0 |
| cover.zoneReact | 3 / 3, 6.1, 0 | 3 / 3, 6.2, 0 |
| cover.manReact | 3 / 3, 6.0, 0 | 3 / 3, 6.1, 1 |
| cover.manTurn | 3 / 3, 5.3, 1 | 2 / 3, 6.3, 1 |
| cover.manCutLag | 3 / 3, 6.1, 0 | 3 / 3, 6.1, 0 |
| cover.zoneSink | 3 / 2, 5.8, 0 | 4 / 4, 5.9, 0 |
| cover.runReactZone | 3 / 3, 6.0, 0 | 3 / 3, 6.1, 0 |
| cover.runReactMan | 3 / 3, 6.1, 0 | 3 / 3, 6.1, 1 |
| rush.home | 3 / 3, 6.1, 0 | 3 / 3, 6.1, 1 |
| block.holdBase | 3 / 3, 6.1, 0 | 3 / 3, 6.1, 0 |
| block.protHold | 3 / 3, 6.0, 0 | 3 / 3, 6.1, 0 |

Across all 40 variations: offense 2-4 calls above 10%, defense 2-4, value 4.4-7.9. **Collapsed to one call on a side: none.** Fewer than 3 on a side: 9 of 40. Pairings with an announceable call: 0-7 of 100 (23 of 40 variations have none); worst: pass.speed x0.9 7, speed.def x1.1 7, qb.throwMargin x1.1 4.

### 9. The trained AI against itself

| Matchup | Drives | Touchdown | Turnover | Yards per play | Plays per drive |
| --- | --- | --- | --- | --- | --- |
| hard vs hard | 622 | 32% | 17% | 4.8 | 4.4 |
| medium vs medium | 546 | 47% | 7% | 6.6 | 4.7 |
