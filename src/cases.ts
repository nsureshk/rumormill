import type { Belief, Kind, Link } from './rules';

/** The cast is listed in the order gossip, exaggerator, liar, because the notebook's columns follow it. */
export type Case = { cast: readonly Kind[]; beliefs: readonly Belief[] };

export const villagers: readonly string[] = ['Ada', 'Bram', 'Cleo', 'Dov'];
export const links: readonly Link[] = [[0, 1], [1, 2], [2, 3]];
export const rumors: readonly string[] = ['straw', 'wooden', 'stone', 'solid gold'];
export const endings: readonly (readonly [string, string])[] = [
  ['The bridge is straw.', 'The goats are delighted. The bridge was delicious.'],
  ['The bridge is wooden.', 'The carts roll in and market day is saved!'],
  ['The bridge is stone.', 'Very grand, and nobody remembers building it.'],
  ['The bridge is solid gold.', 'By morning, thieves have carried it off.'],
];
export const cases: readonly Case[] = [
  { cast: ['gossip', 'gossip', 'gossip', 'exaggerator'], beliefs: [1, 2, 2, 2] },
  { cast: ['gossip', 'gossip', 'gossip', 'liar'], beliefs: [0, 3, 0, 0] },
  { cast: ['gossip', 'exaggerator', 'liar', 'liar'], beliefs: [3, 3, 3, null] },
];
