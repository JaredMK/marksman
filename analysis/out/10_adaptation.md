## 10. Adaptation: does the AI punish a habit?

Adjusted yards per play (interception = -15) on each snap of a sequence, 1st down at the 15 every time, formations dealt as in the game. "Memory off" is the same AI with nothing remembered, so the difference is what the habit costs. 16 sequences per call per setting.

### Medium

**Scripted offense** (yards it gains; lower = the AI's defense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one play, AI remembers | 4.5 | 4.2 | 3.9 | 3.2 | 3.4 | 3.8 | 3.7 | 3.5 | 4.3 | 3.5 |
| Repeats one play, memory off | 5.3 | 5.2 | 5.4 | 5.2 | 4.8 | 3.9 | 5.4 | 5.1 | 5.3 | 4.9 |
| **Cost of the habit** | -0.9 | -1.0 | -1.5 | -2.0 | -1.4 | -0.1 | -1.7 | -1.6 | -1.0 | -1.4 |
| Mixes at random, AI remembers | 5.3 | 4.7 | 4.8 | 5.0 | 4.9 | 5.4 | 5.0 | 5.1 | 5.0 | 5.1 |
| Mixes at random, memory off | 5.5 | 4.9 | 6.4 | 5.2 | 4.7 | 5.4 | 5.4 | 5.0 | 5.2 | 5.1 |
| **Cost of mixing** | -0.2 | -0.2 | -1.5 | -0.2 | +0.2 | +0.0 | -0.4 | +0.0 | -0.2 | -0.1 |

**Scripted defense** (yards it allows; higher = the AI's offense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one call, AI remembers | 12.3 | 15.9 | 17.3 | 15.6 | 17.8 | 19.0 | 18.7 | 20.0 | 14.1 | 18.2 |
| Repeats one call, memory off | 11.9 | 11.6 | 10.9 | 12.1 | 12.3 | 11.1 | 11.8 | 13.1 | 11.8 | 12.1 |
| **Cost of the habit** | +0.4 | +4.3 | +6.3 | +3.5 | +5.5 | +7.9 | +6.9 | +6.9 | +2.3 | +6.1 |
| Mixes at random, AI remembers | 11.7 | 12.0 | 12.7 | 10.8 | 13.1 | 11.3 | 12.4 | 13.4 | 11.8 | 12.2 |
| Mixes at random, memory off | 12.5 | 11.4 | 13.8 | 11.6 | 12.1 | 12.0 | 12.7 | 12.6 | 11.9 | 12.2 |
| **Cost of mixing** | -0.9 | +0.6 | -1.1 | -0.7 | +0.9 | -0.7 | -0.3 | +0.8 | -0.1 | +0.0 |

**Bait** (show one play four times, then call something else on snap 5): the switch gains 6.4 with the AI's memory on and 5.2 with it off (+1.2), over 128 tries.

Per call, snaps 4-8, change from remembering: offense curlFlat -3.9, outs -3.6, deepShot -2.8, goCurl -2.1, draw -1.8, sweep -1.5, dive -1.4, mesh -1.4, slantFlat -1.0, qbDive -0.8, maxProtect -0.1, qbSweep +0.1, flat +0.5, slants +0.5. Defense (yards allowed) blitz2 +13.4, allBlitz +11.3, under +7.2, manSpy +6.4, cover3 +5.7, manFree +4.7, zoneBlitz +4.3, cover2 +3.7, manBlitz +2.4, prevent +2.3.

### Hard

**Scripted offense** (yards it gains; lower = the AI's defense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one play, AI remembers | 4.1 | 2.7 | 2.5 | 2.0 | 1.7 | 2.1 | 2.3 | 2.6 | 3.4 | 2.1 |
| Repeats one play, memory off | 3.8 | 4.6 | 3.8 | 3.5 | 4.5 | 3.9 | 3.8 | 4.2 | 4.2 | 4.0 |
| **Cost of the habit** | +0.3 | -2.0 | -1.3 | -1.5 | -2.7 | -1.8 | -1.5 | -1.7 | -0.8 | -1.8 |
| Mixes at random, AI remembers | 3.6 | 3.6 | 4.6 | 3.6 | 3.8 | 4.1 | 3.6 | 4.1 | 3.6 | 3.8 |
| Mixes at random, memory off | 4.3 | 4.3 | 4.1 | 3.4 | 3.6 | 3.6 | 3.8 | 3.6 | 4.3 | 3.6 |
| **Cost of mixing** | -0.7 | -0.7 | +0.5 | +0.1 | +0.2 | +0.4 | -0.3 | +0.5 | -0.7 | +0.2 |

**Scripted defense** (yards it allows; higher = the AI's offense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one call, AI remembers | 14.0 | 21.0 | 23.3 | 23.6 | 25.9 | 25.7 | 23.2 | 25.4 | 17.5 | 24.8 |
| Repeats one call, memory off | 14.3 | 13.8 | 15.1 | 17.3 | 14.1 | 13.2 | 12.9 | 14.8 | 14.1 | 14.4 |
| **Cost of the habit** | -0.3 | +7.1 | +8.2 | +6.3 | +11.8 | +12.6 | +10.3 | +10.6 | +3.4 | +10.3 |
| Mixes at random, AI remembers | 15.0 | 13.8 | 15.1 | 13.1 | 15.2 | 14.9 | 16.0 | 14.6 | 14.4 | 14.8 |
| Mixes at random, memory off | 12.8 | 14.5 | 15.5 | 13.8 | 14.9 | 16.5 | 12.6 | 13.7 | 13.6 | 14.3 |
| **Cost of mixing** | +2.3 | -0.7 | -0.4 | -0.7 | +0.3 | -1.6 | +3.4 | +0.9 | +0.8 | +0.4 |

**Bait** (show one play four times, then call something else on snap 5): the switch gains 3.8 with the AI's memory on and 3.6 with it off (+0.2), over 127 tries.

Per call, snaps 4-8, change from remembering: offense deepShot -6.3, goCurl -4.9, qbDive -3.0, draw -2.3, qbSweep -1.9, curlFlat -1.4, outs -1.4, sweep -1.3, flat -1.0, mesh -0.7, dive -0.6, slants -0.6, maxProtect -0.4, slantFlat +0.0. Defense (yards allowed) allBlitz +20.0, blitz2 +19.1, under +14.3, zoneBlitz +10.3, cover3 +10.1, manSpy +8.0, cover2 +5.8, manBlitz +5.8, prevent +5.5, manFree +4.5.

