import test from 'node:test';
import assert from 'node:assert/strict';
import { accusation, missing, tap, type Notebook } from './notebook.ts';
import type { Kind } from './rules.ts';

const empty: Notebook = [{}, {}, {}, {}];
const cast: Kind[] = ['gossip', 'exaggerator', 'liar', 'liar'];
const choose = (kinds: Kind[]): Notebook => kinds.map((kind) => ({ [kind]: 'chosen' as const }));

test('a cell cycles through ruled out, chosen and blank', () => {
  const once = tap(empty, 0, 'liar');
  const twice = tap(once, 0, 'liar');
  assert.equal(once[0].liar, 'out');
  assert.equal(twice[0].liar, 'chosen');
  assert.equal(tap(twice, 0, 'liar')[0].liar, 'blank');
  assert.deepEqual(empty, [{}, {}, {}, {}]);
});

test('choosing a type clears the other choice but keeps ruled-out marks', () => {
  const after = tap([{ gossip: 'chosen', exaggerator: 'out', liar: 'out', first: 'chosen' }], 0, 'liar');
  assert.deepEqual(after, [{ gossip: 'blank', exaggerator: 'out', liar: 'chosen', first: 'chosen' }]);
});

test('only one villager can be first', () => {
  const after = tap([{ first: 'chosen' }, { first: 'out' }, { first: 'out' }], 1, 'first');
  assert.deepEqual(after.map((row) => row.first), ['blank', 'chosen', 'out']);
});

test('says what is missing, then accuses', () => {
  assert.equal(missing(empty, cast), 'Choose a type for every villager');
  assert.equal(missing(choose(['gossip', 'exaggerator', 'exaggerator', 'liar']), cast), 'The cast has one exaggerator. You’ve chosen two.');
  assert.equal(missing(choose(['liar', 'liar', 'exaggerator', 'liar']), cast), 'The cast has one gossip. You’ve chosen none.');
  assert.equal(missing(choose(['gossip', 'gossip', 'exaggerator', 'liar']), ['exaggerator', 'liar', 'liar', 'gossip']), 'The cast has two liars. You’ve chosen one.');
  const kinds: Kind[] = ['liar', 'gossip', 'exaggerator', 'liar'];
  assert.equal(missing(choose(kinds), cast), 'Mark who heard it first');
  const ready = choose(kinds).map((row, i) => (i === 1 ? { ...row, first: 'chosen' as const } : row));
  assert.equal(missing(ready, cast), null);
  assert.deepEqual(accusation(ready), { kinds, first: 1 });
});
