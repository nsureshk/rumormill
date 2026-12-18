# Rumor Mill: rules and design notes

Dec 16, 2026 · @W/e

> **Dec 18:** the game now being built is described in [the spreading game design](docs/superpowers/specs/2026-12-17-spreading-design.md). Where the two differ, that one is current. In particular, hidden types are back, revealed by clues, and the levels below are not built yet.

## Premise and core loop

In this village, anything more than half the people believe becomes real. The player whispers a rumor and lets it spread. Rumors change as they travel, so you whisper the wrong thing in order to get the right one.

1. Read the request, for example "The baker wants a day off: make the village believe he's ill."
2. Whisper to one or two villagers, choosing who hears it and what you say.
3. Watch the rumor travel day by day, changing as villagers retell it.
4. See what came true, and why.

**Format:** a free web game built around one daily puzzle, plus a short set of levels that teach the rules. A mobile version may follow if the web game holds its players.

## Rumors and ladders

Every rumor is one step on a four-step ladder. Villagers move it up or down, and "juicier" means higher. Rumors are picked from tiles, never typed, so every puzzle stays solvable.

| Step | The bridge | The baker | The lake | The visitor | The cake |
| --- | --- | --- | --- | --- | --- |
| 0 | is straw | sneezed | has a fish | is a merchant | tastes odd |
| 1 | is wooden | is ill | has a huge fish | is a duke | is stale |
| 2 | is stone | has died | has a monster | is a king | is spoiled |
| 3 | is solid gold | is haunting the bakery | has a monster looking for a wife | is three kings in one coat | is poisoned |

The bridge comes first because its order needs no explaining. After that, a good ladder sounds like gossip, gets more absurd with each step, and gives someone a reason to want a step in the middle.

**Every outcome gets a short visual punchline,** especially the wrong ones. Goats eat the straw bridge. Thieves carry off the gold one. The baker, declared dead, lies down and is politely offended. These are the moments people will share, so they matter as much as the puzzles.

## How rumors spread

Spreading runs in days and is fully deterministic.

1. **Day 0:** your whispers land. In a Rescue level, the bad rumor also starts at its source. Villagers believe what they hear at once, except skeptics.
2. **Each day after:** the previous day's new believers tell all their neighbors once, in their own version.
3. **First heard wins:** nobody changes their mind.
4. **Same-day tie:** the juicier version wins, so blocking a rumor usually means arriving a day earlier.
5. **Off the ladder, a rumor dies:** an exaggerator who hears the top step has nothing juicier to say, and a grump who hears the bottom step can't be bothered. They believe it but tell no one.
6. **End:** spreading stops when a day brings no new believers.

What a villager believes and what they pass on can differ. An exaggerator who hears "wooden" believes wooden but says "stone".

## Villager types

| Type | Rule | Puzzle role |
| --- | --- | --- |
| Gossip | Passes it on unchanged | Neutral carrier |
| Exaggerator | Passes it on one step juicier; silent at the top step | Whisper less than you want. Stops the worst rumors |
| Grump | Passes it on one step shabbier; silent at the bottom step | Whisper more than you want. Stops the mildest rumors |
| Liar | Flips it: step 0 becomes 3, step 1 becomes 2, and the reverse | Whisper the opposite of what you want |
| Hermit | Believes it, tells no one | A dead end that still counts |
| Skeptic | Believes only after 2 different people tell them (a whisper counts as one), then takes the juiciest version heard | Needs two routes in |
| Mayor | Counts as 2 believers; refuses whispers | High-value target you must reach through others |

## Winning

**One rule for every level: a rumor comes true when more than half the village believes it.** The mayor counts as 2, both as a believer and in the village total. You win if the rumor that comes true is the one requested.

Two rumors can't both pass half, so there are no ties to explain. The target is shown as a bar with a halfway mark. If nothing gets past halfway, the village stays split and nothing happens.

There are two kinds of level:

- **Request:** start from a quiet village and make the requested rumor come true.
- **Rescue:** a bad rumor is already spreading from a source who refuses whispers. Replace it with one specific harmless rumor. Left alone, the bad rumor always wins.

In the cake levels, only "stale" works. If the cake tastes odd, someone still eats it. If it's spoiled, the baker is run out of town. If it's poisoned, the village panics.

## Making choices matter

A level has two choices: who you tell and what you say. Both must matter. Under the old rules they often didn't. Simulations on random villages showed that in any spot that could win, saying "golden" always produced golden, and in Prevent levels the mildest rumor always worked.

Five changes fix this:

| Change | What it does |
| --- | --- |
| Rumors die off the ends of the ladder | "Just say gold" now works in 65% of winnable spots instead of 100%, and "just say straw" in 62% instead of 100% |
| Rescue needs one specific rumor | "Just say something mild" is no longer enough |
| The Liar arrives early | Sometimes the most extreme whisper gives the mildest result |
| Two whispers after the teaching levels | A one-whisper level has about 12 to 24 possible moves, so players can click through them all. Two whispers give about 50 to 340, and the two can depend on each other |
| Every level must pass the checks below | Rules alone aren't enough: for middle steps, saying the goal still works in about half of winnable spots |

**Level checks.** The solver rejects any level that fails one of these. There are two exceptions: one-whisper teaching levels can skip check 2, and the two tutorials (levels 1 and 10) only need to be winnable.

1. **Saying the goal fails.** Whispering the requested rumor itself never wins, whoever hears it.
2. **The easy habit fails.** Telling the best-connected villagers whatever comes out of their mouths as the goal doesn't win.
3. **Both whispers are needed.** No single whisper wins a two-whisper level.
4. **Wrong answers differ.** The possible moves lead to at least 3 different endings, so a mistake teaches something.
5. **Few answers win.** At most 10% of possible moves.
6. **Doing nothing loses.** In Rescue, the bad rumor comes true if the player stays out of it.

**First tries count.** The first attempt earns a gold seal, the second or third a silver one, and retries after that are unlimited. Guessing still gets you through, but reasoning gets the seal.

**Choices leave a mark.** In the teaching levels, whatever comes true stays in the village picture, wrong answers included. It's only visual and never changes a later puzzle.

## Levels

All 13 levels were checked by simulating every possible whisper. They replace the prototype levels, which used the old win rules.

| Level | Request | Whispers | The trick | Winning moves |
| --- | --- | --- | --- | --- |
| **Chapter 1: Market town** | | | | |
| 1 Market day | Wooden bridge | 1 | Rumors spread and come true (tutorial) | 4 of 16 |
| 2 The fishmonger | Stone bridge | 1 | Tell the exaggerator wooden so he says stone | 1 of 16 |
| 3 Gold fever | Golden bridge | 1 | Same village: tell him gold and it stops with him, so tell him stone | 1 of 16 |
| 4 The day off | The baker is ill | 1 | Tell the grump he's dead | 1 of 16 |
| **Chapter 2: Town hall** | | | | |
| 5 Town hall | The baker is haunting the bakery | 1 | Reach the mayor through the exaggerator, not the well-connected grump | 1 of 12 |
| 6 The lighthouse | The lake has a monster | 2 | Your own whisper can be the skeptic's second voice | 6 of 96 |
| 7 Festival night | The visitor is a duke | 2 | Start at both ends so two different rumors land on the same one | 6 of 240 |
| 8 Straight from the liar | The lake has a huge fish | 1 | Tell the liar it's a monster | 1 of 16 |
| 9 A quiet night | The visitor is a merchant | 2 | To get the dullest rumor, tell the liar the wildest one | 1 of 160 |
| **Chapter 3: The bad batch** | | | | |
| 10 Bad batch | The cake is stale | 1 | Get there first (Rescue tutorial) | 1 of 12 |
| 11 Grumpy Mo | The cake is stale | 2 | Two grumps, two wordings: one will pass it on and the other has nobody to tell | 1 of 96 |
| 12 Down the road | The cake is stale | 2 | Exact words for the gossip, milder words for the exaggerator | 1 of 96 |
| 13 The mayor's ear | The cake is stale | 2 | The exaggerator has the mayor's ear, but you still need one more believer | 2 of 96 |

### Maps and answers

Letters are villagers, and a link means they talk to each other. In Rescue levels, A is the source.

| Level | Villagers | Links | Needs | Answer |
| --- | --- | --- | --- | --- |
| 1 | A gossip, B gossip, C gossip, D gossip | A-B, B-C, C-D | 3 of 4 | Anyone: "wooden" |
| 2 | A exaggerator, B gossip, C gossip, D gossip | A-B, A-C, A-D | 3 of 4 | A: "wooden" |
| 3 | A exaggerator, B gossip, C gossip, D gossip | A-B, A-C, A-D | 3 of 4 | A: "stone" |
| 4 | A grump, B gossip, C gossip, D gossip | A-B, A-C, A-D | 3 of 4 | A: "has died" |
| 5 | A exaggerator, B mayor, C grump, D gossip | A-B, B-C, C-D | 3 of 5 | A: "has died" |
| 6 | A exaggerator, B exaggerator, C skeptic, D grump | A-B, A-C, A-D, B-C, B-D | 3 of 4 | A or B: "a huge fish". C: anything but the top step |
| 7 | A grump, B exaggerator, C hermit, D exaggerator, E grump, F gossip | A-B, A-C, C-D, C-E, D-E, D-F | 4 of 6 | For example, A: "a duke", D: "a merchant" |
| 8 | A gossip, B liar, C gossip, D gossip | A-B, B-C, B-D | 3 of 4 | B: "a monster" |
| 9 | A gossip, B exaggerator, C liar, D exaggerator, E exaggerator | A-B, B-C, B-D, B-E, C-E | 3 of 5 | A: "a merchant", C: "three kings in one coat" |
| 10 | A gossip, B gossip, C gossip, D gossip | A-B, B-C, C-D | 3 of 4 | B: "stale" |
| 11 | A gossip, B grump, C gossip, D gossip, E grump | A-B, A-E, B-C, B-D | 3 of 5 | B: "spoiled", E: "stale" |
| 12 | A gossip, B gossip, C exaggerator, D exaggerator, E exaggerator | A-B, A-C, B-D, C-D, C-E, D-E | 3 of 5 | B: "stale", C: "tastes odd" |
| 13 | A gossip, B grump, C exaggerator, D gossip, E mayor, F exaggerator | A-B, A-C, A-F, C-D, C-E | 4 of 7 | C: "tastes odd", and B or F: "stale" |

## Level design and difficulty

Design each level backward from one trick, then let the solver check it. If the trick doesn't fit in one sentence, cut the level.

1. Name the trick: "To get stone from an exaggerator, tell him wood."
2. Build the smallest village that forces it (4 to 7 villagers).
3. Run the solver and the level checks.
4. Playtest.

**Measuring difficulty,** most important first: how many types interact, how many days must be traced, how often the obvious move fails, and the share of winning moves. The share alone misleads. In playtests, track attempts before solving, hint use, where players quit, and whether they can explain their answer.

**Progression** is a sawtooth: each chapter starts easy and climbs. Introduce one new idea per level and put a breather after each spike.

**Keep the tracing out of the player's head.** The fun is the insight, not the bookkeeping:

- Tapping a villager shows what they would say for each rumor.
- The spread plays one day at a time and can be replayed.
- A villager who changes the rumor gets a clear animation at that moment.
- After a miss, the bar shows how close each rumor came.

## The daily puzzle

- One puzzle a day, the same for everyone, with two whispers.
- The generator proposes villages, the level checks filter them, and a person picks the fun ones and writes the request. In simulation, about 1 random village in 20 passes as a Request level and 1 in 44 as a Rescue, so supply isn't a problem.
- Difficulty rises through the week.
- Sharing shows how many tries it took and which wrong things came true along the way, such as "The visitor, day 12: merchant, king, solved in 3". It never reveals who was told what.
- New players play chapter 1 before their first daily. No account is needed.

## Platforms

**Web first**

- Design for a phone held upright, then let it stretch to desktop. Most shared links will be opened on a phone.
- Keep villages to 7 people so faces and labels stay readable. Tell villagers apart by shape and icon as well as color.
- Everything works by tapping; nothing depends on hover or drag.
- The game opens straight into play from a link. Progress is saved in the browser.

**Mobile later,** only if the web version earns it. The sign to look for is people coming back for the daily after the first week, not the number of first visits. An app would add a daily reminder, offline play and saved progress across devices. The rules and puzzles stay the same.

## Scope

**Build first:** the 13 levels, the daily puzzle, sharing, and outcome punchlines.

**Parked until players ask for more:**

| Idea | Trick it would create |
| --- | --- |
| Late sleeper: waits a day before telling | Make two versions arrive the same day |
| Loyal friend: tells only their best friend | One-way paths |
| Rivals: won't believe what their rival believes | Keep two people apart |
| Moving villager: paths change on certain days | Whisper on the right day |
| Choosing when to whisper | Timing |

**Dropped:** hidden villager types (Fog week), because the game is about predicting and players can't predict what they can't see. Also dropped are the separate panic line and the "perfect save" grade, which the single win rule replaces.

## Playtest before building more

Give levels 1, 2, 6 and 7 to 5 to 10 people who haven't seen the game. Explain only the villager types those levels use, and don't help further.

- **Carry on** if most can explain why their answer worked and some ask for another level.
- **Rethink** if they solve by clicking around, or understand it but don't smile. More levels won't fix either.

## Open questions

- **Is "juicier wins" learnable?** It decides same-day ties and may need its own teaching level.
- **Skeptic choice:** the juiciest version heard (now), or the second teller's version (easier to explain)? Changing it means rechecking the skeptic levels.
- **Is the jump to two whispers too steep?** Level 6 introduces the second whisper and the skeptic together. It may need an easier level before it.
- **Does "off the ladder, a rumor dies" feel fair?** Level 3 teaches it. Watch whether players can explain it afterward.
- **How dark should the baker ladder be?** "Has died" is played for laughs, but it sets the tone.
- **Name:** "Rumor Mill" is a common phrase and may be hard to find in a search.
