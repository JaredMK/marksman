# Turkey Bowl tournament: UX review

All eight of the top changes below are now built (see the note at the end). The Flags section is still proposals only.

**How I played it.** One Easy tournament at phone size (375 x 812) as a first-time player: setup, the draft by hand, bracket, lineup, turkey legs, the end screens for a loss in the final and for a win. I planned and ran a few downs by hand; the rest of each game was finished with the dev tools' "Skip to end". So the notes on the screens between games come from playing them, and the note on game length comes from the rules (first to 3 touchdowns or 15:00), not from a stopwatch.

## Top 8, by impact

| # | Change | Effort |
|---|---|---|
| 1 | **Names on the field.** You draft "Cousin Danny", then he is "#1" on the planning chips, in the captions and in the play-by-play. Use first names in tournament games so the draft carries into the game. | Medium |
| 2 | **Shorter early rounds.** Three games at first to 3 TDs or 15:00, plus the draft, is a long sitting, and Easy has to be won to open Medium. Play the quarterfinal and semifinal shorter (say first to 2, or 8:00) and keep the final full length. Rules values only; your call. | Small |
| 3 | **Offer the tutorial before a first Turkey Bowl.** Quick Play asks "First time?"; Turkey Bowl does not, so a new player can draft a team and land in a game with no idea how to call a play. | Small |
| 4 | **Different shirts when two similar teams meet.** Two of the eight team colours are close oranges and two are close creams. In my run both orange teams met in the final. Give the opponent an alternate colour when the two are close. | Small |
| 5 | **Turkey legs: tap the stat, not a button.** The screen is 24 small "+SPD" buttons. Tap a stat row on the player to add a point, show the legs left as drumsticks, and say why you got that many ("3 for the win, 1 for the shutout"). | Medium |
| 6 | **Let the bracket play out.** The other games finish in a blink behind a "Playing X v Y..." line. Drop each score into the bracket one at a time and slide the winner across (about a second each, skippable). When you are knocked out, show the rest of the bracket the same way instead of jumping to the end screen. | Medium |
| 7 | **Draft guidance on the stage.** Label the six stat rows at the left of the stage (the team card already does), explain or replace the blinking "+" (it means "fills one of your needs"), and say once that each round is a new eight and every one of them gets taken. | Small |
| 8 | **Fold the lineup screen into the bracket.** It appears before every game for one choice (quarterback) that rarely changes. Put "Make QB" on the bracket's "Your team" rows and let "Play" kick off. | Small |

## Flags

**Confusing**
- "Seed 7" appears on the bracket with no explanation, and your own seed is never shown. A line after the draft ("Your draft: 2nd best of 8") would explain the bracket and reward a good draft.
- The stat pips under each player in the draft have no labels; only the colours of the sort chips tie them to a stat.
- The bracket shows short team names ("PEG'S CREW"), the draft shows full ones ("Aunt Peg's Crew").
- After a win the trophy goes on the mantel, but nothing shows it. Cutting to the mantel with the new trophy in place would be a better payoff than the static end screen.
- Hold-a-player-for-his-card in games is only mentioned on the formation step.

**Slow**
- Game length (item 2).
- Between your picks the computer makes up to 14, at 0.65 s each, with one line of text to watch. "Skip ahead" helps, but has to be tapped every round.

**Feels like a chore**
- The lineup screen every round (item 8).
- The bracket screen repeats your four full player cards under the bracket, so "Play" is always a scroll away from the bracket itself (the button is pinned, the context is not). The compact team line-up would do.
- Turkey legs (item 5): with 4 legs and 24 buttons, most of the time goes to finding the button.

## Fixed while checking (not a proposal)

At 375 px wide, in a timed tournament game, the Stats button squeezed "Lock in" down to 21 px once the bathroom-break button appeared. Stats is now allowed to shrink; Lock in is 63 px. Quick Play has no Stats button and is unchanged.

## Built since the review

All eight, in play/index.html:

1. First names in tournament games: on the planning chips (beside the jersey number), in captions, play-by-play and warnings. Job labels on chips keep jersey numbers ("Man 20", "Protect #6").
2. Quarterfinals and semifinals are first to 2 touchdowns or 8:00; the final stays first to 3 or 15:00. Two new rules (tourEarlyTds, tourEarlyClock) in the admin page. The bracket says how long the next game is.
3. A first Turkey Bowl offers the tutorial, and the tutorial's last screen leads on to the Turkey Bowl.
4. When your colour and the other team's are close, they wear an away shirt for that game (cream, or lilac against a pale team) and are named in that colour.
5. Turkey legs: tap a stat row to add a point; drumsticks show what is left; the screen says why you got them.
6. The other games' scores drop into the bracket one at a time (0.9 s each, Skip to jump). Knocked out: the rest of the bracket plays out the same way before the end screen.
7. The draft stage labels its six stat rows, the needs line explains the "+", and before your first pick a line says how a round works.
8. The lineup screen is gone: "Make QB" is on the bracket's "Your team" rows, and Play kicks off.
