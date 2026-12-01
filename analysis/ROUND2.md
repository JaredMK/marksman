# Round 2: results

Branch `claude/round-2`, not merged. Numbers come from `8_acceptance.js --robust --ai`, `2_skill_ladder.js`, `10_adaptation.js` and its `--bait=300` mode. Full tables are in `out/`.

## What changed

**1. No announceable calls.** A side can "announce" its call in a formation pairing if naming it in advance costs 0.05 yd a play or less. Round 1b had 5 such pairings of 100. Tuning global values only moved the exceptions around (3 to 8 remained whichever value I tried), so the fix is six small changes to offensive formations. No mechanic was added.

| Formation | Change |
| --- | --- |
| Trips | inside receiver 1 yd further in and 1 yd deeper |
| Stack | front receiver half a yard in |
| I-back | back offset 1.5 yd to the left |
| Backfield | right receiver 2 yd in |
| Spread | right receiver 1 yd in |
| Bunch | back man of the bunch 1 yd deeper |

Result: **0 of 100**. Being read costs the offense 2.4 yd a play on average and never less than 0.34; the defense 2.2 and never less than 0.37. The average pairing is worth 6.25 yd to the offense (was 5.99).

**2. The AI adapts.** It keeps the opponent's last 24 calls. Each one votes for the playbook call it most resembles (same shape, else same type and first read, else same type), with recent calls and calls from the same down, distance and formation counting more. The AI's belief about the next call moves toward those votes by N / (N + 4), capped at 65%, so the other 35% or more always stays on what the situation alone suggests. Once the lean passes 25% it also tries its two best direct answers to the most likely call. Six numbers in `CONFIG.ai` (`adapt*`) control this. Easy does not adapt.

**3. Replay cues.** On each read the replay draws a thin ring around the receiver sized to the room the QB judged he had: red for a read he passed up, gold for the one he threw. On a breakup or interception the defender who beat the read gets red brackets and a red arrow along his path from the release. Margins go in the caption strip under the field ("#80 looks open by 2.1 yd", "won it by 0.4 yd", "50/50 ball", "broken up by #55: lost by 0.6 yd"). Nothing is written on the field. Checked on a phone-size screen.

**Analysis fixes.** The acceptance solver now stops at 0.01 yd (it was scaled so that the stop meant 0.4 yd). The robustness sweep now uses all 100 formation pairings; the old 36-pairing sample stopped being representative once four of its six offensive formations were nudged.

## Adaptation numbers

Adjusted yards per play (interception = -15), 1st down at the 15 every snap, formations dealt as in the game. Each figure is the same AI with its memory on minus memory off. 16 sequences of 8 snaps per call.

**A coach who repeats one offensive play** (yards lost to the AI's defense):

| Snap | 1 | 2 | 3 | 4 | 5 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- |
| Medium | -0.9 | -1.0 | -1.5 | -2.0 | -1.4 | -1.4 |
| Hard | +0.3 | -2.0 | -1.3 | -1.5 | -2.7 | -1.8 |

For scale, Medium's defense allows 4.9 without memory and Hard's 4.0, so by the fourth repeat the habit costs about 30% against Medium and 45% against Hard. Medium's -0.9 on snap 1 is noise: nothing has been seen yet.

**A coach who repeats one defensive call** (extra yards allowed to the AI's offense):

| Snap | 1 | 2 | 3 | 4 | 5 | Snaps 4-8 |
| --- | --- | --- | --- | --- | --- | --- |
| Medium | +0.4 | +4.3 | +6.3 | +3.5 | +5.5 | +6.1 |
| Hard | -0.3 | +7.1 | +8.2 | +6.3 | +11.8 | +10.3 |

**A coach who mixes at random** (snaps 4-8): on offense -0.1 against Medium and +0.2 against Hard; on defense +0.0 and +0.4. Mixing costs nothing.

**Bait** (show one play four times, then call another on snap 5; 300 tries per bait):

| | Medium | Hard |
| --- | --- | --- |
| dive, then deepShot | -2.5 | +5.1 |
| slants, then deepShot | +1.1 | +3.1 |
| deepShot, then dive | +0.1 | +0.3 |
| goCurl, then qbDive | +0.2 | +0.6 |
| All four | -0.3 | +2.3 |

Hard can be baited: showing a short play and then throwing deep gains 3 to 5 yards on the switch. Against Medium the bait shows nothing measurable (noise is about 0.5 yd on the total).

Which habits cost most (snaps 4-8, Hard): deepShot -6.3, goCurl -4.9, qbDive -3.0 on offense; all-out blitz +20.0, 2-man blitz +19.1, underneath zone +14.3 on defense. The cheapest habits to keep are slantFlat on offense and man-free on defense (+4.5).

## Acceptance

| Criterion | Result | Met? |
| --- | --- | --- |
| Deterministic | 4,300 matchups re-run: 0 differed. The seeded coin decided 1.8% of plays | Yes |
| No pairing has an announceable call | 0 of 100 | Yes |
| 3+ calls per side above 10% | Offense goCurl 41%, qbDive 38%, deepShot 21%. Defense cover 3 39%, man-free 39%, cover 2 22% | Yes |
| No single call strictly dominated | None, either side | Yes |
| No archetype strictly dominated | **QB keep is**, by quick pass: worse against every defensive group by 0.4 yd or more | **No (new)** |
| Robust to +/-10% on 20 key values | All 40 variations keep 2+ calls a side; 34 keep 3+. Round 1b's collapse (defenders 10% slower) is gone | Yes |
| Trained AI vs itself: TD on 35-50% of drives | Medium 43% (560 drives). Hard 29% (690 drives) | Medium yes; **hard under, as in 1b** |
| Interceptions and breakups come from misreads | 97% of 1,420 were throws the QB saw as open (by 3.0 yd on average) | Yes |
| Quick throws beat a blitz | 7.3 against blitzes, 4.3 against man | Yes |
| Tight man holds quick passes to 3-4 | 4.3 | Close, as in 1b |
| Underneath zones hold quick passes to 3-4 | 5.3 | **No, as in 1b** |
| Mid pass even against man | **6.9** (was 5.9) | **Slipped** |
| Deep row kept | Beats man without a safety and the underneath zone; loses to shells (9% intercepted) and to an unblocked blitz | Yes |
| Runs sustain a drive in good matchups | Handoff 6.4 and QB keep 6.1 against deep shells; 39% of run matchups gain 5+ | Yes |
| Blocker count never raises sacks | 39% / 17% / 9% with 0 / 1 / 2 blockers | Yes |
| Block target and decoy show leverage | Target: mean 1.7 yd, median 0.0. Decoy: mean absolute change 1.2 yd | Partly, as before |
| 3-yard route nudge moves the result 5 yd or less | Median 0.0, 90th pct 6.0; 12% move more than 5 | Yes |

**Second method.** An exact linear-programme solver (`lp.js`, simplex) was run on the same matrices as the regret-matching solver. On the pooled matrix: 5.91 against 5.92, same three calls a side. On the 100 single-pairing games the two never differ by more than 0.004 yd. The announceable-call test uses the exact values.

## Difficulty ladder after retraining

Same training budget as round 1b. 40 games per pairing, first to 3 touchdowns. Win rate of the row coach against the column coach:

| | masher | playbook | heuristic | medium | hard |
| --- | --- | --- | --- | --- | --- |
| masher | - | 33% | 0% | 3% | 0% |
| playbook | 68% | - | 3% | 3% | 0% |
| heuristic | 100% | 98% | - | 3% | 0% |
| medium | 98% | 98% | 98% | - | 10% |
| hard | 100% | 100% | 100% | 90% | - |

The ladder holds at every rung. Medium now beats the hand-written coach 98% of the time (was 75%); the likely reason is that it now punishes that coach's habits.

## What missed, and why

1. **QB keep is dominated as a group.** The Spread and Backfield nudges cost QB keeps against man coverage in those two formations (3.7 to 2.5 and 3.8 to 2.1), which drops the group's average against man from 4.2 to 3.9, below quick passes at 4.3. In practice the QB dive is still 38% of the offense's best mix and no single call is dominated, so I read this as the group average hiding a live play. Fixing it means another formation change and a full retrain.
2. **Mid pass against man is 6.9, not even.** The same nudges lifted both mid-pass plays against man-free and man with a spy, by 0.5 to 1.5 yd each.
3. **Hard against itself: 29% of drives.** With the AI's memory switched off it is 34% (583 drives), so most of the gap to round 1b's 30-35% is the two AIs adapting to each other, where the defense gains more. Hard does not mix (it always takes its best-looking call), which makes it readable by its own adaptation.
4. **The zero-announceable result is exact only at the shipped values.** In 25 of 40 +/-10% variations it stays at zero; in the others 1 to 7 pairings come back (7 with passes 10% slower or defenders 10% faster). Any later balance change should be followed by a rerun of section 3b.
5. **Medium cannot be baited measurably.** Hard can.
6. **Carried over from 1b:** underneath zones give 5.3 to quick passes; block target matters in under half of handoffs.

## UI checks

Route check, three random-tap soaks, the two-device and rejoin tests and the save/resume walkthrough all pass on this build.
