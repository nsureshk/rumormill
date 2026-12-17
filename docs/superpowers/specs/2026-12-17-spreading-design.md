# The spreading game: design

Dec 17, 2026 · Approved Dec 17, 2026 · Replaces [the Inquiry](2026-12-16-inquiry-design.md)

## What this is and why

The player spreads a rumor instead of working out who started one. Where villagers stand is part of the difficulty: the same four people can be an easy level or a tricky one. Early levels have fixed places. Later ones let the player swap two villagers.

## How a level plays

1. Read the request, for example "The village wants a stone bridge". Everyone's type and who talks to whom are in view.
2. Pick a rumor, then tap the villager who hears it first. On swap levels, two villagers can trade places once before that.
3. Watch it spread, one day at a time.
4. If more than half the village believes one version, that bridge appears. If it isn't the one requested, the player gets its joke ending and tries again. Tries are unlimited.

Tapping a villager before picking a rumor shows who they talk to and what they would say. An exaggerator passes a rumor on one step juicier, a liar flips it, a gossip repeats it. A **hermit**, the only new type, believes it and tells nobody.

## The six levels

| Level | Request | Layout | Trick | Winning moves |
| --- | --- | --- | --- | --- |
| 1 | Wooden | Line of gossips | Learn how rumors spread | 4 of 16 |
| 2 | Stone | Exaggerator in the middle, gossips around | Tell them wooden | 1 of 16 |
| 3 | Gold | Same as level 2 | Gold stops with them, so tell them stone | 1 of 16 |
| 4 | Gold | Liar in the middle, gossips around | Tell them straw | 1 of 16 |
| 5 | Wooden | Hermit in the middle; an exaggerator and two hermits around | Swap them, then tell the exaggerator straw | 1 of 48 with a swap, none without |
| 6 | Straw | Exaggerator in the middle; a liar and two exaggerators around | Swap them, then tell the liar gold | 1 of 48 with a swap, none without |

Swaps between two villagers of the same type change nothing and aren't counted. From level 2 on, telling anyone the requested version itself never wins. The tests prove all of this by trying every move.

## Two test levels

Added the same day, because six levels already felt repetitive. On levels 2 to 6 the answer is always "tell the person in the middle", so only the words change. In 300 generated levels of each kind, telling the best-connected villagers solved all of those with four villagers and one whisper, 78% with seven villagers and one whisper, and 7% with six villagers and two whispers. The second whisper matters more than the extra characters.

| Level | Request | Kind | Trick | Winning moves |
| --- | --- | --- | --- | --- |
| 7 | Stone | Two whispers, six villagers | Exact words for the gossip, milder words for the exaggerator in the opposite corner | 1 of 240 |
| 8 | Wooden | Rescue: Dov is already saying stone | Block Dov's neighbor, and start your own rumor from Bram | 1 of 160 |

Whispers are handed out first and can be taken back, then they all spread together. If two versions reach someone on the same day, they believe the juicier one, and the game says so when it happens. In a rescue, the player can let the bad rumor spread alone to see what it does.

## Levels with clues

Level 10 borrows from the Einstein puzzle. Types are hidden. The player is told the cast (one gossip, three exaggerators, one liar, one hermit) and gets four clues:

1. The hermit stands next to three people.
2. Bram stands next to the gossip.
3. The gossip and the hermit are not neighbors.
4. The liar stands next to Dov.

Exactly one of 120 arrangements fits, and every clue is needed. The request is a wooden bridge with two whispers. 4 of 240 moves win, and all four tell Edda, the gossip, the plain truth.

- Tapping a villager pencils in a guess, and tapping a clue crosses it off. The game never says whether a guess is right.
- After a miss, the types stay hidden. Watching how the rumor changed is extra evidence. Winning reveals everyone.
- It's the same village as level 7 with the same types in each spot, but four of the six villagers have moved, so level 7 doesn't give it away.

**Levels 9 and 11** came next, because the first player had seen level 10's answer and had missed that it has two whispers. The number of whispers left is now always on screen.

| Level | Villagers | Clues | Arrangements | Clues to combine before anyone is certain | Winning moves |
| --- | --- | --- | --- | --- | --- |
| 9 | 4 | 3 | 12 | 2 | 1 of 16 |
| 10 | 6 | 4 | 120 | 3 | 4 of 240 |
| 11 | 6, new footpaths | 5 | 180 | 3 | 2 of 240 |

Both new levels include a clue about the rumor rules, such as "Dov heard wooden and said stone". Two types fit each one, so it narrows things down without giving the answer. Answers are in `src/levels.test.ts`.

The other version considered was hiding where people stand instead of their types. It needs a way to move six people around, which is fiddly on a phone.

**If levels 7 to 11 feel different from the first six,** the next version keeps two one-whisper levels as a warm-up, then mixes two whispers, swaps and rescues, and brings in the baker story.

## Showing the rules

The first player found the types too much to keep in mind, so each has a symbol: a straight arrow for a gossip, an arrow with a plus for an exaggerator, an arrow turned back for a liar, and a cross for a hermit. They sit beside villagers' names, including pencilled guesses, and in front of the type wherever a clue names one. The full table of who says what lives behind the Help button, not on the page.

## Approaches considered

| Approach | Trade-off |
| --- | --- |
| **Six levels, bridge story only (chosen)** | Shows quickly whether swapping is fun, with almost no new art |
| All 13 levels from the design notes, plus swapping | More game, but needs new villagers and four more stories first |
| Keep the Inquiry beside it | Nothing lost, but two sets of rules to learn |

## Constraints

- **The background and camera never move.** Drifting scenery made the first player nauseous.
- It works on a phone held upright, by tap or keyboard, with a screen reader, and with reduced motion on. Color is never the only clue.

## Not in this version

Saved progress, seals, hints, a level menu, the daily puzzle, sharing, other villager types and other stories.
