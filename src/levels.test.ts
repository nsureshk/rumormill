import test from 'node:test';
import assert from 'node:assert/strict';
import { cameTrue, spread, type Belief, type Whisper } from './rules.ts';
import { levels, linksFor, trade, villagers, type Level } from './levels.ts';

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
  if (level.swap) for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++)
    if (level.kinds[a] !== level.kinds[b]) layouts.push({ swap: `swap ${villagers[a]} ${villagers[b]}, `, seats: trade(level.seats, a, b) });
  const ways = waysToTell(level, count);
  const wins = layouts.flatMap(({ swap, seats }) => ways
    .filter((whispers) => outcome(level, seats, whispers) === level.goal)
    .map((whispers) => swap + whispers.map(({ who, step }) => `${villagers[who]} ${step}`).join(', ')));
  return { wins, tried: ways.length, withSwap: (layouts.length - 1) * ways.length };
}

const answers = [
  ['Ada 1', 'Bram 1', 'Cleo 1', 'Dov 1'],
  ['Bram 1'],
  ['Bram 2'],
  ['Cleo 0'],
  ['swap Bram Dov, Bram 0'],
  ['swap Bram Dov, Dov 3'],
  ['Cleo 2, Dov 1'],
  ['Ada 1, Bram 0'],
];

test('every level has an answer here', () => assert.equal(levels.length, answers.length));

answers.forEach((expected, i) => {
  test(`level ${i + 1} is won only by its trick`, () => assert.deepEqual(solve(levels[i]).wins, expected));
});

test('swap levels have 48 moves that use the swap', () => {
  assert.deepEqual(levels.filter((level) => level.swap).map((level) => solve(level).withSwap), [48, 48]);
});

test('two-whisper levels need both whispers', () => {
  const two = levels.filter((level) => level.whispers === 2);
  assert.deepEqual(two.map((level) => solve(level).tried), [240, 160]);
  for (const level of two) for (const count of [0, 1]) assert.deepEqual(solve(level, count).wins, []);
});

test('left alone, the loose rumor comes true', () => {
  const rescues = levels.filter((level) => level.loose);
  assert.equal(rescues.length, 1);
  for (const level of rescues) assert.equal(outcome(level, level.seats, []), level.loose!.step);
});

test('trading places moves two villagers and leaves the rest', () => {
  assert.deepEqual(trade([3, 0, 1, 2], 1, 3), [1, 0, 3, 2]);
  assert.deepEqual(linksFor('star', [3, 0, 1, 2]), [[3, 0], [3, 1], [3, 2]]);
});
