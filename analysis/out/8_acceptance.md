## Round 1 acceptance (12500 plan pairs: every formation pairing x every play x every call)

### 1. Identical plans give identical results
4200 matchups re-run from fresh copies of the same two plans: **0 differed**. A "50/50 ball" (the seeded coin) decided 43 of 12500 plays (0.3%).

### 2. Counter matrix: yards per play / TD% / turnover% / sack%

| Offense \\ Defense | Man | Zone | Deep shell | Blitz | All-out blitz |
| --- | --- | --- | --- | --- | --- |
| Deep pass | 8.8 / 0 / 4 / 1 | 5.8 / 6 / 0 / 2 | 5.0 / 0 / 0 / 2 | 5.7 / 3 / 2 / 21 | 2.8 / 20 / 0 / 77 |
| Mid pass | 11.3 / 1 / 4 / 0 | 5.5 / 4 / 6 / 0 | 7.0 / 0 / 4 / 0 | 9.1 / 4 / 7 / 0 | 38.1 / 78 / 0 / 0 |
| Quick pass | 6.6 / 0 / 4 / 0 | 6.8 / 0 / 1 / 0 | 7.2 / 0 / 1 / 0 | 5.8 / 0 / 1 / 0 | 17.8 / 5 / 0 / 0 |
| Handoff | 4.9 / 0 / 0 / 0 | 4.9 / 0 / 0 / 0 | 7.4 / 0 / 0 / 0 | 2.3 / 0 / 0 / 0 | 1.5 / 0 / 0 / 0 |
| QB keep | 5.7 / 0 / 0 / 0 | 7.6 / 0 / 0 / 0 | 8.5 / 0 / 0 / 0 | 2.9 / 0 / 0 / 0 | -0.0 / 0 / 0 / 0 |

Adjusted yards (interception = -15) for every play against every call:

|  | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| slants | 6.6 | 3.1 | 3.6 | 7.3 | 4.7 | 6.4 | 4.6 | 7.5 | 6.1 | 12.5 |
| slantFlat | 5.9 | 10.5 | 4.2 | 6.9 | 7.7 | 7.4 | 6.6 | 7.8 | 8.2 | 19.1 |
| flat | 1.9 | 6.5 | 3.0 | 4.0 | 4.2 | 8.3 | 5.6 | 8.0 | 5.5 | 10.6 |
| outs | 8.8 | 9.8 | 4.0 | 7.2 | 8.8 | 7.0 | 8.0 | 7.3 | 9.2 | 27.7 |
| mesh | 3.0 | 4.3 | 4.8 | 8.0 | 6.8 | 6.8 | 6.1 | 7.4 | 3.9 | 18.9 |
| curlFlat | 6.3 | 1.1 | 2.5 | 5.1 | 5.1 | 6.9 | 4.5 | 7.4 | 4.9 | 38.1 |
| goCurl | 15.3 | 20.2 | 17.2 | 13.5 | 4.3 | 6.7 | 6.2 | 7.5 | 4.4 | 38.0 |
| deepShot | 11.1 | 14.6 | 11.7 | -0.2 | 7.7 | 4.2 | 2.1 | 5.0 | 6.7 | 1.5 |
| maxProtect | -2.3 | 9.7 | 8.0 | 11.1 | 5.3 | 2.9 | -0.1 | 5.0 | 4.8 | 4.0 |
| dive | 4.0 | 2.8 | 2.0 | 1.6 | 8.5 | 4.1 | 2.8 | 9.9 | 4.0 | 1.4 |
| sweep | 7.1 | 8.1 | 3.4 | 2.3 | 5.9 | 5.9 | 2.2 | 9.3 | 6.2 | 1.6 |
| draw | 4.4 | 3.1 | 2.0 | 1.7 | 8.5 | 4.3 | 2.5 | 10.3 | 4.5 | 1.4 |
| qbDive | 5.8 | 3.8 | 2.8 | 2.7 | 12.4 | 7.1 | 5.9 | 11.7 | 9.4 | 1.9 |
| qbSweep | 7.0 | 6.0 | 3.6 | -0.6 | 6.9 | 6.4 | 2.8 | 6.3 | 5.8 | -2.0 |

### 3. Equilibrium (on adjusted yards)
- Offense: outs 56%, goCurl 26%, flat 13%, qbDive 4% — **3 calls above 10%**
- Defense: cover3 67%, zoneBlitz 16%, cover2 9%, manBlitz 7% — **2 calls above 10%**
- Value: 7.1 adjusted yards per play
- Strictly dominated archetypes (another is at least 0.25 yd better in every column): offense none; defense Man
- Strictly dominated single calls: offense dive, draw, qbSweep; defense none

### 4. Runs
| Run | manFree | manSpy | manBlitz | blitz2 | cover2 | cover3 | zoneBlitz | prevent | under | allBlitz |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dive | 4.0 | 2.8 | 2.0 | 1.6 | 8.5 | 4.1 | 2.8 | 9.9 | 4.0 | 1.4 |
| sweep | 7.1 | 8.1 | 3.4 | 2.3 | 5.9 | 5.9 | 2.2 | 9.3 | 6.2 | 1.6 |
| draw | 4.4 | 3.1 | 2.0 | 1.7 | 8.5 | 4.3 | 2.5 | 10.3 | 4.5 | 1.4 |
| qbDive | 5.8 | 3.8 | 2.8 | 2.7 | 12.4 | 7.1 | 5.9 | 11.7 | 9.4 | 1.9 |
| qbSweep | 7.0 | 6.0 | 3.6 | -0.6 | 6.9 | 6.4 | 2.8 | 6.3 | 5.8 | -2.0 |

47% of all run matchups gain 5 or more; best archetype cells: handoff 7.4, QB keep 8.5 yd/play.

### 5. Blocks, decoys, protection
- **Whom the lead blocker takes** (5 options, 750 handoffs): best minus worst = median 0.0 yd, mean 2.3, 90th percentile 7.0.
- **Block vs decoy route** for that player: mean change man -0.2 yd, zone -0.4 yd, blitz -0.6 yd (positive = the decoy is better); mean absolute change 1.4 yd.
- **Blockers kept in on a deep post** (sack rate / yards):

| Against | 0 blockers | 1 blocker | 2 blockers |
| --- | --- | --- | --- |
| 1-man blitzes | 100% / -6.4 yd | 8% / 6.8 yd | 3% / 3.9 yd |
| 2-man blitz | 100% / -6.4 yd | 79% / -1.9 yd | 19% / 11.1 yd |
| All-out blitz | 100% / -6.4 yd | 79% / 3.0 yd | 73% / 4.0 yd |
| Man (no blitz) | 0% / 15.1 yd | 2% / 12.7 yd | 1% / 3.8 yd |
| Zones | 0% / 4.8 yd | 0% / 5.8 yd | 0% / 4.5 yd |
| ALL | 40% / 2.4 yd | 18% / 6.3 yd | 10% / 4.9 yd |

### 6. Small plan changes, small result changes
Moving the end of the first read's route sideways (9000 cases each):

| Nudge | Median change | 75th pct | 90th pct | Changed by more than 5 yd |
| --- | --- | --- | --- | --- |
| 1.5 yd | 0.0 | 1.0 | 3.0 | 7% |
| 3 yd | 0.0 | 2.0 | 6.0 | 12% |
