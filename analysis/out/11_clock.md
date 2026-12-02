## 11. Timed games (runoff 45 s between plays while the clock runs)

The trained AI against itself, 40 games per level and win condition.

| Level | Win condition | Games | Plays per game | SD | Reached 4:00 | Sudden death | Touchdowns per game |
| --- | --- | --- | --- | --- | --- | --- | --- |
| medium | First to 3 | 40 | 43.6 | 12.7 | 0% | 0% | 4.5 |
| medium | Dinner bell | 40 | 35.2 | 5.2 | 100% | 35% | 3.1 |
| medium | Whichever first | 40 | 32.5 | 8.2 | 73% | 23% | 2.9 |

### How the AI manages the clock

| Level | Win condition | Plays with out of bounds | Plays late and trailing | ...of which out of bounds | Plays late and leading (runs) | Bathroom breaks used | Average time left when used |
| --- | --- | --- | --- | --- | --- | --- | --- |
| medium | Dinner bell | 8% | 8% | 100% | 5% | 33 in 40 games (41% of breaks) | 148 s left |
| medium | Whichever first | 6% | 6% | 100% | 5% | 30 in 40 games (38% of breaks) | 160 s left |
