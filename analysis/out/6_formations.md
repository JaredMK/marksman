## 6. Formation value

### Offensive formations (each vs all 10 defensive formations and all 10 calls)

| Formation | Equilibrium value | Equilibrium offense | Best play on average (yards) | Avg yards, all plays | Plays it cannot run |
| --- | --- | --- | --- | --- | --- |
| Spread | 30 | flat 40%, maxProtect 28%, deepShot 22%, slantFlat 11% | deepShot (12.6) | 7.7 | dive, sweep, draw |
| Trips | 36 | deepShot 100% | deepShot (22.2) | 8.4 | dive, sweep, draw |
| Bunch | 32 | deepShot 83%, maxProtect 17% | deepShot (15.3) | 7.6 | dive, sweep, draw |
| Backfield | 29 | sweep 40%, qbDive 34%, flat 21% | slants (8.4) | 5.3 | - |
| Twin backs | 31 | deepShot 63%, flat 37% | deepShot (11.2) | 5.6 | - |
| Wall | 32 | deepShot 100% | deepShot (15.9) | 5.8 | - |
| Stack | 29 | deepShot 71%, curlFlat 29% | deepShot (8.9) | 5.7 | dive, sweep, draw |
| Twins | 29 | goCurl 67%, flat 16%, outs 16% | deepShot (13.7) | 7.3 | dive, sweep, draw |
| I-back | 29 | outs 50%, maxProtect 28% | mesh (6.6) | 3.8 | - |
| Tight | 29 | flat 29%, outs 28%, slantFlat 27% | slantFlat (10.5) | 4.9 | - |

### Defensive formations (each vs all 10 offensive formations and all 14 plays)

| Formation | Equilibrium value | Equilibrium defense | Stingiest call on average (yards) | Avg yards allowed, all calls |
| --- | --- | --- | --- | --- |
| Box | 32 | manSpy 94% | manBlitz (2.2) | 6.1 |
| Press | 29 | manFree 77%, manSpy 12%, manBlitz 10% | manBlitz (-2.1) | 4.5 |
| Deep shell | 30 | manFree 98% | manBlitz (2.4) | 5.5 |
| Diamond | 31 | manFree 68%, manBlitz 32% | manBlitz (0.5) | 5.4 |
| Blitz look | 30 | manBlitz 72%, manFree 28% | manBlitz (-0.7) | 5.5 |
| Umbrella | 30 | manSpy 76%, prevent 19% | manBlitz (1.3) | 5.9 |
| Spread | 29 | manBlitz 51%, prevent 19%, manFree 16%, manSpy 14% | manBlitz (-0.8) | 5.0 |
| Tight | 31 | manBlitz 99% | manSpy (-0.4) | 5.9 |
| Overload | 31 | manSpy 39%, manFree 34%, cover2 22% | manBlitz (2.0) | 6.3 |
| Prevent | 31 | manFree 100% | manBlitz (4.3) | 6.2 |

### Does the formation change which plans work?
- Distinct "best play" across the 10 offensive formations: 4 (deepShot, slants, mesh, slantFlat). Distinct stingiest call across the 10 defensive formations: 2 (manBlitz, manSpy).
- Rank correlation of play quality between two offensive formations: mean 0.61 (min 0.05). Between two defensive formations (call quality): mean 0.82 (min 0.59). 1.00 would mean the formation never changes the ranking.
- Same play vs same call, best formation minus worst formation: offense 8.3 yd on average, defense 7.1 yd.
- Formation pairing alone (averaging over every play and call): 2.0 to 9.5 yd/play.
- Share of the variance in expected yards: offensive play 8%, defensive call 28%, play x call interaction 22%, offensive formation 2%, defensive formation 0%, formation x play 3%, def formation x call 3%, formation x formation 0%.
