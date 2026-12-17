import test from 'node:test';
import assert from 'node:assert/strict';
import { cameTrue, comesTrue, says, spread, type Kind } from './rules.ts';

const links = [[0, 1], [1, 2], [2, 3]] as const;

const gossips: Kind[] = ['gossip', 'gossip', 'gossip', 'gossip'];

test('each type passes on its own version', () => {
  const row = (kind: Kind) => [0, 1, 2, 3].map((step) => says(kind, step));
  assert.deepEqual(row('gossip'), [0, 1, 2, 3]);
  assert.deepEqual(row('exaggerator'), [1, 2, 3, null]);
  assert.deepEqual(row('liar'), [3, 2, 1, 0]);
  assert.deepEqual(row('hermit'), [null, null, null, null]);
});

test('spreads one neighbor per day and tells nobody twice', () => {
  assert.deepEqual(spread(links, gossips, [{ who: 1, step: 2 }]), [
    [{ who: 1, from: null, step: 2 }],
    [{ who: 0, from: 1, step: 2 }, { who: 2, from: 1, step: 2 }],
    [{ who: 3, from: 2, step: 2 }],
  ]);
});

test('an exaggerator believes what they hear but says one step juicier', () => {
  const told = spread(links, ['exaggerator', 'gossip', 'gossip', 'gossip'], [{ who: 0, step: 1 }]).flat();
  assert.deepEqual(told.map(({ step }) => step), [1, 2, 2, 2]);
});

test('a silent exaggerator ends the rumor', () => {
  const told = spread(links, ['liar', 'gossip', 'exaggerator', 'liar'], [{ who: 1, step: 3 }]).flat();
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

test('two whispers start on the same day and share out the village', () => {
  assert.deepEqual(spread(links, gossips, [{ who: 0, step: 1 }, { who: 3, step: 3 }]), [
    [{ who: 0, from: null, step: 1 }, { who: 3, from: null, step: 3 }],
    [{ who: 1, from: 0, step: 1 }, { who: 2, from: 3, step: 3 }],
  ]);
});

test('when two versions arrive on the same day, the juicier one wins', () => {
  const meet = [{ who: 1, from: 2, step: 2, over: 1 }];
  const around = [[0, 1], [2, 1]] as const;
  assert.deepEqual(spread(around, gossips, [{ who: 0, step: 1 }, { who: 2, step: 2 }])[1], meet);
  assert.deepEqual(spread(around, gossips, [{ who: 2, step: 2 }, { who: 0, step: 1 }])[1], meet);
});
