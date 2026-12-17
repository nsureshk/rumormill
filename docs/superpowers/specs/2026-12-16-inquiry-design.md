# The Inquiry: design

Dec 16, 2026 · Approved Dec 17, 2026 · Replaced the same day by [the spreading game](2026-12-17-spreading-design.md)

## What this is and why

Rumor Mill's main audience is now deduction puzzle fans. They want to work from evidence to the only explanation that fits. The current game asks the opposite question: everything is visible, and the player predicts what will happen.

The Inquiry runs the same rumor rules backwards. A rumor has already spread and come true. The player sees what each villager believes and works out **who is which type** and **who heard it first**.

This first version is three cases, built to answer one question: is working backwards through gossip fun?

## Goals

- A player's first puzzle is a deduction.
- Every case has exactly one answer, and it can be reached by reasoning alone.
- The rumor jokes stay. Each case opens on its punchline: "The bridge is solid gold. By morning, thieves have carried it off. Who started this?"

## Not in this version

The daily puzzle, sharing, saved progress, seals, hints, a case generator, new art, other villager types, and villages of more than four.

## What would make it a failure

- Players solve cases by trying combinations.
- Players get stuck on rumor arithmetic when they should be reasoning.
- The game does the deducing for them.

## Approaches considered

| Approach | Trade-off |
| --- | --- |
| **Inquiry only (chosen)** | One clear identity and the least to build. The 13 planning levels are shelved. |
| Planning first, then Inquiry | Reuses the most level design, but deduction fans may leave before they reach their part. |
| Solve, then whisper a fix | The most distinctive, but the most to build and balance. It can be added later if players want to use what they deduced. |

## Rules

These carry over from the design notes:

- One villager hears the rumor first, on day 0. Each day, the new believers tell all their neighbors once, in their own version.
- The first version a villager hears is the one they believe.
- A rumor comes true when more than half the village believes the same version.

The three cases need three types:

| Type | Hears straw | Hears wooden | Hears stone | Hears gold |
| --- | --- | --- | --- | --- |
| Gossip | says straw | says wooden | says stone | says gold |
| Exaggerator | says wooden | says stone | says gold | says nothing |
| Liar | says gold | says stone | says wooden | says straw |

Every case starts from a single whisper and uses a map with no loops, so two versions can never reach someone on the same day. The same-day tie rule isn't needed yet.

## What the player knows

**Shown:** the map, what each villager believes (or that they heard nothing), which version came true, and the cast, such as "one gossip, one exaggerator, two liars".

**Hidden:** which villager is which type, who heard it first, and the order of days.

## The three cases

All three use the current village and its map: Ada – Bram – Cleo – Dov. A solver tried every possible answer to each and found exactly one that fits.

| | Case 1 | Case 2 | Case 3 |
| --- | --- | --- | --- |
| Ada believes | wooden | straw | gold |
| Bram believes | stone | gold | gold |
| Cleo believes | stone | straw | gold |
| Dov believes | stone | straw | heard nothing |
| Came true | Stone bridge | Straw bridge | Golden bridge |
| Cast | 1 exaggerator, 3 gossips | 1 liar, 3 gossips | 1 gossip, 1 exaggerator, 2 liars |
| **Answer** | Ada is the exaggerator and heard it first | Bram is the liar and heard it first | Bram is the gossip and heard it first. Cleo is the exaggerator. Ada and Dov are liars. |
| What it teaches | A change in the rumor points to whoever passed it on | A liar's own belief differs from what they spread | Silence is evidence too |
| Possible answers | 16 | 16 | 36 |

**Reasoning for case 3.** Dov heard nothing, so Cleo believed gold and stayed silent. A gossip or a liar would have said something, so Cleo is the exaggerator. Cleo must then have heard gold from Bram. If Bram were a liar, gold would have left him as straw, so Bram is the gossip, and Ada and Dov are the liars. Had Ada heard it first, she would have told Bram straw. So Bram heard it first.

Cases 1 and 2 are warm-ups: in both, the odd one out heard it first. Case 3 breaks that habit, because nobody who heard the rumor believes anything different.

## The screen

```
        The bridge is solid gold.
  By morning, thieves have carried it off.
            Who started this?

   [gold]    [gold]    [gold]   [nothing]
     Ada ····· Bram ····· Cleo ····· Dov

  3 of 4 believe it's solid gold

          Gossip  Exaggerator  Liar   Heard
            ×1        ×1        ×2    it first
   Ada      ✕                   ●       ✕
   Bram     ●                           ●
   Cleo               ●
   Dov                          ●       ✕

               [ Make your accusation ]
```

- **Evidence stays on screen.** Each belief floats above its villager and is also written in words, so color is never the only clue.
- **The grid is both the notebook and the answer.** Tapping a cell cycles it through blank, ruled out and chosen. Choosing a cell clears any other choice for that villager's type, or for who heard it first.
- **The game never marks a cell for the player.** It doesn't rule anything out or warn about a mark that can't be right.
- **Tapping a type's name** shows its row from the rules table. This keeps the arithmetic out of the player's head.

## Accusing

- The button works once every villager has a type, one villager is marked as first, and the types match the cast. Until then it says what's missing, such as "The cast has two liars. You've chosen one."
- **Right:** an accusation is right when playing it out produces exactly the beliefs shown, starting from whatever the first villager believes. Choosing someone who heard nothing as first is simply wrong. The beliefs clear, the spread replays day by day with the existing animation, and each villager's type appears as they pass the rumor on. Then the game says how many accusations it took and offers the next case.
- **Wrong:** "That isn't how it happened." It doesn't say which part is wrong, and the player's marks stay. Accusations are unlimited, but they are counted.

## What changes in the game

- **Kept:** the village art, the four villagers, the camera, the flying notes and the bridges.
- **Rules:** villager types are added, so each villager's belief and what they pass on can differ.
- **Solver:** a small one, used by the tests to prove each case has exactly one answer.
- **Scene:** it needs to show beliefs above heads from the start of a case.
- **Replaced:** the "Market day" planning level and its rumor tiles. Its design stays in the design notes.
- **Text:** the stone ending mentions a request that no longer exists. It becomes "The bridge is stone. Very grand, and nobody remembers building it."

The folder has no version control, so replacing Market day can't be undone. The first build step is to set up git and commit the game as it is now.

**It must keep working** on a phone held upright, by tap or keyboard, with a screen reader, and with reduced motion turned on.

**Tests:** each type's row in the rules table, exactly one answer for each case, and the right version coming true in each case.

## Left to the builder

How the grid fits a small phone, how beliefs are drawn, animation timing, how the code is organized, and small wording changes.

## Playtest

Give the three cases to five people who enjoy deduction puzzles. Explain nothing beyond what the game shows. Watch how many accusations each case takes, then ask: "How did you know?"

- **Carry on** if at least three can explain case 3 from the evidence and at least three ask for another.
- **Rethink** if they solve it by trying combinations, or if they can explain it but shrug.
- **"Too easy" is not a failure.** These are opening cases. Ask whether they'd want a harder one.

## If it works

The Inquiry becomes the daily puzzle, and the main design notes get rewritten around it. In a small simulation, about 1 in 25 random villages where a rumor came true had exactly one answer (70 of 1,600). A generator should therefore have enough to choose from, though many of those will be dull and a person still needs to pick.

Larger villages, grumps, hermits, skeptics and the mayor are where harder cases would come from.
