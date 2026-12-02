## 11. Timed games (runoff 35 s between plays while the clock runs)

The trained AI against itself, 40 games per level and win condition.

| Level | Win condition | Games | Plays per game | SD | Reached 4:00 | Sudden death | Touchdowns per game |
| --- | --- | --- | --- | --- | --- | --- | --- |
| medium | First to 3 | 40 | 41.4 | 13.7 | 0% | 0% | 4.4 |
| medium | Dinner bell | 40 | 41.5 | 7.0 | 100% | 30% | 3.7 |
| medium | Whichever first | 40 | 37.9 | 9.1 | 68% | 20% | 3.4 |
| hard | First to 3 | 40 | 58.5 | 27.1 | 0% | 0% | 4.3 |
| hard | Dinner bell | 40 | 47.0 | 8.9 | 100% | 23% | 2.8 |
| hard | Whichever first | 40 | 44.6 | 9.1 | 83% | 15% | 2.5 |

### How the AI manages the clock

| Level | Win condition | Plays called Stop the clock | ...that ended out of bounds | Plays late and trailing | ...of which Stop the clock | Plays late and leading (runs) | Bathroom breaks used | Average time left when used |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| medium | Dinner bell | 8% | 12% | 8% | 100% | 7% | 37 in 40 games (46% of breaks) | 152 s left |
| medium | Whichever first | 5% | 8% | 5% | 100% | 4% | 23 in 40 games (29% of breaks) | 153 s left |
| hard | Dinner bell | 6% | 5% | 6% | 100% | 6% | 30 in 40 games (38% of breaks) | 152 s left |
| hard | Whichever first | 6% | 7% | 6% | 100% | 6% | 34 in 40 games (43% of breaks) | 140 s left |
