# Design comparison: turning each snap back into a guess

## Correction first

The premise of this question came from ROUND1B item 4 ("96 of 100 pairings have a single best call"). **That finding was wrong.** The equilibrium solver I used in rounds 1 and 1b had a numerical bug: a call that fell behind was rounded to zero weight and could never come back, so the solver often reported one call where the true answer is a mix. Its answers were not checked against what each side could gain by deviating.

The solver is replaced (`8_acceptance.js`, and the one in `9_design_compare.js`). Both now stop only when neither side can gain more than 0.01 yd by changing its mix, so every number below carries that guarantee. ROUND1B is corrected in place.

With the fixed solver, **the baseline is already a real guess in 95 of 100 pairings.**

## 1. Baseline, all 100 formation pairings

| Who has a call he could announce in advance and lose nothing | Pairings |
| --- | --- |
| Both sides | 3 |
| Only the offense | 1 |
| Only the defense | 1 |
| Neither | 95 |

- Having your call known costs the offense 1.9 yards a play on average and the defense 1.9.
- By the ROUND1B measure (one call above 10% for a side): 8 of 100, not 96. Offense in 7, defense in 1.
- The offense's announceable call is always a quick pass (mesh twice, flat, slant-flat), from Trips (2 pairings) and Stack (2).
- The defense's is the zone blitz three times and man with a spy once, from Press, Diamond, Blitz look and Overload.
- No formation is a problem on its own. Deep shell is the best defensive look (allows 4.9); Wall is the best offensive one (7.5).

So there is no dominance problem to break. The comparison below still answers which add-on creates the most guessing, and what it costs.

## 2. The three designs

Same playbooks (14 plays, 10 calls), same CONFIG, 1st down at the 15, adjusted yards (interception = -15). A, B and C are compared on 36 pairings: 6 offensive x 6 defensive formations, the sample the robustness sweep uses.

- **A. Baseline.** Formations shown, then both plan.
- **B. Blind plus audible.** Both pick a call without seeing the other formation. Lineups are shown. Each side then changes one player's job, hidden: any receiver or back to one of six routes or a block; any defender to man on anyone, a blitz, or one of six zones.
- **C. Shift.** Formations shown, both plan, then each side moves one player 5 yards before the snap: any defender in any direction, any receiver or back along the line. The other side planned against the look it was shown; man coverage follows its man.

| | A baseline | B blind, no audible | B blind + audible | C defense shift only | C shift + motion |
| --- | --- | --- | --- | --- | --- |
| Offense has 2+ live calls | 92% | 83% | 100% | 97% | 100% |
| Offense has 3+ | 64% | 67% | 72% | 83% | 83% |
| Defense has 2+ live calls | 100% | 83% | 100% | 100% | 97% |
| Defense has 3+ | 86% | 83% | 94% | 83% | 83% |
| Both sides 2+ | 92% | 69% | 100% | 97% | 97% |
| One live call for either side | 8% | 31% | 0% | 3% | 3% |
| Value (yd/play, offense's view) | 6.20 | 6.68 | 5.91 | 3.85 | 6.42 |
| Offense's gain from its adjustment | - | - | +2.6 | - | +2.3 |
| Defense's gain from its adjustment | - | - | -3.3 | -2.4 | -2.4 |
| Rule-of-thumb coach's edge over a random playbook | +11.4 | - | +14.4 | - | +17.1 |

A "call" is what the other side must guess at the snap: the play (A), the play plus the job change (B), the play plus the shift (C). "Live" means more than 10% of the mix. One pairing is 3 points.

**Value of the adjustment.** For scale, seeing the opponent's call outright would be worth about +9 to the offense and -4 to -6 to the defense. One job change or one shift is worth roughly a quarter of that to the offense and half to the defense. It matters and it does not fully counter. It is also not optional: in B the offense changes a job on 82% of snaps and the defense on 75%; in C the offense motions on 94% and the defense shifts on every snap.

**Cost of being read.** Having your call known costs 2.1 (offense) and 1.8 (defense) yards a play in A, and 4.2 and 3.2 in C. C doubles what is at stake in the guess.

**Skill check.** The ladder's hand-written coach reads the formation before planning, which B forbids, so I used one rule that works in all three: call whatever does best on average against random calls given what you can see, and make your one adjustment the same way. That coach beats a random playbook by 11 to 17 adjusted yards a play in every design. The edge is large partly because a random defense sends everyone or sits in prevent a fifth of the time. Skill pays in all three, and the adjustment adds to it.

**Robustness of C** (3 x 3 formations, so one pairing is 11 points):

| Value changed | A: both sides 2+ | A: one live call | C: both sides 2+ | C: one live call | C value |
| --- | --- | --- | --- | --- | --- |
| unchanged | 89% | 11% | 100% | 0% | 6.4 |
| defender speed -10% | 100% | 0% | 67% | 33% | 8.0 |
| defender speed +10% | 100% | 0% | 100% | 0% | 5.5 |
| pass speed -10% | 89% | 11% | 100% | 0% | 5.8 |
| pass speed +10% | 89% | 11% | 89% | 11% | 6.8 |
| catch threshold -10% | 89% | 11% | 89% | 11% | 6.5 |
| catch threshold +10% | 89% | 11% | 100% | 0% | 6.2 |
| zone reaction -10% | 89% | 11% | 100% | 0% | 6.3 |
| zone reaction +10% | 89% | 11% | 100% | 0% | 6.5 |

C holds everywhere except slower defenders, the same weak spot the acceptance sweep finds.

## How the two-stage games were solved

- **C is exact.** Nothing new is learned between planning and shifting, so "plan, then shift" is one simultaneous choice of (call, shift). Each pairing is a 98 x 170 matrix game, solved to 0.01 yd.
- **B is solved over both stages together**, with three approximations:
  1. Formations are treated as dealt at random. The game deals three of ten to choose from.
  2. A blind call is a playbook call whose details (who covers whom, sweep side, read order) are filled in against the revealed lineup, as the AI playbook already does.
  3. Each side's audible is chosen from a short-list: "no change" plus the three single-job changes that do best against the opponent's mix in the blind game without audibles. The blind pick and the audible are then solved jointly over those short-lists, to 0.015 yd. A longer list could only raise the audible's value.

## Recommendation

**Keep A. Do not build B.** The baseline does not have the problem B was meant to fix.

Blind planning on its own makes things worse: without the audible, a third of reveals leave one side with a single live call, and the offense gains half a yard a play. The audible then repairs what blind planning broke. B ends level with C on the guessing measures, after replacing the planning screen and adding a second decision to every snap.

**If you want more guessing than A has, C is the one to build, with both the shift and the motion.** It keeps the planning screen as it is, adds one small step, and raises the share of pairings where the offense has three live calls from 64% to 83%. The defensive shift alone is not an option: it takes 2.4 yards a play off the offense and would need a full rebalance. Shift and motion together land at 6.4 against 6.2.

I would not build C yet either. The misses that still stand from ROUND1B (hard AI under the scoring band, underneath zones too soft, the collapse when defenders are slower) are balance problems, and C moves balance by more than two yards a play in each direction.

## How blind planning is likely to feel for a casual player

- **The puzzle goes away.** Planning today is "look at their formation, find the hole". Blind, you draw routes onto an empty field. It becomes a memory test of what worked before.
- **Man coverage needs help.** You cannot point at a receiver you cannot see. The game would have to match defenders to receivers at the reveal, which takes that choice away from the player.
- **Every snap has two decisions per side.** The audible is used on about four snaps in five, so it is a required step. In pass-and-play that is four handovers a snap, up from two.
- **The reveal is a good moment.** Seeing both lineups at once and having one fix to make is the best part of B. C gives a smaller version of it with the board still visible while you plan.
- **It punishes beginners.** A new player's blind plan will often be plainly wrong for the look, and one job change rescues only part of it.

## What would change the call

- **Playtests show people finding "the answer" to a look anyway.** These results say no single answer exists against a good opponent. If the AI or a friend is predictable enough that one feels real, C's shift is the cheapest fix.
- **Human-drawn plays.** Everything here uses the 14-play, 10-call AI playbook. Custom routes and zones widen both sides' options, which should add guessing.
- **A rebalance.** The share of pairings with a dominant call is small (5 of 100) and could move after tuning. The corrected solver should be rerun after any balance pass.
- **Sample size.** B and C were measured on 36 pairings and the robustness check on 9.
- **A richer audible.** If B's audible could change two jobs, or the read order, its value would rise and the comparison with C would need redoing.

Tables: `out/9_design_compare.md`, `out/9_robust.md`. Script: `9_design_compare.js` (add `--robust=C` for the sweep).
