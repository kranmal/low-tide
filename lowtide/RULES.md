# Low Tide: rules and step 1 results

Working title. Nobody has checked that the name is free to use.

## How to play

Clear all seven columns before the cards run out.

1. **Deal.** Seven columns of five cards, all face up. One card in your hand, one in your pocket, 15 in the pile.
2. **Play.** Tap the end card of a column if it is one higher or one lower than the card in your hand. Suits don't matter, and ace sits next to king. That card becomes your hand card, so runs can go on and on.
3. **Pocket.** Swap your hand card with the pocket card whenever you like. It doesn't break a run.
4. **Turn a card.** When you're stuck, or choose to stop, turn the next card from the pile.
5. **The tide.** Every third card you turn floods a column and locks it. A buoy always shows which column is next.
6. **Hold it back.** If you played two or more cards since your last turn, the next turn doesn't count towards the tide.
7. **Drain.** Empty a column and the fullest flooded column drains.

You lose when nothing can be played and either the pile is empty or every column with cards left is flooded.

Levels: Calm floods on every fourth card, Normal on every third, Storm on every second.

## Results

300 fresh deals for each row, none of them used while choosing the rules. Expect a few points of luck either way.

| Version | Careless | Always longest run | Strong player | Known winnable |
|---|---|---|---|---|
| **Normal** | 7% | 10% | 51% | 83% |
| Calm | 15% | 17% | 62% | 92% |
| Storm | 5% | 6% | 33% | 70% |
| Normal, runs don't hold the tide | 5% | 6% | 36% | 82% |
| Normal, no draining | 1% | 4% | 13% | 36% |
| Normal, no pocket | 3% | 5% | 17% | 56% |
| Normal, no tide | 33% | 50% | 92% | 97% |

- The strong player sees only what a person sees. It tries each move against 14 random guesses at the unseen cards. It is probably better than most people.
- "Known winnable" is a minimum: a win was found. The rest were not proven impossible.
- On Normal the strong player makes about 56 taps a game, 12 of them with more than one column to choose from.
- 45% of its Normal games end with five cards or fewer left.
- Time per game and whether it is fun are not measured. Only people playing it can show that.

## Changed from the first idea

- Flooding on every turned card made the game unwinnable, so the tide is slower.
- "A long run frees a column" made little difference at a fair tide speed. Holding the tide back replaced it.
- Choosing which column drains made no clear difference, so it is automatic.

## Run the checks

    node lowtide_test\rules_test.js
    node lowtide_test\deals.js 300 lowtide_test\final.json 5000

## Step 4: daily deal, scores and undo

- Daily deal: played on Normal, picked by the date on the device from 730 deals with a known win. It can be retried until solved; tries are counted. A day's streak counts solved days in a row.
- Score: each card scores 10 times its place in the run. A win adds 100 for every card left in the pile.
- Undo: one step at a time, as far back as the last turned card. A win can't be undone; a loss can.
- Free play: each level keeps its own game in progress, wins, streaks, best score, longest run and fastest win. Replaying the same deal does not count.
