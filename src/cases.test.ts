import test from 'node:test';
import assert from 'node:assert/strict';
import { answers, cameTrue, fits, type Accusation } from './rules.ts';
import { cases, links } from './cases.ts';

const solved: { trueStep: number; answer: Accusation }[] = [
  { trueStep: 2, answer: { kinds: ['exaggerator', 'gossip', 'gossip', 'gossip'], first: 0 } },
  { trueStep: 0, answer: { kinds: ['gossip', 'liar', 'gossip', 'gossip'], first: 1 } },
  { trueStep: 3, answer: { kinds: ['liar', 'gossip', 'exaggerator', 'liar'], first: 1 } },
];
solved.forEach(({ trueStep, answer }, i) => {
  test(`case ${i + 1} came true and has exactly one answer`, () => {
    assert.equal(cameTrue(cases[i].beliefs), trueStep);
    assert.deepEqual(answers(links, cases[i].beliefs, cases[i].cast), [answer]);
  });
});

test('someone who heard nothing cannot have heard it first', () => {
  assert.equal(fits(links, cases[2].beliefs, { ...solved[2].answer, first: 3 }), false);
});

test('the right types with the wrong first hearer is wrong', () => {
  assert.equal(fits(links, cases[2].beliefs, { ...solved[2].answer, first: 0 }), false);
});

test('the solver reports every answer when there are several', () => {
  const all = answers(links, [2, 2, 2, 2], ['gossip', 'gossip', 'gossip', 'gossip']);
  assert.deepEqual(all.map(({ first }) => first), [0, 1, 2, 3]);
});
