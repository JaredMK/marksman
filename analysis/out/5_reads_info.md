## 5. Information and reads

### (a) Is repetition punished? Does the AI adapt?
Drive value (0-100) of the OFFENSE on each snap (1st down at the 20), by how far into the sequence it is. "Memory" = the hard AI's record of what the opponent has called.

| Repeated call | AI memory | Snaps 1-4 | Snaps 5-10 | Snaps 11-20 | AI's answers on snaps 11-20 |
| --- | --- | --- | --- | --- | --- |
| Offense always calls slants | on | 28 | 26 | 27 | manFree 41%, cover2 14%, manBlitz 13% |
| Offense always calls slants | off | 27 | 27 | 27 | manFree 38%, cover2 13%, manBlitz 12% |
| Offense always calls deepShot | on | 32 | 30 | 34 | manFree 27%, prevent 13%, cover2 13% |
| Offense always calls deepShot | off | 34 | 31 | 33 | manFree 38%, cover2 13%, manBlitz 12% |
| Offense always calls dive | on | 28 | 29 | 29 | manFree 46%, manBlitz 12%, manSpy 11% |
| Offense always calls dive | off | 29 | 29 | 30 | manFree 33%, manSpy 15%, cover2 13% |
| Defense always calls allBlitz | on | 76 | 82 | 81 | deepShot 43%, slants 18%, slantFlat 14% |
| Defense always calls allBlitz | off | 71 | 78 | 76 | deepShot 43%, slants 12%, goCurl 11% |
| Defense always calls prevent | on | 37 | 35 | 36 | deepShot 43%, slants 17%, goCurl 10% |
| Defense always calls prevent | off | 37 | 31 | 34 | deepShot 43%, slants 12%, goCurl 11% |
| Defense always calls manFree | on | 32 | 32 | 34 | deepShot 46%, slants 15%, slantFlat 11% |
| Defense always calls manFree | off | 33 | 30 | 33 | deepShot 43%, slants 12%, goCurl 11% |

### (b) Does read order matter?
96 pass plays with three reads (4 plays x 6 formation pairs x 4 coverages), 150 replays per order.

| Coverage | Best order (value) | Worst order | Gap | Yards: best / worst | 1 read | 2 reads | 3 reads |
| --- | --- | --- | --- | --- | --- | --- | --- |
| manFree | 29 | 27 | 2 | 4.3 / 1.7 | 27 | 28 | 28 |
| cover3 | 50 | 27 | 23 | 16.3 / 4.2 | 28 | 29 | 29 |
| under | 49 | 27 | 22 | 14.8 / 2.0 | 27 | 28 | 32 |
| manBlitz | 32 | 27 | 5 | 5.8 / -1.6 | 29 | 29 | 29 |
| ALL | 40 | 27 | 13 | 10.3 / 1.6 | 28 | 28 | 29 |

Noise check: with 150 replays the standard error of one order's value is about 1.5 points, so the best-of-6 vs worst-of-6 gap would be about 4 points by chance alone.

### (c) The QB-run fallback
With three reads the QB ran on 16% of snaps for 1.2 yd on average. With 1 / 2 / 3 reads he ran on 44% / 24% / 16% of snaps.
Same plays with a QB who cycles through his reads three times instead of running (old behaviour): value 29 vs 29 now; yards 3.9 vs 4.2.
