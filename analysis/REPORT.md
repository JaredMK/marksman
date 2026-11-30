# Turkey Bowl: skill vs. luck

> This is the baseline analysis of the game before the strategy rebuild. Results after round 1 of the rebuild are in `ROUND1.md`; the baseline tables are in `out/baseline/`.

Analysis only. No game code was changed. Every number below comes from headless runs of the game's own simulation; scripts are in this folder and their full tables are in `out/`.

## Verdict

**Matches are decided by skill. Individual pass plays are decided by a dice roll. And the skill that wins is narrow: avoid the trap calls and pick the one best call on each side.**

- **The better coach wins the game.** Over 120 games per pairing the ladder is steep and has no upsets to speak of: a 12-line rule-of-thumb coach beats random drawing 96% of the time, the medium AI beats that coach 90%, and the hard AI beats medium 94% and everyone else 100%.
- **But one roll decides most pass plays.** The same two plans replayed 600 times: a deep shot against man coverage gains 0 yards at the 10th and 50th percentile and 23 at the 90th. Completion is 48%, interception 10%. Freezing the contested-catch roll alone removes essentially all of that spread; the other five random sources barely register on passes.
- **Runs are already nearly deterministic** (spread of 0-2 yards), but they are also nearly worthless (see problem 1).
- **Most planning decisions have no measurable effect.** Whom a blocker blocks, block vs. decoy route, how many reads the QB has, and the computer's memory of your tendencies all moved outcomes by less than the noise.
- **There is a dominant pair.** In the playbook-vs-playbook matrix the equilibrium is a pure strategy: deep shot on offense, man-free on defense. 10 of 14 offensive plays are strictly dominated.

How much of a single play's result is explained by the two plans (the rest is dice):

| | Yards | Drive value |
| --- | --- | --- |
| All plays, all calls | 79% | 76% |
| Pass plays vs sound defenses | 58% | 40% |
| Pass plays vs man-free (the call a good defense makes) | 42% | 15% |
| Run plays | 64% | 27% |

The 79% headline is flattering: it is carried by a few catastrophic calls (an all-out blitz gives up 30-40 yards a play). Once both sides play sensibly, dice outweigh plans on the down-to-down result.

"Drive value" throughout is the trained model's chance that the drive ends in a touchdown, 0-100. A 1st down at the 20 is worth 33; 2nd down after an incompletion is worth 28. It is a coarse measure (see Limits), so yards are shown beside it.

## Scorecard against the Diplomacy target

| Target | Score | Evidence |
| --- | --- | --- |
| (a) Near-deterministic resolution | **2 / 5** | Runs: 97% of replays land within 3 yards of the dice-free result. Passes: only 75%, and identical plans span 0 to 23 yards. About one replay in three has a visible dice roll deciding something (contested catch 14%, breakup 10%, tip 3%, broken tackle 4%, interception 2%). |
| (b) Plan elements support each other | **1 / 5** | Lead blocks on a dive are worth 1.3 yd vs man, *less* than the same players standing still (2.0). Choosing whom to block: 0.0-0.3 yd. Decoy route instead of a block: 0.0. Keeping two blockers in against man-free *raises* the sack rate from 0% to 62%. The one working link is hold time vs. route depth (slants: 4.7 yd at 0.6 s, -1.6 yd at 2.6 s). |
| (c) No dominant strategy | **1 / 5** | Pure-strategy equilibrium (deep shot vs man-free). Man coverage is the best call from all 10 defensive formations. Runs average 0-5 yards against everything and never score. The under zone and the all-out blitz are traps (they give up 62 and 97 drive value to the right call). |
| (d) Repeated-game dynamics | **1 / 5** | Calling the same play 20 times in a row against the hard AI costs nothing: deep shot earns 34 with the AI's memory on and 33 with it off; slants 27 and 27; dive 29 and 30. Its answers barely shift. |
| (e) Legible in the replay | **3 / 5** | Every play gets a decisive-moment caption, and 83% of live results match the dice-free result. But the hinge of most passes is an invisible percentage, and outcomes are knife-edged: nudging one route's end 3 yards moved a play from 2.0 to 15.6 yd; changing one defender's job moved it from 2 to 40. |

## What the experiments showed

### 1. Luck floor (identical plans, 600 replays)

| Matchup | Mean yd | SD yd | p10 / p50 / p90 | Comp | TD | INT |
| --- | --- | --- | --- | --- | --- | --- |
| Deep shot vs man-free | 10.9 | 11.8 | 0 / 0 / 23 | 48% | 3% | 10% |
| Slants vs cover 3 | 1.8 | 3.7 | 0 / 0 / 10 | 19% | 0% | 30% |
| Curl-flat vs under zone | 3.9 | 7.2 | 0 / 0 / 7 | 46% | 3% | 10% |
| Max protect vs 2-man blitz | -6.0 | 0.0 | -6 / -6 / -6 | - | 0% | 0% |
| Dive vs man-free | 5.2 | 2.0 | 5 / 5 / 5 | - | 0% | 0% |
| QB sweep vs under zone | 0.3 | 1.3 | 0 / 0 / 0 | - | 0% | 0% |

The sim has exactly six random sources. With all six frozen every matchup is perfectly repeatable (SD 0), so nothing else is hiding. What each one contributes on its own:

| Source | What it is | Effect |
| --- | --- | --- |
| Contested catch | Catch chance = 40% + 50% per yard of separation | **Nearly all pass spread** (10.9 of 11.8 yd SD on the deep shot; 3.4 of 3.7 on slants) |
| Broken tackle | 8% per tackle attempt | All of the run spread (2.0 yd), and the long tail after short catches |
| Throw scatter | Radius grows with distance and pressure | Matters only on timing routes (2.7 yd on curl-flat) |
| Interception vs breakup | Rolled after a lost contest | Splits the failures; no spread on its own |
| Tip at the line | 55% when a defender is in the lane | Negligible |
| Block hold time | +/-25% | Zero measurable effect |

### 2. Skill ladder

Five coaches, 120 games per pairing (first to 3 touchdowns). "Masher" draws random routes, reads and coverages. "Playbook" picks a sensible play at random (the game's Easy). "Heuristic" is a dozen if/then rules a casual player could follow. Medium and Hard are the trained, searching AI.

Win rate of the row coach against the column coach:

| | masher | playbook | heuristic | medium | hard |
| --- | --- | --- | --- | --- | --- |
| masher | - | 31% | 4% | 3% | 0% |
| playbook | 69% | - | 9% | 3% | 0% |
| heuristic | 96% | 91% | - | 10% | 0% |
| medium | 98% | 98% | 90% | - | 6% |
| hard | 100% | 100% | 100% | 94% | - |

Yards per play by the row coach's offense against the column coach's defense:

| | masher | playbook | heuristic | medium | hard |
| --- | --- | --- | --- | --- | --- |
| masher | - | 3.8 | 3.9 | 2.9 | 1.7 |
| playbook | 4.7 | - | 3.8 | 2.8 | 1.3 |
| heuristic | 8.0 | 5.1 | - | 2.8 | 1.6 |
| medium | 9.4 | 7.4 | 6.0 | - | 3.8 |
| hard | 14.7 | 10.9 | 7.9 | 7.8 | - |

- **A clear ladder at every rung**, which is what a skill game looks like. Dice do not rescue the weaker coach over a game.
- **Where the hard AI's edge comes from matters.** The playbook matrix below says "always deep shot, always man-free", yet Hard still beats Medium 94% and gains 7.8 yards a play on it. Hard simulates each candidate play against the exact lineups on the field before choosing. Its skill is finding the hole in *this* formation pairing, which fits experiment 3b: the plan space is full of matchup-specific exploits. That is real depth, but it rewards brute-force trial (the preview scrubber, for a human) more than reading the opponent.

### 3. Counter matrix (12,500 plan pairs, all 100 formation pairings)

Yards per play / TD% / turnover%:

| Offense \ Defense | Man | Zone (under) | Deep shell | Blitz |
| --- | --- | --- | --- | --- |
| Deep pass | 0.7 / 0 / 4 | 12.5 / 28 / 4 | 6.6 / 7 / 19 | 13.7 / 34 / 2 |
| Mid pass | 1.8 / 1 / 2 | 9.2 / 15 / 2 | 5.9 / 1 / 3 | 9.8 / 16 / 1 |
| Quick pass | 3.0 / 0 / 4 | 6.9 / 7 / 4 | 6.0 / 0 / 4 | 10.3 / 16 / 2 |
| Handoff | 1.4 / 0 / 0 | 2.4 / 0 / 0 | 4.1 / 0 / 0 | 0.1 / 1 / 0 |
| QB keep | 3.8 / 0 / 0 | 3.0 / 0 / 0 | 5.2 / 0 / 0 | 0.5 / 0 / 0 |

- **Man beats everything.** No archetype averages 4 yards against it. Rock-paper-scissors needs each column to lose to something; the Man column doesn't.
- **Blitz loses to every pass and only stops runs**, which nobody should call anyway.
- **Runs cannot sustain a drive.** They average 0-5 yards, never score, and it takes 5 a play to make the 20 yards for a first down. In drive value every run cell is 28-29, the same as an incompletion.
- Solving the full 14 x 10 matrix gives offense 100% deep shot, defense 100% man-free, value 31. Knowing the opponent's call would be worth a lot (48 for an offense that always guesses right, 27 against a defense that does), so the *potential* for mind games is there; the matrix just doesn't require any.
- **Counters do exist outside the playbook, but as exploits.** Throwing 200 randomly drawn offenses at man-free in six formation pairings found plans worth 13-39 yards a play in each one (for example block / curl / go from Bunch against Press: 39 yd). Random defenses found a way to sack the deep shot every time in five of six pairings. These are matchup-specific holes, not readable counters.

### 4. Sensitivity (change one decision, 400 replays per option)

Leverage = drive-value range between a decision's best and worst option. Under about 3 points is noise.

| Decision | Quick pass | Deep pass | Run |
| --- | --- | --- | --- |
| Defense's call | 75 | 73 | 1 |
| One defender's job | up to 13 | up to 72 | up to 1 |
| Offense's play call | 10 | 9 | 6 |
| Offense's formation | 5 | 23 | 7 |
| One receiver's route | up to 10 | up to 5 | - |
| Nudging a route's end 1.5-3 yd | up to 2 | up to 22 | - |
| Hold time | 1 | 6 | - |
| Read order | 1 | 4 | - |
| Number of reads | 1 | 0 | - |
| Whom a blocker blocks | - | 0 | 0 |
| Block vs decoy route | - | 0 | 0 |

Flagged as barely mattering: **block targets, block-vs-decoy, number of reads, and everything about a run play**. The defense's decisions carry far more weight than the offense's, mostly because the defense can lose the play outright with one bad job.

### 5. Information and reads

- **Repetition is not punished and the AI does not meaningfully adapt** (scorecard row d).
- **Read order matters against zones, not against man.** Best vs worst order of three reads: 23 points against cover 3, 22 against the under zone, 2 against man-free, 5 against man-blitz (about 4 is noise).
- **Extra reads add almost nothing**: 28 / 28 / 29 drive value with one, two, three reads.
- **The QB-run fallback is neutral.** He runs on 16% of three-read snaps (44% with one read) for 1.2 yards. Compared with the old behaviour of cycling through reads, value is unchanged (29 vs 29).

### 6. Formation value

- **Offensive formations are not cosmetic.** The same play against the same call differs by 8.3 yards between its best and worst formation. Equilibrium value ranges from 29 (I-back, Tight, Twins, Stack, Backfield) to 36 (Trips). The best play changes with formation in 4 of 10 cases, and play rankings correlate only 0.61 between formations.
- **Defensive formations barely change the answer.** Man coverage is the equilibrium call from all ten; call rankings correlate 0.82.
- Five formations cannot run a handoff at all (no back within range).
- Formation alone explains 2% of the variance in expected yards; the play-call matchup explains 58%.

### 7. Do plan elements support each other?

| Dive: the two non-carriers... | vs man-free | vs under | vs cover 3 | vs man-blitz |
| --- | --- | --- | --- | --- |
| lead block | 1.3 | 3.1 | 3.4 | -0.3 |
| run decoy go routes | 0.8 | 1.5 | 1.0 | -1.4 |
| stand still | 2.0 | 2.9 | 2.5 | -0.9 |

| Deep post: blockers kept in (yd / sack rate) | vs man-blitz | vs 2-man blitz | vs man-free | vs cover 3 |
| --- | --- | --- | --- | --- |
| 0 | -3.8 / 75% | 0.2 / 63% | 4.3 / 0% | 7.7 / 0% |
| 1 | -3.6 / 75% | 3.8 / 63% | 0.7 / 42% | 7.5 / 0% |
| 2 | -1.1 / 63% | 11.1 / 63% | -1.1 / 62% | 3.8 / 4% |

Blocking does not buy protection: the sack rate against pressure is the same with zero, one or two blockers. Against man-free it backfires, because a man defender whose receiver stays in to block is sent after the QB ("green dog") and arrives before the block matters.

## Top 5 problems, ranked by impact on the design target

### 1. One dominant call on each side; three archetypes are dead (target c)

Man coverage trails by 0.16 s at equal speed, so nobody gets the 2.3 yards of air the QB needs to throw; he holds and runs for a yard. Runs fail because unblocked defenders react in 0.35-0.65 s and blocks don't hold a lane. Zones and blitzes leak deep.

**Fix (tuning plus two small mechanics).** Tune toward an explicit target matrix, then re-run experiment 3 until it holds:

| | Man | Zone | Deep shell | Blitz |
| --- | --- | --- | --- | --- |
| Deep pass | wins | loses | loses | loses (sack) unless protected |
| Quick pass | loses | even | wins | wins |
| Run | wins if receivers clear out | even | wins | loses into the blitz, wins away |

- Man: longer lag on sharp cuts (slant, out, curl), so breaking routes beat it; man defenders chasing receivers downfield react late to a run.
- Zone: zones sink with the deepest threat in them, so they stop the deep ball and give up the underneath.
- Blitz: an unblocked rusher gets home at a fixed time, so slow-developing plays are sacked and quick throws beat it for a modest gain, not a touchdown.

**Expected effect:** equilibrium with at least 4 calls per side above 10%, no strictly dominated archetype, score (c) from 1 to 4.

### 2. A dice roll decides most pass plays (target a)

**Fix (noise reduction).** Replace the contested-catch percentage with a threshold on separation plus the catching-stat difference, and make interception-vs-breakup depend on position (see the proposal below). **Expected effect:** identical plans give identical results; plans explain about 100% of a play's outcome instead of 15-58%; score (a) from 2 to 5. This must ship together with fix 1: frozen at today's thresholds the deep shot against man-free goes from 10.9 yards to 0, so balance has to be re-tuned at the same time.

### 3. Blocks, decoys and protection do nothing or backfire (target b)

**Fix (new mechanic).** Deterministic engagements: a block holds for a time set by angle and the blocking stats, and displaces the defender so a lane opens that the runner follows. In pass protection each blocker picks up the nearest rusher, including a green-dog defender. Decoys work once man defenders are slow to leave their man (fix 1). **Expected effect:** block decisions go from 0 to several yards of leverage; keeping a blocker in lowers the sack rate instead of raising it; runs become a real answer to man and deep shells; score (b) from 1 to 4.

### 4. Nothing rewards being unpredictable (target d)

**Fix (tuning now, mechanic later).** Quick: weight the AI's memory more heavily and let it change the AI's own call, not just its guess. Bigger: a visible "they've seen this" rule that works against humans too: each consecutive repeat of a play type gives the defense a fixed reaction bonus, shown as an icon. Add one post-reveal audible per side (change one player's job after seeing the lineups), which creates a commit-and-bluff step. **Expected effect:** repeating a call measurably loses value by the third use; score (d) from 1 to 3-4. This only has teeth once fix 1 gives real counters to switch between.

### 5. Knife-edge outcomes with a hidden hinge (targets a and e)

A 3-yard nudge or one defender's job flips a play between 2 and 15-40 yards, and the QB's "is he open?" test is an invisible yes/no.

**Fix (graded outcomes plus replay cues).** Make results degrade smoothly: a tight window is a catch for no gain after the catch, not a breakup; a late blitz hurries the throw short, not a sack-or-touchdown. In the replay, draw the QB's "open" ring on each read and show the margin at the catch point ("won the ball by 0.4 yd"). **Expected effect:** small plan changes produce small result changes; players can see why a read was skipped; score (e) from 3 to 4-5.

## Proposal: removing randomness while keeping it fun

| Today (roll) | Proposed (rule) |
| --- | --- |
| Contested catch: 40% + 50%/yd | Catch if the receiver is closer to the ball than the defender by a margin set by the two catching stats; otherwise broken up |
| Interception: 25% minus 50%/yd after a lost contest | Intercepted only if the defender undercut the route or beat the receiver to the spot by half a yard |
| Throw scatter: random radius and angle | Ball goes where it is aimed; under pressure it falls a fixed distance short; beyond the QB's arm range it hangs longer |
| Tip at the line: 55% | Always tipped if a free defender is in a (smaller) lane |
| Block hold: +/-25% | Fixed by angle and blocking stats |
| Broken tackle: 8% | A carrier breaks the first tackle only from a defender arriving off-balance (just shed a block, or closing from behind) and weaker in the tackling-vs-carrier matchup |

- **Ties only:** when a margin is inside a small band (say 0.15 yd), flip a seeded coin and label it "50/50 ball" in the replay. That keeps randomness to the minor tie-breaks the target allows.
- **Drama from closeness, not dice:** show the margin in the replay. A catch won by inches is as exciting as a lucky roll and it teaches something.
- **House rules toggle** in Settings: "Backyard chaos" (today's dice) for casual games, "Chalkboard" (rules above) as the default for vs-Computer and online play.
- **Stats become thresholds**, so a great receiver against a poor defender is a reliable mismatch a player can plan around.

## Quick wins vs bigger redesigns

**Quick wins (tuning or small, contained code changes)**
1. Dice-free catch, interception, tip and block rules behind a "Chalkboard / Backyard chaos" setting.
2. Stop the green-dog rush from punishing protection (delay it, or let the blocker take him).
3. Re-tune man coverage and the QB's "open" threshold so breaking routes beat man.
4. Make zones sink with deep routes so the under zone stops being a free touchdown.
5. Strengthen AI adaptation and show a tendencies card at the end of a game.
6. Replay cues: the QB's open ring and the catch-point margin.
7. Keep these scripts as a balance check with targets: no dominated archetype, at least 4 calls per side in the equilibrium mix, 95% of live results matching the dice-free result.

**Bigger redesigns**
- A. Blocking and pocket model: deterministic engagements, run lanes, protection that buys time.
- B. Route-vs-coverage leverage (cuts, picks, zones passing receivers off) to produce the target matrix.
- C. Repetition rule ("they've seen this") and one post-reveal audible per side.
- D. Graded outcomes in place of cliffs.

## Limits of this analysis

- All matrix and sensitivity runs are 1st down at the 20; short-yardage and goal-line situations were not mapped separately.
- The counter matrix uses the AI's 14 x 10 playbook. Hand-drawn plans are a much larger space; experiment 3b shows it contains exploits the playbook doesn't.
- "Drive value" comes from the trained model and is bucketed: 2nd down at the 20 and 2nd down at the 25 both score 28. It under-credits short gains, which is why yards are reported alongside it and why the run findings are stated in yards.
- Per-formation equilibrium mixes rest on 120 replays per cell and are approximate.

## Files

`lib.js` (loads the sim and tags its random sources in memory), `grid.js`, `1_luck_floor.js`, `2_skill_ladder.js`, `3_counter_matrix.js`, `3b_counter_search.js`, `4_sensitivity.js`, `5_reads_info.js`, `6_formations.js`, `7_synergy_legibility.js`. Full output tables are in `out/`.
