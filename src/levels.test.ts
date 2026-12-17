import test from 'node:test';
import assert from 'node:assert/strict';
import { cameTrue, spread, type Belief } from './rules.ts';
import { levels, linksFor, trade, villagers, type Level } from './levels.ts';

type Move = { swap: string | null; tell: string; step: number };

/** Every winning move, found by trying them all, and how many there were to try. */
function solve({ goal, kinds, map, seats, swap }: Level) {
  const layouts: { swap: string | null; seats: readonly number[] }[] = [{ swap: null, seats }];
  if (swap) for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++)
    if (kinds[a] !== kinds[b]) layouts.push({ swap: `${villagers[a]}-${villagers[b]}`, seats: trade(seats, a, b) });
  const wins: Move[] = [];
  for (const layout of layouts)
    for (let who = 0; who < 4; who++)
      for (let step = 0; step < 4; step++) {
        const beliefs: Belief[] = villagers.map(() => null);
        for (const told of spread(linksFor(map, layout.seats), kinds, who, step).flat()) beliefs[told.who] = told.step;
        if (cameTrue(beliefs) === goal) wins.push({ swap: layout.swap, tell: villagers[who], step });
      }
  return { wins, withSwap: (layouts.length - 1) * 16 };
}

const answers: Move[][] = [
  villagers.map((tell) => ({ swap: null, tell, step: 1 })),
  [{ swap: null, tell: 'Bram', step: 1 }],
  [{ swap: null, tell: 'Bram', step: 2 }],
  [{ swap: null, tell: 'Cleo', step: 0 }],
  [{ swap: 'Bram-Dov', tell: 'Bram', step: 0 }],
  [{ swap: 'Bram-Dov', tell: 'Dov', step: 3 }],
];

test('there are six levels', () => assert.equal(levels.length, answers.length));

answers.forEach((expected, i) => {
  test(`level ${i + 1} is won only by its trick`, () => assert.deepEqual(solve(levels[i]).wins, expected));
});

test('swap levels have 48 moves that use the swap', () => {
  assert.deepEqual(levels.filter((level) => level.swap).map((level) => solve(level).withSwap), [48, 48]);
});

test('trading places moves two villagers and leaves the rest', () => {
  assert.deepEqual(trade([3, 0, 1, 2], 1, 3), [1, 0, 3, 2]);
  assert.deepEqual(linksFor('star', [3, 0, 1, 2]), [[3, 0], [3, 1], [3, 2]]);
});
