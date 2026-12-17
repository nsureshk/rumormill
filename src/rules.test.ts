import test from 'node:test';
import assert from 'node:assert/strict';
import { spread, comesTrue } from './rules.ts';
import { links, villagers, rumors, goal } from './level1.ts';

test('level 1: 4 of 16 moves win, as in the design notes', () => {
  let wins = 0;
  for (let who = 0; who < villagers.length; who++)
    for (let step = 0; step < rumors.length; step++)
      if (step === goal && comesTrue(spread(links, who).flat().length, villagers.length)) wins++;
  assert.equal(wins, 4);
});

test('spreads one neighbor per day and tells nobody twice', () => {
  assert.deepEqual(spread(links, 1), [
    [{ who: 1, from: null }],
    [{ who: 0, from: 1 }, { who: 2, from: 1 }],
    [{ who: 3, from: 2 }],
  ]);
});

test('exactly half is not enough', () => {
  assert.equal(comesTrue(2, 4), false);
  assert.equal(comesTrue(3, 4), true);
});
