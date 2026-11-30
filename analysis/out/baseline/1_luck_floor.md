## 1. Luck floor: identical plans, 600 replays each

| Matchup | Mean yds | SD yds | p10 / p50 / p90 | Comp | TD | INT | Drive value | SD value | Result mix |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Deep shot vs man-free | 10.9 | 11.8 | 0 / 0 / 23 | 48% | 3% | 10% | 0.37 | 0.19 | tackle 45%, incomplete 42%, int 10%, td 3% |
| Slants vs cover 3 | 1.8 | 3.7 | 0 / 0 / 10 | 19% | 0% | 30% | 0.20 | 0.13 | incomplete 52%, int 30%, tackle 19% |
| Curl-flat vs under zone | 3.9 | 7.2 | 0 / 0 / 7 | 46% | 3% | 10% | 0.27 | 0.16 | incomplete 44%, tackle 43%, int 10%, td 3% |
| Max protect vs 2-man blitz | -6.0 | 0.0 | -6 / -6 / -6 | - | 0% | 0% | 0.28 | 0.00 | sack 100% |
| Dive (handoff) vs man-free | 5.2 | 2.0 | 5 / 5 / 5 | - | 0% | 0% | 0.28 | 0.04 | tackle 100%, td 0% |
| QB sweep vs under zone | 0.3 | 1.3 | 0 / 0 / 0 | - | 0% | 0% | 0.28 | 0.01 | tackle 100% |

### Which random source makes the spread
SD of yards with ONLY that source rolling (in brackets: SD with only that source frozen). Last column: the fully deterministic outcome.

| Matchup | All live | block | tip | scatter | contest | int | tackle | All frozen |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Deep shot vs man-free | 11.8 | 0.0 (11.8) | 0.0 (11.8) | 0.0 (12.0) | 10.9 (0.0) | 0.0 (11.8) | 0.0 (10.9) | 0.0 yd, sd 0.0 |
| Slants vs cover 3 | 3.7 | 0.0 (3.7) | 0.0 (3.7) | 0.0 (3.4) | 3.4 (0.0) | 0.0 (3.7) | 0.0 (3.7) | 0.0 yd, sd 0.0 |
| Curl-flat vs under zone | 7.2 | 0.0 (7.2) | 0.0 (7.2) | 2.7 (6.9) | 2.9 (6.0) | 0.0 (7.2) | 0.0 (3.1) | 0.0 yd, sd 0.0 |
| Max protect vs 2-man blitz | 0.0 | 0.0 (0.0) | 0.0 (0.0) | 0.0 (0.0) | 0.0 (0.0) | 0.0 (0.0) | 0.0 (0.0) | -6.0 yd, sd 0.0 |
| Dive (handoff) vs man-free | 2.0 | 0.0 (2.0) | 0.0 (2.0) | 0.0 (2.0) | 0.0 (2.0) | 0.0 (2.0) | 2.0 (0.0) | 5.0 yd, sd 0.0 |
| QB sweep vs under zone | 1.3 | 0.0 (1.4) | 0.0 (1.3) | 0.0 (1.3) | 0.0 (1.3) | 0.0 (1.3) | 1.4 (0.0) | 0.0 yd, sd 0.0 |
