## Acceptance, rounds 1 and 1b (12500 plan pairs: every formation pairing x every play x every call)

### 1. Identical plans give identical results
4200 matchups re-run from fresh copies of the same two plans: **0 differed**. A "50/50 ball" (the seeded coin) decided 230 of 12500 plays (1.8%).

### 2. Counter matrix: yards per play / TD% / turnover% / sack%

| Offense \\ Defense | Man | Zone | Deep shell | Blitz | All-out blitz |
| --- | --- | --- | --- | --- | --- |
| Deep pass | 6.6 / 0 / 0 / 1 | 21.3 / 13 / 1 / 0 | 4.0 / 1 / 11 / 2 | 4.3 / 3 / 1 / 18 | 2.8 / 20 / 0 / 77 |
| Mid pass | 5.9 / 0 / 0 / 0 | 6.3 / 3 / 1 / 0 | 6.1 / 0 / 1 / 0 | 10.2 / 4 / 0 / 0 | 38.2 / 81 / 0 / 0 |
| Quick pass | 4.3 / 0 / 0 / 0 | 5.2 / 1 / 0 / 0 | 6.6 / 0 / 0 / 0 | 7.3 / 1 / 0 / 0 | 20.3 / 5 / 0 / 0 |
| Handoff | 4.1 / 0 / 0 / 0 | 3.9 / 0 / 0 / 0 | 6.3 / 0 / 0 / 0 | 2.1 / 0 / 0 / 0 | 1.5 / 0 / 0 / 0 |
| QB keep | 4.2 / 0 / 0 / 0 | 4.3 / 0 / 0 / 0 | 6.1 / 0 / 0 / 0 | 2.3 / 0 / 0 / 0 | 0.0 / 0 / 0 / 0 |

Adjusted yards (interception = -15) for every play against every call:

|  | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| slants | 3.9 | 4.0 | 5.8 | 10.3 | 5.6 | 5.8 | 5.4 | 7.3 | 4.4 | 19.4 |
| slantFlat | 3.4 | 4.2 | 5.6 | 8.8 | 6.4 | 7.0 | 5.2 | 7.5 | 4.9 | 17.1 |
| flat | 4.1 | 5.0 | 6.0 | 9.3 | 3.8 | 8.0 | 4.6 | 7.8 | 6.9 | 11.5 |
| outs | 3.4 | 6.5 | 7.2 | 12.9 | 4.6 | 6.7 | 8.4 | 7.6 | 6.0 | 29.8 |
| mesh | 4.2 | 4.7 | 5.1 | 9.4 | 5.9 | 7.3 | 6.1 | 7.6 | 3.5 | 23.6 |
| curlFlat | 3.5 | 0.7 | 8.7 | 14.7 | 4.9 | 6.8 | 6.4 | 5.5 | 4.9 | 37.6 |
| goCurl | 4.9 | 14.7 | 8.1 | 16.4 | 5.2 | 7.1 | 6.5 | 6.5 | 7.4 | 38.7 |
| deepShot | 7.4 | 13.7 | 8.4 | -0.8 | 0.8 | 1.6 | 9.6 | 3.9 | 23.4 | 1.5 |
| maxProtect | -0.7 | 5.8 | -0.5 | 8.8 | 1.0 | 2.3 | -0.7 | 4.4 | 19.0 | 4.0 |
| dive | 3.7 | 2.3 | 2.0 | 1.6 | 7.2 | 3.8 | 2.2 | 8.5 | 3.3 | 1.4 |
| sweep | 6.5 | 5.9 | 3.5 | 2.1 | 4.7 | 5.1 | 1.8 | 7.6 | 4.2 | 1.6 |
| draw | 4.1 | 2.4 | 2.1 | 1.8 | 7.0 | 4.0 | 2.1 | 8.4 | 4.2 | 1.4 |
| qbDive | 4.9 | 2.1 | 2.6 | 1.7 | 8.5 | 5.3 | 3.0 | 8.6 | 5.5 | 1.6 |
| qbSweep | 6.8 | 2.8 | 4.1 | 0.6 | 3.8 | 4.4 | 2.1 | 5.8 | 3.0 | -1.6 |

### 3. Equilibrium (on adjusted yards)
- Offense: goCurl 43%, qbDive 32%, deepShot 16%, sweep 9% — **3 calls above 10%**
- Defense: manFree 55%, cover2 19%, cover3 16%, zoneBlitz 10% — **4 calls above 10%**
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
| 1-man blitzes | 97% / -6.2 yd | 7% / 9.0 yd | 1% / -0.6 yd |
| 2-man blitz | 96% / -6.1 yd | 76% / -0.7 yd | 17% / 8.8 yd |
| All-out blitz | 100% / -6.4 yd | 79% / 3.0 yd | 73% / 4.0 yd |
| Man (no blitz) | 0% / 8.6 yd | 1% / 7.4 yd | 1% / 2.6 yd |
| Zones | 0% / 9.2 yd | 0% / 4.8 yd | 0% / 6.7 yd |
| ALL | 39% / 2.9 yd | 17% / 5.4 yd | 9% / 4.3 yd |

### 6. Small plan changes, small result changes
Moving the end of the first read's route sideways (9000 cases each):

| Nudge | Median change | 75th pct | 90th pct | Changed by more than 5 yd |
| --- | --- | --- | --- | --- |
| 1.5 yd | 0.0 | 1.0 | 2.0 | 6% |
| 3 yd | 0.0 | 1.0 | 6.0 | 11% |

### 7. Interceptions and breakups: misread or bad throw?
1351 of 9000 pass plays ended in an interception (79) or a breakup (1272).

| Why the throw was made | Share | Interceptions | Breakups |
| --- | --- | --- | --- |
| Misread: the QB saw a clean window and a defender's plan beat it | 95% | 78 | 1210 |
| Forced: no clean look, he tried the tightest window | 3% | 0 | 37 |
| Hurried: thrown early and short with a rusher on him | 2% | 1 | 25 |

How the misread throws were beaten: a zone defender reading the QB broke on the throw 66%; the receiver's man closed while the ball was in the air 17%; the receiver's man jumped the route 14%; another defender came off his own man 3%. On those throws the QB saw his receiver open by 3.1 yd on average.

### 9. The trained AI against itself

| Matchup | Drives | Touchdown | Turnover | Yards per play | Plays per drive |
| --- | --- | --- | --- | --- | --- |
| hard vs hard | 140 | 74% | 4% | 6.6 | 5.2 |
| medium vs medium | 452 | 58% | 2% | 6.3 | 5.0 |
