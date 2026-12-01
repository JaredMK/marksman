# Strategy rebuild, round 1: results

> Superseded in part by round 1b: see `ROUND1B.md` for the current balance, counter matrix and acceptance numbers.

This round implemented fixes 1, 2, 3 and 5 from `REPORT.md` (the baseline analysis). Numbers come from `8_acceptance.js` (all 100 formation pairings x 14 plays x 10 calls, 1st down at the 20), `6_formations.js` and `2_skill_ladder.js`. Baseline tables are in `out/baseline/`.

## What changed in the sim

- **No dice.** The sim has no random numbers. The catch, interception, tip, block hold and broken tackle are rules on position, angle and stats. A dead-even contest (inside 0.12 yd) is a "50/50 ball" settled by a coin seeded from the play itself.
- **The QB works out his window.** For each read he estimates how many yards his receiver will have on the nearest defender when the ball arrives. He throws a clean window, settles for the tightest one after his last read, or tucks it. A free rusher in his face forces the ball out early and short, or a throw-away; a rusher who gets home before his hold time is a sack.
- **Graded catches.** Clean window: caught in stride. Tight window: caught, down on the spot. Defender ahead: broken up. Defender undercut the route or beat him to the spot by 0.7 yd: intercepted.
- **Blocking.** A block holds for a time set by angle and the two blocking stats and drives the defender off the spot; the runner looks for daylight behind it. In pass protection every rusher is somebody's man, including a man defender who comes because his receiver stayed in.
- **Coverage.** Man shades inside, loses a step on sharp cuts and on the hip turn, and is late to a run when chasing a receiver away. Zones sit on top of the deepest receiver in them and sink with him. A called blitz is timed to get home at 1.9 s unblocked.
- **Speed of the game.** Passes travel faster and defenders are slightly quicker than ball carriers. Without dice, that is what creates real throwing windows and stops every catch becoming a long gain.

## Acceptance

| Criterion | Result | Met? |
| --- | --- | --- |
| Identical plans give identical results | 4,200 matchups re-run from fresh copies: 0 differed. The seeded coin decided 43 of 12,500 plays (0.3%) | Yes |
| Equilibrium mix: 4+ calls per side above 10% | Offense 3 (outs 56%, goCurl 26%, flat 13%). Defense 2 (cover3 67%, zoneBlitz 16%; cover2 9%, manBlitz 7%) | **No** |
| No archetype strictly dominated | Offense: none. Defense: **Man** is dominated by the 1-2 man blitzes | **No** |
| Runs sustain a drive in good matchups | Handoff 7.4 and QB keep 8.5 yd/play against deep shells; 47% of all run matchups gain 5+ (baseline: runs averaged 0-5 everywhere) | Yes |
| Block target shows leverage | Best minus worst target: mean 2.3 yd, 90th percentile 7.0, but median 0.0 | Partly |
| Block vs decoy shows leverage | Mean absolute change 1.4 yd (baseline 0.0) | Yes, modest |
| Blocker count shows leverage, never raises sacks | Sack rate on a deep post with 0 / 1 / 2 blockers: 40% / 18% / 10% overall. Against man with no blitz: 0% / 2% / 1% | Yes overall; 1-2 points over zero against man |
| 3-yard route nudge moves the result by 5 yd or less in typical cases | Median change 0.0, 75th percentile 2.0, 90th percentile 6.0; 12% of cases move more than 5 | Yes |

## Counter matrix

Yards per play (TD% / turnover% / sack%). "Blitz" is the 1- and 2-man blitzes; the all-out blitz is shown separately because it is its own gamble.

| Offense \ Defense | Man | Zone | Deep shell | Blitz | All-out blitz |
| --- | --- | --- | --- | --- | --- |
| Deep pass | 8.8 (0 / 4 / 1) | 5.8 (6 / 0 / 2) | 5.0 (0 / 0 / 2) | 5.7 (3 / 2 / 21) | 2.8 (20 / 0 / 77) |
| Mid pass | 11.3 (1 / 4 / 0) | 5.5 (4 / 6 / 0) | 7.0 (0 / 4 / 0) | 9.1 (4 / 7 / 0) | 38.1 (78 / 0 / 0) |
| Quick pass | 6.6 (0 / 4 / 0) | 6.8 (0 / 1 / 0) | 7.2 (0 / 1 / 0) | 5.8 (0 / 1 / 0) | 17.8 (5 / 0 / 0) |
| Handoff | 4.9 | 4.9 | 7.4 | 2.3 | 1.5 |
| QB keep | 5.7 | 7.6 | 8.5 | 2.9 | 0.0 |

Against the target:

| | Man | Zone | Deep shell | Blitz |
| --- | --- | --- | --- | --- |
| Deep pass | wins: **yes** (8.8, the best deep cell) | loses: **yes** | loses: **yes** | loses unless protected: **yes** (100% sacked with no blocker, 8% with one against a 1-man blitz) |
| Mid pass | even: no, it wins (11.3) | wins: **no** (5.5) | even: yes | even: no, it wins (9.1) |
| Quick pass | loses: no (6.6, even) | even: yes | wins: marginal (7.2) | wins: **no** (5.8) |
| Run | wins if receivers clear out: **no** (4.9) | even: yes | wins: **yes** | loses: yes (2.3); a run away from the blitz does not yet win |

Every defense loses to something: man to mid and deep passes, zone to the QB keep, deep shells to runs and the QB keep, blitzes to mid passes, the all-out blitz to anything thrown on time.

Full play-by-call table and the run table are in `out/8_acceptance.md`.

## Skill ladder after retraining

Retrained on 378,000 self-play plays. 60 games per pairing, first to 3 touchdowns. Win rate of the row coach against the column coach:

| | masher | playbook | heuristic | medium | hard |
| --- | --- | --- | --- | --- | --- |
| masher | - | 28% | 13% | 5% | 0% |
| playbook | 72% | - | 32% | 3% | 0% |
| heuristic | 87% | 68% | - | 2% | 2% |
| medium | 95% | 97% | 98% | - | 5% |
| hard | 100% | 100% | 98% | 95% | - |

The ladder holds at every rung. Two things to note: the rule-of-thumb coach is closer to the random-playbook coach than before (68%, was 91%), because its rules were written for the old sim; and the hard AI's offense scores on 93-99% of its drives against everything below it, and 95% against medium. Full tables are in `out/2_skill_ladder.md`.

## What missed, and why

1. **Equilibrium is still too narrow (3 offensive and 2 defensive calls above 10%).** Cover 3 holds every short pass to 6-8 and stops the deep ball, so the defense leans on it. The mix moved a lot between tuning passes (I saw 4-and-4, 4-and-3 and 2-and-3 on the way), which says the matrix is close to flat in the middle: quick passes gain 6-7 against everything. Until tight coverage holds the short game clearly below what soft coverage gives up, the defense has no reason to mix.
2. **Man coverage is dominated by the 1-2 man blitzes.** A man blitz is man coverage plus a rusher, and the rusher costs nothing against quick throws. The intended price (a hot throw into the space he left, and runs away from him) is not big enough yet: quick passes gain 5.8 against blitzes, less than against man.
3. **Quick and mid rows don't match the target.** Mid passes beat man too easily (the go route in `goCurl` wins one-on-one) and do not beat zone, because a zone defender now matches the deepest receiver tightly and the second receiver in his zone is not open by enough.
4. **Runs don't beat man through clear-outs.** The back's own man defender still makes the tackle at 4-5 yards. Runs do win against deep shells.
5. **Block target matters in under half of handoffs.** With four players a side, the lead blocker often can't reach any defender but the nearest, so the choice changes nothing (median 0.0, mean 2.3 yd).
6. **Offense is too strong.** The equilibrium is worth about 7 adjusted yards a play when 5 is enough to keep a drive alive. In the trained AI's self-play 67% of drives end in a touchdown (about 35% before the rebuild), and the hard AI scores on nearly every drive against weaker coaches. Completions are near-certain once the QB throws, because he only throws windows he has worked out; the defense wins by denying the throw, not by breaking it up.

## Decisions that go beyond the brief

- The QB now takes another trip through his reads when nobody free is within 5 yards (up to three trips), instead of tucking it after one pass through them. Without that, keeping blockers in could not buy time, and the "blockers must lower the sack rate" criterion failed.
- A QB who has tucked it and is tackled behind the line is scored as a tackle for loss, not a sack. A sack is being caught in the pocket.
- Under pressure with nothing open he throws the ball away (incomplete) rather than take a sack, once his hold time has passed.
- Go and post routes run deeper (a go now ends 34 yards past the line), so a deep ball can be caught in stride.
- The AI's `draw` keeps one lead blocker and sends one receiver deep; its handoffs no longer loop a back who starts level with the QB behind him.

## Suggested next step for balance

Fix items 1 and 2 together before adding the audible and repetition rules: make a blitz pay for the vacated space on quick throws (bigger gain after the catch where the rusher came from), and make tight man and underneath zones hold quick passes to 3-4 yards so cover 3 stops being the safe answer to everything. `node analysis/8_acceptance.js` reports all of the above in about two minutes.
