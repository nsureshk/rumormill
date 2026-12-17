// No graphics code in here: the game, solver and daily generator will all share it.
// shortcut: no same-day ties, add "juicier wins" before using a map with a loop or a second whisper.

export type Link = readonly [number, number];
export type Kind = 'gossip' | 'exaggerator' | 'liar';
export type Belief = number | null; // a step from 0 straw to 3 gold; null heard nothing
export type Told = { who: number; from: number | null; step: number }; // step is the version `who` hears

const JUICIEST = 3;

/** What a villager passes on after hearing `step`. null is silence. */
export function says(kind: Kind, step: number): Belief {
  if (kind === 'liar') return JUICIEST - step;
  if (kind === 'gossip') return step;
  return step < JUICIEST ? step + 1 : null;
}

/** New believers, day by day. Day 0 is whoever heard it first. */
export function spread(links: readonly Link[], kinds: readonly Kind[], first: number, step: number): Told[][] {
  const heard = new Set([first]);
  const days: Told[][] = [[{ who: first, from: null, step }]];
  for (;;) {
    const today: Told[] = [];
    for (const { who: from, step: believed } of days[days.length - 1]) {
      const step = says(kinds[from], believed);
      if (step === null) continue;
      for (const [a, b] of links) {
        const who = a === from ? b : b === from ? a : -1;
        if (who < 0 || heard.has(who)) continue;
        heard.add(who);
        today.push({ who, from, step });
      }
    }
    if (!today.length) return days;
    days.push(today);
  }
}

export const comesTrue = (believers: number, total: number) => believers > total / 2;

/** The version more than half the village believes, if there is one. */
export const cameTrue = (beliefs: readonly Belief[]): Belief =>
  beliefs.find((step) => step !== null && comesTrue(beliefs.filter((b) => b === step).length, beliefs.length)) ?? null;

export type Accusation = { kinds: Kind[]; first: number };

/** An accusation is right when playing it out leaves everyone believing exactly what they believe. */
export function fits(links: readonly Link[], beliefs: readonly Belief[], { kinds, first }: Accusation): boolean {
  const step = beliefs[first];
  if (step === null) return false;
  const told = spread(links, kinds, first, step).flat();
  return beliefs.every((belief, who) => belief === (told.find((t) => t.who === who)?.step ?? null));
}

/** Every accusation that fits, found by trying them all. */
export function answers(links: readonly Link[], beliefs: readonly Belief[], cast: readonly Kind[]): Accusation[] {
  return arrangements(cast).flatMap((kinds) =>
    beliefs.map((_, first) => ({ kinds, first })).filter((accusation) => fits(links, beliefs, accusation)));
}

function arrangements(cast: readonly Kind[]): Kind[][] {
  if (!cast.length) return [[]];
  return [...new Set(cast)].flatMap((kind) =>
    arrangements(cast.filter((_, i) => i !== cast.indexOf(kind))).map((rest) => [kind, ...rest]));
}
