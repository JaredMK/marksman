## 10. Adaptation: does the AI punish a habit?

Adjusted yards per play (interception = -15) on each snap of a sequence, 1st down at the 15 every time, formations dealt as in the game. "Memory off" is the same AI with nothing remembered, so the difference is what the habit costs. 16 sequences per call per setting.

### Medium

**Scripted offense** (yards it gains; lower = the AI's defense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one play, AI remembers | 5.2 | 4.2 | 3.7 | 3.7 | 3.6 | 3.5 | 3.1 | 3.0 | 4.7 | 3.4 |
| Repeats one play, memory off | 5.6 | 5.3 | 5.4 | 5.3 | 4.9 | 4.2 | 5.5 | 5.4 | 5.5 | 5.0 |
| **Cost of the habit** | -0.4 | -1.1 | -1.7 | -1.6 | -1.3 | -0.6 | -2.4 | -2.3 | -0.8 | -1.7 |
| Mixes at random, AI remembers | 4.7 | 5.2 | 4.5 | 4.8 | 4.4 | 4.6 | 4.6 | 5.2 | 4.9 | 4.7 |
| Mixes at random, memory off | 5.5 | 5.3 | 6.7 | 5.1 | 4.7 | 5.5 | 5.5 | 5.2 | 5.4 | 5.2 |
| **Cost of mixing** | -0.8 | -0.1 | -2.2 | -0.3 | -0.3 | -0.9 | -0.8 | +0.1 | -0.4 | -0.4 |

**Scripted defense** (yards it allows; higher = the AI's offense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one call, AI remembers | 11.5 | 14.6 | 15.9 | 16.5 | 19.8 | 19.6 | 18.6 | 19.1 | 13.0 | 18.7 |
| Repeats one call, memory off | 12.2 | 11.8 | 11.3 | 12.1 | 13.0 | 11.4 | 11.6 | 13.3 | 12.0 | 12.3 |
| **Cost of the habit** | -0.8 | +2.8 | +4.5 | +4.4 | +6.7 | +8.2 | +7.0 | +5.9 | +1.0 | +6.4 |
| Mixes at random, AI remembers | 11.5 | 11.7 | 12.5 | 12.0 | 13.1 | 13.7 | 11.7 | 11.5 | 11.6 | 12.4 |
| Mixes at random, memory off | 12.5 | 11.8 | 13.7 | 11.4 | 12.4 | 12.2 | 13.0 | 13.1 | 12.1 | 12.4 |
| **Cost of mixing** | -1.0 | -0.1 | -1.2 | +0.5 | +0.7 | +1.5 | -1.3 | -1.6 | -0.5 | -0.0 |

Per call, snaps 4-8, change from remembering: offense deepShot -5.6, curlFlat -3.7, outs -3.7, goCurl -2.8, draw -2.1, mesh -1.4, sweep -1.4, dive -1.3, slantFlat -1.0, qbDive -1.0, qbSweep -0.3, maxProtect +0.1, slants +0.5, flat +0.5. Defense (yards allowed) blitz2 +14.4, allBlitz +10.5, zoneBlitz +6.6, cover3 +6.1, under +5.8, manSpy +5.4, manFree +4.6, cover2 +4.4, prevent +3.9, manBlitz +2.5.

### Hard

**Scripted offense** (yards it gains; lower = the AI's defense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one play, AI remembers | 4.2 | 3.2 | 2.3 | 2.6 | 1.7 | 2.1 | 2.2 | 2.3 | 3.7 | 2.2 |
| Repeats one play, memory off | 3.8 | 4.4 | 3.9 | 3.7 | 4.4 | 3.9 | 3.9 | 4.2 | 4.1 | 4.0 |
| **Cost of the habit** | +0.4 | -1.2 | -1.6 | -1.1 | -2.7 | -1.9 | -1.6 | -1.9 | -0.4 | -1.8 |
| Mixes at random, AI remembers | 3.9 | 3.9 | 4.4 | 3.8 | 4.8 | 3.8 | 4.3 | 4.0 | 3.9 | 4.1 |
| Mixes at random, memory off | 4.5 | 4.5 | 4.4 | 3.4 | 3.7 | 3.7 | 3.8 | 3.7 | 4.5 | 3.7 |
| **Cost of mixing** | -0.5 | -0.6 | +0.0 | +0.3 | +1.0 | +0.0 | +0.5 | +0.3 | -0.6 | +0.4 |

**Scripted defense** (yards it allows; higher = the AI's offense has caught on)

| Snap | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Snaps 1-2 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Repeats one call, AI remembers | 14.5 | 20.2 | 22.6 | 22.6 | 25.7 | 24.3 | 24.1 | 24.6 | 17.4 | 24.3 |
| Repeats one call, memory off | 15.5 | 13.9 | 15.2 | 17.3 | 14.2 | 13.4 | 12.9 | 15.5 | 14.7 | 14.7 |
| **Cost of the habit** | -1.0 | +6.3 | +7.5 | +5.3 | +11.5 | +10.9 | +11.2 | +9.0 | +2.6 | +9.6 |
| Mixes at random, AI remembers | 16.3 | 16.2 | 15.2 | 14.9 | 16.0 | 15.2 | 16.8 | 15.9 | 16.2 | 15.8 |
| Mixes at random, memory off | 13.7 | 15.1 | 16.0 | 14.0 | 14.5 | 16.8 | 13.3 | 14.4 | 14.4 | 14.6 |
| **Cost of mixing** | +2.6 | +1.1 | -0.8 | +0.9 | +1.6 | -1.6 | +3.6 | +1.6 | +1.8 | +1.2 |

Per call, snaps 4-8, change from remembering: offense deepShot -6.8, goCurl -5.1, draw -2.8, qbDive -2.7, qbSweep -2.0, outs -1.4, curlFlat -1.4, sweep -1.3, flat -1.0, mesh -0.8, dive -0.7, maxProtect -0.1, slants +0.1, slantFlat +0.2. Defense (yards allowed) allBlitz +20.6, blitz2 +19.7, under +12.8, zoneBlitz +10.1, manSpy +8.9, cover3 +7.3, manBlitz +5.7, cover2 +4.8, manFree +2.9, prevent +2.9.

