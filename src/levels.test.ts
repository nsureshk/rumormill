import test from 'node:test';
import assert from 'node:assert/strict';
import { cameTrue, says, spread, type Belief, type Kind, type Whisper } from './rules.ts';
import { MAPS, levels, linksFor, trade, villagers, type Level } from './levels.ts';

function outcome({ kinds, map, loose }: Level, seats: readonly number[], whispers: readonly Whisper[]): Belief {
  const beliefs: Belief[] = kinds.map(() => null);
  for (const { who, step } of spread(linksFor(map, seats), kinds, loose ? [loose, ...whispers] : whispers).flat()) beliefs[who] = step;
  return cameTrue(beliefs);
}

/** Every way to hand out exactly `count` whispers. */
function waysToTell({ kinds, loose }: Level, count: number): Whisper[][] {
  const single = kinds.flatMap((_, who) => (who === loose?.who ? [] : [0, 1, 2, 3].map((step) => ({ who, step }))));
  if (count === 0) return [[]];
  if (count === 1) return single.map((whisper) => [whisper]);
  return single.flatMap((a) => single.filter((b) => b.who > a.who).map((b) => [a, b]));
}

/** Every winning move, found by trying them all, and how many there were to try. */
function solve(level: Level, count = level.whispers ?? 1) {
  const layouts: { swap: string; seats: readonly number[] }[] = [{ swap: '', seats: level.seats }];
  const n = level.kinds.length;
  if (level.swap) for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++)
    if (level.kinds[a] !== level.kinds[b]) layouts.push({ swap: `swap ${villagers[a]} ${villagers[b]}, `, seats: trade(level.seats, a, b) });
  const ways = waysToTell(level, count);
  const wins = layouts.flatMap(({ swap, seats }) => ways
    .filter((whispers) => outcome(level, seats, whispers) === level.goal)
    .map((whispers) => swap + whispers.map(({ who, step }) => `${villagers[who]} ${step}`).join(', ')));
  return { wins, tried: ways.length, withSwap: (layouts.length - 1) * ways.length };
}

const answers = [
  ['Ada 1', 'Bram 1', 'Cleo 1', 'Dov 1'],
  ['Cleo 1'],
  ['Dov 0'],
  ['swap Bram Edda, Ada 2'],
  ['swap Bram Finn, Cleo 1'],
  ['Cleo 2, Dov 1'],
  ['Ada 1, Bram 0'],
  ['Ada 3'],
  ['Ada 1, Edda 1', 'Cleo 0, Edda 1', 'Cleo 1, Edda 1', 'Dov 0, Edda 1'],
  ['Cleo 0, Dov 3', 'Cleo 0, Finn 2'],
];

test('every level has an answer here', () => assert.equal(levels.length, answers.length));

answers.forEach((expected, i) => {
  test(`level ${i + 1} is won only by its trick`, () => assert.deepEqual(solve(levels[i]).wins, expected));
});

test('swap levels have 160 and 216 moves that use the swap', () => {
  assert.deepEqual(levels.filter((level) => level.swap).map((level) => solve(level).withSwap), [160, 216]);
});

/** The seats a player would try first: most neighbors, then closest to everyone. None if all seats are alike. */
function middles(level: Level): number[] {
  const links = MAPS[level.map];
  const seats = level.seats.map((_, seat) => seat);
  const distances = (from: number) => {
    const far = new Map([[from, 0]]);
    for (let grew = true; grew;) {
      grew = false;
      for (const [a, b] of links) for (const [u, v] of [[a, b], [b, a]]) {
        if (far.has(u) && (far.get(v) ?? Infinity) > far.get(u)! + 1) far.set(v, far.get(u)! + 1), (grew = true);
      }
    }
    return [...far.values()].reduce((sum, d) => sum + d, 0);
  };
  const score = seats.map((seat) => links.filter((link) => link.includes(seat as never)).length * 100 - distances(seat));
  const best = seats.filter((seat) => score[seat] === Math.max(...score));
  return best.length === seats.length ? [] : best;
}

test('from level 2, telling whoever stands in the middle never wins', () => {
  for (const level of levels.slice(1).filter((level) => !level.whispers && !level.clues)) {
    const layouts = [level.seats];
    if (level.swap) for (let a = 0; a < level.kinds.length; a++) for (let b = a + 1; b < level.kinds.length; b++) layouts.push(trade(level.seats, a, b));
    for (const seats of layouts) for (const seat of middles(level)) for (const step of [0, 1, 2, 3]) {
      assert.notEqual(outcome(level, seats, [{ who: seats[seat], step }]), level.goal, `level ${levels.indexOf(level) + 1}`);
    }
  }
});

test('the middle is found: the star\'s hub, a lane\'s third seat, nobody on a loop', () => {
  assert.deepEqual(middles(levels[7]), [0]);
  assert.deepEqual(middles(levels[2]), [2]);
  assert.deepEqual(middles(levels[1]), []);
});

test('two-whisper levels need both whispers', () => {
  const two = levels.filter((level) => level.whispers === 2);
  assert.deepEqual(two.map((level) => solve(level).tried), [240, 160, 240, 240]);
  for (const level of two) for (const count of [0, 1]) assert.deepEqual(solve(level, count).wins, []);
});

test('left alone, the loose rumor comes true', () => {
  const rescues = levels.filter((level) => level.loose);
  assert.equal(rescues.length, 1);
  for (const level of rescues) assert.equal(outcome(level, level.seats, []), level.loose!.step);
});

/** What each clue means, given everyone's type and neighbors. */
const meaning: Record<string, (kinds: readonly Kind[], next: (who: number) => number[]) => boolean> = {
  'Dov heard wooden and said stone.': (kinds) => says(kinds[3], 1) === 2,
  'Ada stands next to the exaggerator.': (kinds, next) => next(0).includes(kinds.indexOf('exaggerator')),
  'Bram does not stand next to a gossip.': (kinds, next) => next(1).every((who) => kinds[who] !== 'gossip'),
  'Finn heard solid gold and told nobody.': (kinds) => says(kinds[5], 3) === null,
  'Cleo does not stand next to a liar.': (kinds, next) => next(2).every((who) => kinds[who] !== 'liar'),
  'Either Ada or Dov is the gossip.': (kinds) => kinds[0] === 'gossip' || kinds[3] === 'gossip',
  'Ada stands next to the hermit.': (kinds, next) => next(0).includes(kinds.indexOf('hermit')),
  'The hermit stands next to three people.': (kinds, next) => next(kinds.indexOf('hermit')).length === 3,
  'Bram stands next to the gossip.': (kinds, next) => next(1).includes(kinds.indexOf('gossip')),
  'The gossip and the hermit are not neighbors.': (kinds, next) => !next(kinds.indexOf('gossip')).includes(kinds.indexOf('hermit')),
  'The liar stands next to Dov.': (kinds, next) => next(3).includes(kinds.indexOf('liar')),
};

function arrangements(cast: readonly Kind[]): Kind[][] {
  if (!cast.length) return [[]];
  return [...new Set(cast)].flatMap((kind) =>
    arrangements(cast.filter((_, i) => i !== cast.indexOf(kind))).map((rest) => [kind, ...rest]));
}

test('the clues leave one answer, and every clue is needed', () => {
  const hidden = levels.filter((level) => level.clues);
  assert.equal(hidden.length, 3);
  for (const { kinds, map, seats, clues } of hidden) {
    const links = linksFor(map, seats);
    const next = (who: number) => links.filter((link) => link.includes(who)).map(([a, b]) => (a === who ? b : a));
    const fitting = (some: readonly string[]) => arrangements(kinds).filter((guess) => some.every((clue) => meaning[clue](guess, next)));
    assert.deepEqual(fitting(clues!), [kinds]);
    for (const clue of clues!) assert.ok(fitting(clues!.filter((other) => other !== clue)).length > 1, clue);
  }
});

test('trading places moves two villagers and leaves the rest', () => {
  assert.deepEqual(trade([3, 0, 1, 2], 1, 3), [1, 0, 3, 2]);
  assert.deepEqual(linksFor('star', [3, 0, 1, 2]), [[3, 0], [3, 1], [3, 2]]);
});
