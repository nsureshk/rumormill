import type { Accusation, Kind } from './rules';

export type Mark = 'blank' | 'out' | 'chosen';
export type Column = Kind | 'first';
/** One row per villager. A missing cell is blank. */
export type Notebook = readonly Readonly<Partial<Record<Column, Mark>>>[];

const NEXT = { blank: 'out', out: 'chosen', chosen: 'blank' } as const;
const COUNTS = ['none', 'one', 'two', 'three', 'four'];

/** Cycles one cell. Choosing it clears the choice it replaces and leaves every ruled-out mark alone. */
export function tap(notebook: Notebook, who: number, column: Column): Notebook {
  const mark = NEXT[notebook[who][column] ?? 'blank'];
  return notebook.map((row, i) => {
    const next = { ...row };
    if (mark === 'chosen') {
      for (const other of Object.keys(row) as Column[]) {
        const replaced = column === 'first' ? other === 'first' : i === who && other !== 'first';
        if (replaced && row[other] === 'chosen') next[other] = 'blank';
      }
    }
    if (i === who) next[column] = mark;
    return next;
  });
}

const kindOf = (row: Notebook[number]) =>
  (['gossip', 'exaggerator', 'liar'] as const).find((kind) => row[kind] === 'chosen');

/** What still stops an accusation, or null when it's ready. */
export function missing(notebook: Notebook, cast: readonly Kind[]): string | null {
  const kinds = notebook.map(kindOf);
  if (kinds.includes(undefined)) return 'Choose a type for every villager';
  for (const kind of cast) {
    const wanted = cast.filter((k) => k === kind).length;
    const chosen = kinds.filter((k) => k === kind).length;
    if (chosen !== wanted) return `The cast has ${COUNTS[wanted]} ${kind}${wanted === 1 ? '' : 's'}. You’ve chosen ${COUNTS[chosen]}.`;
  }
  return notebook.some((row) => row.first === 'chosen') ? null : 'Mark who heard it first';
}

/** Call only when nothing is missing. */
export const accusation = (notebook: Notebook): Accusation => ({
  kinds: notebook.map((row) => kindOf(row)!),
  first: notebook.findIndex((row) => row.first === 'chosen'),
});
