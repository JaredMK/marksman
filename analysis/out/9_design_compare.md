## 9. Design comparison: how to turn a snap back into a guess

Adjusted yards (interception = -15), 1st down at the 15. "Live" = a call carrying more than 10% of that side's mix. "Can announce" = the side has one call it could tell the opponent in advance and lose nothing (within 0.05 yd).

### 1. Baseline, all 100 formation pairings

| Who can announce his call | Pairings |
| --- | --- |
| Both sides (a pure saddle point) | 3 |
| Only the offense | 1 |
| Only the defense | 1 |
| Neither (a real guess) | 95 |

- One live call for either side (the ROUND1B measure, interception now -15): 8 of 100 (offense 7, defense 1). Two or more live calls on both sides: 92.
- What announcing costs when it costs anything: offense 1.92 yd/play on average, defense 1.92. Mean value 5.99; solver error at most 0.010 yd.
- Offense's announceable call (4 pairings): by play: mesh 2, flat 1, slantFlat 1. By type: Quick pass 4.
- Defense's announceable call (4 pairings): by call: zoneBlitz 3, manSpy 1. By type: Blitz 3, Man 1.

| Offensive formation | Offense can announce (of 10) | Mean value | Defensive formation | Defense can announce (of 10) | Mean value allowed |
| --- | --- | --- | --- | --- | --- |
| Spread | 0 | 6.5 | Box | 0 | 6.2 |
| Trips | 2 | 6.6 | Press | 1 | 6.1 |
| Bunch | 0 | 5.7 | Deep shell | 0 | 4.9 |
| Backfield | 0 | 6.1 | Diamond | 1 | 5.8 |
| Twin backs | 0 | 4.9 | Blitz look | 1 | 5.9 |
| Wall | 0 | 7.5 | Umbrella | 0 | 6.3 |
| Stack | 2 | 5.4 | Spread | 0 | 6.2 |
| Twins | 0 | 5.9 | Tight | 0 | 5.8 |
| I-back | 0 | 5.1 | Overload | 1 | 6.4 |
| Tight | 0 | 6.4 | Prevent | 0 | 6.3 |

15 of 100 pairing values are whole numbers of yards: outcomes are quantised (a route breaks at 6, the catch is made at 6).

### 2. The three designs, 6 x 6 formation sample (36 pairings / reveals)

Share of pairings (A, C) or reveals (B). A "call" is what the other side has to guess at the snap: the play (A), the play plus the job change (B), the play plus the shift (C).

| Design | Offense 2+ live | Offense 3+ | Defense 2+ live | Defense 3+ | Both sides 2+ | One live call for either side |
| --- | --- | --- | --- | --- | --- | --- |
| A baseline | 92% | 64% | 100% | 86% | 92% | 8% |
| B blind, no audible | 83% | 67% | 83% | 83% | 69% | 31% |
| B blind + audible | 100% | 72% | 100% | 94% | 100% | 0% |
| C defense shift only | 97% | 83% | 100% | 83% | 97% | 3% |
| C offense motion only | 97% | 67% | 97% | 81% | 94% | 6% |
| C shift + motion | 100% | 83% | 97% | 83% | 97% | 3% |

What it costs a side per play to have its call known in advance: A offense 2.06 yd, defense 1.75; C (shift + motion) offense 4.20, defense 3.22.

### 3. What the adjustment is worth (adjusted yards per play, offense's point of view)

| Design | Nobody adjusts | Only offense adjusts | Only defense adjusts | Both adjust | Offense gain | Defense gain | For scale: seeing the other call outright |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B (audible) | 6.68 | 9.29 | 3.36 | 5.91 | +2.62 | -3.32 | offense +8.54, defense -5.81 |
| C (shift) | 6.20 | 8.45 | 3.85 | 6.42 | +2.25 | -2.35 | offense +9.13, defense -4.34 |

Baseline value on this sample 6.20. Solver error: B 0.015 yd, C 0.010 yd.

- B: the offense changes a job on 82% of snaps (slant 23%, go 23%, out 14%, block 14%, flat 9%, curl 9%, post 7%); the defense on 75% (man 31%, underneath zone 27%, deep zone 26%, blitz 11%, spy 5%).
- C: the offense motions on 94% of snaps (right 56%, left 44%); the defense shifts on 100% (sideways 41%, up to the line 32%, back 27%).
- B, calls live before the reveal (the blind pick alone): offense 3.5 per formation, defense 3.8.

### 4. Skill check: a rule-of-thumb coach against a random playbook

The coach calls whatever does best on average against random calls, using only what the design lets him see, and makes his one adjustment the same way. The random coach picks any play and never adjusts.

| Design | His offense vs random defense | Random offense vs his defense | Random vs random | His edge per play |
| --- | --- | --- | --- | --- |
| A | 14.1 | 2.6 | 7.1 | +11.4 |
| B | 16.1 | 1.7 | 7.1 | +14.4 |
| C | 18.2 | 1.1 | 7.1 | +17.1 |
