import type { Kind, Link, Whisper } from './rules';

// Links join seats. Seat 0 of a star is the middle. In the rest, seats 0 to 5 are
// top left, bottom left, middle left, middle right, top right and bottom right.
// A lane leaves out the bottom right seat, and a bend the top right one.
export const MAPS = {
  line: [[0, 1], [1, 2], [2, 3]],
  star: [[0, 1], [0, 2], [0, 3]],
  loop: [[0, 1], [0, 2], [1, 5], [2, 3], [3, 4], [4, 5]],
  lane: [[0, 1], [0, 2], [2, 3], [3, 4]],
  bend: [[0, 1], [1, 4], [4, 3], [3, 2]], // seat 4 is bottom right
  triangle: [[0, 1], [0, 2], [1, 2], [1, 5], [2, 3], [3, 4]],
  ring: [[0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [1, 5]],
  hook: [[0, 2], [1, 2], [2, 3], [3, 4], [1, 5]],
  horseshoe: [[0, 2], [1, 2], [1, 5], [3, 5], [3, 4]],
} as const;
export type MapName = keyof typeof MAPS;

export type Level = {
  request: string;
  why: string;
  hint: string;
  goal: number;
  kinds: readonly Kind[]; // by villager
  map: MapName;
  seats: readonly number[]; // which villager stands in each seat
  swap?: true;
  whispers?: 2; // one unless it says so
  clues?: readonly string[]; // types stay hidden, and these give them away
  loose?: Whisper; // a rumor that is already out, from someone who won't listen
};

export const villagers: readonly string[] = ['Ada', 'Bram', 'Cleo', 'Dov', 'Edda', 'Finn'];
export const rumors: readonly string[] = ['straw', 'wooden', 'stone', 'solid gold'];
export const endings: readonly string[] = [
  'The bridge is straw. The goats are delighted. The bridge was delicious.',
  'The bridge is wooden. The carts roll in and market day is saved!',
  'The bridge is stone. Very grand, and nobody remembers building it.',
  'The bridge is solid gold. By morning, thieves have carried it off.',
];

export const levels: readonly Level[] = [
  {
    request: 'The village wants a wooden bridge.',
    why: 'It’s market day, and the carts can’t cross.',
    hint: 'If more than half the village believes a rumor, it comes true. Everyone here is a gossip and repeats exactly what they hear.',
    goal: 1, kinds: ['gossip', 'gossip', 'gossip', 'gossip'], map: 'line', seats: [0, 1, 2, 3],
  },
  {
    request: 'The village wants a stone bridge.',
    why: 'The fishmonger’s cart is far too heavy for wood.',
    hint: 'Exaggerators pass a rumor on one step juicier. Tap any villager to see who they talk to and what they’d say.',
    goal: 2, kinds: ['gossip', 'exaggerator', 'exaggerator', 'gossip', 'exaggerator', 'exaggerator'], map: 'loop', seats: [0, 1, 2, 3, 4, 5],
  },
  {
    request: 'The village wants a wooden bridge.',
    why: 'The woodcutter has planks to sell.',
    hint: 'A liar always says the opposite: straw becomes solid gold, and wooden becomes stone.',
    goal: 1, kinds: ['gossip', 'exaggerator', 'gossip', 'exaggerator', 'liar'], map: 'lane', seats: [3, 0, 1, 4, 2],
  },
  {
    request: 'The village wants a golden bridge.',
    why: 'The mayor has asked for something tasteful.',
    hint: 'A hermit believes a rumor but tells nobody. This time, you can swap two villagers before you whisper.',
    goal: 3, kinds: ['exaggerator', 'liar', 'exaggerator', 'liar', 'hermit'], map: 'bend', seats: [2, 0, 1, 4, 3], swap: true,
  },
  {
    request: 'The village wants a stone bridge.',
    why: 'The miller wants one the goats can’t eat.',
    hint: 'Three liars and three hermits. You can swap two villagers before you whisper.',
    goal: 2, kinds: ['liar', 'hermit', 'liar', 'hermit', 'hermit', 'liar'], map: 'triangle', seats: [5, 2, 0, 1, 3, 4], swap: true,
  },
  {
    request: 'The village wants a stone bridge.',
    why: 'The new statue weighs more than the bakery.',
    hint: 'You have two whispers this time, and they spread together.',
    goal: 2, kinds: ['liar', 'exaggerator', 'gossip', 'exaggerator', 'exaggerator', 'hermit'], map: 'ring', seats: [2, 0, 1, 5, 4, 3], whispers: 2,
  },
  {
    request: 'Talk the village down to a wooden bridge.',
    why: 'Dov says it’s stone, and nobody can afford stone.',
    hint: 'Dov’s rumor spreads at the same time as yours. Head it off with two whispers.',
    goal: 1, kinds: ['liar', 'exaggerator', 'exaggerator', 'gossip', 'gossip', 'gossip'], map: 'hook', seats: [2, 0, 1, 5, 4, 3], whispers: 2, loose: { who: 3, step: 2 },
  },
  {
    request: 'The village wants a straw bridge.',
    why: 'The goats have asked very nicely.',
    hint: 'This time, you don’t know who’s who, but the clues give it away. Neighbors share a footpath. Tap a villager to see their neighbors and pencil in a guess.',
    goal: 0, kinds: ['liar', 'gossip', 'gossip', 'exaggerator'], map: 'star', seats: [0, 1, 2, 3],
    clues: [
      'Dov heard wooden and said stone.',
      'Ada stands next to the exaggerator.',
      'Bram does not stand next to a gossip.',
    ],
  },
  {
    request: 'The village wants its wooden bridge back.',
    why: 'Nobody dares put a cart on the grand stone one.',
    hint: 'Same idea, bigger village. Work out who’s who, then whisper.',
    goal: 1, kinds: ['hermit', 'exaggerator', 'exaggerator', 'exaggerator', 'gossip', 'liar'], map: 'ring', seats: [4, 5, 1, 0, 2, 3], whispers: 2,
    clues: [
      'The hermit stands next to three people.',
      'Bram stands next to the gossip.',
      'The gossip and the hermit are not neighbors.',
      'The liar stands next to Dov.',
    ],
  },
  {
    request: 'The village wants a solid gold bridge.',
    why: 'The treasurer has stopped asking why.',
    hint: 'The footpaths have changed. Only villagers who share one are neighbors.',
    goal: 3, kinds: ['liar', 'exaggerator', 'liar', 'gossip', 'hermit', 'exaggerator'], map: 'horseshoe', seats: [3, 0, 5, 2, 1, 4], whispers: 2,
    clues: [
      'Finn heard solid gold and told nobody.',
      'Cleo does not stand next to a liar.',
      'Either Ada or Dov is the gossip.',
      'Ada stands next to the hermit.',
      'The gossip and the hermit are not neighbors.',
    ],
  },
];

/** Who talks to whom, given where everyone stands. */
export const linksFor = (map: MapName, seats: readonly number[]): Link[] =>
  MAPS[map].map(([a, b]) => [seats[a], seats[b]]);

export const trade = (seats: readonly number[], a: number, b: number): number[] =>
  seats.map((who) => (who === a ? b : who === b ? a : who));
