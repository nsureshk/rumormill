import test from 'node:test';
import assert from 'node:assert/strict';
import { cameTrue, comesTrue, says, spread, type Kind } from './rules.ts';
import { links, villagers, rumors, goal } from './level1.ts';

const gossips: Kind[] = ['gossip', 'gossip', 'gossip', 'gossip'];

test('level 1: 4 of 16 moves win, as in the design notes', () => {
  let wins = 0;
  for (let who = 0; who < villagers.length; who++)
    for (let step = 0; step < rumors.length; step++)
      if (step === goal && comesTrue(spread(links, gossips, who, step).flat().length, villagers.length)) wins++;
  assert.equal(wins, 4);
});

test('each type passes on its own version', () => {
  const row = (kind: Kind) => [0, 1, 2, 3].map((step) => says(kind, step));
  assert.deepEqual(row('gossip'), [0, 1, 2, 3]);
  assert.deepEqual(row('exaggerator'), [1, 2, 3, null]);
  assert.deepEqual(row('liar'), [3, 2, 1, 0]);
});

test('spreads one neighbor per day and tells nobody twice', () => {
  assert.deepEqual(spread(links, gossips, 1, 2), [
    [{ who: 1, from: null, step: 2 }],
    [{ who: 0, from: 1, step: 2 }, { who: 2, from: 1, step: 2 }],
    [{ who: 3, from: 2, step: 2 }],
  ]);
});

test('an exaggerator believes what they hear but says one step juicier', () => {
  const told = spread(links, ['exaggerator', 'gossip', 'gossip', 'gossip'], 0, 1).flat();
  assert.deepEqual(told.map(({ step }) => step), [1, 2, 2, 2]);
});

test('a silent exaggerator ends the rumor', () => {
  const told = spread(links, ['liar', 'gossip', 'exaggerator', 'liar'], 1, 3).flat();
  assert.deepEqual(told.map(({ who }) => who), [1, 0, 2]);
});

test('a rumor comes true only when more than half believe the same version', () => {
  assert.equal(cameTrue([1, 2, 2, 3]), null);
  assert.equal(cameTrue([3, 3, 3, null]), 3);
  assert.equal(cameTrue([0, 3, 0, 0]), 0);
});

test('exactly half is not enough', () => {
  assert.equal(comesTrue(2, 4), false);
  assert.equal(comesTrue(3, 4), true);
});
