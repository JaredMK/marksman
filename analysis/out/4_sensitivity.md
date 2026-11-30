## 4. Sensitivity: change one decision, 400 replays per option

Drive value = chance the drive ends in a touchdown (trained model), in points out of 100. Standard error of each mean is about 0.9 points, so a range under ~3 points is noise.

### Quick pass: slant-flat from Spread vs man-free (Box)
Baseline: 2.4 yd/play, value 29, TD 1%, INT 0%

| Decision | Options | Value range | Yards range | Best option | Worst option |
| --- | --- | --- | --- | --- | --- |
| Defense call (same formation) | 10 | 75 | 37.9 | allBlitz (100, 40.0 yd) | prevent (25, 3.8 yd) |
| Defender 2's job (man) | 4 | 13 | 8.6 | blitz (42, 11.0 yd) | as called (29, 2.4 yd) |
| Route of receiver 2 (flat) | 6 | 10 | 11.6 | go (38, 11.6 yd) | curl (28, 4.6 yd) |
| Offense play call (same formation) | 11 | 10 | 8.6 | deepShot (37, 10.9 yd) | mesh (27, 4.4 yd) |
| Offense formation (same play) | 10 | 5 | 6.3 | I-back (32, 7.7 yd) | Bunch (28, 5.8 yd) |
| Defense formation (same call) | 10 | 4 | 3.7 | Box (29, 2.4 yd) | Prevent (25, 3.9 yd) |
| Nudge end of receiver 2's route sideways | 4 | 2 | 1.2 | -3 yd (31, 3.6 yd) | -1.5 yd (29, 2.4 yd) |
| Route of receiver 3 (go) | 6 | 2 | 1.2 | post (30, 2.6 yd) | flat (28, 1.6 yd) |
| Defender 1's job (man) | 4 | 1 | 2.4 | blitz (30, 4.7 yd) | deep zone (29, 2.3 yd) |
| Hold time (throw marker) | 7 | 1 | 6.5 | 1.1s (29, 2.4 yd) | 2s (28, -1.0 yd) |
| How many reads before he runs | 3 | 1 | 0.3 | 2 (29, 2.4 yd) | 1 (28, 2.1 yd) |
| Read order | 6 | 1 | 2.3 | 1>2>3 (29, 2.4 yd) | 3>1>2 (28, 1.3 yd) |
| Defender 0's job (man) | 4 | 1 | 3.5 | as called (29, 2.4 yd) | spy QB (28, 5.8 yd) |
| Nudge end of receiver 3's route sideways | 4 | 0 | 0.3 | +3 yd (29, 2.6 yd) | +1.5 yd (29, 2.2 yd) |
| Route of receiver 1 (slant) | 6 | 0 | 0.0 | go (29, 2.4 yd) | post (29, 2.4 yd) |
| Nudge end of receiver 1's route sideways | 4 | 0 | 0.0 | -3 yd (29, 2.4 yd) | +3 yd (29, 2.4 yd) |
| Receiver 1: route or block | 1 | 0 | 0.0 | block (29, 3.7 yd) | block (29, 3.7 yd) |
| Receiver 2: route or block | 1 | 0 | 0.0 | block (28, -6.0 yd) | block (28, -6.0 yd) |
| Receiver 3: route or block | 1 | 0 | 0.0 | block (29, 2.3 yd) | block (29, 2.3 yd) |
| Defender 3's job (zone) | 4 | 0 | 0.0 | as called (29, 2.4 yd) | spy QB (29, 2.4 yd) |

### Deep pass: deep shot from Backfield vs cover 2 (Umbrella)
Baseline: 2.0 yd/play, value 28, TD 0%, INT 0%

| Decision | Options | Value range | Yards range | Best option | Worst option |
| --- | --- | --- | --- | --- | --- |
| Defense call (same formation) | 10 | 73 | 46.0 | allBlitz (100, 40.0 yd) | prevent (27, 4.2 yd) |
| Defender 2's job (zone) | 4 | 72 | 38.0 | blitz (100, 40.0 yd) | as called (28, 2.0 yd) |
| Offense formation (same play) | 10 | 23 | 15.1 | Trips (51, 17.1 yd) | I-back (28, 2.0 yd) |
| Nudge end of receiver 2's route sideways | 4 | 22 | 13.7 | +3 yd (50, 15.6 yd) | -1.5 yd (28, 2.0 yd) |
| Defense formation (same call) | 10 | 10 | 10.6 | Diamond (38, 11.8 yd) | Spread (28, 2.0 yd) |
| Defender 3's job (zone) | 4 | 10 | 9.5 | deep zone (38, 11.5 yd) | as called (28, 2.0 yd) |
| Offense play call (same formation) | 14 | 9 | 10.7 | outs (37, 10.7 yd) | qbSweep (28, 5.3 yd) |
| Defender 0's job (zone) | 4 | 8 | 4.0 | blitz (32, 6.0 yd) | deep zone (24, 3.4 yd) |
| Hold time (throw marker) | 7 | 6 | 9.6 | 3s (34, 10.2 yd) | 2.5s (28, 1.1 yd) |
| Route of receiver 2 (go) | 6 | 5 | 6.5 | post (33, 6.5 yd) | flat (28, 2.3 yd) |
| Read order | 2 | 4 | 3.4 | 2>1 (32, 5.4 yd) | 1>2 (28, 2.0 yd) |
| Route of receiver 1 (post) | 6 | 1 | 2.5 | flat (29, 2.5 yd) | curl (28, 2.1 yd) |
| Blocker 3: who he blocks | 5 | 0 | 0.3 | defender 3 (28, 2.3 yd) | defender 0 (28, 2.3 yd) |
| Defender 1's job (zone) | 4 | 0 | 2.1 | blitz (28, 1.0 yd) | deep zone (28, 2.0 yd) |
| How many reads before he runs | 2 | 0 | 2.0 | 1 (28, 4.1 yd) | 2 (28, 2.0 yd) |
| Nudge end of receiver 1's route sideways | 4 | 0 | 0.0 | -3 yd (28, 2.0 yd) | +3 yd (28, 2.0 yd) |
| Receiver 1: route or block | 1 | 0 | 0.0 | block (28, 3.2 yd) | block (28, 3.2 yd) |
| Receiver 2: route or block | 1 | 0 | 0.0 | block (28, 3.2 yd) | block (28, 3.2 yd) |
| Blocker 3: block or decoy route | 2 | 0 | 0.0 | block (28, 2.0 yd) | go route (28, 2.0 yd) |

### Run: dive from I-back vs under zone (Diamond)
Baseline: 2.2 yd/play, value 28, TD 0%, INT 0%

| Decision | Options | Value range | Yards range | Best option | Worst option |
| --- | --- | --- | --- | --- | --- |
| Offense formation (same play) | 5 | 7 | 3.4 | Wall (35, 5.6 yd) | I-back (28, 2.2 yd) |
| Offense play call (same formation) | 14 | 6 | 7.3 | outs (29, 6.3 yd) | mesh (24, 2.6 yd) |
| Defense call (same formation) | 10 | 1 | 6.1 | manFree (29, 1.6 yd) | under (28, 2.2 yd) |
| Defender 2's job (zone) | 4 | 1 | 1.0 | deep zone (29, 2.4 yd) | spy QB (28, 3.1 yd) |
| Defense formation (same call) | 10 | 0 | 3.7 | Press (28, 1.4 yd) | Prevent (28, 2.2 yd) |
| Defender 3's job (zone) | 4 | 0 | 0.2 | blitz (28, 2.2 yd) | spy QB (28, 2.0 yd) |
| Blocker 2: who he blocks | 5 | 0 | 0.0 | auto (28, 2.2 yd) | defender 3 (28, 2.2 yd) |
| Blocker 2: block or decoy route | 2 | 0 | 0.0 | block (28, 2.2 yd) | go route (28, 2.2 yd) |
| Blocker 3: who he blocks | 5 | 0 | 0.1 | auto (28, 2.2 yd) | defender 3 (28, 2.2 yd) |
| Blocker 3: block or decoy route | 2 | 0 | 0.1 | block (28, 2.2 yd) | go route (28, 2.1 yd) |
| Defender 0's job (zone) | 4 | 0 | 5.7 | as called (28, 2.2 yd) | spy QB (28, 0.3 yd) |
| Defender 1's job (zone) | 4 | 0 | 1.1 | as called (28, 2.2 yd) | spy QB (28, 1.1 yd) |
