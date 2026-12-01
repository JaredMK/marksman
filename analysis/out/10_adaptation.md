## 10. Adaptation: does the AI punish a habit?

Adjusted yards per play (interception = -15) on each snap of a sequence, 1st down at the 15 every time, formations dealt as in the game. "Memory off" is the same AI with nothing remembered, so the difference is what the habit costs. 16 sequences per call per setting.

### Medium

**Scripted offense** (yards it gains; lower = the AI's defense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one play, AI remembers | 5.5 | 4.1 | 3.8 | 3.9 | 4.2 | 3.8 | 3.1 | 3.1 | 4.8 | 3.6 |
| Repeats one play, memory off | 5.3 | 5.5 | 5.3 | 6.1 | 5.0 | 4.2 | 5.1 | 4.5 | 5.4 | 5.0 |
| **Cost of the habit** | +0.2 | -1.4 | -1.6 | -2.2 | -0.8 | -0.4 | -2.0 | -1.5 | -0.6 | -1.4 |
| Mixes at random, AI remembers | 4.8 | 4.5 | 5.5 | 4.9 | 4.8 | 4.0 | 4.4 | 4.0 | 4.6 | 4.4 |
| Mixes at random, memory off | 5.8 | 5.5 | 5.6 | 4.8 | 5.5 | 5.7 | 4.8 | 5.2 | 5.6 | 5.2 |
| **Cost of mixing** | -1.0 | -1.0 | -0.2 | +0.1 | -0.7 | -1.6 | -0.4 | -1.2 | -1.0 | -0.8 |

**Scripted defense** (yards it allows; higher = the AI's offense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one call, AI remembers | 11.3 | 14.3 | 15.5 | 18.7 | 18.8 | 16.6 | 18.1 | 21.2 | 12.8 | 18.7 |
| Repeats one call, memory off | 10.6 | 12.9 | 11.2 | 12.2 | 13.7 | 11.7 | 11.8 | 12.6 | 11.8 | 12.4 |
| **Cost of the habit** | +0.7 | +1.4 | +4.3 | +6.5 | +5.1 | +4.9 | +6.3 | +8.6 | +1.0 | +6.3 |
| Mixes at random, AI remembers | 12.0 | 11.5 | 12.3 | 12.6 | 14.4 | 12.5 | 12.8 | 13.8 | 11.8 | 13.2 |
| Mixes at random, memory off | 13.0 | 12.6 | 14.0 | 11.2 | 11.9 | 11.0 | 11.5 | 12.3 | 12.8 | 11.6 |
| **Cost of mixing** | -1.0 | -1.1 | -1.7 | +1.4 | +2.5 | +1.5 | +1.3 | +1.5 | -1.0 | +1.7 |

**Bait** (show one play four times, then call something else on snap 5): the switch gains 6.2 with the AI's memory on and 5.3 with it off (+0.9), over 128 tries.

Per call, snaps 4-8, change from remembering: offense outs -5.1, curlFlat -3.6, sweep -2.0, mesh -1.9, goCurl -1.6, draw -1.4, qbDive -1.4, qbSweep -1.3, dive -1.1, slantFlat -0.7, flat -0.6, slants -0.1, maxProtect +0.6, deepShot +1.4. Defense (yards allowed) blitz2 +18.1, allBlitz +8.6, manSpy +7.0, under +5.8, cover2 +5.3, manFree +5.0, cover3 +4.6, prevent +4.5, zoneBlitz +2.6, manBlitz +1.5.

