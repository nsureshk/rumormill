# Rumor Mill: design

Dec 18, 2026 · Replaces [the Inquiry](2026-12-16-inquiry-design.md) · Contains the answer to every level

## What it is

A village where anything more than half the people believe comes true. The player spreads a rumor about the broken bridge to get the bridge the village asked for. Rumors change as they travel, so the player usually has to say the wrong thing to the right person.

Where villagers stand is part of the puzzle: the same four people can make an easy level or a hard one. Later levels add a second whisper, a rumor that's already loose, and hidden types that clues give away.

## How a level plays

1. Read the request, for example "The village wants a stone bridge."
2. Work out who is who. On most levels, types are shown. On clue levels they are hidden, and the player pencils in guesses.
3. Pick a rumor and tap who hears it. On swap levels, two villagers can first trade places. On every level, whispers are handed out first and can be taken back or moved, then all spread together when the player taps **Let it spread**.
4. Watch it spread, one day at a time. Each day's line goes into a **What happened** list that stays up after the try.
5. If more than half the village believes one version, that bridge appears with its joke. If it isn't the one requested, the player tries again. Tries are unlimited, and winning says how many it took. On a retry, each villager's label shows faintly what they believed last time.

## Rules

- **Ladder:** from plain to juicy, the bridge is straw, wooden, stone or solid gold.
- **Neighbors** are villagers who share a footpath.
- **Day 0:** whispers land, and any loose rumor starts too. Each day after, everyone who has just heard a rumor tells their neighbors once, in their own version.
- **First heard wins.** If two versions arrive on the same day, the juicier one wins, and the game says so when it happens.
- **Coming true:** more than half the village believes the same version. Exactly half isn't enough.

| Type | Symbol | Passes on | Puzzle role |
| --- | --- | --- | --- |
| Gossip | → | Exactly what they heard | Carries a rumor unchanged |
| Exaggerator | →⁺ | One step juicier. Hearing solid gold, they can't top it and tell nobody | Whisper less than you want. Stops gold |
| Liar | ↩ | The opposite: straw ↔ solid gold, wooden ↔ stone | Whisper the opposite of what you want |
| Hermit | ✕ | Nothing. They believe it and tell nobody | A dead end that still counts |

What a villager believes and what they pass on can differ: an exaggerator who hears wooden believes wooden but says stone.

## The levels

| Level | Request | What's new | Trick | Winning moves |
| --- | --- | --- | --- | --- |
| 1 | Wooden | Four gossips in a line | Rumors spread and come true | 4 of 16 |
| 2 | Stone | Exaggerators: six villagers in a loop | Tell wooden to Cleo, the only exaggerator with a gossip on each side, so stone travels two steps before anyone makes it gold | 1 of 24 |
| 3 | Wooden | A liar: five villagers in a lane | Tell Dov straw. Bram turns wooden into stone, and Edda the liar turns it back into wooden | 1 of 20 |
| 4 | Gold | A hermit and a swap: five in a bend | Swap the hermit Edda with Bram so the two liars stand together and cancel out, then tell Ada stone | 1 of 160 that use the swap; none without |
| 5 | Stone | Three liars, three hermits, a swap | Swap Bram the hermit with Finn the liar, so the rumor carries down the lane, then tell Cleo wooden | 1 of 216 that use the swap; none without |
| 6 | Stone | Six villagers, two whispers | The plain truth to the gossip in one corner, wooden to the exaggerator in the other | 1 of 240 |
| 7 | Wooden | A loose rumor: Dov says stone | Head it off at Ada with wooden, and start straw from Bram | 1 of 160 |
| 8 | Straw | Hidden types, three clues | The clues show Ada is the liar, so tell her gold | 1 of 16 |
| 9 | Wooden | Hidden types, four clues, two whispers | Find the one gossip and tell them the plain truth | 4 of 240 |
| 10 | Gold | Hidden types, five clues, new footpaths | Tell a liar straw, and send gold the other way | 2 of 240 |

Each level's story line, such as "The goats have asked very nicely", is in `src/levels.ts`.

### Clue levels

The player is told how many of each type live in the village, then gets the clues. Most clues are about types and neighbors, like Einstein's puzzle: "The liar stands next to Dov." Some use the rumor rules: "Dov heard wooden and said stone." Two types fit each of those, so they narrow things down without giving the answer.

| Level | Villagers | Clues | Possible arrangements | Clues to combine before anyone is certain |
| --- | --- | --- | --- | --- |
| 8 | 4 | 3 | 12 | 2 |
| 9 | 6 | 4 | 120 | 3 |
| 10 | 6 | 5 | 180 | 3 |

- Tapping a villager says who they stand next to and offers a button per type to pencil in a guess. Tapping only looks; it never changes a guess. Tapping a clue crosses it off. The game never says whether a guess is right.
- After a miss, the types stay hidden. How the rumor changed is extra evidence, and the What happened list and faint labels keep it in view. Winning reveals everyone.
- Level 9 uses level 6's village with the same types in each spot, but four of the six villagers have moved, so level 6 doesn't give it away.

## What every level must pass

The tests in `src/levels.test.ts` try every possible move on every level, and fail if any of these breaks:

- The only winning moves are the ones listed above.
- On one-whisper levels from 2 on, telling someone the requested version never wins.
- On one-whisper levels from 2 on, apart from clue levels, telling whoever stands in the middle never wins, before or after a swap. The middle is the villager with the most neighbors, then the one closest to everyone; a loop, where everyone is alike, has none.
- Swap levels can't be won without the swap. Two-whisper levels can't be won with one whisper.
- Left alone, the loose rumor comes true.
- On clue levels, exactly one arrangement fits, and removing any clue leaves more than one.

**Why levels 2 to 5 have five or six villagers.** The first version of levels 2 to 6 put four villagers around one middle villager, so the answer was always "tell the person in the middle", and the first player found them repetitive and too much like a tutorial. In 300 generated levels of each kind, telling the best-connected villagers solved every level with four villagers and one whisper, 78% with seven villagers and one whisper, and 7% with six villagers and two whispers. A search of every drawable five-villager village found none with only gossips and exaggerators where the middle villager was the wrong one to tell, which is why level 2 has six. The hermit had only one fitting village of its own, so it arrives with the swap in level 4.

## The screen

```
  Level 10 of 10                         [Help]
  The village wants a solid gold bridge.
  The treasurer has stopped asking why.

  ┌ the painting ─────────────────────────────┐
  │  Dov →     Finn →⁺    Cleo      Bram      │
  │  gossip?   exaggerator?  ?      ?         │
  │    footpaths join neighbors               │
  └───────────────────────────────────────────┘
  [ 0 of 6 believe it's solid gold   ¦        ]
  What just happened, or what to do next
  In the village: one → gossip, two →⁺ exaggerators, …
  1. Finn heard solid gold and told nobody.
  …
  You have two whispers.
  [straw] [wooden] [stone] [solid gold]
  [ Let it spread ]
```

- **Labels** sit over each villager's legs, not on the ground in front of them, so the footpaths stay in view. They show the name, the symbol (with a ? while the type is a guess), the type and, once the villager has heard something, what they believe. On a phone the type word is left out, since the symbol already says it and a taller label would cover faces. A note over their head shows the belief in a picture.
- **The bar** follows whichever version has the most believers, with a mark at half.
- **The whispers left** are always shown above the rumors, and **Let it spread** says when one is still unused.
- **Help** holds the table of who says what and the spreading rules. It isn't on the page.
- **On a phone held upright**, the painting stays pinned at the top while the rest scrolls under it. **On a wider screen**, the painting sits on the left and the level on the right.

## Art

A watercolor village, painted in code and turned into watercolor by the graphics card once at load: pooled pigment at the edges of each wash, colors that bleed, paper grain, and a torn edge where the painting meets the page. It needs no image files.

Six villagers, each with a different outline so nobody is told apart by color alone: Ada (gray bun, glasses, egg basket), Bram (straw hat, beard, pitchfork), Cleo (pointed hood, flowers), Dov (flat cap, mustache, bread), Edda (auburn curls, a ginger-and-white cat) and Finn (yellow rain hat, gray beard, a fish).

## Constraints

- **The background and camera never move.** Drifting scenery made the first player nauseous. Only villagers and notes move: hops, flying notes, and walking during a swap.
- It works on a phone held upright, by tap or keyboard, and with reduced motion on. Color is never the only clue.
- Every level is proven by the tests before it ships.

## Decisions so far

| Date | Decision | Why |
| --- | --- | --- |
| Dec 16 | Try the Inquiry: work out who started a rumor | Aimed at deduction fans |
| Dec 17 | Back to spreading rumors, with placement as difficulty | The player preferred causing the rumor to explaining it |
| Dec 17 | The player does the placing: fixed spots first, swaps later | The player's choice |
| Dec 17 | Add two whispers and loose rumors | Six one-whisper levels felt repetitive |
| Dec 17 | Hide types and give clues, instead of hiding places | Builds on what exists. Moving six people around is fiddly on a phone |
| Dec 17 | A symbol for each type, with the rules table in Help | Keeping the rules in mind got in the way of solving |
| Dec 18 | Replace levels 2 to 6 with four levels where telling the middle villager loses | The first seven levels felt like tutorials |

## Not built yet

A level menu, hints, seals, the daily puzzle, sharing, other villager types (grumps, skeptics, the mayor) and other stories, such as the baker. The browser remembers the level the player is on, and the address keeps in step with it, so `index.html#7` opens level 7 directly.

## Open questions

- **Is the whispering still interesting once the types are known?** If it feels like a formality, the two halves of a clue level need tying together more tightly.
- **What order for the full game?** Probably two quick one-whisper levels, then a mix of swaps, two whispers, loose rumors and clue levels, with the baker story bringing new pictures and jokes.
- **Same-day ties:** the juicier version winning is explained when it happens, but no level teaches it on purpose yet.
